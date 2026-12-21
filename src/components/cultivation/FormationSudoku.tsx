import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { generateSudoku6Puzzle, type Sudoku6Puzzle } from './puzzlesData';

export interface FormationStageProps {
  puzzleSeed: number;
  onComplete: () => void;
  onPlayClick?: () => void;
}

/**
 * 佈陣 — 6×6 Mini Sudoku (2×3 sub-boxes)
 * Strict Gold & Royal Blue aesthetic, fixed vs player distinction,
 * real-time row/column/box duplicate conflict detection, large bottom keypad + keyboard support.
 */
export function FormationSudoku({ puzzleSeed, onComplete, onPlayClick }: FormationStageProps) {
  const { t } = useTranslation();

  const [puzzle, setPuzzle] = useState<Sudoku6Puzzle>(() => generateSudoku6Puzzle());
  const [board, setBoard] = useState<number[][]>(() => puzzle.givens.map((row) => [...row]));
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [solved, setSolved] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    const next = generateSudoku6Puzzle();
    setPuzzle(next);
    setBoard(next.givens.map((row) => [...row]));
    setSelected(null);
    setSolved(false);
    completedRef.current = false;
  }, [puzzleSeed]);

  // Compute duplicate conflicts in rows, columns, and 2×3 boxes
  const conflicts = useMemo(() => {
    const bad = new Set<string>();
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const val = board[r][c];
        if (!val) continue;
        // Row & col checks
        for (let i = 0; i < 6; i++) {
          if (i !== c && board[r][i] === val) {
            bad.add(`${r},${c}`);
            bad.add(`${r},${i}`);
          }
          if (i !== r && board[i][c] === val) {
            bad.add(`${r},${c}`);
            bad.add(`${i},${c}`);
          }
        }
        // 2×3 box check
        const br = Math.floor(r / 2) * 2;
        const bc = Math.floor(c / 3) * 3;
        for (let dr = 0; dr < 2; dr++) {
          for (let dc = 0; dc < 3; dc++) {
            const rr = br + dr;
            const cc = bc + dc;
            if ((rr !== r || cc !== c) && board[rr][cc] === val) {
              bad.add(`${r},${c}`);
              bad.add(`${rr},${cc}`);
            }
          }
        }
      }
    }
    return bad;
  }, [board]);

  const filledCount = useMemo(
    () => board.reduce((acc, row) => acc + row.filter((v) => v !== 0).length, 0),
    [board]
  );

  // Check victory
  useEffect(() => {
    if (completedRef.current) return;
    if (filledCount === 36 && conflicts.size === 0) {
      completedRef.current = true;
      setSolved(true);
      const timer = window.setTimeout(() => onComplete(), 280);
      return () => window.clearTimeout(timer);
    }
  }, [filledCount, conflicts, onComplete]);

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

  // Keyboard support (1-6, Backspace/Delete/0, arrows)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (solved) return;
      if (e.key >= '1' && e.key <= '6') {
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
        setSelected([(r + dr + 6) % 6, (c + dc + 6) % 6]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [solved, selected, applyValue, clearCell]);

  const selectedVal = selected ? board[selected[0]][selected[1]] : 0;

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-[420px] mx-auto select-none">
      {/* Quiet status strip (no pills) */}
      <div className="w-full flex items-center justify-between text-[13px] font-label text-[#B9CCE8]">
        <span className="tabular-nums">
          {t('cultivation.progress', { current: filledCount, total: 36 })}
          {conflicts.size > 0 && (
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

      {/* 6×6 Gold & Royal Blue Matrix */}
      <div
        className={`w-full aspect-square max-w-[368px] rounded-2xl p-2 bg-[#0B162C] border-2 ${
          solved ? 'border-[#F5D88E] shadow-[0_0_24px_rgba(229,188,100,0.45)]' : 'border-[#C8933C]/70'
        } shadow-[0_10px_28px_rgba(4,10,24,0.5)] transition-all`}
      >
        <div className="grid grid-cols-6 grid-rows-6 w-full h-full rounded-xl overflow-hidden bg-[#102140] border border-[#C8933C]/50">
          {board.map((row, r) =>
            row.map((val, c) => {
              const isGiven = puzzle.givens[r][c] !== 0;
              const isSelected = selected !== null && selected[0] === r && selected[1] === c;
              const isSameDigit = selectedVal !== 0 && val === selectedVal && !isSelected;
              const isConflict = conflicts.has(`${r},${c}`);
              const isPeer =
                selected !== null &&
                !isSelected &&
                (selected[0] === r ||
                  selected[1] === c ||
                  (Math.floor(selected[0] / 2) === Math.floor(r / 2) &&
                    Math.floor(selected[1] / 3) === Math.floor(c / 3)));

              // Thick gold dividers between 2×3 sub-boxes
              const thickBottom = r === 1 || r === 3;
              const thickRight = c === 2;

              let bgClass = isGiven ? 'bg-[#162D56]' : 'bg-[#0F1F3D]';
              if (isPeer) bgClass = isGiven ? 'bg-[#1C3869]' : 'bg-[#152B52]';
              if (isSameDigit) bgClass = 'bg-[#23437A]';
              if (isSelected) bgClass = 'bg-[#294E8A]';
              if (isConflict) bgClass = 'bg-[#4C1D2A]';

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => setSelected([r, c])}
                  aria-label={`R${r + 1}C${c + 1}${val ? ` ${val}` : ''}`}
                  className={`relative flex items-center justify-center font-title text-[22px] sm:text-[24px] tabular-nums transition-colors cursor-pointer ${bgClass} ${
                    thickBottom ? 'border-b-2 border-b-[#D4A44B]' : 'border-b border-b-[#2B4878]/80'
                  } ${
                    thickRight ? 'border-r-2 border-r-[#D4A44B]' : 'border-r border-r-[#2B4878]/80'
                  } ${r === 5 ? 'border-b-0' : ''} ${c === 5 ? 'border-r-0' : ''} ${
                    isSelected ? 'ring-2 ring-inset ring-[#F5D88E] z-10' : ''
                  }`}
                >
                  <span
                    className={
                      isConflict
                        ? 'text-[#FF9D9D] font-bold'
                        : isGiven
                          ? 'text-[#F5D88E] font-bold'
                          : 'text-[#89BAFF] font-semibold'
                    }
                  >
                    {val || ''}
                  </span>
                  {isConflict && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0.5 right-1 text-[10px] font-bold text-[#FF9D9D] leading-none"
                    >
                      !
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Large Bottom Number Keypad (1–6 + Clear) */}
      <div className="w-full max-w-[368px] grid grid-cols-7 gap-2">
        {[1, 2, 3, 4, 5, 6].map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={solved}
            onClick={() => applyValue(digit)}
            className="min-h-[52px] rounded-xl bg-gradient-to-b from-[#1A3564] to-[#112548] border border-[#C8933C]/65 text-[#F6DE9B] font-title text-[21px] font-bold tabular-nums hover:border-[#F5D88E] hover:from-[#21427B] hover:to-[#17305D] active:scale-95 disabled:opacity-40 transition-all cursor-pointer shadow-[0_3px_10px_rgba(4,10,24,0.4)]"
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
