import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Clock, Swords } from 'lucide-react';
import type { BotPoolProfile } from '../data/botPool';
import { GAME_META } from '../data/initialData';
import type { GameType } from '../types';
import {
  computeLiveClockFromSnapshot,
  subscribeActiveMatchClock,
  type PersistedClockSnapshot,
} from '../utils/activeMatchPersistence';
import { ResilientImage } from './ResilientImage';

export interface ActiveMatchResumeInfo {
  sessionId: string;
  gameType: GameType;
  opponent: BotPoolProfile;
  clock: PersistedClockSnapshot;
}

interface ActiveMatchResumeCardProps {
  match: ActiveMatchResumeInfo;
  onResume: () => void;
  compact?: boolean;
}

function formatSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ActiveMatchResumeCard({
  match,
  onResume,
  compact = false,
}: ActiveMatchResumeCardProps) {
  const { t } = useTranslation();
  const [snapshot, setSnapshot] = useState<PersistedClockSnapshot>(match.clock);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setSnapshot(match.clock);
  }, [match.sessionId, match.clock]);

  useEffect(() => {
    const unsub = subscribeActiveMatchClock((sid, nextClock) => {
      if (sid === match.sessionId) {
        setSnapshot(nextClock);
        setNowMs(Date.now());
      }
    });
    const tick = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => {
      unsub();
      window.clearInterval(tick);
    };
  }, [match.sessionId]);

  const live = computeLiveClockFromSnapshot(snapshot, nowMs);
  const gameName = t(`games.${match.gameType}.name`, {
    defaultValue: GAME_META[match.gameType].name,
  });
  const isTurnUrgent = live.openingMovePending
    ? live.turnClock <= 10
    : live.isPlayerTurn && live.turnClock <= 30;
  const isPlayerClockUrgent = !live.openingMovePending && live.playerClock <= 60;

  return (
    <section
      aria-label={t('resumeMatch.sectionTitle', { defaultValue: '繼續對局' })}
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2B1D10] via-[#1E130A] to-[#150D06] border border-[#D7A64E]/80 text-[#FAF0DC] shadow-[0_12px_28px_rgba(24,14,6,0.3)] ${
        compact ? 'p-3.5 sm:p-4' : 'p-4 sm:p-5'
      } flex flex-col gap-3`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-10 w-36 h-36 rounded-full bg-[radial-gradient(circle,rgba(232,195,114,0.22)_0%,transparent_72%)]"
      />

      <div className="relative z-10 flex items-center justify-between gap-2.5 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex rounded-full h-2 w-2 bg-[#E5B85B] shrink-0" />
          <span className="font-title text-[14px] sm:text-[15px] font-bold tracking-wide text-[#FCE4A6]">
            {t('resumeMatch.badge', { defaultValue: '對局進行中' })}
          </span>
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#D7A64E]/20 border border-[#D7A64E]/45 text-[#F6DFA2]">
            {gameName}
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-1 text-[11.5px] font-semibold px-2.5 py-0.5 rounded-md tabular-nums ${
            isTurnUrgent
              ? 'bg-[#B91C1C]/35 border border-[#F87171]/60 text-[#FECACA]'
              : 'bg-white/10 border border-[#D7A64E]/35 text-[#F8E2A8]'
          }`}
        >
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>
            {live.isPlayerTurn
              ? t('resumeMatch.yourTurn', { defaultValue: '輪到你落子' })
              : t('resumeMatch.opponentTurn', { defaultValue: '等待對手落子' })}
          </span>
          <span className="opacity-65">·</span>
          <span>
            {live.openingMovePending
              ? t('resumeMatch.openingClock', {
                  clock: formatSec(live.turnClock),
                  defaultValue: `開局倒數 ${formatSec(live.turnClock)}`,
                })
              : t('resumeMatch.moveClock', {
                  clock: formatSec(live.turnClock),
                  defaultValue: `單步 ${formatSec(live.turnClock)}`,
                })}
          </span>
        </span>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="relative shrink-0">
            <ResilientImage
              src={match.opponent.avatarUrl}
              alt={match.opponent.nickname}
              className="w-11 h-11 rounded-full object-cover border-2 border-[#D7A64E]/80"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#1C1209] border border-[#D7A64E] text-[#FCE4A6] flex items-center justify-center">
              <Swords className="w-3 h-3" />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-title text-[15px] font-bold text-[#FFF6E0] truncate">
                vs {match.opponent.nickname}
              </span>
              {match.opponent.flag && (
                <span className="text-[13px] shrink-0" aria-hidden="true">
                  {match.opponent.flag}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] text-[#DECBA8] tabular-nums">
              <span className={isPlayerClockUrgent ? 'text-[#FCA5A5] font-bold' : ''}>
                {t('resumeMatch.yourClock', {
                  clock: formatSec(live.playerClock),
                  defaultValue: `你的剩餘 ${formatSec(live.playerClock)}`,
                })}
              </span>
              <span className="opacity-45">·</span>
              <span>
                {t('resumeMatch.oppClock', {
                  clock: formatSec(live.opponentClock),
                  defaultValue: `對手 ${formatSec(live.opponentClock)}`,
                })}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onResume}
          className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl btn-imperial-gold font-title text-[14.5px] font-bold inline-flex items-center justify-center gap-1.5 shadow-[0_6px_18px_rgba(215,166,78,0.28)] active:scale-[0.98] transition cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span>{t('resumeMatch.cta', { defaultValue: '繼續對局' })}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <p className="relative z-10 text-[11.5px] text-[#D8BE90]/90 leading-snug">
        {live.openingMovePending
          ? t('resumeMatch.openingTimeoutHint', {
              defaultValue: '開局第一步倒數 1 分鐘內未落子將自動判定棄局（不計勝負與積分）。',
            })
          : t('resumeMatch.timeoutHint', {
              defaultValue: '離開或重新載入後對局仍會持續計時，若未於時限內返回將自動判負。',
            })}
      </p>
    </section>
  );
}
