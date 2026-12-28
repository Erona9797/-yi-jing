import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatedModal } from '../components/AnimatedOverlay';
import { GAME_META } from '../data/initialData';
import { getLocalizedRankTitle, getLocalizedSiteBrand } from '../i18n/gameTerms';
import type {
  ActiveRoute,
  GameProfileStats,
  GameType,
  SiteConfig,
  UserProfile,
} from '../types';
import {
  ActiveMatchResumeCard,
  type ActiveMatchResumeInfo,
} from '../components/ActiveMatchResumeCard';
import { BrandLogo } from '../components/BrandLogo';
import { HeaderActionIcon, NavTabIcon } from '../components/NavTabIcon';
import { ResilientImage } from '../components/ResilientImage';

interface LobbyHeaderProps {
  profile: UserProfile;
  unreadCount: number;
  siteConfig: SiteConfig;
  isAdmin?: boolean;
  adminBadgeCount?: number;
  onOpenNotifications: () => void;
  onNavigate: (route: ActiveRoute) => void;
}

export function LobbyHeader({
  profile,
  unreadCount,
  siteConfig,
  isAdmin = false,
  adminBadgeCount = 0,
  onOpenNotifications,
  onNavigate,
}: LobbyHeaderProps) {
  const { t } = useTranslation();
  const brand = getLocalizedSiteBrand(t, siteConfig);

  return (
    <header className="sticky top-0 z-30 imperial-topbar backdrop-blur-md px-page-margin sm:px-5 md:px-6 py-2.5 flex items-center justify-between gap-3">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-4 h-[1px] bg-gradient-to-r from-transparent via-[#D7A74E]/80 to-transparent"
      />
      <div className="flex items-center gap-2.5 min-w-0">
        <BrandLogo size="sm" customSrc={siteConfig.logoUrl} />
        <div className="flex flex-col min-w-0">
          <h1 className="font-serif text-[20px] sm:text-[22px] font-bold tracking-[0.14em] text-[#231507] leading-tight truncate">
            {brand.siteName}
          </h1>
          <span className="font-label text-[11px] sm:text-label-md text-[#855C22] tabular-nums truncate">
            {t('lobby.headerSummary', {
              halls: siteConfig.enabledGames.length,
              games: profile.totalGames,
            })}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            aria-label={t('nav.admin')}
            title={t('nav.admin')}
            className="relative inline-flex items-center justify-center gap-1.5 h-11 px-3 sm:px-3.5 rounded-full bg-gradient-to-br from-[#2B1D10] via-[#1C1209] to-[#110A05] border border-[#D7A64E]/80 text-[#FCE29E] shadow-[0_3px_10px_rgba(32,19,7,0.22),inset_0_1px_0_rgba(255,238,190,0.26)] hover:brightness-110 active:scale-95 transition-all cursor-pointer"
          >
            <NavTabIcon id="admin" active className="w-[18px] h-[18px] shrink-0" />
            <span className="hidden sm:inline font-label text-label-md font-bold tracking-wide">
              {t('nav.adminShort')}
            </span>
            {adminBadgeCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-b from-[#C6423C] to-[#942925] text-white text-[10px] font-bold flex items-center justify-center leading-none tabular-nums ring-2 ring-[#FAF3E6] shadow-xs"
              >
                {adminBadgeCount > 99 ? '99+' : adminBadgeCount}
              </span>
            )}
          </button>
        )}
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label={t('common.notifications')}
          className="relative inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer"
        >
          <HeaderActionIcon kind="notifications" className="w-[19px] h-[19px]" />
          {unreadCount > 0 && (
            <>
              <span
                aria-hidden="true"
                className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-gradient-to-b from-[#C6423C] to-[#942925] text-white text-[10px] font-bold flex items-center justify-center leading-none tabular-nums ring-2 ring-[#FAF3E6] shadow-xs"
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
              <span className="sr-only">
                {t('lobby.unreadNotice', { count: unreadCount })}
              </span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          aria-label={t('common.settings')}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer"
        >
          <HeaderActionIcon kind="settings" className="w-[19px] h-[19px]" />
        </button>
      </div>
    </header>
  );
}

interface LobbyScreenProps {
  gameStats: Record<GameType, GameProfileStats>;
  siteConfig: SiteConfig;
  activeMatch?: ActiveMatchResumeInfo | null;
  onResumeActiveMatch?: () => void;
  onOpenGameHub: (gameType: GameType) => void;
}

export function LobbyScreen({
  gameStats,
  siteConfig,
  activeMatch = null,
  onResumeActiveMatch,
  onOpenGameHub,
}: LobbyScreenProps) {
  const { t } = useTranslation();
  const brand = getLocalizedSiteBrand(t, siteConfig);
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <>
      {/* Site-wide Admin Announcement Banner */}
      {siteConfig.announcementEnabled && siteConfig.announcementText.trim().length > 0 && (
        <section
          role="status"
          aria-label={t('lobby.announcement')}
          className="rounded-2xl bg-gradient-to-r from-[#FBF2DC] via-[#F6E8C6] to-[#FBF2DC] border border-[#D4A857]/70 px-4 py-3 flex items-start gap-2.5 text-[#3B240A] shadow-xs"
        >
          <span className="material-symbols-outlined text-[20px] text-[#8F5B14] shrink-0 mt-0.5">
            campaign
          </span>
          <p className="font-body text-body-md leading-snug">{siteConfig.announcementText}</p>
        </section>
      )}

      {/* Grand Imperial Obsidian Brand Showcase (zero frame around BrandLogo) */}
      <section
        aria-label={brand.siteName}
        className="relative overflow-hidden rounded-2xl imperial-obsidian px-4 py-5 sm:px-7 sm:py-6 flex items-center gap-4 sm:gap-5"
      >
        {/* Subtle Warm Gold Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-[radial-gradient(circle,rgba(232,195,114,0.22)_0%,transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-10 w-44 h-44 rounded-full bg-[radial-gradient(circle,rgba(200,147,59,0.16)_0%,transparent_72%)]"
        />
        {/* Engraved Corner Filigree */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2 w-3.5 h-3.5 border-t border-l border-[#E8C472]/70 rounded-tl-sm"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 right-2 w-3.5 h-3.5 border-t border-r border-[#E8C472]/70 rounded-tr-sm"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-2 w-3.5 h-3.5 border-b border-l border-[#E8C472]/70 rounded-bl-sm"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 w-3.5 h-3.5 border-b border-r border-[#E8C472]/70 rounded-br-sm"
        />

        <div className="relative z-10 shrink-0">
          <BrandLogo size="xl" customSrc={siteConfig.logoUrl} />
        </div>
        <div className="relative z-10 flex flex-col gap-1.5 min-w-0">
          <h2 className="font-serif text-[25px] sm:text-[31px] font-bold tracking-[0.18em] text-[#FAF0DC] leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
            {brand.siteName}
          </h2>
          <div className="w-14 h-[1.5px] bg-gradient-to-r from-[#E6BE6C] to-transparent" />
          <p className="font-body text-body-sm sm:text-body-md text-[#D9C7A8] leading-snug">
            {brand.siteSubtitle}
          </p>
        </div>
      </section>

      {/* Active Ongoing Match — Resume Match Card */}
      {activeMatch && onResumeActiveMatch && (
        <ActiveMatchResumeCard match={activeMatch} onResume={onResumeActiveMatch} />
      )}

      {/* Section Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
          />
          <h2 className="font-headline text-headline-sm text-ink truncate">
            {t('lobby.selectHall')}
          </h2>
          <span className="font-label text-label-md text-ink-2 tabular-nums shrink-0">
            {t('lobby.hallCount', { count: siteConfig.enabledGames.length })}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setRulesOpen(true)}
          className="min-h-[38px] inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-full bg-surface border border-[#D4B98C] text-ink font-label text-label-md shadow-xs hover:bg-primary-soft active:scale-95 transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[16px] text-gold-deep" aria-hidden="true">
            workspace_premium
          </span>
          <span>{t('lobby.seasonRules')}</span>
        </button>
      </div>

      {/* Ornate Imperial Chess Hall Cards */}
      <section
        className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4"
        aria-label={t('lobby.hallListAria')}
      >
        {siteConfig.enabledGames.map((gameType) => {
          const meta = GAME_META[gameType];
          const stats = gameStats[gameType];
          const gameName = t(`games.${gameType}.name`, { defaultValue: meta.name });
          const gameSubtitle = t(`games.${gameType}.subtitle`, { defaultValue: meta.subtitle });
          const eraTag = t(`games.${gameType}.eraTag`, { defaultValue: meta.eraTag });
          const localizedRank = getLocalizedRankTitle(t, stats.rankTitle, stats.elo);

          return (
            <button
              key={gameType}
              type="button"
              onClick={() => onOpenGameHub(gameType)}
              className="relative overflow-hidden w-full text-left imperial-card rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:border-[#B98635] hover:shadow-[0_10px_26px_rgba(74,47,16,0.14)] active:scale-[0.985] transition-all duration-150 cursor-pointer group"
            >
              {/* Subtle Gilded Top Edge Highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#D8AC5C]/65 to-transparent opacity-70 group-hover:opacity-100 transition-opacity"
              />

              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                {/* Gilded Artwork Medallion */}
                <div className="relative shrink-0 p-[2.5px] rounded-full bg-gradient-to-br from-[#ECC774] via-[#B7812D] to-[#6B4817] shadow-[0_4px_12px_rgba(52,33,12,0.22)]">
                  <ResilientImage
                    src={meta.imageUrl}
                    alt={gameName}
                    fetchPriority="high"
                    className="w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-full object-cover border border-[#FFF4D6]/60"
                  />
                </div>

                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <span className="font-label text-[10px] sm:text-[11px] text-gold-deep tracking-wider uppercase truncate">
                    {eraTag}
                  </span>
                  <h3 className="font-headline text-[17px] sm:text-headline-sm text-ink truncate group-hover:text-primary transition-colors leading-snug">
                    {gameName}
                  </h3>
                  <span className="font-body text-body-sm text-ink-2 truncate">
                    {gameSubtitle}
                  </span>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-label text-[11px] sm:text-label-md tabular-nums">
                    <span className="text-primary font-bold truncate max-w-[140px]">
                      {localizedRank}
                    </span>
                    <span className="text-line" aria-hidden="true">·</span>
                    <span className="text-ink-2">Elo {stats.elo}</span>
                    <span className="text-line" aria-hidden="true">·</span>
                    <span className="text-success font-semibold">{stats.winRate}%</span>
                  </div>
                </div>
              </div>

              <span className="w-9 h-9 rounded-full bg-surface-2/75 border border-line/80 group-hover:bg-primary group-hover:border-primary group-hover:text-on-primary text-ink-2 inline-flex items-center justify-center transition-colors shrink-0">
                <span className="material-symbols-outlined text-[19px]">chevron_right</span>
              </span>
            </button>
          );
        })}
      </section>

      {/* Season Rules Bottom-Sheet / Modal */}
      <AnimatedModal
        open={rulesOpen}
        variant="sheet"
        backdropClassName="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#140D07]/60 backdrop-blur-xs"
        scrollWrapperClassName="min-h-full flex items-end sm:items-center justify-center p-0 sm:px-4 sm:pt-12 sm:pb-10"
        cardClassName="w-full max-w-md imperial-card rounded-t-3xl sm:rounded-2xl px-6 pt-6 pb-[max(2rem,calc(env(safe-area-inset-bottom)+1.25rem))] shadow-2xl flex flex-col gap-4 max-h-[82dvh]"
        role="dialog"
        ariaLabelledBy="season-rules-title"
        onBackdropClick={() => setRulesOpen(false)}
      >
              <div className="sm:hidden w-10 h-1 rounded-full bg-line mx-auto -mt-2 shrink-0" />
              <div className="flex items-center justify-between gap-2 shrink-0">
                <h2 id="season-rules-title" className="font-headline text-headline-md text-ink">
                  {t('lobby.seasonRulesTitle', { siteName: brand.siteName })}
                </h2>
                <button
                  type="button"
                  onClick={() => setRulesOpen(false)}
                  aria-label={t('common.closeWindow')}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-2 text-ink cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
              <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1.5 pb-5 flex flex-col gap-3 font-body text-body-md text-ink-2">
                {brand.seasonRules.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined material-symbols-filled text-gold-deep text-[18px] mt-0.5 shrink-0">
                      check_circle
                    </span>
                    <span className="leading-relaxed">{rule}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                className="w-full min-h-[46px] py-2.5 px-4 rounded-xl btn-imperial-gold font-label text-label-lg cursor-pointer shrink-0"
              >
                {t('lobby.gotIt')}
              </button>
      </AnimatedModal>
    </>
  );
}
