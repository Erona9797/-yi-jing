import { ArrowRight, Vote } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BANNER_TOP_MOTION } from './AnimatedOverlay';
import type { SitePoll } from '../types';

interface LobbyPollBannerProps {
  poll: SitePoll | null;
  pendingCount: number;
  onGoToVote: (poll: SitePoll) => void;
}

/**
 * Persistent LINE-style top notification card shown ONLY on the Lobby while
 * an active sitewide poll has not yet been voted on by the current user.
 * Intentionally has no dismiss/close button and never auto-hides, while never
 * blocking the rest of the Lobby interface below it.
 */
export function LobbyPollBanner({ poll, pendingCount, onGoToVote }: LobbyPollBannerProps) {
  return (
    <AnimatePresence>
      {poll && (
        <motion.section
          key={poll.id}
          initial={BANNER_TOP_MOTION.initial}
          animate={BANNER_TOP_MOTION.animate}
          exit={BANNER_TOP_MOTION.exit}
          role="region"
          aria-label={`投票通知：${poll.title}`}
          className="sticky top-[66px] sm:top-[70px] z-20 -mt-1"
        >
          <div className="rounded-2xl bg-[#FFFDF8]/96 backdrop-blur-md border border-[#CE9F4D]/85 shadow-[0_12px_30px_rgba(32,19,7,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] px-3.5 py-3 sm:px-4 sm:py-3.5 flex flex-col gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              {/* LINE-style sender badge */}
              <div className="relative shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-[#2B1D10] via-[#1E130A] to-[#120B05] border border-[#D9AA53]/80 text-[#FCE29E] inline-flex items-center justify-center shadow-xs">
                <Vote className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 ring-2 ring-[#FFFDF8]" />
                </span>
              </div>

              {/* Sender label + Poll Title ONLY */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-label text-[11px] font-bold tracking-[0.08em] text-[#8E6222]">
                    站長投票通知
                  </span>
                  {pendingCount > 1 && (
                    <span className="font-label text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#EFE0BE] text-[#6B4714] tabular-nums shrink-0">
                      共 {pendingCount} 項
                    </span>
                  )}
                </div>
                <p className="font-serif text-[15px] sm:text-[16px] font-bold text-[#231507] leading-snug line-clamp-2 mt-0.5 break-words">
                  {poll.title}
                </p>
              </div>
            </div>

            {/* Action button directly underneath */}
            <button
              type="button"
              onClick={() => onGoToVote(poll)}
              className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-b from-[#3A2715] to-[#211409] border border-[#D4A34C]/80 text-[#FCE6B3] font-label text-[13.5px] font-bold tracking-wide shadow-xs hover:brightness-110 active:scale-[0.99] transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>前往投票</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
