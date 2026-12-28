import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { selectUnifiedMatchmakingOpponent, type BotPoolProfile } from '../data/botPool';
import { GAME_META } from '../data/initialData';
import { getTimeControlPreset } from '../data/timeControls';
import { getLocalizedRankTitle } from '../i18n/gameTerms';
import type { GameType, TimeControlId, UserProfile } from '../types';
import {
  fetchRemoteLiveOccupiedIdentities,
  getOccupiedIdentitySnapshot,
} from '../utils/activeMatchOccupancy';
import { computeMatchmakingEloBounds } from '../utils/eloRanking';
import { isBrowserOnline, verifyOnlineConnectivity } from '../utils/networkStatus';
import {
  findEligibleHumanCandidates,
  RECENT_OPPONENTS_LIMIT,
} from '../utils/recentOpponents';
import { MiniTierMedal } from './MedalArt';
import { ResilientImage } from './ResilientImage';
import { AnimatedModal } from './AnimatedOverlay';
import { GameLoreCard } from './GameLoreCard';
import { preloadImage } from '../utils/imagePreloader';
import { useBackHandler } from '../utils/mobileBackNav';

export const MATCHMAKING_TIMEOUT_MIN_MS = 2600;
export const MATCHMAKING_TIMEOUT_MAX_MS = 5600;
export const MATCHMAKING_TIMEOUT_SECONDS = 4;

/**
 * Picks a randomized natural search window before selecting from the unified Elo pool
 * (all waiting humans + available bots on 100% equal footing).
 */
function pickUnifiedMatchWaitMs(): number {
  return (
    MATCHMAKING_TIMEOUT_MIN_MS +
    Math.floor(Math.random() * (MATCHMAKING_TIMEOUT_MAX_MS - MATCHMAKING_TIMEOUT_MIN_MS + 1))
  );
}

function raceWithFallback<T>(promise: Promise<T>, fallback: T, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, timeoutMs);
    promise
      .then((value) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          resolve(value);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          resolve(fallback);
        }
      });
  });
}

interface MatchmakingModalProps {
  open: boolean;
  gameType: GameType;
  timeControl?: TimeControlId;
  playerProfile: UserProfile;
  playerElo: number;
  playerRankTitle: string;
  winStreak?: number;
  lossStreak?: number;
  recentNetScore?: number;
  currentUserUid?: string | null;
  /** Up to 20 most recent opponent IDs (both humans and bots) strictly excluded from matching. */
  recentOpponents?: string[];
  onCancel: () => void;
  onMatched: (opponent: BotPoolProfile) => void;
}

