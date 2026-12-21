import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { generateLightsOut4Puzzle, toggleLightsOutGrid } from './puzzlesData';
import type { FormationStageProps } from './FormationSudoku';

/**
 * 孔明燈 — 4×4 Lights Out
 * Clicking any lantern toggles itself and its 4 orthogonal neighbors between Gold (lit) and Royal Blue (unlit).
 * Goal: Illuminate all 16 lanterns. Reverse-scrambled from all-lit => 100% solvable.
 */
export function FormationLightsOut({ puzzleSeed, onComplete, onPlayClick }: FormationStageProps) {
  const { t } = useTranslation();

  const [initialState, setInitialState] = useState<boolean[][]>(
    () => generateLightsOut4Puzzle().initial
  );
  const [grid, setGrid] = useState<boolean[][]>(() => initialState.map((row) => [...row]));
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    const next = generateLightsOut4Puzzle().initial;
    setInitialState(next);
    setGrid(next.map((row) => [...row]));
    setMoves(0);
    setSolved(false);
    completedRef.current = false;
  }, [puzzleSeed]);

  const litCount = useMemo(
    () => grid.reduce((acc, row) => acc + row.filter(Boolean).length, 0),
    [grid]
  );

  useEffect(() => {
    if (completedRef.current) return;
    if (litCount === 16) {
      completedRef.current = true;
      setSolved(true);
      const timer = window.setTimeout(() => onComplete(), 300);
      return () => window.clearTimeout(timer);
    }
  }, [litCount, onComplete]);

  const handleToggle = useCallback(
    (r: number, c: number) => {
      if (solved) return;
      onPlayClick?.();
      setGrid((prev) => toggleLightsOutGrid(prev, r, c));
      setMoves((m) => m + 1);
    },
    [solved, onPlayClick]
  );

  const handleReset = useCallback(() => {
    if (solved) return;
    onPlayClick?.();
    setGrid(initialState.map((row) => [...row]));
    setMoves(0);
  }, [solved, initialState, onPlayClick]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-[380px] mx-auto select-none">
      {/* Quiet tabular status strip */}
      <div className="w-full flex items-center justify-between text-[13px] font-label text-[#B9CCE8]">
        <span className="tabular-nums">
          {t('cultivation.litCount', { lit: litCount, total: 16 })} ·{' '}
          {t('cultivation.movesCount', { count: moves })}
        </span>
        <button
          type="button"
          onClick={handleReset}
          disabled={solved}
          className="inline-flex items-center gap-1 text-[#E5BC64] hover:text-[#FFF0BF] disabled:opacity-40 cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">restart_alt</span>
          <span>{t('cultivation.resetLevel')}</span>
        </button>
      </div>

      {/* 4×4 Lantern Board */}
      <div
        className={`w-full aspect-square max-w-[348px] rounded-2xl p-3 bg-[#0B162C] border-2 ${
          solved ? 'border-[#F5D88E] shadow-[0_0_28px_rgba(229,188,100,0.5)]' : 'border-[#C8933C]/70'
        } shadow-[0_12px_30px_rgba(4,10,24,0.55)] transition-all`}
      >
        <div className="grid grid-cols-4 grid-rows-4 gap-2.5 w-full h-full">
          {grid.map((row, r) =>
            row.map((lit, c) => (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={solved}
                onClick={() => handleToggle(r, c)}
                aria-label={`R${r + 1}C${c + 1}`}
                aria-pressed={lit}
                className={`relative rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-95 ${
                  lit
                    ? 'bg-gradient-to-br from-[#FFF2C6] via-[#E9BE63] to-[#BD852B] border-2 border-[#FFF3C8] shadow-[0_0_18px_rgba(233,190,99,0.48),inset_0_2px_4px_rgba(255,252,235,0.8)]'
                    : 'bg-gradient-to-br from-[#162C54] to-[#0D1C37] border border-[#3E6096]/80 hover:border-[#7B9ED4] shadow-[inset_0_2px_6px_rgba(4,10,24,0.65)]'
                }`}
              >
                {/* Classical diamond lantern emblem */}
                <svg viewBox="0 0 36 36" className="w-8 h-8" fill="none" aria-hidden="true">
                  <path
                    d="M18 5 L28 18 L18 31 L8 18 Z"
                    fill={lit ? '#FFF9E2' : 'none'}
                    stroke={lit ? '#8A5612' : '#4C6FA4'}
                    strokeWidth={lit ? '1.8' : '1.5'}
                    opacity={lit ? '0.92' : '0.65'}
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r={lit ? '3.5' : '2.2'}
                    fill={lit ? '#A66714' : '#3E6096'}
                  />
                </svg>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
