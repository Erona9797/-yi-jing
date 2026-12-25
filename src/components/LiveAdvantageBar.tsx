import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { LiveEvaluationResult } from '../utils/liveEvaluation';
import { useBackHandler } from '../utils/mobileBackNav';
import { BACKDROP_MOTION, CENTER_CARD_MOTION } from './AnimatedOverlay';

interface EvaluationBreakdownModalProps {
  open: boolean;
  evaluation: LiveEvaluationResult | null;
  onClose: () => void;
}

export function formatLeadNumber(val: number): string {
  const rounded = Math.round(Math.abs(val) * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function formatUnitValue(val: number): string {
  const rounded = Math.round(val * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}.0` : rounded.toFixed(1);
}

export function EvaluationBreakdownModal({
  open,
  evaluation,
  onClose,
}: EvaluationBreakdownModalProps) {
  useBackHandler(open && Boolean(evaluation), onClose);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && evaluation && (() => {
        const { playerScore, opponentScore, advantage, unit, phaseLabel, breakdown, dynamicHighlight } =
          evaluation;

        const leadSummary =
          advantage >= 0.05
            ? `己方領先 +${formatLeadNumber(advantage)}${unit}`
            : advantage <= -0.05
            ? `對手領先 +${formatLeadNumber(advantage)}${unit}`
            : '雙方子力均勢';

        const leadToneClass =
          advantage >= 0.05
            ? 'text-[#146C35]'
            : advantage <= -0.05
            ? 'text-[#9A3412]'
            : 'text-[#6B4A1B]';

        return (
          <motion.div
            key="eval-breakdown-backdrop"
            initial={BACKDROP_MOTION.initial}
            animate={BACKDROP_MOTION.animate}
            exit={BACKDROP_MOTION.exit}
            className="fixed inset-0 z-50 bg-[#140D07]/55 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="即時動態子力估值明細"
            onClick={onClose}
          >
            <motion.div
              initial={CENTER_CARD_MOTION.initial}
              animate={CENTER_CARD_MOTION.animate}
              exit={CENTER_CARD_MOTION.exit}
              className="w-full max-w-[400px] max-h-[85dvh] overflow-y-auto overscroll-contain imperial-card rounded-2xl border-2 border-[#C89B4C]/85 shadow-2xl p-4 sm:p-5 flex flex-col gap-3"
              onClick={(ev) => ev.stopPropagation()}
            >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-line/75">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-title text-[15px] font-bold text-ink truncate">
              動態子力估值
            </h3>
            <span className="text-ink-2/50" aria-hidden="true">
              ·
            </span>
            <span className="font-label text-[12px] text-ink-2 shrink-0">{phaseLabel}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉估值明細"
            className="w-8 h-8 rounded-full text-ink-2 hover:text-ink hover:bg-surface-2 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {dynamicHighlight && (
          <p className="font-body text-[12.5px] text-[#5B3E1C] leading-relaxed">
            {dynamicHighlight}
          </p>
        )}

        {breakdown.length > 0 && (
          <div className="flex flex-col divide-y divide-line/60 text-[12.5px] tabular-nums">
            <div className="grid grid-cols-[1.45fr_0.85fr_0.55fr_0.55fr] gap-2 pb-1.5 font-label text-[11px] text-ink-2">
              <span>棋種／狀態</span>
              <span className="text-right">現值</span>
              <span className="text-right">己方</span>
              <span className="text-right">對手</span>
            </div>
            {breakdown.map((row) => (
              <div
                key={row.key}
                className="grid grid-cols-[1.45fr_0.85fr_0.55fr_0.55fr] gap-2 py-1.5 items-center"
              >
                <div className="flex flex-col min-w-0">
                  <span className="font-title font-semibold text-ink truncate">{row.label}</span>
                  {row.note && (
                    <span className="font-body text-[10.5px] text-ink-2 truncate">{row.note}</span>
                  )}
                </div>
                <span className="font-mono font-bold text-[#7A511A] text-right whitespace-nowrap">
                  {row.unitValue > 0 ? `${formatUnitValue(row.unitValue)}${unit}` : '動態'}
                </span>
                <span className="font-mono font-semibold text-ink text-right">
                  {row.playerCount}
                </span>
                <span className="font-mono font-semibold text-ink-2 text-right">
                  {row.opponentCount}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2 border-t border-line/75 flex items-center justify-between gap-2 text-[12.5px] tabular-nums">
          <span className="font-label text-ink-2">
            總值 {formatUnitValue(playerScore)} vs {formatUnitValue(opponentScore)} {unit}
          </span>
          <span className={`font-title font-bold ${leadToneClass}`}>{leadSummary}</span>
        </div>
            </motion.div>
          </motion.div>
        );
      })()}
    </AnimatePresence>
  );
}
