import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BotEquippedBadge } from '../data/botPool';
import { GAME_RANK_LADDERS } from '../data/initialData';
import { getTimeControlPreset } from '../data/timeControls';
import { getLocalizedRankTitle } from '../i18n/gameTerms';
import type {
  BoardTheme,
  GameType,
  NoviceProtectionInfo,
  UserProfile,
  UserSettings,
} from '../types';
import {
  BOT_QUICK_REPLY_DELAY_MS,
  MATCH_QUICK_CHAT_PHRASES,
  pickContextualBotQuickReply,
} from '../utils/botBehavior';
import { soundEngine } from '../utils/sound';
import {
  MIN_ELO_FLOOR,
  NOVICE_PROTECTION_GAMES,
  NOVICE_PROTECTION_MAX_DELTA,
  resolveRankByElo,
} from '../utils/eloRanking';
import type { LiveEvaluationResult } from '../utils/liveEvaluation';
import { useRematchState } from '../utils/rematchManager';
import { useBackHandler } from '../utils/mobileBackNav';
import { AnimatePresence, motion } from 'motion/react';
import { EvaluationBreakdownModal, formatLeadNumber } from './LiveAdvantageBar';
import {
  AnimatedModal,
  AnimatedPopover,
  BACKDROP_MOTION,
  CENTER_CARD_MOTION,
  OVERLAY_EASE,
} from './AnimatedOverlay';
import { GameLoreCard } from './GameLoreCard';
import { MiniTierMedal } from './MedalArt';
import { ResilientImage } from './ResilientImage';

interface StripEvaluationContextValue {
  role: 'player' | 'opponent';
  evaluation: LiveEvaluationResult | null;
  onInspect: () => void;
}

const StripEvaluationContext = createContext<StripEvaluationContextValue | null>(null);

