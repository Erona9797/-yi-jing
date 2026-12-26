import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActiveMatchResumeCard,
  type ActiveMatchResumeInfo,
} from '../components/ActiveMatchResumeCard';
import { MEDAL_TIER_STYLES } from '../components/BadgeCard';
import { MatchVsTitle } from '../components/MatchVsTitle';
import { MedalArt } from '../components/MedalArt';
import { HeaderActionIcon } from '../components/NavTabIcon';
import { ResilientImage } from '../components/ResilientImage';
import { MistyMountainBackdrop } from '../components/ReviewBoardCanvas';
import { GAME_META, GAME_RANK_LADDERS } from '../data/initialData';
import { TIME_CONTROL_PRESETS, getTimeControlPreset } from '../data/timeControls';
import {
  formatLocalizedRank,
  getLocalizedBadge,
  getLocalizedRankCrest,
  getLocalizedRankTitle,
  getRankGroupIdFromName,
} from '../i18n/gameTerms';
import type { GameProfileStats, GameType, MatchRecord, RankBadge, TimeControlId } from '../types';
import { BADGE_TIER_ORDER, filterBadgesForGame } from '../utils/badgeSystem';
import {
  CULTIVATION_CEILING_ELO,
  formatSignedElo,
  isCultivationAccessible,
  resolveCultivationUnlocked,
} from '../utils/eloRanking';
import { formatMatchTimestamp } from '../utils/timeFormat';

/** Smooth percentile estimate derived from ELO on a standard logistic rating curve (850 center, 260 spread). */
function computeEloPercentile(elo: number): string {
  const z = (elo - 850) / 260;
  const pct = 100 / (1 + Math.exp(-z * 1.45));
  const clamped = Math.max(5.2, Math.min(99.8, pct));
  return clamped.toFixed(2);
}

/**
 * Ornate gilded brass & cloisonné imperial pocket stopwatch icon for time-control selector.
 */
function ImperialStopwatchIcon({ className = 'w-12 h-12' }: { className?: string }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <svg viewBox="0 0 56 56" className={`shrink-0 select-none ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-gold`} x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor="#FFF2C2" />
          <stop offset="28%" stopColor="#E4B453" />
          <stop offset="60%" stopColor="#B88026" />
          <stop offset="85%" stopColor="#E9C26A" />
          <stop offset="100%" stopColor="#7C5111" />
        </linearGradient>
        <radialGradient id={`${uid}-dial`} cx="40%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="68%" stopColor="#F6E8CC" />
          <stop offset="100%" stopColor="#E1C695" />
        </radialGradient>
        <linearGradient id={`${uid}-glass`} x1="15%" y1="10%" x2="75%" y2="75%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
          <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Top suspension bow & crown */}
      <circle cx="28" cy="7.5" r="3.4" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="2.1" />
      <rect x="24.2" y="9.2" width="7.6" height="4.4" rx="1.5" fill={`url(#${uid}-gold)`} stroke="#6E450D" strokeWidth="0.8" />
      {/* Side chronograph pusher */}
      <g transform="translate(41.5 16.5) rotate(42)">
        <rect x="-2.4" y="-2.8" width="4.8" height="4.8" rx="1.2" fill={`url(#${uid}-gold)`} stroke="#6E450D" strokeWidth="0.8" />
      </g>

      {/* Outer beveled gold watch case */}
      <circle cx="28" cy="31.5" r="20.2" fill={`url(#${uid}-gold)`} stroke="#6E450D" strokeWidth="1.2" />
      <circle cx="28" cy="31.5" r="17.2" fill="#5D3A0D" opacity="0.28" />
      {/* Enamel ivory clock dial */}
      <circle cx="28" cy="31.5" r="16.2" fill={`url(#${uid}-dial)`} stroke="#A87424" strokeWidth="1" />
      {/* Delicate inner guilloché ring */}
      <circle cx="28" cy="31.5" r="11.6" fill="none" stroke="#C89B4E" strokeWidth="0.65" strokeDasharray="1.5 1.8" opacity="0.7" />

      {/* 12 dial indices (cardinal ticks heavier) */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 - 90) * (Math.PI / 180);
        const isCardinal = i % 3 === 0;
        const r1 = isCardinal ? 11.4 : 12.8;
        const r2 = 14.7;
        return (
          <line
            key={i}
            x1={28 + Math.cos(angle) * r1}
            y1={31.5 + Math.sin(angle) * r1}
            x2={28 + Math.cos(angle) * r2}
            y2={31.5 + Math.sin(angle) * r2}
            stroke={isCardinal ? '#5A360B' : '#9B7131'}
            strokeWidth={isCardinal ? 1.6 : 0.9}
            strokeLinecap="round"
          />
        );
      })}

      {/* Warm walnut minute hand */}
      <line x1="28" y1="31.5" x2="28" y2="20.4" stroke="#362008" strokeWidth="2.1" strokeLinecap="round" />
      {/* Vermilion crimson chronograph hand */}
      <line x1="28" y1="31.5" x2="36.2" y2="26.4" stroke="#B82A24" strokeWidth="1.6" strokeLinecap="round" />
      {/* Center gilded pinion cap */}
      <circle cx="28" cy="31.5" r="2.6" fill={`url(#${uid}-gold)`} stroke="#5C3608" strokeWidth="0.9" />
      <circle cx="28" cy="31.5" r="0.9" fill="#B82A24" />

      {/* Crystal glass specular sheen */}
      <path d="M15.2,26.5 A14.5,14.5 0 0,1 39.2,21.2 Q28,27.5 15.2,26.5 Z" fill={`url(#${uid}-glass)`} />
    </svg>
  );
}