export function MatchmakingModal({
  open,
  gameType,
  timeControl,
  playerProfile,
  playerElo,
  playerRankTitle,
  winStreak = 0,
  lossStreak = 0,
  recentNetScore = 0,
  currentUserUid,
  recentOpponents = [],
  onCancel,
  onMatched,
}: MatchmakingModalProps) {
  const { t } = useTranslation();
  const tcPreset = getTimeControlPreset(timeControl);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [progressPct, setProgressPct] = useState(10);
  const [matchedOpponent, setMatchedOpponent] = useState<BotPoolProfile | null>(null);
  const [isOffline, setIsOffline] = useState(!isBrowserOnline());
  const [retryNonce, setRetryNonce] = useState(0);
  const onMatchedRef = useRef(onMatched);
  onMatchedRef.current = onMatched;

  const recentOpponentsRef = useRef(recentOpponents);
  recentOpponentsRef.current = recentOpponents;

  useBackHandler(open, onCancel);

  useEffect(() => {
    if (!open) {
      setElapsedSec(0);
      setProgressPct(10);
      setMatchedOpponent(null);
      setIsOffline(!isBrowserOnline());
      return;
    }

    setElapsedSec(0);
    setProgressPct(12);
    setMatchedOpponent(null);

    if (!isBrowserOnline()) {
      setIsOffline(true);
      return;
    }

    setIsOffline(false);

    // Warm the game thumbnail and player avatar immediately on modal open
    void preloadImage(GAME_META[gameType].imageUrl, 0);
    void preloadImage(playerProfile.avatarUrl, 0);

    const targetWaitMs = pickUnifiedMatchWaitMs();
    const startedAt = Date.now();
    let launchTimer: number | null = null;
    let searchTimer: number | null = null;
    let tickId: number | null = null;
    let resolved = false;
    let cancelled = false;

    const abortForOffline = () => {
      if (cancelled) return;
      resolved = true;
      if (tickId !== null) window.clearInterval(tickId);
      if (searchTimer !== null) window.clearTimeout(searchTimer);
      if (launchTimer !== null) window.clearTimeout(launchTimer);
      tickId = null;
      searchTimer = null;
      launchTimer = null;
      setMatchedOpponent(null);
      setIsOffline(true);
    };

    const handleOfflineEvent = () => {
      abortForOffline();
    };

    window.addEventListener('offline', handleOfflineEvent);

    const completeMatch = async (picked: BotPoolProfile) => {
      if (resolved || cancelled) return;
      // Verify real connectivity and pre-decode the matched opponent avatar concurrently
      // so the avatar renders instantaneously on reveal and upon entering the match board.
      const [onlineNow] = await Promise.all([
        verifyOnlineConnectivity(3000),
        preloadImage(picked.avatarUrl, 380),
      ]);
      if (cancelled || resolved) return;
      if (!onlineNow) {
        abortForOffline();
        return;
      }

      resolved = true;
      if (tickId !== null) window.clearInterval(tickId);
      if (searchTimer !== null) window.clearTimeout(searchTimer);
      const finalSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      setElapsedSec(finalSec);
      setProgressPct(100);
      setMatchedOpponent(picked);

      const launchDelay = 850 + Math.floor(Math.random() * 400);
      launchTimer = window.setTimeout(() => {
        if (cancelled) return;
        if (!isBrowserOnline()) {
          abortForOffline();
          return;
        }
        onMatchedRef.current(picked);
      }, launchDelay);
    };

    // Immediately verify real reachability in parallel so Wi-Fi-without-internet fails fast
    void verifyOnlineConnectivity(3500).then((onlineNow) => {
      if (!cancelled && !onlineNow) {
        abortForOffline();
      }
    });

    tickId = window.setInterval(() => {
      if (!isBrowserOnline()) {
        abortForOffline();
        return;
      }
      const elapsedMs = Date.now() - startedAt;
      setElapsedSec(Math.floor(elapsedMs / 1000));
      // Asymptotic smooth progress bar that never leaks the exact trigger timestamp
      const eased = Math.round(92 * (1 - Math.exp(-elapsedMs / 3200)));
      setProgressPct(Math.max(12, Math.min(92, eased)));
    }, 350);

    // Fetch active remote live-match seats AND waiting human candidates concurrently.
    // Neither humans nor bots get preferential immediate matching — both enter the exact
    // same unified Elo candidate pool when the search window completes.
    const blockedSnapshot = recentOpponentsRef.current.slice(0, RECENT_OPPONENTS_LIMIT);
    const remoteOccupiedPromise = fetchRemoteLiveOccupiedIdentities();
    const humanCandidatesPromise = findEligibleHumanCandidates({
      myUid: currentUserUid,
      gameType,
      playerElo,
      recentOpponents: blockedSnapshot,
      winStreak,
      lossStreak,
      recentNetScore,
    });

    searchTimer = window.setTimeout(() => {
      void (async () => {
        if (cancelled || resolved) return;
        if (!isBrowserOnline()) {
          abortForOffline();
          return;
        }

        const [, humanCandidates] = await Promise.all([
          raceWithFallback(remoteOccupiedPromise, [], 600),
          raceWithFallback(humanCandidatesPromise, [], 600),
        ]);
        if (cancelled || resolved) return;
        if (!isBrowserOnline()) {
          abortForOffline();
          return;
        }

        // Snapshot all currently active match seats across all 8 games (local active match,
        // live/exhibition spectate rooms, remote Firestore liveMatches) + local player's own identity.
        const occupied = getOccupiedIdentitySnapshot({
          extraIdentities: [
            {
              id: currentUserUid ?? undefined,
              nickname: playerProfile.name,
              avatarUrl: playerProfile.avatarUrl,
            },
          ],
        });

        const picked = selectUnifiedMatchmakingOpponent({
          playerElo,
          gameType,
          excludeIds: recentOpponentsRef.current.slice(0, RECENT_OPPONENTS_LIMIT),
          streaks: { winStreak, lossStreak, recentNetScore },
          humanCandidates,
          occupied,
        });

        await completeMatch(picked);
      })();
    }, targetWaitMs);

    return () => {
      cancelled = true;
      window.removeEventListener('offline', handleOfflineEvent);
      if (tickId !== null) window.clearInterval(tickId);
      if (searchTimer !== null) window.clearTimeout(searchTimer);
      if (launchTimer !== null) window.clearTimeout(launchTimer);
    };
  }, [
    open,
    gameType,
    playerElo,
    playerProfile.name,
    playerProfile.avatarUrl,
    winStreak,
    lossStreak,
    recentNetScore,
    currentUserUid,
    retryNonce,
  ]);

  // If the user comes back online while viewing the offline notice, allow instant retry or auto-detect
  useEffect(() => {
    if (!open || !isOffline) return;
    const handleOnline = () => {
      setIsOffline(false);
      setRetryNonce((n) => n + 1);
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [open, isOffline]);

  const eloBounds = computeMatchmakingEloBounds(playerElo, {
    winStreak,
    lossStreak,
    recentNetScore,
  });
  const meta = GAME_META[gameType];
  const gameName = t(`games.${gameType}.name`, { defaultValue: meta.name });
  const playerRank = getLocalizedRankTitle(t, playerRankTitle, playerElo);
  const formattedTimer = `00:${String(Math.min(elapsedSec, 59)).padStart(2, '0')}`;

  return (
    <AnimatedModal
      open={open}
      backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#120A05]/75 backdrop-blur-sm p-4"
      cardClassName="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain imperial-card rounded-3xl shadow-2xl border border-[#D4A857]/65"
      role="dialog"
      ariaLabelledBy="matchmaking-modal-title"
    >
        {/* Imperial Obsidian Header */}
        <div className="imperial-obsidian px-5 py-4 text-[#FFF6DE] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ResilientImage
              src={meta.imageUrl}
              alt={gameName}
              fetchPriority="high"
              className="w-10 h-10 rounded-xl object-cover border border-[#E9C479]/60 shrink-0"
            />
            <div className="flex flex-col min-w-0">
              <h2
                id="matchmaking-modal-title"
                className="font-headline text-headline-sm text-[#FFF9E8] truncate"
              >
                {isOffline
                  ? t('matchmaking.offlineTitle', { defaultValue: '目前為離線狀態' })
                  : matchedOpponent
                  ? t('matchmaking.matchedTitle')
                  : t('matchmaking.searchingTitle')}
              </h2>
              <span className="font-label text-label-sm text-[#E2C896] truncate">
                {gameName} · {t(tcPreset.labelKey, { defaultValue: tcPreset.defaultLabel })}
                {tcPreset.incrementSeconds > 0
                  ? ` (+${tcPreset.incrementSeconds}s)`
                  : ''}{' '}
                · Elo {playerElo}
              </span>
            </div>
          </div>

          {isOffline ? (
            <span className="px-3 py-1 rounded-full bg-[#B9403A]/30 border border-[#F59E9B]/45 font-label text-label-sm text-[#FFD2CF] inline-flex items-center gap-1 shrink-0">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                wifi_off
              </span>
              <span>{t('matchmaking.offlineBadge', { defaultValue: '離線' })}</span>
            </span>
          ) : (
            <span className="px-3 py-1 rounded-full bg-white/10 border border-[#E9C479]/40 font-label text-label-md text-[#FCE2A6] tabular-nums shrink-0">
              {formattedTimer}
            </span>
          )}
        </div>

        {/* Body: Offline Notice OR Versus Stage */}
        {isOffline ? (
          <div className="p-5 sm:p-6 flex flex-col items-center text-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#FCECEB] border border-[#DF9C98] text-danger flex items-center justify-center">
              <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                wifi_off
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-title text-title-lg text-ink">
                {t('matchmaking.offlineHeading', { defaultValue: '目前為離線狀態，無法進行配對' })}
              </h3>
              <p className="font-body text-body-sm text-ink-2 leading-relaxed">
                {t('matchmaking.offlineBody', {
                  defaultValue: '線上對戰配對需要網路連線，請開啟網路或確認連線正常後再重新嘗試。',
                })}
              </p>
            </div>
            <div className="w-full grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[44px] py-2.5 px-4 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-md font-semibold hover:bg-primary-soft transition-colors cursor-pointer"
              >
                {t('common.back', { defaultValue: '返回' })}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isBrowserOnline()) {
                    setIsOffline(false);
                    setRetryNonce((n) => n + 1);
                  }
                }}
                className="min-h-[44px] py-2.5 px-4 rounded-xl btn-imperial-gold font-label text-label-md font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  refresh
                </span>
                <span>{t('matchmaking.retryConnection', { defaultValue: '重新配對' })}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-6 flex flex-col gap-5">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              {/* Local Player */}
              <div className="flex flex-col items-center text-center gap-2 min-w-0">
                <div className="p-[2px] rounded-full bg-gradient-to-br from-[#F3D180] via-[#C18931] to-[#6E4916] shadow-md">
                  <ResilientImage
                    src={playerProfile.avatarUrl}
                    alt={playerProfile.name}
                    fetchPriority="high"
                    className="w-16 h-16 rounded-full object-cover border border-[#FFF4D6]/60"
                  />
                </div>
                <div className="flex flex-col min-w-0 max-w-full">
                  <span className="font-title text-title-md text-ink truncate">
                    {playerProfile.name}
                  </span>
                  <span className="font-label text-[11px] text-primary truncate">
                    {playerRank}
                  </span>
                  <span className="font-label text-[11px] text-ink-2 tabular-nums">
                    Elo {playerElo}
                  </span>
                </div>
              </div>

              {/* VS Crest */}
              <div className="flex flex-col items-center justify-center gap-1">
                <span
                  className="w-10 h-10 rounded-full bg-gradient-to-b from-[#332112] to-[#1A1008] border border-[#DFB662]/80 text-[#FCE2A6] font-serif font-bold text-sm flex items-center justify-center shadow-md"
                  style={{ fontFamily: 'var(--font-board-serif)' }}
                >
                  VS
                </span>
              </div>

              {/* Opponent Slot */}
              {matchedOpponent ? (
                <div className="flex flex-col items-center text-center gap-2 min-w-0">
                  <div className="p-[2px] rounded-full bg-gradient-to-br from-[#F3D180] via-[#C18931] to-[#6E4916] shadow-md">
                    <ResilientImage
                      src={matchedOpponent.avatarUrl}
                      alt={matchedOpponent.nickname}
                      fetchPriority="high"
                      className="w-16 h-16 rounded-full object-cover border border-[#FFF4D6]/60"
                    />
                  </div>
                  <div className="flex flex-col items-center min-w-0 max-w-full">
                    <span className="font-title text-title-md text-ink truncate max-w-full">
                      <span className="mr-1" aria-hidden="true">
                        {matchedOpponent.flag}
                      </span>
                      {matchedOpponent.nickname}
                    </span>
                    <span className="font-label text-[11px] text-primary truncate">
                      {getLocalizedRankTitle(t, matchedOpponent.rankTitle, matchedOpponent.elo)}
                    </span>
                    <span className="font-label text-[11px] text-ink-2 tabular-nums">
                      Elo {matchedOpponent.elo}
                    </span>
                    {matchedOpponent.badges.length > 0 && (
                      <div className="flex items-center justify-center gap-1 mt-1">
                        {matchedOpponent.badges.slice(0, 3).map((b) => (
                          <span
                            key={b.badgeId}
                            title={b.name}
                            className="inline-flex items-center"
                          >
                            <MiniTierMedal tier={b.tier} className="w-3.5 h-4" />
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center gap-2 min-w-0">
                  <div className="relative w-16 h-16 rounded-full bg-surface-2 border-2 border-dashed border-[#C89B4C]/70 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[28px] text-[#9A6B22] animate-pulse">
                      person_search
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-title-md text-ink-2">
                      {t('matchmaking.findingOpponent')}
                    </span>
                    <span className="font-label text-[11px] text-ink-2/80 tabular-nums">
                      Elo {eloBounds.minElo}–{eloBounds.maxElo}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Subtle progress bar */}
            <div className="flex flex-col gap-2">
              <div className="w-full h-1.5 rounded-full bg-surface-2 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#C89340] via-[#F2CA74] to-[#C89340] transition-all duration-700"
                  style={{
                    width: `${matchedOpponent ? 100 : progressPct}%`,
                  }}
                />
              </div>
              <p className="font-body text-body-sm text-ink-2 text-center">
                {matchedOpponent
                  ? t('matchmaking.enteringBoard')
                  : t('matchmaking.searchingHint')}
              </p>
            </div>

            {/* Single-sentence game origin / rule-trivia strip while waiting */}
            <GameLoreCard
              gameType={gameType}
              context="waiting"
              refreshKey={`${open}-${gameType}-${retryNonce}`}
            />

            {!matchedOpponent && (
              <button
                type="button"
                onClick={onCancel}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-md font-semibold hover:bg-primary-soft transition-colors cursor-pointer"
              >
                {t('matchmaking.cancelSearch')}
              </button>
            )}
          </div>
        )}
    </AnimatedModal>
  );
}
