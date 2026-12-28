import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { getLocalizedNotification } from '../i18n/gameTerms';
import type { ActiveRoute, NotificationItem } from '../types';
import { BrandLogo } from './BrandLogo';
import { NavTabIcon, type NavIconId } from './NavTabIcon';
import { AnimatedModal } from './AnimatedOverlay';

type NavTabId = NavIconId;

interface AppShellProps {
  activeTab: NavTabId;
  onNavigate: (route: ActiveRoute) => void;
  header: ReactNode;
  topBanner?: ReactNode;
  children: ReactNode;
  notificationsOpen: boolean;
  onCloseNotifications: () => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  siteName: string;
  sidebarTagline: string;
  customLogoUrl?: string;
  accountName?: string | null;
  isAdmin?: boolean;
  socialBadgeCount?: number;
  adminBadgeCount?: number;
}

const BASE_NAV_ITEMS: {
  id: NavTabId;
  labelKey: string;
  mobileLabelKey: string;
}[] = [
  { id: 'lobby', labelKey: 'nav.lobby', mobileLabelKey: 'nav.lobby' },
  { id: 'academy', labelKey: 'nav.academy', mobileLabelKey: 'nav.academy' },
  { id: 'social', labelKey: 'nav.social', mobileLabelKey: 'nav.social' },
  { id: 'profile', labelKey: 'nav.profile', mobileLabelKey: 'nav.profile' },
  { id: 'settings', labelKey: 'nav.settings', mobileLabelKey: 'nav.settings' },
];

const ADMIN_NAV_ITEM = {
  id: 'admin' as NavTabId,
  labelKey: 'nav.admin',
  mobileLabelKey: 'nav.adminShort',
};

