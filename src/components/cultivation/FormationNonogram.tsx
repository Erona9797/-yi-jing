import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { computeNonogramRuns, NONOGRAM_5_LEVELS } from './puzzlesData';
import type { FormationStageProps } from './FormationSudoku';

type CellMark = 0 | 1 | 2; // 0 = empty, 1 = gold filled, 2 = blue cross (X)

function runsEqual(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/**
 * 河圖推演 — 5×5 Nonogram
 * Deduce the golden totem from row/column run-length clues.
 * Supports Fill / Mark-X toggle (plus right-click to mark X on desktop) and live satisfied-clue highlighting.
 */
export function FormationNonogram({ puzzleSeed, onComplete, onPlayClick }: FormationStageProps) {
  const { t } = useTranslation();

  const [levelIdx, setLevelIdx] = useState<number>(() =>
    Math.floor(Math.random() * NONOGRAM_5_LEVELS.length)
  );
  const [board, setBoard] = useState<CellMark[][]>(() =>
    Array.from({ length: 5 }, () => Array<CellMark>(5).fill(0))
  );
  const [tool, setTool] = useState<'fill' | 'cross'>('fill');
  const [solved, setSolved] = useState(false);
  const completedRef = useRef(false);
  const isFirstMount = useRef(true);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    setLevelIdx((prev) => {
      const next = (prev + 1 + Math.floor(Math.random() * (NONOGRAM_5_LEVELS.length - 1))) % NONOGRAM_5_LEVELS.length;
      return next;
    });
    setBoard(Array.from({ length: 5 }, () => Array<CellMark>(5).fill(0)));
    setSolved(false);
    completedRef.current = false;
  }, [puzzleSeed]);

  const level = NONOGRAM_5_LEVELS[levelIdx];

  const rowClues = useMemo(
    () => level.grid.map((row) => computeNonogramRuns(row)),
    [level]
  );

  const colClues = useMemo(
    () =>
      Array.from({ length: 5 }, (_, c) =>
        computeNonogramRuns(level.grid.map((row) => row[c]))
      ),
    [level]
  );

  const rowSatisfied = useMemo(
    () =>
      board.map((row, r) =>
        runsEqual(
          computeNonogramRuns(row.map((v) => (v === 1 ? 1 : 0))),
          rowClues[r]
        )
      ),
    [board, rowClues]
  );

  const colSatisfied = useMemo(
    () =>
      Array.from({ length: 5 }, (_, c) =>
        runsEqual(
          computeNonogramRuns(board.map((row) => (row[c] === 1 ? 1 : 0))),
          colClues[c]
        )
      ),
    [board, colClues]
  );

  // Check victory — any board matching ALL row and column clues is mathematically a valid solution
  useEffect(() => {
    if (completedRef.current) return;
    if (rowSatisfied.every(Boolean) && colSatisfied.every(Boolean)) {
      completedRef.current = true;
      setSolved(true);
      const timer = window.setTimeout(() => onComplete(), 300);
      return () => window.clearTimeout(timer);
    }
  }, [rowSatisfied, colSatisfied, onComplete]);

  const handleCellClick = useCallback(
    (r: number, c: number, forceCross = false) => {
      if (solved) return;
      onPlayClick?.();
      const targetMark: CellMark = forceCross || tool === 'cross' ? 2 : 1;
      setBoard((prev) => {
        const next = prev.map((row) => [...row]);
        next[r][c] = prev[r][c] === targetMark ? 0 : targetMark;
        return next;
      });
    },
    [solved, tool, onPlayClick]
  );

  const handleReset = useCallback(() => {
    if (solved) return;
    onPlayClick?.();
    setBoard(Array.from({ length: 5 }, () => Array<CellMark>(5).fill(0)));
  }, [solved, onPlayClick]);

  const satisfiedLines =
    rowSatisfied.filter(Boolean).length + colSatisfied.filter(Boolean).length;

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-[390px] mx-auto select-none">
      {/* Quiet status strip */}
      <div className="w-full flex items-center justify-between text-[13px] font-label text-[#B9CCE8]">
        <span className="tabular-nums">
          {t('cultivation.linesMatched', { matched: satisfiedLines, total: 10 })}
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

      {/* 5×5 Nonogram Frame */}
      <div
        className={`w-full rounded-2xl p-3 sm:p-4 bg-[#0B162C] border-2 ${
          solved ? 'border-[#F5D88E] shadow-[0_0_26px_rgba(229,188,100,0.48)]' : 'border-[#C8933C]/70'
        } shadow-[0_12px_30px_rgba(4,10,24,0.55)] transition-all`}
      >
        <div className="grid grid-cols-[60px_1fr] gap-2">
          {/* Top-left corner emblem */}
          <div className="flex items-end justify-end pb-1 pr-1">
            <span className="material-symbols-outlined text-[18px] text-[#C8933C]/70">
              grid_on
            </span>
          </div>

          {/* Column Clues */}
          <div className="grid grid-cols-5 gap-1.5">
            {colClues.map((clues, c) => (
              <div
                key={`col-${c}`}
                className={`flex flex-col items-center justify-end gap-0.5 py-1.5 rounded-lg font-label text-[13px] font-bold tabular-nums transition-colors ${
                  colSatisfied[c]
                    ? 'text-[#E5BC64] bg-[#1B3560]/60'
                    : 'text-[#B9CCE8] bg-[#112344]/60'
                }`}
              >
                {clues.map((num, idx) => (
                  <span key={idx} className="leading-tight">
                    {num}
                  </span>
                ))}
              </div>
            ))}
          </div>

          {/* Row Clues */}
          <div className="grid grid-rows-5 gap-1.5">
            {rowClues.map((clues, r) => (
              <div
                key={`row-${r}`}
                className={`flex items-center justify-end gap-1.5 px-2 rounded-lg font-label text-[13px] font-bold tabular-nums transition-colors ${
                  rowSatisfied[r]
                    ? 'text-[#E5BC64] bg-[#1B3560]/60'
                    : 'text-[#B9CCE8] bg-[#112344]/60'
                }`}
              >
                {clues.map((num, idx) => (
                  <span key={idx}>{num}</span>
                ))}
              </div>
            ))}
          </div>

          {/* 5×5 Playable Cells */}
          <div className="grid grid-cols-5 grid-rows-5 gap-1.5 aspect-square">
            {board.map((row, r) =>
              row.map((mark, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={solved}
                  onClick={() => handleCellClick(r, c, false)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    handleCellClick(r, c, true);
                  }}
                  aria-label={`R${r + 1}C${c + 1}`}
                  className={`rounded-lg flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 ${
                    mark === 1
                      ? 'bg-gradient-to-br from-[#F7DB8D] via-[#DFB054] to-[#B77F26] border border-[#FFF2C6] shadow-[0_0_12px_rgba(229,188,100,0.38)]'
                      : mark === 2
                        ? 'bg-[#102242] border border-[#3E6096]/75 text-[#6E92C9]'
                        : 'bg-[#13284D] border border-[#2F4E82] hover:border-[#8AB0E6]'
                  }`}
                >
                  {mark === 2 && (
                    <span className="material-symbols-outlined text-[20px]">close</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Mode Switcher: Fill Gold vs Mark X */}
      <div className="w-full max-w-[320px] grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setTool('fill')}
          className={`min-h-[46px] rounded-xl font-label text-[14px] font-bold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
            tool === 'fill'
              ? 'bg-gradient-to-b from-[#E5BC64] to-[#BD852B] text-[#0B162C] border-[#FFF0BF] shadow-[0_4px_14px_rgba(229,188,100,0.3)]'
              : 'bg-[#122548] text-[#C8D9F2] border-[#38588D] hover:border-[#C8933C]'
          }`}
        >
          <span className="w-3.5 h-3.5 rounded-[3px] bg-current inline-block" />
          <span>{t('cultivation.toolFill')}</span>
        </button>
        <button
          type="button"
          onClick={() => setTool('cross')}
          className={`min-h-[46px] rounded-xl font-label text-[14px] font-bold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
            tool === 'cross'
              ? 'bg-[#224178] text-[#F5D88E] border-[#E5BC64] shadow-[0_4px_14px_rgba(20,42,84,0.5)]'
              : 'bg-[#122548] text-[#C8D9F2] border-[#38588D] hover:border-[#C8933C]'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
          <span>{t('cultivation.toolMarkX')}</span>
        </button>
      </div>
    </div>
  );
}
