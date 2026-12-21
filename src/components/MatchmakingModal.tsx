import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { selectClosestBotOpponent, type BotPoolProfile } from '../data/botPool';
import { GAME_META } from '../data/initialData';
import { getTimeControlPreset } from '../data/timeControls';
import { getLocalizedRankTitle } from '../i18n/gameTerms';
import type { GameType, TimeControlId, UserProfile } from '../types';
import { computeMatchmakingEloBounds } from '../utils/eloRanking';
import {
  findEligibleHumanOpponent,
  isOpponentInRecentCooldown,
  RECENT_OPPONENTS_LIMIT,
} from '../utils/recentOpponents';
import { MiniTierMedal } from './MedalArt';
import { ResilientImage } from './ResilientImage';

export const MATCHMAKING_TIMEOUT_MIN_MS = 6000;
export const MATCHMAKING_TIMEOUT_MAX_MS = 10000;
export const MATCHMAKING_TIMEOUT_SECONDS = 8;

/**
 * Picks a randomized 6–10 second timeout jitter before falling back to botPool
 * so matchmaking feels natural and never triggers at a fixed timestamp.
 */
function pickBotFallbackWaitMs(): number {
  return (
    MATCHMAKING_TIMEOUT_MIN_MS +
    Math.floor(Math.random() * (MATCHMAKING_TIMEOUT_MAX_MS - MATCHMAKING_TIMEOUT_MIN_MS + 1))
  );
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
  const onMatchedRef = useRef(onMatched);
  onMatchedRef.current = onMatched;

  const recentOpponentsRef = useRef(recentOpponents);
  recentOpponentsRef.current = recentOpponents;

  useEffect(() => {
    if (!open) {
      setElapsedSec(0);
      setProgressPct(10);
      setMatchedOpponent(null);
      return;
    }

    setElapsedSec(0);
    setProgressPct(12);
    setMatchedOpponent(null);

    const targetWaitMs = pickBotFallbackWaitMs();
    const startedAt = Date.now();
    let launchTimer: number | null = null;
    let resolved = false;
    let cancelled = false;

    const completeMatch = (picked: BotPoolProfile) => {
      if (resolved || cancelled) return;
      resolved = true;
      window.clearInterval(tickId);
      window.clearTimeout(fallbackTimer);
      const finalSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      setElapsedSec(finalSec);
      setProgressPct(100);
      setMatchedOpponent(picked);

      const launchDelay = 850 + Math.floor(Math.random() * 400);
      launchTimer = window.setTimeout(() => {
        if (!cancelled) {
          onMatchedRef.current(picked);
        }
      }, launchDelay);
    };

    const tickId = window.setInterval(() => {
      const elapsedMs = Date.now() - startedAt;
      setElapsedSec(Math.floor(elapsedMs / 1000));
      // Asymptotic smooth progress bar that never leaks the exact trigger timestamp
      const eased = Math.round(92 * (1 - Math.exp(-elapsedMs / 5200)));
      setProgressPct(Math.max(12, Math.min(92, eased)));
    }, 350);

    // 1. Search online human pool first, strictly skipping anyone in the last 20 recentOpponents
    //    and strictly enforcing the ±200 (or streak-widened -500/+500) Elo window.
    const blockedSnapshot = recentOpponentsRef.current.slice(0, RECENT_OPPONENTS_LIMIT);
    void findEligibleHumanOpponent({
      myUid: currentUserUid,
      gameType,
      playerElo,
      recentOpponents: blockedSnapshot,
      winStreak,
      lossStreak,
      recentNetScore,
    }).then((humanCandidate) => {
      if (
        !cancelled &&
        !resolved &&
        humanCandidate &&
        !isOpponentInRecentCooldown(humanCandidate.id, recentOpponentsRef.current)
      ) {
        completeMatch(humanCandidate);
      }
    });

    // 2. If no eligible human opponent is found within 6–10s (random jitter), fill from botPool
    //    strictly filtering out all 20 recentOpponents and strictly enforcing the allowed Elo window.
    const fallbackTimer = window.setTimeout(() => {
      const picked = selectClosestBotOpponent(
        playerElo,
        gameType,
        recentOpponentsRef.current.slice(0, RECENT_OPPONENTS_LIMIT),
        { winStreak, lossStreak, recentNetScore }
      );
      completeMatch(picked);
    }, targetWaitMs);

    return () => {
      cancelled = true;
      window.clearInterval(tickId);
      window.clearTimeout(fallbackTimer);
      if (launchTimer) window.clearTimeout(launchTimer);
    };
  }, [open, gameType, playerElo, winStreak, lossStreak, recentNetScore, currentUserUid]);

  if (!open) return null;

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120A05]/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="matchmaking-modal-title"
    >
      <div className="w-full max-w-md imperial-card rounded-3xl overflow-hidden shadow-2xl border border-[#D4A857]/65">
        {/* Imperial Obsidian Header */}
        <div className="imperial-obsidian px-5 py-4 text-[#FFF6DE] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ResilientImage
              src={meta.imageUrl}
              alt={gameName}
              className="w-10 h-10 rounded-xl object-cover border border-[#E9C479]/60 shrink-0"
            />
            <div className="flex flex-col min-w-0">
              <h2
                id="matchmaking-modal-title"
                className="font-headline text-headline-sm text-[#FFF9E8] truncate"
              >
                {matchedOpponent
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

          <span className="px-3 py-1 rounded-full bg-white/10 border border-[#E9C479]/40 font-label text-label-md text-[#FCE2A6] tabular-nums shrink-0">
            {formattedTimer}
          </span>
        </div>

        {/* Versus Stage */}
        <div className="p-5 sm:p-6 flex flex-col gap-5">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            {/* Local Player */}
            <div className="flex flex-col items-center text-center gap-2 min-w-0">
              <div className="p-[2px] rounded-full bg-gradient-to-br from-[#F3D180] via-[#C18931] to-[#6E4916] shadow-md">
                <ResilientImage
                  src={playerProfile.avatarUrl}
                  alt={playerProfile.name}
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
      </div>
    </div>
  );
}
