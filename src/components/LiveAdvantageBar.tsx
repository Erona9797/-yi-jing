import { useEffect, useRef, useState } from 'react';
import type { LiveEvaluationResult } from '../utils/liveEvaluation';

interface LiveAdvantageBarProps {
  evaluation: LiveEvaluationResult;
}

function formatScore(val: number): string {
  return Number.isInteger(val) ? `${val}.0` : val.toFixed(1);
}

function formatSigned(val: number): string {
  if (Math.abs(val) < 0.05) return '0.0';
  const sign = val > 0 ? '+' : '-';
  return `${sign}${Math.abs(val).toFixed(1)}`;
}

export function LiveAdvantageBar({ evaluation }: LiveAdvantageBarProps) {
  const [expanded, setExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!expanded) return;
    const handlePointerDown = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setExpanded(false);
      }
    };
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setExpanded(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [expanded]);

  const {
    playerScore,
    opponentScore,
    advantage,
    unit,
    winPct,
    verdictLabel,
    phaseLabel,
    breakdown,
    dynamicHighlight,
  } = evaluation;

  const isPositive = advantage >= 0.05;
  const isNegative = advantage <= -0.05;

  const verdictColorClass = isPositive
    ? 'text-[#15803D]'
    : isNegative
    ? 'text-[#B91C1C]'
    : 'text-[#6B4A1B]';

  const playerBarGradient = isPositive
    ? 'bg-gradient-to-r from-[#15803D] via-[#22C55E] to-[#C89B4C]'
    : isNegative
    ? 'bg-gradient-to-r from-[#A67832] to-[#CFA357]'
    : 'bg-gradient-to-r from-[#B88435] to-[#DFB668]';

  const oppBarGradient = isNegative
    ? 'bg-gradient-to-l from-[#B91C1C] via-[#DC2626] to-[#E07A5F]'
    : 'bg-gradient-to-l from-[#5B4534] to-[#8C725A]';

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-label={`盤面局勢評分：己方 ${formatScore(playerScore)}${unit}，對手 ${formatScore(
          opponentScore
        )}${unit}，${verdictLabel} ${formatSigned(advantage)}${unit}，點擊查看各棋子動態估值`}
        className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-surface/92 hover:bg-surface border border-line/85 shadow-2xs flex flex-col gap-1 transition-colors cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {/* Top Metadata Row: Clean unboxed tabular scores + verdict + expand chevron */}
        <div className="w-full flex items-center justify-between gap-2 text-[11.5px] sm:text-[12.5px] leading-none">
          <div className="flex items-center gap-1.5 min-w-0 tabular-nums">
            <span className="font-label text-ink-2 shrink-0">己方</span>
            <span className="font-mono font-bold text-ink">{formatScore(playerScore)}</span>
            <span className="text-ink-2/50" aria-hidden="true">·</span>
            <span className="font-label text-ink-2 truncate hidden sm:inline">{phaseLabel}</span>
          </div>

          <div className={`flex items-center gap-1 font-title font-bold tabular-nums shrink-0 ${verdictColorClass}`}>
            <span>{verdictLabel}</span>
            <span className="font-mono">
              {formatSigned(advantage)}
              {unit}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
            <span className="font-label text-ink-2">對手</span>
            <span className="font-mono font-bold text-ink">{formatScore(opponentScore)}</span>
            <span
              className={`material-symbols-outlined text-[16px] text-ink-2 transition-transform duration-200 ${
                expanded ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            >
              expand_more
            </span>
          </div>
        </div>

        {/* Tug-of-War Live Evaluation Bar with crisp 50% balance tick */}
        <div
          className="relative w-full h-2 rounded-full bg-surface-2 overflow-hidden flex items-stretch border border-line/60"
          aria-hidden="true"
        >
          <div
            className={`h-full transition-all duration-300 ease-out motion-reduce:transition-none ${playerBarGradient}`}
            style={{ width: `${winPct}%` }}
          />
          <div
            className={`h-full flex-1 transition-all duration-300 ease-out motion-reduce:transition-none ${oppBarGradient}`}
          />
          {/* Exact 50% equilibrium center mark */}
          <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[1.5px] bg-[#FFFDF7]/90 shadow-[0_0_2px_rgba(0,0,0,0.55)]" />
        </div>
      </button>

      {/* Expandable Dynamic Piece-Value Breakdown Popover */}
      {expanded && (
        <div
          role="region"
          aria-label="棋子動態估值明細"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 imperial-card rounded-2xl border border-[#C89B4C]/80 shadow-xl p-3.5 sm:p-4 flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-line/70">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-title text-[13.5px] font-bold text-ink truncate">
                即時動態子力估值
              </span>
              <span className="text-ink-2/50" aria-hidden="true">·</span>
              <span className="font-label text-[12px] text-ink-2 shrink-0">{phaseLabel}</span>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="收合估值明細"
              className="w-7 h-7 rounded-lg text-ink-2 hover:text-ink hover:bg-surface-2 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {dynamicHighlight && (
            <p className="font-body text-[12px] text-[#5B3E1C] leading-snug">
              {dynamicHighlight}
            </p>
          )}

          {breakdown.length > 0 && (
            <div className="flex flex-col divide-y divide-line/60 text-[12px] tabular-nums">
              <div className="grid grid-cols-[1.4fr_0.9fr_0.55fr_0.55fr] gap-2 pb-1 font-label text-[11px] text-ink-2">
                <span>棋子／局面</span>
                <span className="text-right">現值</span>
                <span className="text-right">己方</span>
                <span className="text-right">對手</span>
              </div>
              {breakdown.map((row) => (
                <div
                  key={row.key}
                  className="grid grid-cols-[1.4fr_0.9fr_0.55fr_0.55fr] gap-2 py-1.5 items-center"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-title font-semibold text-ink truncate">{row.label}</span>
                    {row.note && (
                      <span className="font-body text-[10.5px] text-ink-2 truncate">
                        {row.note}
                      </span>
                    )}
                  </div>
                  <span className="font-mono font-bold text-[#7A511A] text-right whitespace-nowrap">
                    {row.unitValue > 0 ? `${formatScore(row.unitValue)}${unit}` : '動態'}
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

          <div className="pt-1.5 border-t border-line/70 flex items-center justify-between text-[12px] tabular-nums">
            <span className="font-label text-ink-2">
              總分對比：{formatScore(playerScore)} vs {formatScore(opponentScore)} {unit}
            </span>
            <span className={`font-title font-bold ${verdictColorClass}`}>
              {verdictLabel} {formatSigned(advantage)}
              {unit}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
