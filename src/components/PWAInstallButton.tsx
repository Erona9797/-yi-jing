import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { AnimatedModal, TOAST_BOTTOM_MOTION } from './AnimatedOverlay';

/**
 * Subtle in-app PWA installation card for the Settings screen.
 * - Automatically hides when already running in installed standalone mode.
 * - Triggers native one-tap install when Chromium fires `beforeinstallprompt`.
 * - Shows a clear visual step-by-step guide modal on iOS Safari or browsers without prompt support.
 */
export function PWAInstallCard() {
  const { t } = useTranslation();
  const { isInstallable, isInstalled, isIOS, isDesktop, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      setInstalling(true);
      try {
        await install();
      } finally {
        setInstalling(false);
      }
      return;
    }
    setGuideOpen(true);
  };

  const cardTitle = isDesktop ? t('pwa.cardTitleDesktop') : t('pwa.cardTitle');
  const cardDesc = isDesktop
    ? isInstallable
      ? t('pwa.cardDescDesktopDirect')
      : t('pwa.cardDescDesktopManual')
    : isInstallable
      ? t('pwa.cardDescDirect')
      : isIOS
        ? t('pwa.cardDescIOS')
        : t('pwa.cardDescManual');
  const guideTitle = isDesktop ? t('pwa.guideTitleDesktop') : t('pwa.guideTitle');
  const guideSubtitle = isDesktop
    ? t('pwa.guideSubtitleDesktop')
    : isIOS
      ? t('pwa.guideSubtitleIOS')
      : t('pwa.guideSubtitleGeneral');

  return (
    <>
      <section aria-label={cardTitle} className="imperial-card rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[#0B132B] border border-[#D8B467]/50 text-[#F4D58D] inline-flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">
              {isDesktop ? 'install_desktop' : isIOS ? 'ios_share' : 'install_mobile'}
            </span>
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-title text-title-md text-ink truncate">
              {cardTitle}
            </span>
            <span className="font-body text-[12px] text-ink-2 leading-snug">
              {cardDesc}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={installing}
          onClick={() => void handleAction()}
          className="min-h-[40px] px-3.5 py-2 rounded-xl btn-imperial-gold font-label text-label-sm font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
            {isInstallable ? 'download' : isDesktop ? 'desktop_windows' : 'add_to_home_screen'}
          </span>
          <span>{isInstallable ? t('pwa.installBtn') : t('pwa.guideBtn')}</span>
        </button>
      </section>

      <AnimatedModal
        open={guideOpen}
        onBackdropClick={() => setGuideOpen(false)}
        role="dialog"
        ariaLabel={guideTitle}
        backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
        cardClassName="w-full max-w-sm rounded-2xl imperial-card bg-surface border border-line px-5 pt-5 pb-7 shadow-2xl flex flex-col gap-4 max-h-[86dvh] overflow-y-auto overscroll-contain"
      >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/pwa-192x192.png?v=3"
                  alt="弈境"
                  className="w-10 h-10 object-contain shrink-0"
                />
                <div className="flex flex-col min-w-0">
                  <h3 className="font-headline text-title-md text-ink truncate">
                    {guideTitle}
                  </h3>
                  <span className="font-label text-[11px] text-ink-2 truncate">
                    {guideSubtitle}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label={t('common.close')}
                className="w-8 h-8 rounded-lg bg-surface-2 border border-line text-ink-2 hover:text-ink inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {isDesktop ? (
              <ol className="flex flex-col gap-2.5 text-body-sm text-ink">
                <li className="flex items-start gap-2.5 rounded-xl bg-background/80 border border-line/75 px-3 py-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0B132B] text-[#F4D58D] font-label text-[12px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span className="leading-relaxed">{t('pwa.desktopStep1')}</span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl bg-background/80 border border-line/75 px-3 py-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0B132B] text-[#F4D58D] font-label text-[12px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span className="leading-relaxed">{t('pwa.desktopStep2')}</span>
                </li>
              </ol>
            ) : isIOS ? (
              <ol className="flex flex-col gap-2.5 text-body-sm text-ink">
                <li className="flex items-start gap-2.5 rounded-xl bg-background/80 border border-line/75 px-3 py-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0B132B] text-[#F4D58D] font-label text-[12px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap leading-relaxed">
                    <span>{t('pwa.iosStep1')}</span>
                    <span className="material-symbols-outlined text-[18px] text-primary align-middle">
                      ios_share
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl bg-background/80 border border-line/75 px-3 py-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0B132B] text-[#F4D58D] font-label text-[12px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap leading-relaxed">
                    <span>{t('pwa.iosStep2')}</span>
                    <span className="material-symbols-outlined text-[18px] text-primary align-middle">
                      add_box
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl bg-background/80 border border-line/75 px-3 py-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0B132B] text-[#F4D58D] font-label text-[12px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span className="leading-relaxed">{t('pwa.iosStep3')}</span>
                </li>
              </ol>
            ) : (
              <ol className="flex flex-col gap-2.5 text-body-sm text-ink">
                <li className="flex items-start gap-2.5 rounded-xl bg-background/80 border border-line/75 px-3 py-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0B132B] text-[#F4D58D] font-label text-[12px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span className="leading-relaxed">{t('pwa.generalStep1')}</span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl bg-background/80 border border-line/75 px-3 py-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0B132B] text-[#F4D58D] font-label text-[12px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span className="leading-relaxed">{t('pwa.generalStep2')}</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="w-full min-h-[42px] rounded-xl btn-imperial-walnut font-label text-label-md font-semibold cursor-pointer"
            >
              {t('pwa.gotIt')}
            </button>
      </AnimatedModal>
    </>
  );
}

/**
 * Non-intrusive offline indicator that only appears when the device loses network connectivity.
 */
export function OfflineIndicator() {
  const { t } = useTranslation();
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          key="offline-indicator"
          initial={TOAST_BOTTOM_MOTION.initial}
          animate={TOAST_BOTTOM_MOTION.animate}
          exit={TOAST_BOTTOM_MOTION.exit}
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-xl bg-[#0B132B]/95 border border-[#D8B467]/55 text-[#FFF5DD] shadow-xl flex items-center gap-2 font-label text-[12px] whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[16px] text-[#F4D58D]">wifi_off</span>
          <span>{t('pwa.offlineNotice')}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
