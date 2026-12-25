import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Swords, Check, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { IncomingRematchRequest } from '../utils/rematchManager';
import { ResilientImage } from './ResilientImage';
import { BANNER_TOP_MOTION } from './AnimatedOverlay';

interface IncomingRematchBannerProps {
  request: IncomingRematchRequest | null;
  onAccept: (req: IncomingRematchRequest) => void;
  onDecline: (req: IncomingRematchRequest) => void;
  onSilentIgnore: () => void;
}

export function IncomingRematchBanner({
  request,
  onAccept,
  onDecline,
  onSilentIgnore,
}: IncomingRematchBannerProps) {
  const { t } = useTranslation();

  // If the recipient ignores the incoming prompt and performs another interactive action
  // anywhere outside the banner, silently dismiss it without notifying the requester.
  useEffect(() => {
    if (!request) return;

    const handleOutsideAction = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-rematch-banner="true"], [data-rematch-trigger="true"]')) return;
      if (
        target.closest(
          'button, a, [role="button"], [role="tab"], input, select, textarea'
        )
      ) {
        onSilentIgnore();
      }
    };

    window.addEventListener('pointerdown', handleOutsideAction, true);
    return () => {
      window.removeEventListener('pointerdown', handleOutsideAction, true);
    };
  }, [request, onSilentIgnore]);

  return (
    <AnimatePresence>
      {request && (
        <motion.div
          key={request.id}
          initial={BANNER_TOP_MOTION.initial}
          animate={BANNER_TOP_MOTION.animate}
          exit={BANNER_TOP_MOTION.exit}
          data-rematch-banner="true"
          role="status"
          aria-live="polite"
          className="fixed top-4 right-4 left-4 sm:left-auto sm:w-[360px] z-[60] pointer-events-auto"
        >
          <div className="imperial-card rounded-2xl border border-[#C99A49]/80 bg-[#FBF4E5]/98 backdrop-blur-md shadow-[0_16px_42px_rgba(24,14,6,0.34)] p-4 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <ResilientImage
                  src={request.opponent.avatarUrl}
                  alt={request.opponent.nickname}
                  className="w-11 h-11 rounded-full object-cover border-2 border-[#C99A49]/80 shadow-sm"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#2B1D10] border border-[#D7A64E] text-[#FCE4A6] flex items-center justify-center">
                  <Swords className="w-3 h-3" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-title text-[14px] font-bold text-ink truncate">
                    {request.opponent.nickname}
                  </span>
                  {request.opponent.flag && (
                    <span className="text-[13px] shrink-0" aria-hidden="true">
                      {request.opponent.flag}
                    </span>
                  )}
                  <span className="ml-auto text-[11px] font-medium text-[#7A5420] bg-[#EFE0BE] px-2 py-0.5 rounded-md shrink-0">
                    {t(`games.${request.gameType}.name`)}
                  </span>
                </div>
                <p className="text-[13px] text-ink-2 mt-0.5 leading-snug">
                  {t('rematch.incomingPrompt', {
                    name: request.opponent.nickname,
                    defaultValue: '向你發起再戰一局邀請',
                  })}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onDecline(request)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#C9B48C] bg-white/80 hover:bg-[#F3E7CF] text-[#5B4326] font-title text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>{t('rematch.decline', { defaultValue: '拒絕' })}</span>
              </button>
              <button
                type="button"
                onClick={() => onAccept(request)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl btn-imperial-gold font-title text-[13px] font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{t('rematch.accept', { defaultValue: '接受' })}</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
