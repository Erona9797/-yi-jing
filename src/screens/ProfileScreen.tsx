import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { GAME_META, GAME_ORDER } from '../data/initialData';
import { getLocalizedProfileTagLabel, sanitizeProfileTags } from '../data/profileTags';
import {
  getLocalizedProfileHonorTitle,
  getLocalizedRankTitle,
} from '../i18n/gameTerms';
import type {
  ActivityItem,
  BadgeCategory,
  GameProfileStats,
  GameType,
  MatchRecord,
  RankBadge,
  UserProfile,
} from '../types';
import { ResilientImage } from '../components/ResilientImage';
import { BadgeCard } from '../components/BadgeCard';
import { MatchVsTitle } from '../components/MatchVsTitle';
import { MiniTierMedal } from '../components/MedalArt';
import {
  filterBadgesForGame,
  filterCrossGameBadges,
  isBadgeLost,
} from '../utils/badgeSystem';
import { formatSignedElo } from '../utils/eloRanking';
import { isPracticeBotIdentity } from '../utils/practiceBot';
import { formatMatchTimestamp, formatRelativeTime } from '../utils/timeFormat';

interface ProfileScreenProps {
  profile: UserProfile;
  gameStats: Record<GameType, GameProfileStats>;
  badges: RankBadge[];
  records: MatchRecord[];
  activities: ActivityItem[];
  onOpenGameProfile: (gameType: GameType) => void;
  onOpenReview: (record: MatchRecord) => void;
  onInspectOpponent?: (opponentName: string, opponentUid?: string) => void;
  showOnlineStatus?: boolean;
  isOnline?: boolean;
  visitorActionSlot?: ReactNode;
}