export function AppShell({
  activeTab,
  onNavigate,
  header,
  topBanner,
  children,
  notificationsOpen,
  onCloseNotifications,
  notifications,
  onMarkNotificationRead,
  onMarkAllRead,
  siteName,
  sidebarTagline,
  customLogoUrl,
  accountName,
  isAdmin = false,
  socialBadgeCount = 0,
  adminBadgeCount = 0,
}: AppShellProps) {
  const { t } = useTranslation();
  const desktopNavItems = isAdmin ? [...BASE_NAV_ITEMS, ADMIN_NAV_ITEM] : BASE_NAV_ITEMS;
  const mobileNavItems = BASE_NAV_ITEMS;
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen text-on-background flex flex-col lg:flex-row">
      {/* Desktop Obsidian & Gold Sidebar Navigation */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-gradient-to-b from-[#21170E] via-[#17100A] to-[#110B06] border-r border-[#C89B4C]/35 p-5 justify-between text-[#F5EAD6] shadow-[4px_0_24px_rgba(18,11,5,0.24)]">
        <div className="flex flex-col gap-7">
          <button
            type="button"
            onClick={() => onNavigate('lobby')}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            <BrandLogo size="md" customSrc={customLogoUrl} />
            <div className="flex flex-col min-w-0">
              <span className="font-serif text-[23px] font-bold tracking-[0.16em] text-[#F9EBD0] leading-tight truncate group-hover:text-[#F3CE7B] transition-colors">
                {siteName}
              </span>
              <span className="font-label text-label-sm text-[#C8A874] tracking-wider truncate">
                {t('common.brandTagline')}
              </span>
            </div>
          </button>

          <div className="h-px w-full bg-gradient-to-r from-[#D5A752]/60 via-[#C89B4C]/25 to-transparent" />

          <nav aria-label={t('nav.mainNav')} className="flex flex-col gap-1.5">
            {desktopNavItems.map((item) => {
              const active = activeTab === item.id;
              const badgeCount =
                item.id === 'social'
                  ? socialBadgeCount
                  : item.id === 'admin'
                  ? adminBadgeCount
                  : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex items-center gap-3 px-4 py-3 rounded-xl font-label text-label-lg transition-all duration-150 cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-r from-[#D19E43]/24 via-[#B98229]/12 to-transparent text-[#FCE29E] border border-[#E5BC68]/45 shadow-[inset_0_1px_0_rgba(255,238,190,0.22),0_4px_14px_rgba(0,0,0,0.22)]'
                      : 'text-[#CBBBA3] border border-transparent hover:bg-white/6 hover:text-[#FFF5E1]'
                  }`}
                >
                  <NavTabIcon
                    id={item.id}
                    active={active}
                    className={`w-[22px] h-[22px] shrink-0 transition-transform duration-150 ${
                      active ? 'scale-105 drop-shadow-[0_0_6px_rgba(245,204,114,0.35)]' : ''
                    }`}
                  />
                  <span className="tracking-wide">{t(item.labelKey)}</span>
                  {badgeCount > 0 ? (
                    <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-gradient-to-b from-[#C6423C] to-[#942925] text-white text-[11px] font-bold flex items-center justify-center tabular-nums shadow-xs">
                      {badgeCount > 99 ? '99+' : badgeCount}
                    </span>
                  ) : active ? (
                    <span
                      aria-hidden="true"
                      className="ml-auto w-1.5 h-1.5 rotate-45 bg-gradient-to-br from-[#FFF0BC] to-[#C88E2E] shadow-[0_0_6px_rgba(248,214,132,0.75)]"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onNavigate(isAdmin ? 'admin' : 'profile')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/6 border border-[#C89B4C]/30 text-left hover:bg-white/10 transition-colors cursor-pointer"
          >
            <NavTabIcon
              id={isAdmin ? 'admin' : 'profile'}
              active
              className="w-[21px] h-[21px] shrink-0"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-md text-[#FFF4DE] truncate">
                {accountName || t('common.signedInPlayer')}
              </span>
              <span className="font-label text-label-sm text-[#C8AE86]">
                {isAdmin ? t('common.admin') : t('common.signedIn')}
              </span>
            </div>
          </button>
          <p className="font-label text-label-sm text-[#A89274] px-1 leading-relaxed">
            {sidebarTagline}
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-[calc(112px+env(safe-area-inset-bottom,0px))] lg:pb-16">
        <div className="w-full max-w-2xl md:max-w-3xl lg:max-w-5xl mx-auto flex-1 flex flex-col">
          {header}
          <main className="flex-1 px-page-margin sm:px-5 md:px-6 pt-4 pb-8 sm:pt-6 sm:pb-12 flex flex-col gap-5 sm:gap-6">
            {topBanner}
            {children}
          </main>
        </div>
      </div>

      {/* Sculpted Obsidian-Lacquer & Gilded Mobile Bottom Tab Bar */}
      <nav
        aria-label={t('nav.mainNav')}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-gradient-to-b from-[#24180E]/96 via-[#181009]/98 to-[#110B06] backdrop-blur-xl border-t border-[#C99B4A]/45 shadow-[0_-12px_32px_rgba(14,8,3,0.42)] pb-safe"
      >
        {/* Subtle luminous top gold filigree hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-4 h-[1.5px] bg-gradient-to-r from-transparent via-[#F0CA74]/75 to-transparent"
        />

        <ul className="max-w-lg mx-auto grid grid-cols-5 items-center gap-1 px-1.5 pt-2 pb-1.5">
          {mobileNavItems.map((item) => {
            const active = activeTab === item.id;
            const badgeCount = item.id === 'social' ? socialBadgeCount : 0;
            return (
              <li key={item.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative w-full min-h-[54px] flex flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 transition-all duration-150 cursor-pointer active:scale-95 ${
                    active
                      ? 'bg-gradient-to-b from-[#D6A44B]/24 via-[#B8822A]/10 to-transparent border border-[#E6BF6B]/40 text-[#FCE29E] shadow-[inset_0_1px_0_rgba(255,240,196,0.26),0_4px_14px_rgba(0,0,0,0.28)]'
                      : 'border border-transparent text-[#BEA788] hover:text-[#F6E8D0]'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-[3.5px] left-1/2 -translate-x-1/2 w-[6px] h-[6px] rotate-45 bg-gradient-to-br from-[#FFF3C8] to-[#C99030] shadow-[0_0_7px_rgba(248,214,132,0.85)]"
                    />
                  )}
                  <span className="relative inline-flex items-center justify-center">
                    <NavTabIcon
                      id={item.id}
                      active={active}
                      className={`w-[22px] h-[22px] transition-transform duration-150 ${
                        active ? 'scale-105 drop-shadow-[0_0_8px_rgba(246,204,114,0.42)]' : ''
                      }`}
                    />
                    {badgeCount > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-gradient-to-b from-[#C6423C] to-[#942925] text-white text-[9px] font-bold flex items-center justify-center leading-none tabular-nums ring-2 ring-[#1B120B]"
                      >
                        {badgeCount > 9 ? '9+' : badgeCount}
                      </span>
                    )}
                  </span>
                  <span
                    className={`font-label text-[11px] leading-[13px] truncate max-w-full px-0.5 tracking-[0.03em] ${
                      active ? 'font-bold text-[#FCE29E]' : 'font-medium'
                    }`}
                  >
                    {t(item.mobileLabelKey)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Notifications Bottom-Sheet / Modal */}
      <AnimatedModal
        open={notificationsOpen}
        variant="sheet"
        backdropClassName="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#140D07]/60 backdrop-blur-xs p-0 sm:p-4"
        cardClassName="w-full max-w-md imperial-card rounded-t-3xl sm:rounded-2xl px-5 pt-5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4 shadow-2xl flex flex-col gap-4 max-h-[82dvh] overflow-hidden"
        role="dialog"
        ariaLabelledBy="notif-modal-title"
        onBackdropClick={onCloseNotifications}
      >
            {/* Mobile Sheet Grabber */}
            <div className="sm:hidden w-10 h-1 rounded-full bg-line mx-auto -mt-1.5 shrink-0" />

            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <h2 id="notif-modal-title" className="font-headline text-headline-sm text-ink truncate">
                  {t('common.systemNotifications')}
                </h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary font-label text-label-sm tabular-nums shrink-0">
                    {unreadCount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="min-h-[36px] px-3 py-1 rounded-full bg-primary-soft text-on-primary-soft font-label text-label-md hover:opacity-90 cursor-pointer whitespace-nowrap"
                  >
                    {t('common.markAllRead')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCloseNotifications}
                  aria-label={t('common.closeWindow')}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-2 text-ink hover:bg-primary-soft cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            </div>

            {notifications.length === 0 ? (
              <div className="py-8 text-center font-body text-body-md text-ink-2">
                {t('common.noNotifications')}
              </div>
            ) : (
            <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain divide-y divide-line/80 -mx-1 px-1 pb-6 sm:pb-7">
              {notifications.map((n) => {
                const loc = getLocalizedNotification(t, n);
                return (
                  <li key={n.id} className="py-1.5">
                    <button
                      type="button"
                      onClick={() => onMarkNotificationRead(n.id)}
                      className={`w-full text-left rounded-xl p-3 flex flex-col gap-1 transition-colors cursor-pointer ${
                        n.read
                          ? 'hover:bg-surface-2/50'
                          : 'bg-primary-soft/55 border border-gold/40 hover:bg-primary-soft/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-title text-title-md text-ink flex items-center gap-1.5 min-w-0">
                          {!n.read && (
                            <span
                              aria-hidden="true"
                              className="w-2 h-2 rounded-full bg-gold-deep shrink-0"
                            />
                          )}
                          <span className="truncate">{loc.title}</span>
                        </span>
                        <span className="font-label text-label-sm text-ink-2 shrink-0">
                          {loc.time}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-ink-2 leading-relaxed">
                        {loc.body}
                      </p>
                      {!n.read && (
                        <span className="font-label text-label-sm text-primary mt-0.5">
                          {t('common.unread')}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
              <li aria-hidden="true" className="h-2 border-none" />
            </ul>
            )}
      </AnimatedModal>
    </div>
  );
}
