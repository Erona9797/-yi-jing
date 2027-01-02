import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GAME_META, GAME_ORDER, GAME_RANK_LADDERS, NOVICE_STARTING_ELO } from '../data/initialData';
import type { BadgeCategory, GameProfileStats, GameType, MatchRecord, RankBadge } from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { BadgeCard } from '../components/BadgeCard';
import { MatchVsTitle } from '../components/MatchVsTitle';
import { MiniTierMedal } from '../components/MedalArt';
import { HeaderActionIcon } from '../components/NavTabIcon';
import { formatSignedElo } from '../utils/eloRanking';
import { filterBadgesForGame, isBadgeLost } from '../utils/badgeSystem';
import { isPracticeBotIdentity } from '../utils/practiceBot';
import { formatMatchTimestamp } from '../utils/timeFormat';
import {
  formatLocalizedRank,
  getLocalizedBadgeCategory,
  getLocalizedRankCrest,
  getLocalizedRankGroupList,
  getLocalizedRankGroupMotto,
  getLocalizedRankTitle,
  getRankGroupIdFromName,
} from '../i18n/gameTerms';

interface GameProfileHeaderProps {
  gameType: GameType;
  onBack: () => void;
  onStartMatch: () => void;
  isVisitor?: boolean;
  ownerName?: string;
}

export function GameProfileHeader({
  gameType,
  onBack,
  onStartMatch,
  isVisitor = false,
  ownerName,
}: GameProfileHeaderProps) {
  const { t } = useTranslation();
  const gameName = t(`games.${gameType}.name`, { defaultValue: GAME_META[gameType].name });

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
          aria-label={t('common.back')}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer shrink-0"
        >
          <HeaderActionIcon kind="back" className="w-[20px] h-[20px]" />
        </button>
        <span
          aria-hidden="true"
          className="w-[3px] h-8 rounded-full bg-gradient-to-b from-[#E7BC66] via-[#B88028] to-[#8C5B14] shrink-0"
        />
        <div className="flex flex-col min-w-0">
          <h1 className="font-serif text-[19px] sm:text-[21px] font-bold tracking-[0.06em] text-[#231507] truncate leading-tight">
            {t('gameProfile.headerTitle', { name: gameName })}
          </h1>
          <span className="font-label text-[11.5px] sm:text-label-md text-[#855C22] tracking-[0.03em] truncate mt-0.5">
            {isVisitor && ownerName
              ? `${ownerName} · ${t('gameProfile.headerSub')}`
              : t('gameProfile.headerSub')}
          </span>
        </div>
      </div>

      {!isVisitor && (
        <button
          type="button"
          onClick={onStartMatch}
          className="min-h-[40px] inline-flex items-center gap-1 px-3.5 py-2 rounded-full btn-imperial-gold font-label text-label-md font-bold cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined material-symbols-filled text-[17px]">
            play_arrow
          </span>
          <span>{t('gameProfile.playShort')}</span>
        </button>
      )}
    </header>
  );
}

interface GameProfileScreenProps {
  gameType: GameType;
  stats: GameProfileStats;
  badges: RankBadge[];
  records: MatchRecord[];
  playerAvatar?: string;
  playerName?: string;
  onSwitchGame: (next: GameType) => void;
  onStartMatch: () => void;
  onOpenReview: (record: MatchRecord) => void;
  onInspectOpponent?: (opponentName: string, opponentUid?: string) => void;
  isVisitor?: boolean;
}