/** Delicate antique gold L-bracket corner ornament for imperial cards */
function ImperialCornerOrnament({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  const posClass =
    position === 'tl'
      ? 'top-2.5 left-2.5'
      : position === 'tr'
      ? 'top-2.5 right-2.5 -scale-x-100'
      : position === 'bl'
      ? 'bottom-2.5 left-2.5 -scale-y-100'
      : 'bottom-2.5 right-2.5 -scale-x-100 -scale-y-100';

  return (
    <svg
      viewBox="0 0 22 22"
      aria-hidden="true"
      className={`pointer-events-none absolute w-4 h-4 text-[#C6933A]/65 ${posClass}`}
    >
      <path d="M1,18 L1,1 L18,1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5,12 L5,5 L12,5" fill="none" stroke="currentColor" strokeWidth="0.9" opacity="0.7" />
      <circle cx="2.5" cy="2.5" r="1.4" fill="currentColor" />
    </svg>
  );
}

interface GameHubHeaderProps {
  gameType: GameType;
  unreadCount?: number;
  onBack: () => void;
  onOpenNotifications: () => void;
  onOpenSettings: () => void;
}

export function GameHubHeader({
  gameType,
  unreadCount = 0,
  onBack,
  onOpenNotifications,
  onOpenSettings,
}: GameHubHeaderProps) {
  const { t } = useTranslation();
  const meta = GAME_META[gameType];
  const gameName = t(`games.${gameType}.name`, { defaultValue: meta.name });
  const eraTag = t(`games.${gameType}.eraTag`, { defaultValue: meta.eraTag });

  return (
    <header className="sticky top-0 z-30 imperial-topbar backdrop-blur-md px-page-margin sm:px-5 md:px-6 py-2.5 flex items-center justify-between gap-2.5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-4 h-[1px] bg-gradient-to-r from-transparent via-[#D7A74E]/80 to-transparent"
      />
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label={t('common.backToLobby')}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer shrink-0"
        >
          <HeaderActionIcon kind="back" className="w-[20px] h-[20px]" />
        </button>
        <span
          aria-hidden="true"
          className="w-[3px] h-8 rounded-full bg-gradient-to-b from-[#E7BC66] via-[#B88028] to-[#8C5B14] shrink-0"
        />
        <div className="flex flex-col min-w-0">
          <h1 className="font-serif text-[19px] sm:text-[21px] font-bold tracking-[0.08em] text-[#231507] truncate leading-tight">
            {t('gameHub.onlineTitle', { name: gameName })}
          </h1>
          <span className="font-label text-[11.5px] sm:text-label-md text-[#855C22] tracking-[0.03em] truncate mt-0.5">
            {eraTag}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label={t('common.notifications')}
          className="relative inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer"
        >
          <HeaderActionIcon kind="notifications" className="w-[19px] h-[19px]" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-gradient-to-b from-[#C6423C] to-[#942925] text-white text-[10px] font-bold flex items-center justify-center leading-none tabular-nums ring-2 ring-[#FAF3E6] shadow-xs"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={t('common.settings')}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer"
        >
          <HeaderActionIcon kind="settings" className="w-[19px] h-[19px]" />
        </button>
      </div>
    </header>
  );
}

interface GameHubScreenProps {
  gameType: GameType;
  stats: GameProfileStats;
  badges: RankBadge[];
  records: MatchRecord[];
  playerAvatar?: string;
  playerName?: string;
  timeControl?: TimeControlId;
  activeMatch?: ActiveMatchResumeInfo | null;
  onResumeActiveMatch?: () => void;
  onSelectTimeControl?: (tc: TimeControlId) => void;
  onStartMatch: () => void;
  onOpenSpectate: () => void;
  onOpenGameProfile: () => void;
  onOpenAcademyForGame: () => void;
  onOpenCultivation: () => void;
  onOpenReview: (record: MatchRecord) => void;
  isAdmin?: boolean;
}

export function GameHubScreen({
  gameType,
  stats,
  badges,
  records,
  playerAvatar,
  playerName,
  timeControl,
  activeMatch = null,
  onResumeActiveMatch,
  onSelectTimeControl,
  onStartMatch,
  onOpenSpectate,
  onOpenGameProfile,
  onOpenAcademyForGame,
  onOpenCultivation,
  onOpenReview,
  isAdmin = false,
}: GameHubScreenProps) {
  const { t, i18n } = useTranslation();
  const [tcOpen, setTcOpen] = useState(false);
  const [visibleRecordsCount, setVisibleRecordsCount] = useState(10);

  useEffect(() => {
    setVisibleRecordsCount(10);
  }, [gameType]);

  const activeTimeControl = getTimeControlPreset(timeControl);
  const meta = GAME_META[gameType];
  const gameName = t(`games.${gameType}.name`, { defaultValue: meta.name });
  const gameShort = t(`games.${gameType}.shortName`, { defaultValue: meta.shortName });

  const ladder = GAME_RANK_LADDERS[gameType];
  const gameBadges = filterBadgesForGame(badges, gameType);
  const unlockedBadges = gameBadges
    .filter((b) => b.unlocked)
    .sort((a, b) => BADGE_TIER_ORDER[b.tier] - BADGE_TIER_ORDER[a.tier]);
  const displayBadges = unlockedBadges.slice(0, 4);
  const gameRecords = records.filter((r) => r.gameType === gameType);

  const nextTier = ladder.find((tier) => tier.minElo > stats.elo);
  const currentTier = [...ladder].reverse().find((tier) => stats.elo >= tier.minElo) ?? ladder[0];
  const currentGroupId = getRankGroupIdFromName(currentTier.groupName);
  const localizedCurrentRank = getLocalizedRankTitle(t, stats.rankTitle, stats.elo);
  const localizedCurrentCrest = getLocalizedRankCrest(t, currentGroupId, currentTier.crest);
  const localizedNextRank = nextTier
    ? formatLocalizedRank(t, getRankGroupIdFromName(nextTier.groupName), nextTier.level)
    : null;
  const percentileStr = computeEloPercentile(stats.elo);

  return (
    <div className="relative flex flex-col gap-5 sm:gap-6 max-w-2xl mx-auto w-full pb-4">
      {/* Main Matchmaking Hub Card (Ornate Imperial Gold & Silk-Parchment Craftsmanship) */}
      <section className="relative overflow-hidden rounded-3xl imperial-card border-[#C99C4F]/85 bg-gradient-to-b from-[#FFFBF2] via-[#FAF1E0] to-[#F2E2C4] px-4 sm:px-6 pt-5 pb-7 flex flex-col gap-4 shadow-[0_14px_34px_rgba(74,47,12,0.12),inset_0_1px_0_rgba(255,252,244,0.95)]">
        {/* Top Imperial Gold Foil Shimmer Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-8 h-[2.5px] bg-gradient-to-r from-transparent via-[#DFAD4E] to-transparent"
        />
        {/* Subtle Warm Sunbeam Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[380px] h-[220px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(232,191,106,0.22),transparent_70%)]"
        />
        <ImperialCornerOrnament position="tl" />
        <ImperialCornerOrnament position="tr" />
        <ImperialCornerOrnament position="bl" />
        <ImperialCornerOrnament position="br" />
        <MistyMountainBackdrop className="absolute bottom-0 inset-x-0 h-44 opacity-90" />

        {/* 1. Time Control Dropdown Selector Card */}
        <div className="relative z-10 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onSelectTimeControl && setTcOpen((v) => !v)}
            aria-expanded={tcOpen}
            className="group relative w-full rounded-2xl bg-gradient-to-r from-[#FFFDF8] via-[#FCF6E9] to-[#F7EBD3] border border-[#CCA052]/90 px-4 py-3.5 flex items-center justify-between gap-3 hover:border-[#A67321] hover:shadow-[0_6px_18px_rgba(138,93,25,0.14)] transition-all cursor-pointer text-left shadow-[0_3px_10px_rgba(88,58,18,0.08),inset_0_1px_0_rgba(255,255,255,0.9)]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="relative inline-flex items-center justify-center w-[52px] h-[52px] rounded-full bg-gradient-to-br from-[#FFF7E2] via-[#F3DCAB] to-[#D9AE62] p-[2px] shadow-[0_3px_10px_rgba(116,74,16,0.22)] shrink-0">
                <span className="inline-flex items-center justify-center w-full h-full rounded-full bg-gradient-to-b from-[#FAF0D9] to-[#EED9B0] border border-[#FFF8E6]/80">
                  <ImperialStopwatchIcon className="w-[42px] h-[42px] transition-transform duration-300 group-hover:scale-105" />
                </span>
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-headline text-[21px] sm:text-[22px] font-bold text-[#7A4D10] leading-tight tabular-nums tracking-[0.02em]">
                  {t(activeTimeControl.labelKey, { defaultValue: activeTimeControl.defaultLabel })}
                </span>
                <span className="font-body text-[13.5px] text-[#725B3E] truncate mt-0.5">
                  {t(activeTimeControl.subKey, { defaultValue: activeTimeControl.defaultSub })}
                </span>
              </div>
            </div>
            {onSelectTimeControl && (
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#F5E7C9]/80 border border-[#CFA253]/60 text-gold-deep shrink-0 group-hover:bg-[#EED7A7] transition-colors">
                <span
                  className={`material-symbols-outlined text-[21px] transition-transform duration-200 ${
                    tcOpen ? 'rotate-180' : ''
                  }`}
                >
                  expand_more
                </span>
              </span>
            )}
          </button>

          {tcOpen && onSelectTimeControl && (
            <div
              role="radiogroup"
              aria-label={t('timeControl.title', { defaultValue: '對局時間設定' })}
              className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-2xl bg-[#FFFDF8]/95 border border-[#CCA052]/80 p-2.5 shadow-md"
            >
              {TIME_CONTROL_PRESETS.map((preset) => {
                const selected = preset.id === activeTimeControl.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      onSelectTimeControl(preset.id);
                      setTcOpen(false);
                    }}
                    className={`min-h-[50px] px-2.5 py-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      selected
                        ? 'btn-imperial-gold border-[#D7A74E]'
                        : 'bg-background border-line text-ink hover:border-[#B98635]'
                    }`}
                  >
                    <span className="font-headline text-[14px] font-bold leading-tight tabular-nums">
                      {t(preset.labelKey, { defaultValue: preset.defaultLabel })}
                    </span>
                    <span
                      className={`font-body text-[11px] leading-tight truncate max-w-full ${
                        selected ? 'text-[#4A2E0A]' : 'text-ink-2'
                      }`}
                    >
                      {t(preset.subKey, { defaultValue: preset.defaultSub })}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Compact Status Bar (Embossed Jade Gem + Wax-Seal Rank Crest) */}
        <div className="relative z-10 flex items-center justify-between gap-2 px-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="relative inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#4AA470] via-[#2A6844] to-[#17422A] shrink-0 shadow-[0_0_0_3px_rgba(42,104,68,0.18),inset_0_1px_1px_rgba(255,255,255,0.55)]" />
            <span className="font-title text-[14.5px] sm:text-[15px] text-[#2B1B0A] font-bold truncate">
              {localizedCurrentRank}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-b from-[#FFF8E4] to-[#EBD29D] border border-[#B98635] text-[#6B420B] font-serif text-[12px] font-bold shadow-[0_1px_4px_rgba(122,78,11,0.2)]"
              aria-hidden="true"
            >
              {localizedCurrentCrest}
            </span>
            <span className="font-body text-[13.5px] text-[#6E563B] font-medium tabular-nums">
              {t('gameHub.playedCountLabel', { count: stats.totalGames })}
            </span>
          </div>
        </div>

        {/* 3. Active Ongoing Match Resume Card OR Full-Width Imperial Gold CTA ("對弈") */}
        {activeMatch && onResumeActiveMatch && (
          <div className="relative z-10">
            <ActiveMatchResumeCard
              match={activeMatch}
              onResume={onResumeActiveMatch}
              compact
            />
          </div>
        )}

        <button
          type="button"
          onClick={onStartMatch}
          className="group relative z-10 w-full min-h-[56px] rounded-xl btn-imperial-gold font-title text-[18.5px] font-bold tracking-[0.2em] shadow-[0_8px_22px_rgba(146,96,18,0.34),inset_0_1px_0_rgba(255,250,226,0.85)] hover:shadow-[0_10px_26px_rgba(146,96,18,0.42)] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-3 overflow-hidden"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3px] rounded-[9px] border border-[#FFF5CE]/55"
          />
          <span aria-hidden="true" className="text-[11px] text-[#6D4208]/75">
            ◆
          </span>
          <span className="relative">{t('gameHub.startDuelCta')}</span>
          <span aria-hidden="true" className="text-[11px] text-[#6D4208]/75">
            ◆
          </span>
        </button>

        {/* 4. Ornate Mode Stats & Latest Badges Card */}
        <div className="relative z-10 rounded-2xl bg-gradient-to-b from-[#FFFDF8] to-[#FAF2E2] border border-[#C99C4F]/85 p-[clamp(13px,3.6vw,20px)] flex flex-col gap-[clamp(12px,3.2vw,16px)] shadow-[0_6px_20px_rgba(88,58,18,0.09),inset_0_1px_0_rgba(255,255,255,0.95)] overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-10 h-[2px] bg-gradient-to-r from-transparent via-[#DFB257] to-transparent"
          />
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 min-w-0">
            <span className="font-title text-[clamp(13.5px,3.7vw,16px)] font-bold text-gold-deep inline-flex items-center gap-1.5 min-w-0">
              <span aria-hidden="true" className="text-[10px] text-[#C8943A] shrink-0">
                ❖
              </span>
              <span className="truncate">
                {gameName} · {t(activeTimeControl.labelKey, { defaultValue: activeTimeControl.defaultLabel })}
              </span>
            </span>
            {nextTier && localizedNextRank && (
              <span className="font-label text-[clamp(10.5px,2.8vw,12.5px)] text-[#7D6344] tabular-nums shrink-0 whitespace-nowrap">
                {t('gameHub.nextRankDiff', {
                  title: localizedNextRank,
                  diff: nextTier.minElo - stats.elo,
                })}
              </span>
            )}
          </div>

          {/* 2-Column Sculpted Imperial Metric Box (評分 | 勝率) */}
          <div className="grid grid-cols-2 divide-x divide-[#D6BC8F]/80 rounded-2xl bg-gradient-to-b from-[#F5E9D3] to-[#EFE0C3] border border-[#D8BE90]/80 py-[clamp(12px,3.4vw,16px)] px-2 text-center shadow-[inset_0_1px_3px_rgba(122,82,22,0.08)]">
            <div className="flex flex-col items-center gap-1 px-2">
              <span className="font-headline text-[clamp(22px,6.2vw,28px)] font-bold text-[#7C4E0E] tabular-nums leading-none drop-shadow-[0_1px_0_rgba(255,250,238,0.9)]">
                {stats.elo}
              </span>
              <span className="font-body text-[clamp(11.5px,3.1vw,13.5px)] text-[#6E563B]">
                {t('common.score')}
              </span>
            </div>
            <div className="flex flex-col items-center gap-1 px-2">
              <span className="font-headline text-[clamp(22px,6.2vw,28px)] font-bold text-[#7C4E0E] tabular-nums leading-none drop-shadow-[0_1px_0_rgba(255,250,238,0.9)]">
                {stats.winRate}%
              </span>
              <span className="font-body text-[clamp(11.5px,3.1vw,13.5px)] text-[#6E563B]">
                {t('common.winRate')}
              </span>
            </div>
          </div>

          {/* Centered Percentile Callout */}
          <p className="text-center font-body text-[clamp(12.5px,3.4vw,14.5px)] text-ink-2 tabular-nums">
            {t('gameHub.higherThanPrefix')}{' '}
            <strong className="text-[#8A5610] font-bold">{percentileStr}%</strong>{' '}
            {t('gameHub.higherThanSuffix')}
          </p>

          {/* Latest Badges Row — Fluid 4-Column Proportional Trophy Shelf with Fluid Typography */}
          <div className="border-t border-[#DEC8A2]/80 pt-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-title text-[clamp(13.5px,3.7vw,15.5px)] font-bold text-gold-deep">
                {t('gameHub.latestBadgesTitle')}
              </span>
              <button
                type="button"
                onClick={onOpenGameProfile}
                className="font-label text-[clamp(11px,3vw,13px)] text-ink-2 hover:text-primary inline-flex items-center gap-0.5 cursor-pointer tabular-nums"
              >
                <span>
                  {unlockedBadges.length}/{gameBadges.length}
                </span>
                <span className="material-symbols-outlined text-[clamp(15px,4vw,17px)]">
                  chevron_right
                </span>
              </button>
            </div>
            {displayBadges.length === 0 ? (
              <p className="font-body text-[clamp(12px,3.2vw,13.5px)] text-ink-2/85 py-1.5">
                {t('gameHub.noBadgesYet')}
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-[clamp(6px,2vw,12px)]">
                {displayBadges.map((b) => {
                  const style = MEDAL_TIER_STYLES[b.tier];
                  const loc = getLocalizedBadge(t, b);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={onOpenGameProfile}
                      title={`${loc.title} · ${loc.tierLabel}`}
                      aria-label={`${loc.title} · ${loc.tierLabel}`}
                      className={`group w-full aspect-[4/4.4] sm:aspect-[4/3.4] rounded-2xl border p-[clamp(4px,1.5vw,10px)] flex flex-col items-center justify-center gap-[clamp(2px,0.8vw,5px)] transition-transform hover:-translate-y-0.5 active:scale-95 cursor-pointer shadow-[0_4px_10px_rgba(28,16,6,0.16)] overflow-hidden ${style.alcoveBg}`}
                    >
                      <div className="w-full flex-1 min-h-0 flex items-center justify-center">
                        <MedalArt
                          badgeId={b.id}
                          tier={b.tier}
                          size="fluid"
                          className="max-w-[54px] sm:max-w-[64px] max-h-full"
                        />
                      </div>
                      <span className="font-label text-[clamp(9.5px,2.45vw,11.5px)] font-semibold text-[#F7E7C4] truncate max-w-full leading-tight px-0.5">
                        {loc.title}
                      </span>
                    </button>
                  );
                })}
                {Array.from({ length: Math.max(0, 4 - displayBadges.length) }).map((_, emptyIdx) => (
                  <button
                    key={`empty-badge-slot-${emptyIdx}`}
                    type="button"
                    onClick={onOpenGameProfile}
                    aria-label={t('gameHub.rankAndMedals')}
                    className="w-full aspect-[4/4.4] sm:aspect-[4/3.4] rounded-2xl border border-dashed border-[#D6BA8A]/80 bg-[#F4E7CE]/45 hover:bg-[#F1E0BF]/70 hover:border-[#C2913E]/85 flex flex-col items-center justify-center gap-1 text-[#B08D55]/55 hover:text-[#8E6424]/75 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[clamp(20px,5.4vw,26px)]" aria-hidden="true">
                      workspace_premium
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Ornate 4-Portal Action Grid (Spectate, Rank & Medals, Academy, Cultivation Pavilion) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onOpenSpectate}
          className="text-left imperial-card rounded-2xl border-[#D1A95F]/75 bg-gradient-to-br from-[#FFFDF7] to-[#F7ECD8] p-3.5 hover:border-[#B27E28] hover:shadow-[0_6px_16px_rgba(122,82,22,0.12)] active:scale-[0.99] transition-all flex items-center justify-between gap-2 cursor-pointer group"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FFF3D4] via-[#EED29A] to-[#D6AA5B] border border-[#C2913E]/70 text-[#59360B] flex items-center justify-center shrink-0 shadow-[0_2px_6px_rgba(122,78,11,0.18),inset_0_1px_0_rgba(255,250,235,0.85)]">
              <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                visibility
              </span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-title text-[14px] font-bold text-ink group-hover:text-gold-deep transition-colors truncate">
                {t('gameHub.spectate')}
              </span>
              <span className="font-body text-[12px] text-ink-2 truncate">
                {t('gameHub.spectateCardDesc')}
              </span>
            </div>
          </div>
          <span className="material-symbols-outlined text-ink-2 group-hover:text-gold-deep text-[19px] shrink-0">
            chevron_right
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenGameProfile}
          className="text-left imperial-card rounded-2xl border-[#D1A95F]/75 bg-gradient-to-br from-[#FFFDF7] to-[#F7ECD8] p-3.5 hover:border-[#B27E28] hover:shadow-[0_6px_16px_rgba(122,82,22,0.12)] active:scale-[0.99] transition-all flex items-center justify-between gap-2 cursor-pointer group"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FFF3D4] via-[#EED29A] to-[#D6AA5B] border border-[#C2913E]/70 text-[#59360B] flex items-center justify-center shrink-0 shadow-[0_2px_6px_rgba(122,78,11,0.18),inset_0_1px_0_rgba(255,250,235,0.85)]">
              <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                workspace_premium
              </span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-title text-[14px] font-bold text-ink group-hover:text-gold-deep transition-colors truncate">
                {t('gameHub.rankAndMedals')}
              </span>
              <span className="font-body text-[12px] text-ink-2 tabular-nums truncate">
                {t('gameHub.medalCardDesc', {
                  unlocked: unlockedBadges.length,
                  total: gameBadges.length,
                })}
              </span>
            </div>
          </div>
          <span className="material-symbols-outlined text-ink-2 group-hover:text-gold-deep text-[19px] shrink-0">
            chevron_right
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAcademyForGame}
          className="text-left imperial-card rounded-2xl border-[#D1A95F]/75 bg-gradient-to-br from-[#FFFDF7] to-[#F7ECD8] p-3.5 hover:border-[#B27E28] hover:shadow-[0_6px_16px_rgba(122,82,22,0.12)] active:scale-[0.99] transition-all flex items-center justify-between gap-2 cursor-pointer group"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FFF3D4] via-[#EED29A] to-[#D6AA5B] border border-[#C2913E]/70 text-[#59360B] flex items-center justify-center shrink-0 shadow-[0_2px_6px_rgba(122,78,11,0.18),inset_0_1px_0_rgba(255,250,235,0.85)]">
              <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                school
              </span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-title text-[14px] font-bold text-ink group-hover:text-gold-deep transition-colors truncate">
                {t('gameHub.academyCardTitle', { name: '' }).trim() || t('routes.academy')}
              </span>
              <span className="font-body text-[12px] text-ink-2 truncate">
                {t('gameHub.academyCardDesc')}
              </span>
            </div>
          </div>
          <span className="material-symbols-outlined text-ink-2 group-hover:text-gold-deep text-[19px] shrink-0">
            chevron_right
          </span>
        </button>

        {/* 潛修閣 (Cultivation Pavilion) — Opens below 100 Elo until 600 Elo; always open for admins */}
        {isCultivationAccessible(stats, isAdmin) ? (
          <button
            type="button"
            onClick={onOpenCultivation}
            className="text-left rounded-2xl border border-[#C8933C]/85 bg-gradient-to-br from-[#132952] via-[#0E1F3F] to-[#09142A] p-3.5 hover:border-[#F5D88E] hover:shadow-[0_6px_18px_rgba(12,26,56,0.28)] active:scale-[0.99] transition-all flex items-center justify-between gap-2 cursor-pointer group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FFF1C4] via-[#E5BC64] to-[#B67E22] border border-[#FFF4D1]/80 text-[#0B162C] flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(229,188,100,0.3)]">
                <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                  temple_buddhist
                </span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[14px] font-bold text-[#F7E3AC] group-hover:text-[#FFF4D1] transition-colors truncate">
                  {t('cultivation.title')}
                </span>
                <span className="font-body text-[12px] text-[#A8C2E8] tabular-nums truncate">
                  {isAdmin && !resolveCultivationUnlocked(stats.elo, stats.cultivationUnlocked)
                    ? t('cultivation.portalAdminDesc', { elo: stats.elo })
                    : t('cultivation.portalOpenDesc', {
                        elo: stats.elo,
                        ceiling: CULTIVATION_CEILING_ELO,
                      })}
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-[#E5BC64] group-hover:text-[#FFF2C6] text-[19px] shrink-0">
              chevron_right
            </span>
          </button>
        ) : (
          <div
            role="status"
            aria-disabled="true"
            className="text-left rounded-2xl border border-[#4B6896]/55 bg-gradient-to-br from-[#132547]/95 to-[#0C1933]/95 p-3.5 flex items-center justify-between gap-2 opacity-90 select-none"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#1A315A] border border-[#C8933C]/50 text-[#D9B05C] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[19px]">lock</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-[14px] font-bold text-[#E7D3A1] truncate">
                  {t('cultivation.title')}
                </span>
                <span className="font-body text-[11.5px] text-[#9CB7E0] leading-snug line-clamp-2">
                  {t('cultivation.lockedMessage')}
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-[#C8933C]/75 text-[18px] shrink-0">
              verified
            </span>
          </div>
        )}
      </section>

      {/* Recent Match Records (Tap to open 3-Stage Coach Review!) */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
            />
            <h3 className="font-headline text-[17px] font-bold text-ink truncate">
              {t('gameHub.recentRecordsTitle', { name: gameShort })}
            </h3>
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-primary-soft text-on-primary-soft font-label text-[12px] font-bold tabular-nums shrink-0">
              {gameRecords.length}
            </span>
          </div>
          {gameRecords.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenReview(gameRecords[0])}
              className="min-h-[34px] inline-flex items-center gap-0.5 px-3 py-1 rounded-full bg-surface border border-line text-ink font-label text-[12.5px] font-bold hover:bg-primary-soft cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{t('gameHub.reviewLatest')}</span>
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            </button>
          )}
        </div>

        {gameRecords.length === 0 ? (
          <div className="imperial-card rounded-2xl p-6 text-center font-body text-[14px] text-ink-2">
            {t('gameHub.emptyRecords', { name: gameShort })}
          </div>
        ) : (
          <div className="imperial-card rounded-2xl overflow-hidden">
            <ul className="divide-y divide-line/80">
              {gameRecords.slice(0, visibleRecordsCount).map((rec) => {
              const resLabel =
                rec.result === 'win'
                  ? t('common.win')
                  : rec.result === 'loss'
                  ? t('common.loss')
                  : t('common.draw');
              const resText = `${resLabel} (${formatSignedElo(rec.eloDelta)})`;
              const resColor =
                rec.result === 'win'
                  ? 'text-success'
                  : rec.result === 'loss'
                  ? 'text-danger'
                  : 'text-warning';

              return (
                <li key={rec.id}>
                  <button
                    type="button"
                    onClick={() => onOpenReview(rec)}
                    className="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-primary-soft/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex items-center -space-x-2.5 shrink-0">
                        {playerAvatar && (
                          <ResilientImage
                            src={playerAvatar}
                            alt={playerName || t('common.you')}
                            className="relative z-10 w-9 h-9 rounded-full object-cover border border-[#C99C4F] ring-2 ring-surface"
                          />
                        )}
                        <ResilientImage
                          src={rec.opponentAvatar}
                          alt={rec.opponentName}
                          className="w-9 h-9 rounded-full object-cover border border-[#D4B98C] ring-2 ring-surface"
                        />
                      </div>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <MatchVsTitle
                          matchTitle={rec.matchTitle}
                          playerName={playerName}
                          opponentName={rec.opponentName}
                          className="text-[14.5px]"
                        />
                        <span className="font-body text-[12px] text-ink-2 tabular-nums truncate">
                          {t('common.opponent')}：{rec.opponentName} ({getLocalizedRankTitle(t, rec.opponentRank)}) · {formatMatchTimestamp(rec.createdAt, rec.date, i18n.language)} · {rec.duration}
                        </span>
                      </div>
                    </div>
                    <span className={`font-label text-[13px] font-bold tabular-nums shrink-0 ${resColor}`}>
                      {resText}
                    </span>
                  </button>
                </li>
              );
            })}
            </ul>
            {gameRecords.length > visibleRecordsCount && (
              <button
                type="button"
                onClick={() => setVisibleRecordsCount((c) => c + 10)}
                className="w-full py-3 border-t border-line/80 text-center font-label text-label-md text-primary hover:bg-primary-soft/35 transition-colors cursor-pointer"
              >
                {t('common.showMore', { defaultValue: '顯示更多...' })}
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