export function ProfileScreen({
  profile,
  gameStats,
  badges,
  records,
  activities,
  onOpenGameProfile,
  onOpenReview,
  onInspectOpponent,
  showOnlineStatus = false,
  isOnline = false,
  visitorActionSlot,
}: ProfileScreenProps) {
  const { t, i18n } = useTranslation();
  const mostPlayedGame =
    GAME_ORDER.reduce<GameType>(
      (best, g) => (gameStats[g].totalGames > gameStats[best].totalGames ? g : best),
      'xiangqi'
    ) ?? 'xiangqi';
  const [recordFilter, setRecordFilter] = useState<'all' | GameType>('all');
  const [visibleRecordsCount, setVisibleRecordsCount] = useState(10);
  const [badgeGameScope, setBadgeGameScope] = useState<GameType>(mostPlayedGame);
  const [badgeCategory, setBadgeCategory] = useState<'all' | BadgeCategory>('all');
  const [, setTimeTick] = useState(0);

  useEffect(() => {
    setVisibleRecordsCount(10);
  }, [recordFilter]);

  useEffect(() => {
    const id = window.setInterval(() => setTimeTick((n) => n + 1), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const unlockedTotal = badges.filter((b) => b.unlocked).length;
  const goldCount = badges.filter((b) => b.tier === 'gold').length;
  const silverCount = badges.filter((b) => b.tier === 'silver').length;
  const bronzeCount = badges.filter((b) => b.tier === 'bronze').length;
  const lostCount = badges.filter(isBadgeLost).length;
  const crossGameBadges = filterCrossGameBadges(badges);
  const scopedGameBadges = filterBadgesForGame(badges, badgeGameScope);
  const visibleBadges =
    badgeCategory === 'all'
      ? scopedGameBadges
      : scopedGameBadges.filter((b) => b.category === badgeCategory);
  const filteredRecords =
    recordFilter === 'all' ? records : records.filter((r) => r.gameType === recordFilter);

  const nationalityLabel = profile.nationality
    ? t(`nationalities.${profile.nationality}`, { defaultValue: profile.nationality })
    : null;

  const categoryLabel = (cat: BadgeCategory) =>
    cat === 'combat'
      ? t('profile.catCombat')
      : cat === 'milestone'
      ? t('profile.catMilestone')
      : t('profile.catHabit');

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* 1. Imperial Obsidian Player Crest Header */}
      <section className="relative overflow-hidden w-full imperial-obsidian rounded-2xl p-4 sm:p-6 text-[#FFF6DE] flex flex-col gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-10 w-56 h-56 rounded-full bg-[radial-gradient(circle,rgba(232,195,114,0.22)_0%,transparent_70%)]"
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

        <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-4 md:gap-6 min-w-0">
          {/* Left: Avatar + Name + Rank & Nationality */}
          <div className="flex items-center gap-3.5 min-w-0 md:shrink-0 md:max-w-[44%]">
            <div className="relative shrink-0">
              <div className="p-[2.5px] rounded-full bg-gradient-to-br from-[#F3D180] via-[#C18931] to-[#6E4916] shadow-md">
                <ResilientImage
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="w-15 h-15 sm:w-16 sm:h-16 rounded-full object-cover border border-[#FFF4D6]/60"
                />
              </div>
              {showOnlineStatus && (
                <span
                  title={isOnline ? t('social.online') : t('social.offline')}
                  className={`absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full ring-2 ring-[#1A120A] ${
                    isOnline ? 'bg-emerald-400' : 'bg-[#8E7B62]'
                  }`}
                />
              )}
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="font-headline text-headline-md sm:text-headline-lg text-[#FFF9E8] truncate leading-tight">
                  {profile.name}
                </h2>
                {showOnlineStatus && (
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-label font-semibold shrink-0 ${
                      isOnline
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                        : 'bg-white/10 text-[#C9B391]'
                    }`}
                  >
                    {isOnline ? t('social.online') : t('social.offline')}
                  </span>
                )}
              </div>
              <p className="font-body text-body-sm sm:text-body-md text-[#E3CFAF] truncate">
                {t('common.brandDefault')} · {getLocalizedProfileHonorTitle(t, profile.rankTitle)}
                {nationalityLabel ? ` · ${nationalityLabel}` : ''}
              </p>
            </div>
          </div>

          {/* Right: Bio + Personality Tags */}
          {(() => {
            const validTags = sanitizeProfileTags(profile.tags);
            const hasBio = Boolean(profile.bio && profile.bio.trim());
            const hasTags = validTags.length > 0;
            if (!hasBio && !hasTags) return null;
            return (
              <div className="flex-1 min-w-0 flex flex-col justify-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-[#E9C479]/22 md:pl-6">
                {hasBio && (
                  <p className="font-body text-[13.5px] sm:text-[14px] text-[#E6D3B3] leading-relaxed line-clamp-3">
                    {profile.bio}
                  </p>
                )}
                {hasTags && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {validTags.map((tagId) => (
                      <span
                        key={tagId}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#E9C479]/12 border border-[#E9C479]/35 text-[#F6DFA8] font-label text-[11.5px] leading-snug"
                      >
                        # {getLocalizedProfileTagLabel(tagId, i18n.language)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Career Totals Across 8 Games */}
        <div className="relative z-10 grid grid-cols-3 gap-2 border-t border-[#E9C479]/25 pt-3.5">
          <div className="rounded-xl bg-white/5 border border-[#E9C479]/18 py-2 px-1.5 flex flex-col items-center text-center gap-0.5">
            <span className="font-headline text-headline-sm sm:text-headline-md text-[#FCE2A6] tabular-nums">
              {profile.totalGames}
            </span>
            <span className="font-label text-[11px] text-[#E0C89B] truncate max-w-full">
              {t('profile.totalEightGames')}
            </span>
          </div>
          <div className="rounded-xl bg-white/5 border border-[#E9C479]/18 py-2 px-1.5 flex flex-col items-center text-center gap-0.5">
            <span className="font-headline text-headline-sm sm:text-headline-md text-[#FFF9E8] tabular-nums">
              {profile.winRate}%
            </span>
            <span className="font-label text-[11px] text-[#E0C89B] truncate max-w-full">
              {t('profile.overallWinRate')}
            </span>
          </div>
          <div className="rounded-xl bg-white/5 border border-[#E9C479]/18 py-2 px-1.5 flex flex-col items-center text-center gap-0.5">
            <span className="font-headline text-headline-sm sm:text-headline-md text-[#FFF9E8] tabular-nums">
              {unlockedTotal} / {badges.length}
            </span>
            <span className="font-label text-[11px] text-[#E0C89B] truncate max-w-full">
              {t('profile.unlockedMedals')}
            </span>
          </div>
        </div>
      </section>

      {visitorActionSlot}

      {/* 2. Per-Game Ranks */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
            />
            <h2 className="font-headline text-headline-sm text-ink truncate">
              {t('profile.gameRanksTitle')}
            </h2>
          </div>
          <span className="font-label text-[11px] sm:text-label-md text-ink-2 shrink-0">
            {t('profile.tapForDetails')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {GAME_ORDER.map((gameType) => {
            const meta = GAME_META[gameType];
            const st = gameStats[gameType];
            const gName = t(`games.${gameType}.name`, { defaultValue: meta.name });
            return (
              <button
                key={gameType}
                type="button"
                onClick={() => onOpenGameProfile(gameType)}
                className="w-full text-left imperial-card rounded-2xl p-3.5 sm:p-4 hover:border-[#B98635] active:scale-[0.99] transition-all duration-150 flex flex-col gap-3 cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-[2px] rounded-full bg-gradient-to-br from-[#ECC774] via-[#B7812D] to-[#6B4817] shrink-0">
                      <ResilientImage
                        src={meta.imageUrl}
                        alt={gName}
                        className="w-11 h-11 rounded-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-ink truncate group-hover:text-primary transition-colors">
                        {gName}
                      </span>
                      <span className="font-label text-label-md text-primary truncate">
                        {getLocalizedRankTitle(t, st.rankTitle, st.elo)}
                      </span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-ink-2 group-hover:text-primary transition-colors shrink-0">
                    chevron_right
                  </span>
                </div>

                <div className="grid grid-cols-3 divide-x divide-line/80 border-t border-line/80 pt-2.5 text-center">
                  <div className="flex flex-col">
                    <span className="font-title text-title-md text-ink tabular-nums">{st.elo}</span>
                    <span className="font-label text-[11px] text-ink-2">
                      {t('profile.eloScore')}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-title text-title-md text-ink tabular-nums">
                      {st.winRate}%
                    </span>
                    <span className="font-label text-[11px] text-ink-2">
                      {t('common.winRate')}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-title text-title-md text-ink tabular-nums">
                      {st.totalGames}
                    </span>
                    <span className="font-label text-[11px] text-ink-2">
                      {t('profile.matchCount')}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Honors Gallery (Cross-Game + Isolated Per-Game Medals) */}
      <section className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
            />
            <h2 className="font-headline text-headline-sm text-ink">
              {t('profile.honorsGallery')}
            </h2>
          </div>
          <div className="flex items-center gap-3 font-label text-[12px] tabular-nums">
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
          </div>
        </div>

        {/* Cross-Game Comprehensive Honors (All-Rounder) */}
        {crossGameBadges.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-md text-gold-deep font-semibold">
              {t('profile.crossGameHonors')}
            </span>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {crossGameBadges.map((badge) => (
                <BadgeCard key={badge.id} badge={badge} showGameScope />
              ))}
            </ul>
          </div>
        )}

        {/* Per-Game Isolated Honors */}
        <div className="flex flex-col gap-2.5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-ink-2 font-semibold">
              {t('profile.perGameHonors')}
            </span>
            <span className="font-label text-[11px] text-ink-2 tabular-nums">
              {scopedGameBadges.filter((b) => b.unlocked).length} / {scopedGameBadges.length}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {GAME_ORDER.map((g) => {
              const gBadges = filterBadgesForGame(badges, g);
              const gUnlocked = gBadges.filter((b) => b.unlocked).length;
              const active = badgeGameScope === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setBadgeGameScope(g)}
                  className={`min-h-[38px] px-[clamp(8px,2.4vw,12px)] py-1.5 rounded-xl font-label text-[clamp(11px,2.9vw,13px)] flex items-center justify-between gap-1.5 cursor-pointer transition-all ${
                    active
                      ? 'btn-imperial-walnut font-semibold'
                      : 'imperial-card text-ink-2 hover:text-ink'
                  }`}
                >
                  <span className="truncate">
                    {t(`games.${g}.shortName`, { defaultValue: GAME_META[g].shortName })}
                  </span>
                  <span
                    className={`tabular-nums text-[clamp(10px,2.6vw,11.5px)] shrink-0 ${
                      active ? 'text-[#FCE2A6]' : 'text-ink-2/80'
                    }`}
                  >
                    {gUnlocked}/{gBadges.length}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
            {(['all', 'combat', 'milestone', 'habit'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setBadgeCategory(cat)}
                className={`min-h-[38px] w-full px-[clamp(6px,2vw,10px)] py-1.5 rounded-xl font-label text-[clamp(11px,2.9vw,13px)] text-center truncate cursor-pointer transition-all ${
                  badgeCategory === cat
                    ? 'btn-imperial-walnut font-semibold'
                    : 'imperial-card text-ink-2 hover:text-ink'
                }`}
              >
                {cat === 'all'
                  ? t('profile.catAll', { count: scopedGameBadges.length })
                  : categoryLabel(cat)}
              </button>
            ))}
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {visibleBadges.map((badge) => (
              <BadgeCard key={badge.id} badge={badge} showGameScope />
            ))}
          </ul>
        </div>
      </section>

      {/* 4. Match History with Filter Bar */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
            />
            <h2 className="font-headline text-headline-sm text-ink truncate">
              {t('profile.matchHistory')}
            </h2>
            <span
              role="status"
              className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-primary-soft text-on-primary-soft font-label text-label-sm tabular-nums shrink-0"
            >
              {filteredRecords.length}
            </span>
          </div>
          {recordFilter !== 'all' && (
            <button
              type="button"
              onClick={() => onOpenGameProfile(recordFilter)}
              className="min-h-[36px] inline-flex items-center gap-0.5 px-3 py-1 rounded-full bg-surface border border-line text-ink font-label text-label-md hover:bg-primary-soft cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>
                {t('profile.enterGamePage', {
                  name: t(`games.${recordFilter}.shortName`, {
                    defaultValue: GAME_META[recordFilter].shortName,
                  }),
                })}
              </span>
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            </button>
          )}
        </div>

        {/* Game Filter Grid (9 items = exact 3x3 on mobile/tablet, 1x9 on desktop — zero orphans) */}
        <div className="grid grid-cols-3 lg:grid-cols-9 gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setRecordFilter('all')}
            className={`min-h-[38px] w-full px-2 py-1.5 rounded-xl font-label text-[12px] sm:text-label-md text-center truncate cursor-pointer transition-all ${
              recordFilter === 'all'
                ? 'btn-imperial-walnut font-semibold'
                : 'imperial-card text-ink-2 hover:text-ink'
            }`}
          >
            {t('common.all')}
          </button>
          {GAME_ORDER.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setRecordFilter(g)}
              className={`min-h-[38px] w-full px-2 py-1.5 rounded-xl font-label text-[12px] sm:text-label-md text-center truncate cursor-pointer transition-all ${
                recordFilter === g
                  ? 'btn-imperial-walnut font-semibold'
                  : 'imperial-card text-ink-2 hover:text-ink'
              }`}
            >
              {t(`games.${g}.shortName`, { defaultValue: GAME_META[g].shortName })}
            </button>
          ))}
        </div>

        {filteredRecords.length === 0 ? (
          <div className="imperial-card rounded-2xl p-6 text-center font-body text-body-md text-ink-2">
            {t('profile.noRecords')}
          </div>
        ) : (
          <div className="imperial-card rounded-2xl overflow-hidden">
            <ul className="divide-y divide-line/80">
              {filteredRecords.slice(0, visibleRecordsCount).map((rec) => {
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
                <li key={rec.id} className="flex items-center gap-2 pr-2.5 hover:bg-primary-soft/35 transition-colors duration-150">
                  <button
                    type="button"
                    onClick={() => onOpenReview(rec)}
                    className="flex-1 min-w-0 text-left px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex items-center -space-x-2.5 shrink-0">
                        <ResilientImage
                          src={profile.avatarUrl}
                          alt={profile.name}
                          className="relative z-10 w-9 h-9 rounded-full object-cover border border-[#C99C4F] ring-2 ring-surface"
                        />
                        <ResilientImage
                          src={rec.opponentAvatar}
                          alt={rec.opponentName}
                          className="w-9 h-9 rounded-full object-cover border border-[#D4B98C] ring-2 ring-surface"
                        />
                      </div>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <MatchVsTitle
                          matchTitle={rec.matchTitle || rec.title}
                          playerName={profile.name}
                          opponentName={rec.opponentName}
                          className="text-title-md"
                        />
                        <span className="font-body text-body-sm text-ink-2 tabular-nums truncate">
                          {t('common.opponent')}：{rec.opponentName} ({getLocalizedRankTitle(t, rec.opponentRank)}) · {formatMatchTimestamp(rec.createdAt, rec.date, i18n.language)} ·{' '}
                          {rec.duration}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`font-label text-label-md sm:text-label-lg tabular-nums shrink-0 ${resColor}`}
                    >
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
            {filteredRecords.length > visibleRecordsCount && (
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

      {/* 5. Activity Timeline */}
      <section
        aria-label={t('profile.recentActivity')}
        className="imperial-card rounded-2xl p-4"
      >
        {activities.length === 0 ? (
          <p className="text-center py-2 font-body text-body-sm sm:text-body-md text-ink-2">
            {t('profile.noActivities')}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {activities.map((act) => (
              <li key={act.id} className="flex items-center gap-3">
                <span
                  className="w-2.5 h-2.5 rounded-full bg-gold-deep shrink-0"
                  aria-hidden="true"
                />
                <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
                  <span className="font-body text-body-sm sm:text-body-md text-ink truncate">
                    {act.text}
                  </span>
                  <span className="font-label text-[11px] sm:text-label-md text-ink-2 shrink-0 tabular-nums">
                    {formatRelativeTime(act.createdAt, act.timeAgo, i18n.language)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
