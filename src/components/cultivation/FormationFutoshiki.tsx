import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  generateFutoshiki4Puzzle,
  type Futoshiki4Puzzle,
  type FutoshikiInequality,
} from './puzzlesData';
import type { FormationStageProps } from './FormationSudoku';

/**
 * 五行歸位 — 4×4 Futoshiki (Inequality Sudoku)
 * Fill 1–4 with no row/column repeats while satisfying all golden > / < inequality signs.
 */
export function FormationFutoshiki({ puzzleSeed, onComplete, onPlayClick }: FormationStageProps) {
  const { t } = useTranslation();

  const [puzzle, setPuzzle] = useState<Futoshiki4Puzzle>(() => generateFutoshiki4Puzzle());
  const [board, setBoard] = useState<number[][]>(() => puzzle.givens.map((row) => [...row]));
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [solved, setSolved] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    const next = generateFutoshiki4Puzzle();
    setPuzzle(next);
    setBoard(next.givens.map((row) => [...row]));
    setSelected(null);
    setSolved(false);
    completedRef.current = false;
  }, [puzzleSeed]);

  // Index inequalities by gap key ("h:r,c" between (r,c)&(r,c+1); "v:r,c" between (r,c)&(r+1,c))
  const ineqMap = useMemo(() => {
    const map = new Map<string, FutoshikiInequality>();
    for (const iq of puzzle.inequalities) {
      if (iq.r1 === iq.r2) {
        map.set(`h:${iq.r1},${iq.c1}`, iq);
      } else {
        map.set(`v:${iq.r1},${iq.c1}`, iq);
      }
    }
    return map;
  }, [puzzle.inequalities]);

  // Real-time duplicate + inequality conflict detection
  const { badCells, badIneqs } = useMemo(() => {
    const cells = new Set<string>();
    const ineqs = new Set<string>();

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = board[r][c];
        if (!val) continue;
        for (let i = 0; i < 4; i++) {
          if (i !== c && board[r][i] === val) {
            cells.add(`${r},${c}`);
            cells.add(`${r},${i}`);
          }
          if (i !== r && board[i][c] === val) {
            cells.add(`${r},${c}`);
            cells.add(`${i},${c}`);
          }
        }
      }
    }

    for (const [key, iq] of ineqMap.entries()) {
      const v1 = board[iq.r1][iq.c1];
      const v2 = board[iq.r2][iq.c2];
      if (v1 !== 0 && v2 !== 0) {
        const ok = iq.greater ? v1 > v2 : v1 < v2;
        if (!ok) {
          ineqs.add(key);
          cells.add(`${iq.r1},${iq.c1}`);
          cells.add(`${iq.r2},${iq.c2}`);
        }
      }
    }

    return { badCells: cells, badIneqs: ineqs };
  }, [board, ineqMap]);

  const filledCount = useMemo(
    () => board.reduce((acc, row) => acc + row.filter((v) => v !== 0).length, 0),
    [board]
  );

  // Victory check
  useEffect(() => {
    if (completedRef.current) return;
    if (filledCount === 16 && badCells.size === 0 && badIneqs.size === 0) {
      completedRef.current = true;
      setSolved(true);
      const timer = window.setTimeout(() => onComplete(), 280);
      return () => window.clearTimeout(timer);
    }
  }, [filledCount, badCells, badIneqs, onComplete]);

  const applyValue = useCallback(
    (digit: number) => {
      if (solved || !selected) return;
      const [r, c] = selected;
      if (puzzle.givens[r][c] !== 0) return;
      onPlayClick?.();
      setBoard((prev) => {
        const next = prev.map((row) => [...row]);
        next[r][c] = prev[r][c] === digit ? 0 : digit;
        return next;
      });
    },
    [solved, selected, puzzle.givens, onPlayClick]
  );

  const clearCell = useCallback(() => {
    if (solved || !selected) return;
    const [r, c] = selected;
    if (puzzle.givens[r][c] !== 0) return;
    onPlayClick?.();
    setBoard((prev) => {
      const next = prev.map((row) => [...row]);
      next[r][c] = 0;
      return next;
    });
  }, [solved, selected, puzzle.givens, onPlayClick]);

  const handleReset = useCallback(() => {
    if (solved) return;
    onPlayClick?.();
    setBoard(puzzle.givens.map((row) => [...row]));
    setSelected(null);
  }, [solved, puzzle.givens, onPlayClick]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (solved) return;
      if (e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        applyValue(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        clearCell();
      } else if (selected && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const [r, c] = selected;
        const dr = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
        const dc = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
        setSelected([(r + dr + 4) % 4, (c + dc + 4) % 4]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [solved, selected, applyValue, clearCell]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-[380px] mx-auto select-none">
      {/* Quiet status strip */}
      <div className="w-full flex items-center justify-between text-[13px] font-label text-[#B9CCE8]">
        <span className="tabular-nums">
          {t('cultivation.progress', { current: filledCount, total: 16 })}
          {(badCells.size > 0 || badIneqs.size > 0) && (
            <span className="ml-2 text-[#F58A8A] font-bold">
              · {t('cultivation.conflictWarning')}
            </span>
          )}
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

      {/* 4×4 Futoshiki Board with dedicated inequality tracks */}
      <div
        className={`w-full max-w-[348px] rounded-2xl p-4 bg-[#0B162C] border-2 ${
          solved ? 'border-[#F5D88E] shadow-[0_0_26px_rgba(229,188,100,0.48)]' : 'border-[#C8933C]/70'
        } shadow-[0_12px_30px_rgba(4,10,24,0.55)] transition-all`}
      >
        <div className="grid grid-cols-[1fr_22px_1fr_22px_1fr_22px_1fr] items-center">
          {[0, 1, 2, 3].map((r) => (
            <Fragment key={`row-group-${r}`}>
              {/* Cell row with horizontal inequality markers */}
              {[0, 1, 2, 3].map((c) => {
                const val = board[r][c];
                const isGiven = puzzle.givens[r][c] !== 0;
                const isSelected = selected !== null && selected[0] === r && selected[1] === c;
                const isBad = badCells.has(`${r},${c}`);
                const hKey = `h:${r},${c}`;
                const hIneq = c < 3 ? ineqMap.get(hKey) : undefined;
                const hBad = badIneqs.has(hKey);

                return (
                  <Fragment key={`cell-${r}-${c}`}>
                    <button
                      type="button"
                      onClick={() => setSelected([r, c])}
                      aria-label={`R${r + 1}C${c + 1}${val ? ` ${val}` : ''}`}
                      className={`relative aspect-square rounded-xl flex items-center justify-center font-title text-[26px] tabular-nums transition-all cursor-pointer ${
                        isBad
                          ? 'bg-[#4C1D2A] border-2 border-[#FF8D8D]'
                          : isSelected
                            ? 'bg-[#264A85] border-2 border-[#F5D88E] shadow-[0_0_14px_rgba(229,188,100,0.35)]'
                            : isGiven
                              ? 'bg-[#18315C] border border-[#C8933C]/70'
                              : 'bg-[#112242] border border-[#35568C] hover:border-[#8AB0E6]'
                      }`}
                    >
                      <span
                        className={
                          isBad
                            ? 'text-[#FF9D9D] font-bold'
                            : isGiven
                              ? 'text-[#F5D88E] font-bold'
                              : 'text-[#8EC0FF] font-semibold'
                        }
                      >
                        {val || ''}
                      </span>
                      {isBad && (
                        <span
                          aria-hidden="true"
                          className="absolute top-0.5 right-1.5 text-[10px] font-bold text-[#FF9D9D]"
                        >
                          !
                        </span>
                      )}
                    </button>

                    {c < 3 && (
                      <div className="flex items-center justify-center h-full">
                        {hIneq && (
                          <span
                            className={`font-title text-[19px] font-extrabold leading-none ${
                              hBad ? 'text-[#FF8D8D]' : 'text-[#E5BC64]'
                            }`}
                          >
                            {hIneq.greater ? '>' : '<'}
                          </span>
                        )}
                      </div>
                    )}
                  </Fragment>
                );
              })}

              {/* Vertical inequality row between row r and row r+1 */}
              {r < 3 &&
                [0, 1, 2, 3].map((c) => {
                  const vKey = `v:${r},${c}`;
                  const vIneq = ineqMap.get(vKey);
                  const vBad = badIneqs.has(vKey);
                  return (
                    <Fragment key={`vgap-${r}-${c}`}>
                      <div className="h-[22px] flex items-center justify-center">
                        {vIneq && (
                          <span
                            className={`font-title text-[18px] font-extrabold leading-none ${
                              vBad ? 'text-[#FF8D8D]' : 'text-[#E5BC64]'
                            }`}
                          >
                            {vIneq.greater ? '∨' : '∧'}
                          </span>
                        )}
                      </div>
                      {c < 3 && <div className="h-[22px]" />}
                    </Fragment>
                  );
                })}
            </Fragment>
          ))}
        </div>
      </div>

      {/* Large Bottom Number Keypad (1–4 + Clear) */}
      <div className="w-full max-w-[348px] grid grid-cols-5 gap-2.5">
        {[1, 2, 3, 4].map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={solved}
            onClick={() => applyValue(digit)}
            className="min-h-[52px] rounded-xl bg-gradient-to-b from-[#1A3564] to-[#112548] border border-[#C8933C]/65 text-[#F6DE9B] font-title text-[22px] font-bold tabular-nums hover:border-[#F5D88E] hover:from-[#21427B] hover:to-[#17305D] active:scale-95 disabled:opacity-40 transition-all cursor-pointer shadow-[0_3px_10px_rgba(4,10,24,0.4)]"
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          disabled={solved}
          onClick={clearCell}
          aria-label={t('cultivation.clearCell')}
          title={t('cultivation.clearCell')}
          className="min-h-[52px] rounded-xl bg-[#0F203E] border border-[#4D6FA3]/70 text-[#B9CCE8] hover:text-[#F5D88E] hover:border-[#C8933C] active:scale-95 disabled:opacity-40 transition-all cursor-pointer flex items-center justify-center"
        >
          <span className="material-symbols-outlined text-[22px]">backspace</span>
        </button>
      </div>
    </div>
  );
}