export function getBoardWoodColors(theme: BoardTheme) {
  if (theme === 'kaya') {
    return {
      base: '#E8CE9B',
      grainDark: '#C49F64',
      grainLight: '#FFF2D6',
      river: '#EEDB9E',
    };
  }
  if (theme === 'walnut') {
    return {
      base: '#C49F72',
      grainDark: '#8F6B41',
      grainLight: '#E5CEAC',
      river: '#CFAF84',
    };
  }
  return {
    base: '#DFC29A',
    grainDark: '#BA9566',
    grainLight: '#F7E8D0',
    river: '#E8D2B0',
  };
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

interface MatchHeaderProps {
  title: string;
  timeControlText?: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBack: () => void;
  quickChatOpen?: boolean;
  onToggleQuickChat?: () => void;
  onCloseQuickChat?: () => void;
  onSendQuickChat?: (phraseId: string, label: string) => void;
  showQuickChat?: boolean;
}

export function MatchHeader({
  title,
  timeControlText,
  soundEnabled,
  onToggleSound,
  onBack,
  quickChatOpen = false,
  onToggleQuickChat,
  onCloseQuickChat,
  onSendQuickChat,
  showQuickChat = false,
}: MatchHeaderProps) {
  const { t } = useTranslation();
  const controlsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!quickChatOpen) return;
    const handlePointerDown = (ev: MouseEvent) => {
      if (controlsRef.current && !controlsRef.current.contains(ev.target as Node)) {
        onCloseQuickChat?.();
      }
    };
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        onCloseQuickChat?.();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [quickChatOpen, onCloseQuickChat]);

  const resolvedTitle = title.startsWith('routes.') ? t(title) : title;

  return (
    <header className="px-page-margin sm:px-5 py-1.5 flex items-center justify-between gap-2 border-b border-[#D6C1A0]/85 bg-[#F7EFE1]/92 backdrop-blur-md sticky top-0 z-30">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label={t('common.backToLobby')}
          className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface border border-line text-ink hover:bg-surface-2 active:scale-95 transition-all duration-150 cursor-pointer shrink-0 shadow-xs"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </button>
        <span
          aria-hidden="true"
          className="w-[3px] h-7 rounded-full bg-gradient-to-b from-[#E5BC64] via-[#B88028] to-[#8C5B14] shrink-0"
        />
        <div className="flex flex-col min-w-0">
          <h1 className="font-serif text-[clamp(15.5px,4.2vw,19.5px)] font-bold tracking-[0.06em] text-[#231507] truncate leading-tight">
            {resolvedTitle}
          </h1>
          {timeControlText && (
            <span className="font-label text-[clamp(10.5px,2.7vw,12px)] text-[#855C22] tabular-nums truncate">
              {timeControlText}
            </span>
          )}
        </div>
      </div>
      <div ref={controlsRef} className="relative flex items-center gap-1.5 sm:gap-2 shrink-0">
        {showQuickChat && onToggleQuickChat && (
          <button
            type="button"
            onClick={onToggleQuickChat}
            aria-label={t('match.quickChat')}
            aria-expanded={quickChatOpen}
            className={`inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border active:scale-95 transition-all duration-150 cursor-pointer shrink-0 shadow-xs ${
              quickChatOpen
                ? 'bg-[#2B1D10] border-[#D5A14B] text-[#FCE29E]'
                : 'bg-surface border-line text-ink hover:bg-surface-2'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">chat_bubble_outline</span>
          </button>
        )}
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? t('match.toggleSoundOff') : t('match.toggleSoundOn')}
          className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface border border-line text-ink hover:bg-surface-2 active:scale-95 transition-all duration-150 cursor-pointer shrink-0 shadow-xs"
        >
          <span className="material-symbols-outlined text-[20px]">
            {soundEnabled ? 'volume_up' : 'volume_off'}
          </span>
        </button>

        <AnimatedPopover
          open={Boolean(showQuickChat && quickChatOpen && onSendQuickChat)}
          direction="down"
          role="menu"
          className="absolute right-0 top-[calc(100%+8px)] z-40 w-64 imperial-card rounded-2xl p-2.5 shadow-2xl border border-[#D4A857]/70 grid grid-cols-2 gap-1.5"
        >
          {MATCH_QUICK_CHAT_PHRASES.map((p) => (
            <button
              key={p.id}
              type="button"
              role="menuitem"
              onClick={() => onSendQuickChat?.(p.id, `${p.text} ${p.emoji}`)}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-surface-2/80 hover:bg-primary-soft border border-line/75 text-ink font-label text-[12px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <span>{p.text}</span>
              <span aria-hidden="true">{p.emoji}</span>
            </button>
          ))}
        </AnimatedPopover>
      </div>
    </header>
  );
}

interface PlayerStripProps {
  nameLine: string;
  subLine: string;
  avatarUrl: string;
  avatarAlt: string;
  clockText: string;
  totalClockUrgent?: boolean;
  turnClockText?: string;
  turnClockUrgent?: boolean;
  isOpeningClock?: boolean;
  isActiveTurn: boolean;
  badges?: BotEquippedBadge[];
}

function parseClockSeconds(clockText?: string): number | null {
  if (!clockText) return null;
  const match = /^(\d+):(\d{2})$/.exec(clockText.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function PlayerStrip({
  nameLine,
  subLine,
  avatarUrl,
  avatarAlt,
  clockText,
  totalClockUrgent,
  turnClockText,
  turnClockUrgent = false,
  isOpeningClock = false,
  isActiveTurn,
  badges,
}: PlayerStripProps) {
  const { t } = useTranslation();
  const stripEval = useContext(StripEvaluationContext);
  const rawAdv = stripEval?.evaluation?.advantage ?? 0;
  const leadValue =
    stripEval?.role === 'player'
      ? rawAdv >= 0.05
        ? rawAdv
        : 0
      : stripEval?.role === 'opponent'
      ? rawAdv <= -0.05
        ? Math.abs(rawAdv)
        : 0
      : 0;

  const totalClockSec = parseClockSeconds(clockText);
  const turnClockSec = parseClockSeconds(turnClockText);
  const isTotalLow =
    !isOpeningClock &&
    isActiveTurn &&
    (totalClockUrgent ?? (totalClockSec !== null && totalClockSec <= 120));
  const turnUrgentThreshold = isOpeningClock ? 10 : 30;
  const isTurnLow =
    isActiveTurn &&
    (turnClockUrgent || (turnClockSec !== null && turnClockSec <= turnUrgentThreshold));
  const isTimeCritical = isTotalLow || isTurnLow;
  const isFinalCountdown =
    isTimeCritical &&
    ((turnClockSec !== null && turnClockSec <= 10) ||
      (!isOpeningClock && totalClockSec !== null && totalClockSec <= 30));
  const stripUrgentClass = isFinalCountdown
    ? 'animate-strip-urgent-ring-fast'
    : 'animate-strip-urgent-ring';
  const clockUrgentClass = isFinalCountdown
    ? 'animate-clock-urgent-ring-fast'
    : 'animate-clock-urgent-ring';

  return (
    <section
      className={`relative rounded-2xl px-[clamp(9px,2.8vw,14px)] py-[clamp(5px,1.4vw,7px)] flex items-center justify-between gap-[clamp(6px,2vw,10px)] border-2 transition-all duration-150 ${
        isTimeCritical
          ? `border-[#DC2626] bg-gradient-to-r from-[#FFFDF9] via-[#FDF5E3] to-[#F5E5C3]/75 ${stripUrgentClass}`
          : isActiveTurn
          ? 'border-[#C89643] shadow-[0_6px_18px_rgba(110,74,24,0.16)] bg-gradient-to-r from-[#FFFDF9] via-[#FDF5E3] to-[#F5E5C3]/75'
          : 'imperial-card border-line'
      }`}
    >
      <div className="flex items-center gap-[clamp(7px,2.2vw,10px)] min-w-0">
        <ResilientImage
          src={avatarUrl}
          alt={avatarAlt}
          fetchPriority="high"
          className={`w-[clamp(30px,8vw,36px)] h-[clamp(30px,8vw,36px)] rounded-full object-cover shrink-0 border-2 ${
            isActiveTurn ? 'border-[#D5A14B] shadow-sm' : 'border-line'
          }`}
        />
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-title text-[clamp(12.5px,3.4vw,15.5px)] font-semibold leading-snug text-ink truncate">
              {nameLine}
            </span>
            {badges && badges.length > 0 && (
              <span className="inline-flex items-center gap-0.5 shrink-0">
                {badges.slice(0, 3).map((b) => (
                  <span key={b.badgeId} title={b.name} className="inline-flex items-center">
                    <MiniTierMedal tier={b.tier} className="w-3 h-3.5" />
                  </span>
                ))}
              </span>
            )}
            {leadValue >= 0.05 && stripEval && (
              <button
                type="button"
                onClick={stripEval.onInspect}
                title={stripEval.evaluation?.dynamicHighlight || '點擊查看動態子力估值明細'}
                aria-label={`目前子力領先 +${formatLeadNumber(leadValue)} 分，點擊查看動態子力估值明細`}
                className={`shrink-0 inline-flex items-center px-1.5 py-[1px] rounded-md font-mono text-[clamp(11px,2.9vw,13px)] font-bold tabular-nums leading-tight border transition-all cursor-pointer active:scale-95 ${
                  stripEval.role === 'player'
                    ? 'bg-[#EEF8F1] border-[#86C99E]/80 text-[#146C35] hover:bg-[#E1F3E7]'
                    : 'bg-[#FBF1E4] border-[#D4A459]/85 text-[#8A4A12] hover:bg-[#F5E4CC]'
                }`}
              >
                +{formatLeadNumber(leadValue)}
              </button>
            )}
          </div>
          <span className="font-label text-[clamp(10.5px,2.7vw,12.5px)] leading-tight text-ink-2 tabular-nums truncate">
            {subLine}
          </span>
        </div>
      </div>
      <div className="flex flex-col items-end gap-0.5 shrink-0">
        <span
          className={`px-[clamp(9px,2.6vw,13px)] py-1 rounded-full font-label text-[clamp(11.5px,3.1vw,14px)] font-semibold tabular-nums border ${
            isTotalLow
              ? `btn-imperial-walnut border-[#DC2626] ${clockUrgentClass}`
              : isActiveTurn
              ? 'btn-imperial-walnut border-[#E5BF73]/60'
              : 'bg-surface-2 border-transparent text-ink'
          }`}
        >
          {clockText}
        </span>
        {isActiveTurn && turnClockText && (
          <span
            className={`font-label text-[clamp(9.5px,2.5vw,11.5px)] tabular-nums px-2 py-0.5 rounded-full border transition-all ${
              isTurnLow
                ? `bg-surface/95 text-ink font-semibold border-[#DC2626] ${clockUrgentClass}`
                : isOpeningClock
                ? 'border-[#C89643]/55 bg-[#FBF2DC]/85 text-[#6B4310] font-medium'
                : 'border-transparent text-ink-2 pr-1'
            }`}
          >
            {isOpeningClock
              ? t('match.openingClockPrefix', {
                  clock: turnClockText,
                  defaultValue: `開局倒數 ${turnClockText}`,
                })
              : t('match.turnClockPrefix', { clock: turnClockText })}
          </span>
        )}
      </div>
    </section>
  );
}

export interface WalnutActionItem {
  label: string;
  icon: string;
  variant: 'primary' | 'neutral' | 'danger';
  disabled?: boolean;
  onClick: () => void;
}

export interface MatchResultOpponentInfo {
  id?: string;
  name: string;
  rank: string;
  elo?: number;
  avatarUrl: string;
  flag?: string;
  badges?: BotEquippedBadge[];
}

export interface MatchResultPlayerInfo {
  name: string;
  rank: string;
  elo: number;
  avatarUrl: string;
}

interface MatchResultModalProps {
  open: boolean;
  result: 'win' | 'loss' | 'draw';
  title: string;
  subtitle: string;
  eloDelta: number;
  /** Exact settled post-match Elo snapshot (falls back to already-updated player.elo). */
  postMatchElo?: number;
  /** Exact settled symmetric opponent Elo delta (e.g. -30 when player wins +30; defaults to -eloDelta). */
  opponentEloDelta?: number;
  /** Exact settled post-match opponent Elo snapshot (falls back to opponent.elo). */
  opponentPostMatchElo?: number;
  /** Optional 10-game per-chess-type novice protection status for this match. */
  noviceProtection?: NoviceProtectionInfo;
  gameType?: GameType;
  player?: MatchResultPlayerInfo;
  opponent?: MatchResultOpponentInfo;
  friendRequested?: boolean;
  onAddFriend?: () => void;
  onPlayAgain: () => void;
  onReview: () => void;
  onContinueMatch?: () => void;
  onBackToLobby: () => void;
}

export function MatchResultModal({
  open,
  result,
  title,
  subtitle,
  eloDelta,
  postMatchElo,
  opponentEloDelta,
  opponentPostMatchElo,
  noviceProtection,
  gameType,
  player,
  opponent,
  friendRequested = false,
  onAddFriend,
  onPlayAgain,
  onReview,
  onContinueMatch,
  onBackToLobby,
}: MatchResultModalProps) {
  const { t } = useTranslation();
  const { outgoingRematch } = useRematchState();
  const [localRequested, setLocalRequested] = useState(friendRequested);
  const [friendNotice, setFriendNotice] = useState<string | null>(null);

  const activeRematchStatus =
    outgoingRematch &&
    (!opponent?.id || outgoingRematch.opponentId === opponent.id) &&
    (!gameType || outgoingRematch.gameType === gameType)
      ? outgoingRematch.status
      : 'idle';

  const [animProgress, setAnimProgress] = useState(0);

  // player.elo is already updated by recordFinishedMatch before this modal opens; never add eloDelta twice.
  const newElo = Math.max(MIN_ELO_FLOOR, Math.round(postMatchElo ?? player?.elo ?? 600));
  const oldElo = Math.max(MIN_ELO_FLOOR, Math.round(newElo - eloDelta));
  // Zero-sum opponent rating update runs silently in the store; only keep updated rank title if needed
  const rawOppElo = opponentPostMatchElo ?? opponent?.elo;
  const oppNewElo =
    opponent && typeof rawOppElo === 'number' && Number.isFinite(rawOppElo)
      ? Math.max(MIN_ELO_FLOOR, Math.round(rawOppElo))
      : null;
  void opponentEloDelta;

  useEffect(() => {
    setLocalRequested(friendRequested);
    if (!open) setFriendNotice(null);
  }, [friendRequested, open]);

  useEffect(() => {
    if (!open) {
      setAnimProgress(0);
      return;
    }
    if (eloDelta === 0) {
      setAnimProgress(1);
      return;
    }

    setAnimProgress(0);
    let rafId = 0;
    const delayMs = 420;
    const durationMs = 900;

    const timerId = window.setTimeout(() => {
      const startTime = performance.now();
      const tick = (now: number) => {
        const raw = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - raw, 3);
        setAnimProgress(eased);
        if (raw < 1) {
          rafId = window.requestAnimationFrame(tick);
        }
      };
      rafId = window.requestAnimationFrame(tick);
    }, delayMs);

    return () => {
      window.clearTimeout(timerId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [open, newElo, eloDelta]);

  const ladder = gameType ? GAME_RANK_LADDERS[gameType] : null;
  let tierMin = Math.floor(newElo / 100) * 100;
  let tierMax = tierMin + 99;
  if (ladder) {
    const curTier = [...ladder].reverse().find((tier) => newElo >= tier.minElo) ?? ladder[0];
    const nextTier = ladder.find((tier) => tier.minElo > newElo);
    tierMin = curTier.minElo;
    tierMax = nextTier ? nextTier.minElo - 1 : Math.max(curTier.minElo + 99, newElo);
  }
  const tierSpan = Math.max(1, tierMax - tierMin);
  const toTierPct = (score: number) =>
    Math.max(0, Math.min(100, ((score - tierMin) / tierSpan) * 100));
  const oldPct = toTierPct(oldElo);
  const newPct = toTierPct(newElo);
  const targetGoldPct = eloDelta > 0 ? oldPct : newPct;
  const rawDeltaPct =
    eloDelta > 0
      ? Math.max(0, newPct - oldPct)
      : eloDelta < 0
      ? Math.max(0, oldPct - newPct)
      : 0;
  const targetDeltaPct =
    rawDeltaPct > 0
      ? Math.min(100 - targetGoldPct, Math.max(2, rawDeltaPct))
      : 0;

  const animatedGoldPct =
    eloDelta < 0
      ? targetGoldPct + targetDeltaPct * (1 - animProgress)
      : targetGoldPct;
  const animatedDeltaPct = targetDeltaPct * animProgress;
  const displayedElo =
    eloDelta === 0 ? newElo : Math.round(oldElo + (newElo - oldElo) * animProgress);
  const isAnimatingScore = eloDelta !== 0 && animProgress > 0 && animProgress < 1;

  const playerOutcomeLabel =
    result === 'win'
      ? t('match.shortWin')
      : result === 'loss'
      ? t('match.shortLoss')
      : t('match.shortDraw');
  const oppOutcomeLabel =
    result === 'win'
      ? t('match.shortLoss')
      : result === 'loss'
      ? t('match.shortWin')
      : t('match.shortDraw');

  const playerOutcomeColor =
    result === 'win'
      ? 'text-[#16A34A]'
      : result === 'loss'
      ? 'text-[#DC2626]'
      : 'text-[#B45309]';
  const oppOutcomeColor =
    result === 'win'
      ? 'text-[#DC2626]'
      : result === 'loss'
      ? 'text-[#16A34A]'
      : 'text-[#B45309]';

  const signedDelta = eloDelta > 0 ? `+${eloDelta}` : String(eloDelta);
  const resolvedOppRankLabel =
    opponent && oppNewElo !== null
      ? getLocalizedRankTitle(t, resolveRankByElo(oppNewElo).title, oppNewElo)
      : opponent?.rank
      ? getLocalizedRankTitle(t, opponent.rank, opponent.elo)
      : '';

  const handleClickAddFriend = () => {
    if (localRequested) return;
    setLocalRequested(true);
    setFriendNotice(t('matchmaking.friendInviteSent', { defaultValue: '好友邀請已送出' }));
    onAddFriend?.();
  };

  return (
    <AnimatedModal
      open={open}
      backdropClassName="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#140D07]/60 backdrop-blur-xs"
      scrollWrapperClassName="min-h-full flex items-center justify-center p-4 py-8"
      cardClassName="relative w-full max-w-[410px] imperial-card rounded-[28px] px-5 sm:px-6 pt-6 pb-7 shadow-[0_24px_60px_rgba(24,14,6,0.42)] flex flex-col gap-4 max-h-[90dvh] overflow-y-auto overscroll-contain"
      role="dialog"
      ariaLabelledBy="match-result-title"
    >
          {/* Top-right subtle close icon */}
          <button
            type="button"
            onClick={onBackToLobby}
            aria-label={t('common.close', { defaultValue: '關閉' })}
            className="absolute top-4 right-4 w-9 h-9 rounded-full text-ink-2 hover:bg-primary-soft/70 hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>

          {/* Centerpiece Outcome Emblem + Title + Classical Quote */}
          <div className="flex flex-col items-center text-center gap-1.5 pt-1">
            <div className="mb-1 text-gold-deep" aria-hidden="true">
              {result === 'win' ? (
                <svg viewBox="0 0 56 56" className="w-12 h-12">
                  <path
                    d="M16 48 L10 14 L21 22 L28 10 L35 22 L46 14 L40 48 Z"
                    fill="none"
                    stroke="#8A5D19"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                  />
                  <line
                    x1="15"
                    y1="42"
                    x2="41"
                    y2="42"
                    stroke="#8A5D19"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </svg>
              ) : result === 'loss' ? (
                <svg viewBox="0 0 56 56" className="w-12 h-12">
                  <line
                    x1="16"
                    y1="10"
                    x2="25"
                    y2="48"
                    stroke="#8A5D19"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M17 13 C25 10, 31 17, 40 13 L45 31 C36 35, 30 28, 21 31 Z"
                    fill="none"
                    stroke="#8A5D19"
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <span className="material-symbols-outlined text-[46px] text-gold-deep">
                  handshake
                </span>
              )}
            </div>

            <h2
              id="match-result-title"
              className="font-headline text-[24px] font-bold text-ink leading-tight"
            >
              {title}
            </h2>
            <GameLoreCard
              gameType={gameType}
              context={result}
              variant="inline"
              refreshKey={`${open}-${gameType ?? 'any'}-${result}-${postMatchElo ?? ''}-${eloDelta}`}
              className="mt-0.5 px-2"
            />
            {subtitle && (
              <p className="font-body text-[12.5px] text-ink-2/85 leading-snug">
                {subtitle}
              </p>
            )}
          </div>

          {/* VS Player Comparison Row */}
          <div className="grid grid-cols-[1fr_28px_1fr] items-center gap-1 pt-1">
            {/* Player Side */}
            <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
              <span className={`font-title text-[16px] font-bold ${playerOutcomeColor}`}>
                {playerOutcomeLabel}
              </span>
              <ResilientImage
                src={player?.avatarUrl || ''}
                alt={player?.name || t('common.you', { defaultValue: '你' })}
                className="w-16 h-16 rounded-full object-cover border-2 border-[#D4B686] shadow-sm bg-surface-2"
              />
              <span className="font-title text-[15px] font-bold text-ink truncate max-w-full mt-0.5">
                {player?.name || t('common.you', { defaultValue: '棋手' })}
              </span>
              <span className="font-label text-[13px] text-ink-2 truncate max-w-full">
                {player?.rank ? getLocalizedRankTitle(t, player.rank, newElo) : ''}
              </span>
            </div>

            {/* Center VS */}
            <div className="flex items-center justify-center pt-5">
              <span className="font-title text-[15px] font-semibold text-ink-2">
                {t('match.vsShort')}
              </span>
            </div>

            {/* Opponent Side */}
            <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
              <span className={`font-title text-[16px] font-bold ${oppOutcomeColor}`}>
                {oppOutcomeLabel}
              </span>
              {opponent?.avatarUrl ? (
                <ResilientImage
                  src={opponent.avatarUrl}
                  alt={opponent.name}
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#D4B686] shadow-sm bg-surface-2"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-primary text-on-primary font-headline text-[24px] font-bold flex items-center justify-center shadow-sm">
                  {(opponent?.name || 'A').slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="font-title text-[15px] font-bold text-ink truncate max-w-full mt-0.5">
                {opponent?.name || t('common.opponent')}
              </span>
              <span className="font-label text-[13px] text-ink-2 truncate max-w-full">
                {resolvedOppRankLabel}
              </span>
            </div>
          </div>

          {/* Subtle Add-Friend Row when facing an opponent */}
          {opponent && onAddFriend && (
            <div className="flex flex-col items-center gap-1 -mt-2">
              <button
                type="button"
                disabled={localRequested}
                onClick={handleClickAddFriend}
                className={`min-h-[32px] px-3 py-1 rounded-full text-[12px] font-label font-semibold inline-flex items-center gap-1 transition-all ${
                  localRequested
                    ? 'bg-surface-2 text-ink-2 cursor-default'
                    : 'bg-primary-soft border border-line text-primary hover:brightness-95 cursor-pointer'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">
                  {localRequested ? 'check' : 'person_add'}
                </span>
                <span>
                  {localRequested
                    ? t('matchmaking.friendRequested', { defaultValue: '已申請好友' })
                    : `${t('social.addFriend', { defaultValue: '加好友' })} · ${opponent.name}`}
                </span>
              </button>
              {friendNotice && (
                <span role="status" className="font-label text-[11.5px] text-success">
                  {friendNotice}
                </span>
              )}
            </div>
          )}

          {/* ELO Rating Progress Bar */}
          <div className="flex flex-col gap-1.5 pt-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="font-body text-[14px] text-ink-2">
                  {t('common.score')}
                </span>
                <span className="px-3 py-0.5 rounded-lg bg-surface border border-line shadow-2xs font-headline text-[15px] font-bold text-ink tabular-nums">
                  {displayedElo}
                </span>
              </div>
              <span
                className={`font-headline text-[15px] font-bold tabular-nums transition-transform duration-300 ${
                  isAnimatingScore ? 'scale-110' : 'scale-100'
                } ${
                  eloDelta > 0
                    ? 'text-success'
                    : eloDelta < 0
                    ? 'text-danger'
                    : 'text-ink-2'
                }`}
              >
                {signedDelta}
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-surface-2 overflow-hidden border border-line/60 flex items-stretch">
              {animatedGoldPct > 0 && (
                <div
                  className={`h-full bg-gradient-to-r from-[#C89340] via-[#E8C472] to-[#B57E28] ${
                    animatedDeltaPct > 0.05 ? 'rounded-l-full' : 'rounded-full'
                  }`}
                  style={{ width: `${animatedGoldPct}%` }}
                />
              )}
              {animatedDeltaPct > 0.05 && (
                <div
                  className={`h-full ${
                    eloDelta > 0
                      ? 'bg-gradient-to-r from-[#22C55E] to-[#16A34A]'
                      : 'bg-gradient-to-r from-[#EF4444] to-[#DC2626]'
                  } ${
                    animatedGoldPct > 0
                      ? 'rounded-r-full border-l border-white/75'
                      : 'rounded-full'
                  }`}
                  style={{ width: `${animatedDeltaPct}%` }}
                />
              )}
            </div>

            <div className="flex items-center justify-between font-mono text-[12px] text-ink-2 tabular-nums">
              <span>{tierMin}</span>
              <span>{tierMax}</span>
            </div>

            {noviceProtection && (noviceProtection.isPlayerNovice || noviceProtection.isOpponentNovice) && (
              <p className="text-[11.5px] text-[#7D5822] text-center leading-snug pt-0.5">
                {noviceProtection.isPlayerNovice && noviceProtection.isOpponentNovice
                  ? t('match.noviceProtectionBoth', {
                      count: noviceProtection.playerGameNumber ?? 1,
                      limit: NOVICE_PROTECTION_GAMES,
                      cap: NOVICE_PROTECTION_MAX_DELTA,
                      defaultValue:
                        '本棋種新手定級保護（第 {{count}}/{{limit}} 局）：雙方加減分上限 ±{{cap}}',
                    })
                  : noviceProtection.isPlayerNovice
                  ? t('match.noviceProtectionSelf', {
                      count: noviceProtection.playerGameNumber ?? 1,
                      limit: NOVICE_PROTECTION_GAMES,
                      cap: NOVICE_PROTECTION_MAX_DELTA,
                      defaultValue:
                        '本棋種新手定級保護（第 {{count}}/{{limit}} 局）：敗局扣分上限 -{{cap}}，對手加減分上限 ±{{cap}}',
                    })
                  : t('match.noviceProtectionOpponent', {
                      limit: NOVICE_PROTECTION_GAMES,
                      cap: NOVICE_PROTECTION_MAX_DELTA,
                      defaultValue:
                        '對手處於該棋種新手定級期（前 {{limit}} 局）：本局加減分上限 ±{{cap}}',
                    })}
              </p>
            )}
          </div>

          {/* Action Cluster: Two Imperial Gold Buttons + Centered Outlined Review Button */}
          <div className="flex flex-col items-center gap-3 pt-1">
            <div className="grid grid-cols-2 gap-2.5 w-full">
              <button
                type="button"
                onClick={onContinueMatch ?? onBackToLobby}
                className="min-h-[46px] px-3 py-2.5 rounded-xl btn-imperial-walnut font-title text-[15px] font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[19px]">add</span>
                <span>{t('match.continuePlay')}</span>
              </button>
              <button
                type="button"
                data-rematch-trigger="true"
                onClick={onPlayAgain}
                disabled={activeRematchStatus !== 'idle'}
                className={`min-h-[46px] px-3 py-2.5 rounded-xl font-title text-[14px] sm:text-[15px] font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-all whitespace-nowrap ${
                  activeRematchStatus === 'idle'
                    ? 'btn-imperial-gold cursor-pointer'
                    : activeRematchStatus === 'pending'
                    ? 'bg-[#E8D7B4] text-[#6B4A1B] border border-[#C9A35B]/70 cursor-default'
                    : 'bg-[#EDE3D1] text-[#8B6B4F] border border-[#D4C0A1] cursor-not-allowed'
                }`}
              >
                {activeRematchStatus === 'pending' ? (
                  <>
                    <span className="material-symbols-outlined text-[18px] animate-spin">
                      progress_activity
                    </span>
                    <span>{t('rematch.waiting', { defaultValue: '等待對方回應…' })}</span>
                  </>
                ) : activeRematchStatus === 'declined' ? (
                  <>
                    <span className="material-symbols-outlined text-[18px]">block</span>
                    <span>{t('rematch.declinedShort', { defaultValue: '對方已拒絕' })}</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[19px]">replay</span>
                    <span>{t('match.playAgain')}</span>
                  </>
                )}
              </button>
            </div>

            {activeRematchStatus === 'declined' && (
              <p className="text-[12.5px] font-medium text-[#A63A2B] text-center leading-snug">
                {t('rematch.declinedNotice', {
                  name: opponent?.name ?? '',
                  defaultValue: '對方拒絕了再來一局邀請',
                })}
              </p>
            )}

            <button
              type="button"
              onClick={onReview}
              className="min-h-[44px] min-w-[148px] px-6 py-2 rounded-xl border-2 border-[#B98635] bg-surface hover:bg-primary-soft active:scale-[0.98] text-gold-deep font-title text-[15px] font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gradient-to-b from-[#D7A74E] to-[#8A5D19] text-white">
                <span className="material-symbols-outlined material-symbols-filled text-[13px]">
                  star
                </span>
              </span>
              <span>{t('review.title')}</span>
            </button>
          </div>
          <div aria-hidden="true" className="h-2 shrink-0" />
    </AnimatedModal>
  );
}

interface IncomingDrawOfferProps {
  opponentName: string;
  onAccept: () => void;
  onDecline: () => void;
}

export interface MatchNoticeItem {
  id: string;
  text: string;
  tone?: 'info' | 'accent' | 'warning';
  icon?: string;
  onDismiss?: () => void;
  dismissLabel?: string;
}

export interface OpeningCountdownProps {
  active: boolean;
  secondsLeft: number;
  isPlayerTurn: boolean;
  abortedSide: 'player' | 'opponent' | null;
  opponentName?: string;
  onContinueMatch?: () => void;
}

interface MatchLayoutProps {
  title: string;
  profile: UserProfile;
  settings: UserSettings;
  onToggleSound: () => void;
  onBack: () => void;
  opponentStrip: ReactNode;
  board: ReactNode;
  extraTray?: ReactNode;
  playerStrip: ReactNode;
  actions: WalnutActionItem[];
  statusBanner?: string | null;
  extraNotices?: MatchNoticeItem[];
  moveLog?: string[];
  liveEvaluation?: LiveEvaluationResult | null;
  enableQuickChat?: boolean;
  incomingDrawOffer?: IncomingDrawOfferProps | null;
  externalOpponentBubble?: string | null;
  onAbort?: () => void;
  openingCountdown?: OpeningCountdownProps | null;
}

export function MatchLayout({
  title,
  settings,
  onToggleSound,
  onBack,
  opponentStrip,
  board,
  extraTray,
  playerStrip,
  actions,
  statusBanner,
  extraNotices,
  moveLog,
  liveEvaluation = null,
  enableQuickChat = true,
  incomingDrawOffer = null,
  externalOpponentBubble = null,
  onAbort,
  openingCountdown = null,
}: MatchLayoutProps) {
  const { t } = useTranslation();
  const [quickChatOpen, setQuickChatOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [evalModalOpen, setEvalModalOpen] = useState(false);
  const [pendingDangerAction, setPendingDangerAction] = useState<WalnutActionItem | null>(null);
  const [pendingAbortConfirm, setPendingAbortConfirm] = useState(false);
  const [activeInfoNoticeIdx, setActiveInfoNoticeIdx] = useState(0);
  const prevInfoIdsRef = useRef<string[]>([]);
  const lastOpeningWarnSecRef = useRef<number | null>(null);
  const playedOpeningAbortSoundRef = useRef(false);

  useBackHandler(quickChatOpen, () => setQuickChatOpen(false));
  useBackHandler(menuOpen, () => setMenuOpen(false));
  useBackHandler(pendingDangerAction !== null, () => setPendingDangerAction(null));
  const [playerBubble, setPlayerBubble] = useState<string | null>(null);
  const [opponentBubble, setOpponentBubble] = useState<string | null>(null);
  const playerBubbleTimerRef = useRef<number | null>(null);
  const oppReplyTimerRef = useRef<number | null>(null);
  const oppBubbleTimerRef = useRef<number | null>(null);
  const moveLogScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (playerBubbleTimerRef.current) window.clearTimeout(playerBubbleTimerRef.current);
      if (oppReplyTimerRef.current) window.clearTimeout(oppReplyTimerRef.current);
      if (oppBubbleTimerRef.current) window.clearTimeout(oppBubbleTimerRef.current);
    };
  }, []);

  // Auto-scroll move log to latest move whenever a new move is appended
  const moveCount = moveLog?.length ?? 0;
  useEffect(() => {
    const el = moveLogScrollRef.current;
    if (!el || moveCount === 0) return;
    el.scrollTop = el.scrollHeight;
  }, [moveCount]);

  const handleSendQuickChat = (phraseId: string, label: string) => {
    setQuickChatOpen(false);
    setPlayerBubble(label);
    if (playerBubbleTimerRef.current) window.clearTimeout(playerBubbleTimerRef.current);
    playerBubbleTimerRef.current = window.setTimeout(() => setPlayerBubble(null), 3600);

    // 50% probability that the opponent replies contextually after 2 seconds
    const replyText = pickContextualBotQuickReply(phraseId);
    if (replyText) {
      if (oppReplyTimerRef.current) window.clearTimeout(oppReplyTimerRef.current);
      oppReplyTimerRef.current = window.setTimeout(() => {
        setOpponentBubble(replyText);
        if (settings.chatSoundEnabled !== false && settings.soundEnabled) {
          soundEngine.play('chatMessage', {
            enabled: true,
            volume: settings.volume,
            style: settings.soundStyle,
          });
        }
        if (oppBubbleTimerRef.current) window.clearTimeout(oppBubbleTimerRef.current);
        oppBubbleTimerRef.current = window.setTimeout(() => setOpponentBubble(null), 4000);
      }, BOT_QUICK_REPLY_DELAY_MS);
    }
  };

  const renderBubble = (text: string | null, isOpponent: boolean) => (
    <AnimatePresence>
      {text && (
        <motion.div
          key={text}
          initial={{ opacity: 0, y: 6, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.2, ease: OVERLAY_EASE } }}
          exit={{ opacity: 0, y: -4, scale: 0.95, transition: { duration: 0.16, ease: OVERLAY_EASE } }}
          role="status"
          aria-live="polite"
          className={`pointer-events-none absolute z-30 -top-3 right-3 px-3 py-1 rounded-full text-[12px] font-label font-semibold shadow-lg border whitespace-nowrap ${
            isOpponent
              ? 'bg-[#24170D] text-[#FCE2A6] border-[#D5A14B]/80'
              : 'bg-[#FFFDF7] text-[#3B240A] border-[#C89B4C]'
          }`}
        >
          {text}
        </motion.div>
      )}
    </AnimatePresence>
  );

  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (ev: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(ev.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const tcPreset = getTimeControlPreset(settings.timeControl);
  const timeControlText = `${t(tcPreset.labelKey, { defaultValue: tcPreset.defaultLabel })} · ${t(
    tcPreset.subKey,
    { defaultValue: tcPreset.defaultSub }
  )}`;

  const openingAbortedSide = openingCountdown?.abortedSide ?? null;
  const openingWarningVisible = Boolean(
    openingCountdown &&
      openingCountdown.active &&
      !openingAbortedSide &&
      openingCountdown.secondsLeft > 0 &&
      openingCountdown.secondsLeft <= 10
  );

  // Voluntary abort is allowed when neither side has moved yet OR only one side has played 1 ply,
  // and the match is still in progress (no Elo deduction, no opponent approval required).
  const isMatchEnded =
    Boolean(openingAbortedSide) || (actions.length > 0 && actions.every((a) => Boolean(a.disabled)));
  const canAbort = (moveLog?.length ?? 0) <= 1 && !isMatchEnded;
  const nonDangerActions = actions.filter((a) => a.variant !== 'danger');
  const dangerActions = actions.filter((a) => a.variant === 'danger');
  const abortHandler = onAbort ?? onBack;

  // Audio alert at 50s elapsed (10s remaining) and final 3-second countdown during opening phase
  useEffect(() => {
    if (!openingWarningVisible || !openingCountdown) {
      lastOpeningWarnSecRef.current = null;
      return;
    }
    const sec = openingCountdown.secondsLeft;
    if (lastOpeningWarnSecRef.current === sec) return;
    lastOpeningWarnSecRef.current = sec;

    if (!settings.soundEnabled) return;
    if (sec === 10) {
      soundEngine.play('check', {
        enabled: true,
        volume: settings.volume,
        style: settings.soundStyle,
        boardTheme: settings.boardTheme,
      });
    } else if (sec <= 3 && sec >= 1) {
      soundEngine.play('click', {
        enabled: true,
        volume: settings.volume,
        style: settings.soundStyle,
        boardTheme: settings.boardTheme,
      });
    }
  }, [
    openingWarningVisible,
    openingCountdown,
    settings.soundEnabled,
    settings.volume,
    settings.soundStyle,
    settings.boardTheme,
  ]);

  // Play subtle match-end chime and clear overlays once opening auto-abort fires
  useEffect(() => {
    if (!openingAbortedSide) {
      playedOpeningAbortSoundRef.current = false;
      return;
    }
    setMenuOpen(false);
    setQuickChatOpen(false);
    setPendingDangerAction(null);
    setPendingAbortConfirm(false);
    if (!playedOpeningAbortSoundRef.current) {
      playedOpeningAbortSoundRef.current = true;
      soundEngine.play('draw', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        boardTheme: settings.boardTheme,
      });
    }
  }, [
    openingAbortedSide,
    settings.soundEnabled,
    settings.volume,
    settings.soundStyle,
    settings.boardTheme,
  ]);

  // Merge opening 50s warning, structured extraNotices (e.g. Go territory estimate, disconnect warning), and statusBanner
  const infoNotices: MatchNoticeItem[] = [];
  if (openingWarningVisible && openingCountdown) {
    infoNotices.push({
      id: 'opening-timeout-warning',
      tone: 'warning',
      icon: 'timer',
      text: openingCountdown.isPlayerTurn
        ? t('match.openingWarnPlayer', {
            seconds: openingCountdown.secondsLeft,
            defaultValue: `開局第一步僅剩 ${openingCountdown.secondsLeft} 秒！未落子將自動判定棄局（不計積分）`,
          })
        : t('match.openingWarnOpponent', {
            name: openingCountdown.opponentName || t('common.opponent', { defaultValue: '對手' }),
            seconds: openingCountdown.secondsLeft,
            defaultValue: `對手開局第一步僅剩 ${openingCountdown.secondsLeft} 秒，超時將自動判定棄局`,
          }),
    });
  }
  if (extraNotices && extraNotices.length > 0) {
    for (const item of extraNotices) {
      if (item && item.text.trim().length > 0) {
        infoNotices.push(item);
      }
    }
  }
  const trimmedStatus = statusBanner?.trim() ?? '';
  if (trimmedStatus && !infoNotices.some((n) => n.text.trim() === trimmedStatus)) {
    infoNotices.push({
      id: 'status-banner',
      text: trimmedStatus,
      tone: 'accent',
    });
  }

  const infoIdsKey = infoNotices.map((n) => n.id).join('|');
  useEffect(() => {
    const currentIds = infoIdsKey ? infoIdsKey.split('|') : [];
    const prevIds = prevInfoIdsRef.current;
    prevInfoIdsRef.current = currentIds;

    if (currentIds.length === 0) {
      setActiveInfoNoticeIdx(0);
      return;
    }

    // If a brand-new notice appeared (e.g. player just clicked 點目), auto-focus it
    const newlyAddedIndex = currentIds.findIndex((id) => !prevIds.includes(id));
    if (newlyAddedIndex >= 0) {
      setActiveInfoNoticeIdx(newlyAddedIndex);
    } else {
      setActiveInfoNoticeIdx((prev) => Math.min(prev, currentIds.length - 1));
    }
  }, [infoIdsKey]);

  const safeActiveInfoIdx =
    infoNotices.length > 0 ? Math.min(activeInfoNoticeIdx, infoNotices.length - 1) : 0;
  const focusedInfoNotice = infoNotices[safeActiveInfoIdx] ?? null;

  const cycleInfoNotice = () => {
    if (infoNotices.length <= 1) return;
    setActiveInfoNoticeIdx((prev) => (prev + 1) % infoNotices.length);
  };

  // Play ceremonial matchStart chime when entering a match, starting a rematch, or resetting the board
  const startSoundMountedRef = useRef(false);
  const prevMatchEndedRef = useRef(isMatchEnded);
  const prevMoveCountRef = useRef(moveCount);
  useEffect(() => {
    const justMounted = !startSoundMountedRef.current;
    const restartedFromEnd = prevMatchEndedRef.current && !isMatchEnded;
    const resetMoves = prevMoveCountRef.current > 0 && moveCount === 0 && !isMatchEnded;

    prevMatchEndedRef.current = isMatchEnded;
    prevMoveCountRef.current = moveCount;

    if (justMounted) {
      startSoundMountedRef.current = true;
      if (!isMatchEnded) {
        soundEngine.play('matchStart', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          boardTheme: settings.boardTheme,
        });
      }
      return;
    }

    if (restartedFromEnd || resetMoves) {
      soundEngine.play('matchStart', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        boardTheme: settings.boardTheme,
      });
    }
  }, [
    isMatchEnded,
    moveCount,
    settings.boardTheme,
    settings.soundEnabled,
    settings.soundStyle,
    settings.volume,
  ]);

  // Auto-dismiss pending resign/abort confirmation if the match ends or abort locks, or on Escape
  useEffect(() => {
    if (isMatchEnded && pendingDangerAction) {
      setPendingDangerAction(null);
    }
  }, [isMatchEnded, pendingDangerAction]);

  useEffect(() => {
    if ((!canAbort || isMatchEnded) && pendingAbortConfirm) {
      setPendingAbortConfirm(false);
    }
  }, [canAbort, isMatchEnded, pendingAbortConfirm]);

  useEffect(() => {
    if (!pendingDangerAction && !pendingAbortConfirm) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setPendingDangerAction(null);
        setPendingAbortConfirm(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [pendingDangerAction, pendingAbortConfirm]);

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <MatchHeader
        title={title}
        timeControlText={timeControlText}
        soundEnabled={settings.soundEnabled}
        onToggleSound={onToggleSound}
        onBack={onBack}
        showQuickChat={enableQuickChat}
        quickChatOpen={quickChatOpen}
        onToggleQuickChat={() => {
          setMenuOpen(false);
          setQuickChatOpen((v) => !v);
        }}
        onCloseQuickChat={() => setQuickChatOpen(false)}
        onSendQuickChat={handleSendQuickChat}
      />

      <main className="flex-1 w-full max-w-lg md:max-w-6xl mx-auto px-2 sm:px-4 md:px-5 pt-1.5 pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+1rem))] sm:pt-2 sm:pb-6 md:pt-2.5 md:pb-8 flex flex-col justify-center md:grid md:grid-cols-12 md:items-center gap-1.5 sm:gap-2 md:gap-4 lg:gap-6">
        {/* Mobile Opponent Strip */}
        <div className="md:hidden relative">
          <StripEvaluationContext.Provider
            value={{
              role: 'opponent',
              evaluation: liveEvaluation,
              onInspect: () => setEvalModalOpen(true),
            }}
          >
            {opponentStrip}
          </StripEvaluationContext.Provider>
          {renderBubble(externalOpponentBubble ?? opponentBubble, true)}
        </div>

        {/* Dominant Board Column */}
        <div className="md:col-span-7 lg:col-span-8 flex flex-col items-center gap-1.5 sm:gap-2">
          {board}

          {/* Unified Compact Bottom Bar: Fluid Multi-Notice Announcement Area + Prominent Three-Dot Match Menu */}
          <div className="w-full flex items-center gap-[clamp(6px,1.8vw,10px)]">
            <AnimatePresence mode="wait" initial={false}>
              {incomingDrawOffer ? (
                <motion.div
                  key="incoming-draw-offer"
                  initial={{ opacity: 0, y: 6, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.2, ease: OVERLAY_EASE } }}
                  exit={{ opacity: 0, y: -4, scale: 0.985, transition: { duration: 0.14, ease: OVERLAY_EASE } }}
                  role="alertdialog"
                  aria-label={t('match.drawOfferAria')}
                  className="flex-1 min-w-0 rounded-xl border-2 border-[#C89643] bg-gradient-to-r from-[#FFFDF7] via-[#FBF1DA] to-[#F5E3BD] shadow-md overflow-hidden"
                >
                  {/* Primary Interactive Row: Incoming Draw Offer */}
                  <div className="min-h-[clamp(40px,10.5vw,46px)] px-[clamp(8px,2.8vw,14px)] py-[clamp(6px,1.6vw,8px)] flex flex-wrap items-center justify-between gap-x-[clamp(6px,2vw,10px)] gap-y-1.5">
                    <span className="font-title text-[clamp(11.5px,3.2vw,14px)] font-semibold leading-[1.35] text-[#3D2408] min-w-0 flex-1 break-words">
                      {t('match.drawOfferText', { name: incomingDrawOffer.opponentName })}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={incomingDrawOffer.onAccept}
                        className="min-h-[34px] px-[clamp(8px,2.4vw,12px)] py-1 rounded-lg btn-imperial-gold font-label text-[clamp(11px,2.9vw,13px)] leading-tight font-bold cursor-pointer whitespace-nowrap"
                      >
                        {t('match.acceptDraw')}
                      </button>
                      <button
                        type="button"
                        onClick={incomingDrawOffer.onDecline}
                        className="min-h-[34px] px-[clamp(8px,2.4vw,12px)] py-1 rounded-lg bg-surface border border-line text-ink font-label text-[clamp(11px,2.9vw,13px)] leading-tight hover:bg-surface-2 cursor-pointer whitespace-nowrap"
                      >
                        {t('match.declineDraw')}
                      </button>
                    </div>
                  </div>

                  {/* Coexisting Secondary Announcement Row (e.g., Go territory score / Check / Disconnect) */}
                  <AnimatePresence initial={false}>
                    {focusedInfoNotice && (
                      <motion.div
                        key={focusedInfoNotice.id}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0, transition: { duration: 0.18, ease: OVERLAY_EASE } }}
                        exit={{ opacity: 0, y: -4, transition: { duration: 0.14, ease: OVERLAY_EASE } }}
                        role="status"
                        aria-live="polite"
                        className={`border-t border-[#C89643]/40 px-[clamp(8px,2.8vw,14px)] py-[clamp(5px,1.5vw,8px)] flex items-center justify-between gap-[clamp(6px,1.8vw,10px)] ${
                          focusedInfoNotice.tone === 'warning'
                            ? 'bg-[#FCECE7]/90 text-[#7A2016]'
                            : 'bg-[#FFF9EB]/85 text-[#4A2E0A]'
                        }`}
                      >
                        <div className="flex items-center gap-[clamp(5px,1.6vw,8px)] min-w-0 flex-1">
                          {focusedInfoNotice.icon && (
                            <span
                              className="material-symbols-outlined text-[clamp(14px,3.8vw,17px)] shrink-0 opacity-80"
                              aria-hidden="true"
                            >
                              {focusedInfoNotice.icon}
                            </span>
                          )}
                          <span className="font-label text-[clamp(11px,3.05vw,13.5px)] font-medium tabular-nums leading-[1.35] line-clamp-2 break-words">
                            {focusedInfoNotice.text}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {infoNotices.length > 1 && (
                            <button
                              type="button"
                              onClick={cycleInfoNotice}
                              aria-label={t('match.switchNotice', { defaultValue: '切換下一則公告' })}
                              className="h-6 px-[clamp(5px,1.6vw,8px)] rounded-md border border-[#C89643]/55 bg-surface/90 hover:bg-surface text-[#6B4310] font-mono text-[clamp(10px,2.6vw,11.5px)] font-semibold tabular-nums inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors"
                            >
                              <span>
                                {safeActiveInfoIdx + 1}/{infoNotices.length}
                              </span>
                              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                                swap_horiz
                              </span>
                            </button>
                          )}
                          {focusedInfoNotice.onDismiss && (
                            <button
                              type="button"
                              onClick={focusedInfoNotice.onDismiss}
                              aria-label={focusedInfoNotice.dismissLabel ?? t('common.close', { defaultValue: '關閉' })}
                              className="w-6 h-6 rounded-md hover:bg-[#E7D0A0]/70 text-[#6B4310] inline-flex items-center justify-center cursor-pointer transition-colors"
                            >
                              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                                close
                              </span>
                            </button>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ) : infoNotices.length >= 2 ? (
                <motion.div
                  key="match-multi-status-bar"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.18, ease: OVERLAY_EASE } }}
                  exit={{ opacity: 0, y: -3, transition: { duration: 0.13, ease: OVERLAY_EASE } }}
                  role="status"
                  aria-live="polite"
                  className="flex-1 min-w-0 rounded-xl border border-[#D4A857]/85 bg-[#FBF2DC] text-[#4A2E0A] shadow-xs overflow-hidden"
                >
                  {(() => {
                    const firstNotice = infoNotices[0];
                    const remaining = infoNotices.slice(1);
                    const secondOffset =
                      remaining.length > 1 ? safeActiveInfoIdx % remaining.length : 0;
                    const secondNotice = remaining[secondOffset];
                    const visibleRows = [firstNotice, secondNotice];
                    return visibleRows.map((notice, idx) => (
                      <div
                        key={notice.id}
                        className={`px-[clamp(8px,2.8vw,14px)] py-[clamp(5px,1.5vw,8px)] flex items-center justify-between gap-[clamp(6px,1.8vw,10px)] ${
                          idx > 0 ? 'border-t border-[#D4A857]/40 bg-[#FFF9EB]/75' : ''
                        } ${notice.tone === 'warning' ? 'text-[#7A2016]' : 'text-[#4A2E0A]'}`}
                      >
                        <div className="flex items-center gap-[clamp(5px,1.6vw,8px)] min-w-0 flex-1">
                          {notice.icon && (
                            <span
                              className="material-symbols-outlined text-[clamp(14px,3.8vw,17px)] shrink-0 opacity-80"
                              aria-hidden="true"
                            >
                              {notice.icon}
                            </span>
                          )}
                          <span className="font-label text-[clamp(11px,3.05vw,13.5px)] font-medium tabular-nums leading-[1.35] line-clamp-2 break-words">
                            {notice.text}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {idx === 1 && remaining.length > 1 && (
                            <button
                              type="button"
                              onClick={cycleInfoNotice}
                              aria-label={t('match.switchNotice', { defaultValue: '切換下一則公告' })}
                              className="h-6 px-[clamp(5px,1.6vw,8px)] rounded-md border border-[#C89643]/55 bg-surface/90 hover:bg-surface text-[#6B4310] font-mono text-[clamp(10px,2.6vw,11.5px)] font-semibold tabular-nums inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors"
                            >
                              <span>
                                {secondOffset + 2}/{infoNotices.length}
                              </span>
                              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                                swap_horiz
                              </span>
                            </button>
                          )}
                          {notice.onDismiss && (
                            <button
                              type="button"
                              onClick={notice.onDismiss}
                              aria-label={notice.dismissLabel ?? t('common.close', { defaultValue: '關閉' })}
                              className="w-6 h-6 rounded-md hover:bg-[#E7D0A0]/70 text-[#6B4310] inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                            >
                              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                                close
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    ));
                  })()}
                </motion.div>
              ) : (
                <motion.div
                  key="match-status-bar"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.16, ease: OVERLAY_EASE } }}
                  exit={{ opacity: 0, transition: { duration: 0.12, ease: OVERLAY_EASE } }}
                  role="status"
                  aria-live="polite"
                  className={`flex-1 min-w-0 min-h-[clamp(40px,10.5vw,46px)] px-[clamp(8px,2.8vw,14px)] py-[clamp(5px,1.5vw,8px)] rounded-xl border flex items-center justify-center gap-[clamp(6px,1.8vw,10px)] font-label text-[clamp(11.5px,3.2vw,14px)] font-medium text-center transition-colors duration-150 ${
                    focusedInfoNotice
                      ? focusedInfoNotice.tone === 'warning'
                        ? 'bg-[#FCECE7] border-[#D98878]/80 text-[#7A2016]'
                        : 'bg-[#FBF2DC] border-[#D4A857]/75 text-[#4A2E0A]'
                      : 'bg-surface/80 border-line/70 text-ink-2/85'
                  }`}
                >
                  <div className="flex items-center justify-center gap-[clamp(5px,1.6vw,8px)] min-w-0 flex-1">
                    {focusedInfoNotice?.icon && (
                      <span
                        className="material-symbols-outlined text-[clamp(14px,3.8vw,17px)] shrink-0 opacity-80"
                        aria-hidden="true"
                      >
                        {focusedInfoNotice.icon}
                      </span>
                    )}
                    <span className="line-clamp-2 leading-[1.35] [text-wrap:balance] break-words tabular-nums">
                      {focusedInfoNotice ? focusedInfoNotice.text : t('match.defaultStatus')}
                    </span>
                  </div>
                  {focusedInfoNotice?.onDismiss && (
                    <button
                      type="button"
                      onClick={focusedInfoNotice.onDismiss}
                      aria-label={focusedInfoNotice.dismissLabel ?? t('common.close', { defaultValue: '關閉' })}
                      className="w-6 h-6 rounded-md hover:bg-[#E7D0A0]/70 text-[#6B4310] inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Prominent High-Contrast Three-Dot Match Menu (⋮) directly below the board */}
            {actions.length > 0 && (
              <div ref={menuContainerRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setQuickChatOpen(false);
                    setMenuOpen((v) => !v);
                  }}
                  aria-label={t('match.menu')}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className={`h-[clamp(40px,10.5vw,46px)] px-[clamp(9px,2.8vw,14px)] rounded-xl border font-label text-[clamp(11.5px,3.1vw,14px)] font-bold inline-flex items-center gap-[clamp(2px,0.8vw,4px)] shadow-md active:scale-95 transition-all cursor-pointer whitespace-nowrap ${
                    menuOpen
                      ? 'bg-[#1D1209] border-[#F0C870] text-[#FFF4D6] ring-2 ring-[#E0B25A]/45'
                      : 'btn-imperial-walnut border-[#E2B969]/80 hover:brightness-110'
                  }`}
                >
                  <span className="material-symbols-outlined text-[clamp(17px,4.6vw,20px)]" aria-hidden="true">
                    more_vert
                  </span>
                  <span>{t('match.menuShort')}</span>
                </button>

                <AnimatedPopover
                  open={menuOpen}
                  direction="up"
                  role="menu"
                  ariaLabel={t('match.menuAria')}
                  className="absolute right-0 bottom-[calc(100%+8px)] z-40 w-56 imperial-card rounded-2xl p-1.5 shadow-2xl border-2 border-[#C89B4C]/85 flex flex-col gap-0.5"
                >
                    {/* Abort Match (allowed when 0 or 1 move has been played, requires double-confirmation to prevent misclick) */}
                    <button
                      type="button"
                      role="menuitem"
                      disabled={!canAbort}
                      onClick={() => {
                        setMenuOpen(false);
                        setPendingAbortConfirm(true);
                      }}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-left hover:bg-primary-soft/75 disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      <span className="w-7 h-7 rounded-full bg-[#F5E7CC] border border-[#C89B4C]/60 text-[#7A511A] inline-flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          exit_to_app
                        </span>
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-label-lg text-ink leading-tight">
                          {t('match.abort')}
                        </span>
                        <span className="font-label text-[11px] text-ink-2 leading-tight truncate">
                          {canAbort ? t('match.abortHintAvailable') : t('match.abortHintLocked')}
                        </span>
                      </div>
                    </button>

                    {nonDangerActions.map((action) => (
                      <button
                        key={action.label}
                        type="button"
                        role="menuitem"
                        disabled={action.disabled}
                        onClick={() => {
                          setMenuOpen(false);
                          action.onClick();
                        }}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-left hover:bg-primary-soft/75 disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
                      >
                        <span
                          className={`w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 ${
                            action.variant === 'primary'
                              ? 'bg-gradient-to-b from-[#8A6332] to-[#5B3E1C] text-[#FFF8E8]'
                              : 'bg-surface-2 border border-line text-ink'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            {action.icon}
                          </span>
                        </span>
                        <span className="font-title text-label-lg text-ink truncate">
                          {action.label}
                        </span>
                      </button>
                    ))}

                    {dangerActions.length > 0 && (
                      <>
                        <div className="my-1 h-px bg-line/80 mx-2" />
                        {dangerActions.map((action) => (
                          <button
                            key={action.label}
                            type="button"
                            role="menuitem"
                            disabled={action.disabled}
                            onClick={() => {
                              setMenuOpen(false);
                              setPendingDangerAction(action);
                            }}
                            className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-left hover:bg-[#FCECEB] disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
                          >
                            <span className="w-7 h-7 rounded-full bg-gradient-to-b from-[#B9403A] to-[#8A2621] text-white inline-flex items-center justify-center shrink-0">
                              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                {action.icon}
                              </span>
                            </span>
                            <span className="font-title text-label-lg text-danger truncate">
                              {action.label}
                            </span>
                          </button>
                        ))}
                      </>
                    )}
                </AnimatedPopover>
              </div>
            )}
          </div>
        </div>

        {/* HUD & Move Log Side Column (starts at md: 768px so the board fills viewport height!) */}
        <div className="md:col-span-5 lg:col-span-4 flex flex-col gap-1.5 sm:gap-2.5 md:gap-3">
          <div className="hidden md:block relative">
            <StripEvaluationContext.Provider
              value={{
                role: 'opponent',
                evaluation: liveEvaluation,
                onInspect: () => setEvalModalOpen(true),
              }}
            >
              {opponentStrip}
            </StripEvaluationContext.Provider>
            {renderBubble(externalOpponentBubble ?? opponentBubble, true)}
          </div>
          {extraTray}
          <div className="relative">
            <StripEvaluationContext.Provider
              value={{
                role: 'player',
                evaluation: liveEvaluation,
                onInspect: () => setEvalModalOpen(true),
              }}
            >
              {playerStrip}
            </StripEvaluationContext.Provider>
            {renderBubble(playerBubble, false)}
          </div>
          {moveLog && (
            <section
              aria-label={t('match.moveLogTitle')}
              className="hidden md:flex flex-col gap-2 imperial-card rounded-2xl p-3.5 h-[190px] lg:h-[230px]"
            >
              <div className="flex items-center justify-between shrink-0">
                <h2 className="font-title text-title-md text-ink">{t('match.moveLogTitle')}</h2>
                <span className="font-label text-label-md text-ink-2 tabular-nums">
                  {t('common.movesCount', { count: moveLog.length })}
                </span>
              </div>
              {moveLog.length === 0 ? (
                <div className="flex-1 flex items-center justify-center font-body text-body-md text-ink-2/70">
                  {t('match.emptyMoveLog')}
                </div>
              ) : (
                <div
                  ref={moveLogScrollRef}
                  className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1"
                >
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pb-6 text-body-md text-ink-2 tabular-nums">
                    {moveLog.map((m, i) => {
                      const num = i + 1;
                      return (
                        <div
                          key={`${num}-${m}`}
                          className="flex items-center min-w-0 leading-6 min-h-[24px]"
                        >
                          <span className="text-ink-2 mr-1.5 shrink-0">{num}.</span>
                          <span className="text-ink font-medium truncate">{m}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </main>

      {/* Anti-Misclick Resign Double-Confirmation Modal */}
      <AnimatePresence>
        {pendingDangerAction && (
          <motion.div
            key="resign-confirm-backdrop"
            initial={BACKDROP_MOTION.initial}
            animate={BACKDROP_MOTION.animate}
            exit={BACKDROP_MOTION.exit}
            className="fixed inset-0 z-50 bg-[#1B1108]/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="resign-confirm-title"
            aria-describedby="resign-confirm-desc"
            onClick={() => setPendingDangerAction(null)}
          >
            <motion.div
              initial={CENTER_CARD_MOTION.initial}
              animate={CENTER_CARD_MOTION.animate}
              exit={CENTER_CARD_MOTION.exit}
              className="w-full max-w-[360px] my-auto imperial-card rounded-3xl border-2 border-[#C89B4C] p-6 pb-7 shadow-2xl text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FCECEB] border border-[#DF9C98] text-danger flex items-center justify-center mb-3.5">
                <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                  flag
                </span>
              </div>
              <h3
                id="resign-confirm-title"
                className="font-serif text-[20px] font-bold text-ink"
              >
                {t('match.resignConfirmTitle')}
              </h3>
              <p
                id="resign-confirm-desc"
                className="mt-2 font-body text-[14px] text-ink-2 leading-relaxed"
              >
                {t('match.resignConfirmBody')}
              </p>
              <div className="mt-6 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPendingDangerAction(null)}
                  className="min-h-[44px] px-4 rounded-xl bg-surface border border-line text-ink font-title text-[14.5px] font-bold hover:bg-surface-2 active:scale-[0.98] transition-all cursor-pointer"
                >
                  {t('match.resignCancel')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const action = pendingDangerAction;
                    setPendingDangerAction(null);
                    action.onClick();
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-gradient-to-b from-[#C6423C] to-[#942925] text-white font-title text-[14.5px] font-bold hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer shadow-md"
                >
                  {t('match.resignConfirmBtn')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Anti-Misclick Abort Match Double-Confirmation Modal */}
      <AnimatedModal
        open={pendingAbortConfirm}
        onBackdropClick={() => setPendingAbortConfirm(false)}
        backdropClassName="fixed inset-0 z-50 bg-[#1B1108]/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        cardClassName="w-full max-w-[360px] my-auto imperial-card rounded-3xl border-2 border-[#C89B4C] p-6 pb-7 shadow-2xl text-center"
        role="alertdialog"
        ariaLabelledBy="abort-confirm-title"
        ariaDescribedBy="abort-confirm-desc"
      >
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FBF2DC] border border-[#D4A857] text-[#8A5D19] flex items-center justify-center mb-3.5">
          <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
            exit_to_app
          </span>
        </div>
        <h3
          id="abort-confirm-title"
          className="font-serif text-[20px] font-bold text-ink"
        >
          {t('match.abortConfirmTitle', { defaultValue: '確定要棄局嗎？' })}
        </h3>
        <p
          id="abort-confirm-desc"
          className="mt-2 font-body text-[14px] text-ink-2 leading-relaxed"
        >
          {t('match.abortConfirmBody', {
            defaultValue: '棄局後將結束本局並返回大廳，不計勝負與積分，確定要離開嗎？',
          })}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setPendingAbortConfirm(false)}
            className="min-h-[44px] px-4 rounded-xl bg-surface border border-line text-ink font-title text-[14.5px] font-bold hover:bg-surface-2 active:scale-[0.98] transition-all cursor-pointer"
          >
            {t('match.abortCancel', { defaultValue: '繼續對局' })}
          </button>
          <button
            type="button"
            onClick={() => {
              setPendingAbortConfirm(false);
              abortHandler();
            }}
            className="min-h-[44px] px-4 rounded-xl btn-imperial-walnut font-title text-[14.5px] font-bold hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer shadow-md"
          >
            {t('match.abortConfirmBtn', { defaultValue: '確定棄局' })}
          </button>
        </div>
      </AnimatedModal>

      {/* Opening First-Move Timeout Auto-Abort Modal (0 Elo Penalty) */}
      <AnimatedModal
        open={Boolean(openingAbortedSide)}
        backdropClassName="fixed inset-0 z-50 bg-[#1B1108]/65 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        cardClassName="w-full max-w-[380px] my-auto imperial-card rounded-3xl border-2 border-[#C89B4C] p-6 pb-7 shadow-2xl text-center"
        role="alertdialog"
        ariaLabelledBy="opening-abort-title"
        ariaDescribedBy="opening-abort-desc"
      >
        <div className="w-13 h-13 mx-auto rounded-2xl bg-[#FCECE7] border border-[#D98878] text-[#9A2B1D] flex items-center justify-center mb-3.5 shadow-xs">
          <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
            timer_off
          </span>
        </div>
        <h3
          id="opening-abort-title"
          className="font-serif text-[20px] font-bold text-ink"
        >
          {t('match.openingAbortTitle', { defaultValue: '開局超時・自動判定棄局' })}
        </h3>
        <p
          id="opening-abort-desc"
          className="mt-2 font-body text-[14px] text-ink-2 leading-relaxed"
        >
          {openingAbortedSide === 'player'
            ? t('match.openingAbortBodyPlayer', {
                defaultValue: '您於開局後 1 分鐘內尚未走出第一步，系統已自動判定本局棄局。',
              })
            : t('match.openingAbortBodyOpponent', {
                name:
                  openingCountdown?.opponentName ||
                  t('common.opponent', { defaultValue: '對手' }),
                defaultValue: '對手於開局後 1 分鐘內尚未走出第一步，系統已自動判定本局棄局。',
              })}
        </p>
        <div className="mt-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FBF2DC] border border-[#D4A857]/75 text-[#6B4310] font-label text-[12px] font-semibold">
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            verified_user
          </span>
          <span>
            {t('match.openingAbortNoPenaltyBadge', { defaultValue: '不計勝負・積分無變動' })}
          </span>
        </div>
        <div
          className={`mt-6 ${
            openingCountdown?.onContinueMatch ? 'grid grid-cols-2 gap-2.5' : 'flex justify-center'
          }`}
        >
          <button
            type="button"
            onClick={() => abortHandler()}
            className="min-h-[44px] w-full px-4 rounded-xl bg-surface border border-line text-ink font-title text-[14.5px] font-bold hover:bg-surface-2 active:scale-[0.98] transition-all cursor-pointer"
          >
            {t('match.openingAbortReturnBtn', { defaultValue: '返回專館' })}
          </button>
          {openingCountdown?.onContinueMatch && (
            <button
              type="button"
              onClick={() => openingCountdown.onContinueMatch?.()}
              className="min-h-[44px] w-full px-4 rounded-xl btn-imperial-gold font-title text-[14.5px] font-bold hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer shadow-md"
            >
              {t('match.openingAbortRematchBtn', { defaultValue: '再配一局' })}
            </button>
          )}
        </div>
      </AnimatedModal>

      <EvaluationBreakdownModal
        open={evalModalOpen}
        evaluation={liveEvaluation}
        onClose={() => setEvalModalOpen(false)}
      />
    </div>
  );
}