export function GameProfileScreen({
  gameType,
  stats,
  badges,
  records,
  playerAvatar,
  playerName,
  onSwitchGame,
  onStartMatch,
  onOpenReview,
  onInspectOpponent,
  isVisitor = false,
}: GameProfileScreenProps) {
  const { t, i18n } = useTranslation();
  const [badgeCategory, setBadgeCategory] = useState<'all' | BadgeCategory>('all');
  const [visibleRecordsCount, setVisibleRecordsCount] = useState(10);

  useEffect(() => {
    setVisibleRecordsCount(10);
  }, [gameType]);
  const meta = GAME_META[gameType];
  const gameName = t(`games.${gameType}.name`, { defaultValue: meta.name });
  const gameShortName = t(`games.${gameType}.shortName`, { defaultValue: meta.shortName });
  const ladder = GAME_RANK_LADDERS[gameType];
  const localizedGroups = getLocalizedRankGroupList(t);
  const gameBadges = filterBadgesForGame(badges, gameType);
  const visibleBadges =
    badgeCategory === 'all'
      ? gameBadges
      : gameBadges.filter((b) => b.category === badgeCategory);
  const unlockedCount = gameBadges.filter((b) => b.unlocked).length;
  const goldCount = gameBadges.filter((b) => b.tier === 'gold').length;
  const silverCount = gameBadges.filter((b) => b.tier === 'silver').length;
  const bronzeCount = gameBadges.filter((b) => b.tier === 'bronze').length;
  const lostCount = gameBadges.filter(isBadgeLost).length;
  const gameRecords = records.filter((r) => r.gameType === gameType);

  const currentTierIdx = ladder.reduce(
    (acc, tier, idx) => (stats.elo >= tier.minElo ? idx : acc),
    0
  );
  const currentTier = ladder[currentTierIdx];
  const nextTier = ladder[currentTierIdx + 1] ?? null;
  const currentGroupId = getRankGroupIdFromName(currentTier.groupName);
  const currentLocalizedRank = getLocalizedRankTitle(t, stats.rankTitle, stats.elo);
  const currentCrest = getLocalizedRankCrest(t, currentGroupId, currentTier.crest);
  const currentMotto = getLocalizedRankGroupMotto(t, currentGroupId);
  const nextLocalizedRank = nextTier
    ? formatLocalizedRank(t, getRankGroupIdFromName(nextTier.groupName), nextTier.level)
    : null;

  const progressPct = nextTier
    ? Math.max(
        6,
        Math.min(
          100,
          Math.round(((stats.elo - currentTier.minElo) / (nextTier.minElo - currentTier.minElo)) * 100)
        )
      )
    : 100;

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Mobile-Safe 2-col -> Desktop 4-col Game Switcher */}
      <nav aria-label={t('gameProfile.switchGameAria')} className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {GAME_ORDER.map((g) => {
          const active = g === gameType;
          return (
            <button
              key={g}
              type="button"
              onClick={() => onSwitchGame(g)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[42px] py-2 px-3 rounded-xl font-label text-label-md transition-all duration-150 cursor-pointer truncate ${
                active
                  ? 'btn-imperial-walnut font-semibold'
                  : 'imperial-card text-ink-2 hover:text-ink hover:border-[#B98635]'
              }`}
            >
              {t(`games.${g}.shortName`, { defaultValue: GAME_META[g].shortName })}
            </button>
          );
        })}
      </nav>

      {/* 1. Royal Rank Plaque */}
      <section className="relative overflow-hidden rounded-2xl imperial-obsidian p-4 sm:p-5 text-[#FFF6DE]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-10 w-52 h-52 rounded-full bg-[radial-gradient(circle,rgba(232,195,114,0.22)_0%,transparent_70%)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2 w-3.5 h-3.5 border-t border-l border-[#E9C479]/70 rounded-tl-sm"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 right-2 w-3.5 h-3.5 border-t border-r border-[#E9C479]/70 rounded-tr-sm"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-2 w-3.5 h-3.5 border-b border-l border-[#E9C479]/70 rounded-bl-sm"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 w-3.5 h-3.5 border-b border-r border-[#E9C479]/70 rounded-br-sm"
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="relative shrink-0">
              <div className="p-[2.5px] rounded-full bg-gradient-to-br from-[#F4D382] via-[#C18931] to-[#6E4916] shadow-md">
                <ResilientImage
                  src={meta.imageUrl}
                  alt={gameName}
                  className="w-15 h-15 sm:w-16 sm:h-16 rounded-full object-cover border border-[#FFF4D6]/60"
                />
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-gradient-to-b from-[#F5CF7E] to-[#B68232] text-[#281607] border border-[#FFF4D6] flex items-center justify-center font-bold text-xs shadow"
                style={{ fontFamily: 'var(--font-board-serif)' }}
              >
                {currentCrest}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="font-label text-[11px] sm:text-label-md text-[#F6D386] truncate">
                {t('gameProfile.rankLabel', { name: gameName })}
              </span>
              <h2
                className="font-headline text-headline-md sm:text-headline-lg text-[#FFF9E8] leading-tight truncate"
                style={{ fontFamily: 'var(--font-board-serif)' }}
              >
                {currentLocalizedRank}
              </h2>
              {currentMotto && (
                <span className="font-body text-body-sm text-[#F1DBA8]/90 italic truncate">
                  {currentMotto}
                </span>
              )}
              <span className="font-label text-[11px] sm:text-label-md text-[#E6D5B8] tabular-nums">
                {t('gameProfile.currentElo', { defaultValue: '目前積分 {{elo}}', elo: stats.elo })}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-white/6 border border-[#E9C479]/25 px-3 py-2 text-right shrink-0">
            <span className="font-label text-[11px] text-[#E2C896] block">
              {t('gameProfile.latestEloLabel', { defaultValue: '最新積分' })}
            </span>
            <span className="font-headline text-headline-sm sm:text-headline-md tabular-nums text-[#FCE2A6]">
              {stats.elo}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="relative z-10 mt-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 font-label text-[11px] sm:text-label-md text-[#E6D5B8]">
            <span className="truncate">
              {nextLocalizedRank
                ? t('gameProfile.progressTo', { title: nextLocalizedRank })
                : t('gameProfile.maxRankHall')}
            </span>
            <span className="tabular-nums text-[#FCE2A6] shrink-0">
              {nextTier ? `${stats.elo} / ${nextTier.minElo}` : t('ranks.status.max')}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#120A04] overflow-hidden border border-[#E9C479]/35">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C89340] via-[#F2CA74] to-[#FFF2C6]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* 2. Isolated Game Performance Tiles */}
      <section
        aria-label={t('gameProfile.statsAria', { name: gameShortName })}
        className="w-full imperial-card rounded-2xl p-2 grid grid-cols-2 sm:grid-cols-4 gap-2"
      >
        <div className="rounded-xl bg-surface-2/45 px-3 py-2.5 flex flex-col items-center text-center gap-0.5">
          <span className="font-label text-[11px] text-ink-2">
            {t('gameProfile.totalMatches')}
          </span>
          <span className="font-headline text-headline-md text-ink tabular-nums">
            {stats.totalGames}
          </span>
        </div>
        <div className="rounded-xl bg-surface-2/45 px-3 py-2.5 flex flex-col items-center text-center gap-0.5">
          <span className="font-label text-[11px] text-ink-2">{t('gameProfile.wld')}</span>
          <span className="font-title text-title-md sm:text-headline-sm text-ink tabular-nums">
            {stats.wins} / {stats.losses} / {stats.draws}
          </span>
          <span className="font-label text-[11px] text-success tabular-nums">
            {t('gameProfile.winRateText', { rate: stats.winRate })}
          </span>
        </div>
        <div className="rounded-xl bg-surface-2/45 px-3 py-2.5 flex flex-col items-center text-center gap-0.5">
          <span className="font-label text-[11px] text-ink-2">
            {t('gameProfile.streakTitle')}
          </span>
          <span className="font-headline text-headline-md text-primary tabular-nums">
            {t('gameProfile.bestStreak', { count: stats.bestStreak })}
          </span>
          <span className="font-label text-[11px] text-ink-2 tabular-nums">
            {t('gameProfile.currentStreak', { count: stats.currentStreak })}
          </span>
        </div>
        <div className="rounded-xl bg-surface-2/45 px-3 py-2.5 flex flex-col items-center text-center gap-0.5">
          <span className="font-label text-[11px] text-ink-2">
            {t('gameProfile.medalsTitle')}
          </span>
          <span className="font-headline text-headline-md text-ink tabular-nums">
            {unlockedCount} / {gameBadges.length}
          </span>
          <span className="font-label text-[11px] text-primary">
            {t('gameProfile.medalsCollected')}
          </span>
        </div>
      </section>

      {/* 3. Unified 8-Tier x 3-Level ELO Rank Ladder for this Game */}
      <section className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
            />
            <h3 className="font-headline text-headline-sm text-ink">
              {t('gameProfile.ladderTitle', { name: gameShortName })}
            </h3>
          </div>
          <span className="font-label text-label-md text-ink-2">
            {t('gameProfile.ladderSub')}
          </span>
        </div>
        <ol className="imperial-card rounded-2xl divide-y divide-line/80 overflow-hidden">
          {localizedGroups.map((group) => {
            const isCurrentGroup = currentTier.groupName === group.name;
            const groupCleared = group.maxElo !== null && stats.elo > group.maxElo;
            const groupReached = stats.elo >= group.minElo;
            const rangeText =
              group.maxElo !== null
                ? `${group.minElo} – ${group.maxElo} Elo`
                : `${group.minElo}+ Elo`;

            return (
              <li
                key={group.id}
                className={`px-3.5 sm:px-4 py-3.5 flex flex-col gap-2.5 ${
                  isCurrentGroup ? 'bg-gradient-to-r from-[#F9EDD3]/85 via-[#F4E3BF]/55 to-transparent' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs border shrink-0 shadow-xs ${
                        isCurrentGroup
                          ? 'bg-gradient-to-b from-[#E7BC67] to-[#A47120] text-[#221406] border-[#FCE2A6]'
                          : groupReached
                          ? 'bg-primary-soft text-primary border-primary/35'
                          : 'bg-surface-2 text-ink-2 border-line'
                      }`}
                      style={{ fontFamily: 'var(--font-board-serif)' }}
                    >
                      {group.localizedCrest}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="font-title text-title-md text-ink truncate">
                          {group.localizedName}
                        </span>
                        <span className="font-label text-label-sm text-ink-2 tabular-nums">
                          {rangeText}
                        </span>
                      </div>
                      {group.localizedMotto && (
                        <span className="font-body text-body-sm text-ink-2 truncate">
                          {group.localizedMotto}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full font-label text-[11px] sm:text-label-md shrink-0 whitespace-nowrap ${
                      isCurrentGroup
                        ? 'bg-primary text-on-primary shadow-xs'
                        : groupCleared
                        ? 'bg-success text-on-success'
                        : 'bg-surface-2 text-ink-2'
                    }`}
                  >
                    {isCurrentGroup
                      ? currentLocalizedRank
                      : groupCleared
                      ? t('ranks.status.cleared')
                      : t('ranks.status.locked')}
                  </span>
                </div>

                {/* 3 Sub-levels: Mobile-safe vertical stack inside each cell */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {group.localizedLevels.map((lvl) => {
                    const isExactCurrent = lvl.title === currentTier.title;
                    const lvlReached = stats.elo >= lvl.minElo;
                    const thresholdText =
                      lvl.minElo === NOVICE_STARTING_ELO
                        ? `${lvl.minElo} · ${t('ranks.status.start')}`
                        : `${lvl.minElo}+`;
                    return (
                      <div
                        key={lvl.title}
                        className={`px-2 py-2 sm:px-2.5 sm:py-1.5 rounded-xl border flex flex-col sm:flex-row items-center sm:justify-between text-center sm:text-left gap-0.5 text-[11px] sm:text-xs tabular-nums ${
                          isExactCurrent
                            ? 'btn-imperial-walnut border-gold font-semibold'
                            : lvlReached
                            ? 'bg-primary-soft/75 text-primary border-primary/30'
                            : 'bg-surface-2/60 text-ink-2 border-line/80'
                        }`}
                      >
                        <span className="truncate max-w-full font-medium">{lvl.localizedTitle}</span>
                        <span className={isExactCurrent ? 'text-[#FCE2A6] text-[10px] sm:text-xs' : 'opacity-80 text-[10px] sm:text-xs'}>
                          {thresholdText}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 4. Three-Tier Medals Collection (Bronze / Silver / Gold) */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
            />
            <h3 className="font-headline text-headline-sm text-ink">
              {t('gameProfile.honorsTitle')}
            </h3>
          </div>
          <div className="flex items-center gap-3 flex-wrap font-label text-[12px] tabular-nums">
            <span className="inline-flex items-center gap-1 text-[#7A4E0B] font-semibold">
              <MiniTierMedal tier="gold" className="w-4 h-[18px]" />
              <span>{t('profile.gold', { count: goldCount })}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[#354152] font-semibold">
              <MiniTierMedal tier="silver" className="w-4 h-[18px]" />
              <span>{t('profile.silver', { count: silverCount })}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[#6B401B] font-semibold">
              <MiniTierMedal tier="bronze" className="w-4 h-[18px]" />
              <span>{t('profile.bronze', { count: bronzeCount })}</span>
            </span>
            {lostCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[#A63631] font-semibold">
                <MiniTierMedal tier="lost" className="w-4 h-[18px]" />
                <span>{t('profile.lost', { count: lostCount })}</span>
              </span>
            )}
            <span className="text-ink-2">
              {t('gameProfile.honorsProgress', {
                unlocked: unlockedCount,
                total: gameBadges.length,
              })}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {(['all', 'combat', 'milestone', 'habit'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setBadgeCategory(cat)}
              className={`min-h-[38px] w-full px-[clamp(5px,1.8vw,10px)] py-1.5 rounded-xl font-label text-[clamp(11px,2.9vw,13px)] text-center truncate cursor-pointer transition-all ${
                badgeCategory === cat
                  ? 'btn-imperial-walnut font-semibold'
                  : 'imperial-card text-ink-2 hover:text-ink'
              }`}
            >
              {cat === 'all' ? t('gameProfile.allMedals') : getLocalizedBadgeCategory(t, cat)}
            </button>
          ))}
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleBadges.map((badge) => (
            <BadgeCard key={badge.id} badge={badge} />
          ))}
        </ul>
      </section>

      {/* 5. Filtered Match History strictly for this Game */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
            />
            <h3 className="font-headline text-headline-sm text-ink truncate">
              {t('gameProfile.recordsTitle', { name: gameShortName })}
            </h3>
          </div>
          {!isVisitor && (
            <button
              type="button"
              onClick={onStartMatch}
              className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface border border-line text-ink font-label text-label-md hover:bg-primary-soft cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{t('gameProfile.playAgain')}</span>
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            </button>
          )}
        </div>

        {gameRecords.length === 0 ? (
          <div className="imperial-card rounded-2xl p-6 text-center font-body text-body-md text-ink-2">
            {t('gameProfile.emptyRecords', { name: gameShortName })}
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
              const localizedOpponentRank = getLocalizedRankTitle(t, rec.opponentRank);

              return (
                <li key={rec.id} className="flex items-center gap-2 pr-2.5 hover:bg-primary-soft/35 transition-colors duration-150">
                  <button
                    type="button"
                    onClick={() => onOpenReview(rec)}
                    className="flex-1 min-w-0 text-left px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer"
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
                          className="text-title-md"
                        />
                        <span className="font-body text-body-sm text-ink-2 tabular-nums truncate">
                          {t('common.opponent')}: {rec.opponentName} ({localizedOpponentRank}) · {formatMatchTimestamp(rec.createdAt, rec.date, i18n.language)} · {rec.duration}
                        </span>
                      </div>
                    </div>
                    <span className={`font-label text-label-md sm:text-label-lg tabular-nums shrink-0 ${resColor}`}>
                      {resText}
                    </span>
                  </button>
                  {onInspectOpponent && !isPracticeBotIdentity(rec.opponentUid, rec.opponentName) && (
                    <button
                      type="button"
                      onClick={() => onInspectOpponent(rec.opponentName, rec.opponentUid)}
                      aria-label={`${t('social.addFriend')} ${rec.opponentName}`}
                      title={t('social.viewProfile')}
                      className="w-10 h-10 rounded-full bg-surface border border-line text-primary hover:bg-primary-soft inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">person_add</span>
                    </button>
                  )}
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
