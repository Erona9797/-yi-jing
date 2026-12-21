import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { KLOTSKI_LEVELS, type KlotskiPiece } from './puzzlesData';
import type { FormationStageProps } from './FormationSudoku';

const BOARD_COLS = 4;
const BOARD_ROWS = 5;

function clonePieces(pieces: readonly KlotskiPiece[]): KlotskiPiece[] {
  return pieces.map((p) => ({ ...p }));
}

function buildOccupancyGrid(pieces: readonly KlotskiPiece[]): (string | null)[][] {
  const grid: (string | null)[][] = Array.from({ length: BOARD_ROWS }, () =>
    Array<string | null>(BOARD_COLS).fill(null)
  );
  for (const p of pieces) {
    for (let dr = 0; dr < p.h; dr++) {
      for (let dc = 0; dc < p.w; dc++) {
        grid[p.r + dr][p.c + dc] = p.id;
      }
    }
  }
  return grid;
}

function canMovePiece(
  pieces: readonly KlotskiPiece[],
  pieceId: string,
  dr: number,
  dc: number
): boolean {
  const p = pieces.find((item) => item.id === pieceId);
  if (!p) return false;
  const nr = p.r + dr;
  const nc = p.c + dc;
  if (nr < 0 || nr + p.h > BOARD_ROWS || nc < 0 || nc + p.w > BOARD_COLS) return false;
  const grid = buildOccupancyGrid(pieces);
  for (let rr = 0; rr < p.h; rr++) {
    for (let cc = 0; cc < p.w; cc++) {
      const occ = grid[nr + rr][nc + cc];
      if (occ !== null && occ !== p.id) return false;
    }
  }
  return true;
}

/**
 * 乾坤挪移 — 4×5 Klotski / 華容道
 * Slide wooden Gold & Royal Blue tactical blocks so the 2×2 Golden Commander
 * reaches the bottom-center exit gate (row 3, col 1).
 * Supports natural pointer swipe/drag + 1-tap auto-slide / tap-adjacent-empty-cell slide.
 */
export function FormationKlotski({ puzzleSeed, onComplete, onPlayClick }: FormationStageProps) {
  const { t } = useTranslation();

  const [levelIdx, setLevelIdx] = useState<number>(() =>
    Math.floor(Math.random() * KLOTSKI_LEVELS.length)
  );
  const [pieces, setPieces] = useState<KlotskiPiece[]>(() =>
    clonePieces(KLOTSKI_LEVELS[levelIdx].pieces)
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);

  const completedRef = useRef(false);
  const isFirstMount = useRef(true);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    pieceId: string;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    setLevelIdx((prev) => {
      const next =
        (prev + 1 + Math.floor(Math.random() * (KLOTSKI_LEVELS.length - 1))) %
        KLOTSKI_LEVELS.length;
      setPieces(clonePieces(KLOTSKI_LEVELS[next].pieces));
      return next;
    });
    setSelectedId(null);
    setMoves(0);
    setSolved(false);
    completedRef.current = false;
  }, [puzzleSeed]);

  // Check victory: 2×2 Commander ('main') at r=3, c=1
  useEffect(() => {
    if (completedRef.current) return;
    const commander = pieces.find((p) => p.role === 'main');
    if (commander && commander.r === 3 && commander.c === 1) {
      completedRef.current = true;
      setSolved(true);
      setSelectedId(null);
      const timer = window.setTimeout(() => onComplete(), 320);
      return () => window.clearTimeout(timer);
    }
  }, [pieces, onComplete]);

  const movePiece = useCallback(
    (pieceId: string, dr: number, dc: number): boolean => {
      if (solved) return false;
      if (!canMovePiece(pieces, pieceId, dr, dc)) return false;
      onPlayClick?.();
      setPieces((prev) =>
        prev.map((p) => (p.id === pieceId ? { ...p, r: p.r + dr, c: p.c + dc } : p))
      );
      setMoves((m) => m + 1);
      return true;
    },
    [solved, pieces, onPlayClick]
  );

  // Compute legal slide directions for the currently selected piece (for tap-to-empty UX)
  const selectedDirections = useMemo(() => {
    if (!selectedId || solved) return [] as { dr: number; dc: number; r: number; c: number }[];
    const piece = pieces.find((p) => p.id === selectedId);
    if (!piece) return [];
    const dirs: { dr: number; dc: number; r: number; c: number }[] = [];
    const candidates: [number, number][] = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of candidates) {
      if (canMovePiece(pieces, selectedId, dr, dc)) {
        // Compute representative target empty cell for tap target
        const targetR = dr === 1 ? piece.r + piece.h : dr === -1 ? piece.r - 1 : piece.r;
        const targetC = dc === 1 ? piece.c + piece.w : dc === -1 ? piece.c - 1 : piece.c;
        dirs.push({ dr, dc, r: targetR, c: targetC });
      }
    }
    return dirs;
  }, [selectedId, pieces, solved]);

  const handlePiecePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, pieceId: string) => {
      if (solved) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        pieceId,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
      };
    },
    [solved]
  );

  const handlePiecePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || solved) return;
      const boardEl = boardRef.current;
      const cellPx = boardEl ? boardEl.clientWidth / BOARD_COLS : 72;
      const threshold = Math.max(20, cellPx * 0.34);

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

      const dr = Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? 1 : -1) : 0;
      const dc = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : -1) : 0;

      if (movePiece(drag.pieceId, dr, dc)) {
        drag.startX = e.clientX;
        drag.startY = e.clientY;
        drag.moved = true;
        setSelectedId(drag.pieceId);
      }
    },
    [solved, movePiece]
  );

  const handlePiecePointerUp = useCallback(
    (pieceId: string) => {
      const drag = dragRef.current;
      dragRef.current = null;
      if (!drag || solved) return;
      if (drag.moved) return;

      // Single tap: if piece has exactly 1 legal slide direction, auto-slide immediately!
      const dirs: [number, number][] = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ].filter(([dr, dc]) => canMovePiece(pieces, pieceId, dr, dc)) as [number, number][];

      if (dirs.length === 1) {
        movePiece(pieceId, dirs[0][0], dirs[0][1]);
        setSelectedId(null);
      } else if (dirs.length > 1) {
        setSelectedId((prev) => (prev === pieceId ? null : pieceId));
      } else {
        setSelectedId(null);
      }
    },
    [solved, pieces, movePiece]
  );

  const handleReset = useCallback(() => {
    if (solved) return;
    onPlayClick?.();
    setPieces(clonePieces(KLOTSKI_LEVELS[levelIdx].pieces));
    setSelectedId(null);
    setMoves(0);
  }, [solved, levelIdx, onPlayClick]);

  // Keyboard directional control when a piece is selected
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (solved || !selectedId) return;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        movePiece(selectedId, -1, 0);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        movePiece(selectedId, 1, 0);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        movePiece(selectedId, 0, -1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        movePiece(selectedId, 0, 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [solved, selectedId, movePiece]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-[340px] mx-auto select-none">
      {/* Quiet status strip */}
      <div className="w-full flex items-center justify-between text-[13px] font-label text-[#B9CCE8]">
        <span className="tabular-nums">{t('cultivation.movesCount', { count: moves })}</span>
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

      {/* 4×5 Classical Klotski Frame with Golden Exit Gate */}
      <div
        className={`relative w-full max-w-[308px] rounded-2xl p-2.5 pb-4 bg-[#0B162C] border-2 ${
          solved ? 'border-[#F5D88E] shadow-[0_0_28px_rgba(229,188,100,0.5)]' : 'border-[#C8933C]/75'
        } shadow-[0_14px_32px_rgba(4,10,24,0.6)] transition-all`}
      >
        <div
          ref={boardRef}
          className="relative w-full aspect-[4/5] rounded-xl bg-[#0D1B35] border border-[#2C4879] overflow-hidden touch-none"
        >
          {/* Subtle 4×5 recessed grid guide */}
          <div className="absolute inset-0 grid grid-cols-4 grid-rows-5 pointer-events-none">
            {Array.from({ length: 20 }, (_, i) => (
              <div key={i} className="border border-[#1A315A]/45" />
            ))}
          </div>

          {/* Golden exit target highlight at bottom-center (r=3..4, c=1..2) */}
          <div
            className="absolute bottom-0 left-[25%] w-[50%] h-[40%] pointer-events-none border-b-[3px] border-b-[#F5D88E] bg-gradient-to-t from-[#E5BC64]/15 to-transparent"
            aria-hidden="true"
          />

          {/* Tap-to-move empty destination highlights when a multi-direction block is selected */}
          {selectedId &&
            selectedDirections.map((dir) => (
              <button
                key={`dir-${dir.dr}-${dir.dc}`}
                type="button"
                onClick={() => {
                  movePiece(selectedId, dir.dr, dir.dc);
                  setSelectedId(null);
                }}
                style={{
                  top: `${(dir.r / BOARD_ROWS) * 100}%`,
                  left: `${(dir.c / BOARD_COLS) * 100}%`,
                  width: `${(1 / BOARD_COLS) * 100}%`,
                  height: `${(1 / BOARD_ROWS) * 100}%`,
                }}
                className="absolute z-20 p-1.5 flex items-center justify-center cursor-pointer"
                aria-label="move"
              >
                <div className="w-full h-full rounded-lg border-2 border-dashed border-[#F5D88E] bg-[#E5BC64]/20 flex items-center justify-center text-[#FFF0BF]">
                  <span className="material-symbols-outlined text-[20px]">
                    {dir.dr === -1
                      ? 'arrow_upward'
                      : dir.dr === 1
                        ? 'arrow_downward'
                        : dir.dc === -1
                          ? 'arrow_back'
                          : 'arrow_forward'}
                  </span>
                </div>
              </button>
            ))}

          {/* Sliding Gold & Royal Blue Tactical Blocks */}
          {pieces.map((p) => {
            const isMain = p.role === 'main';
            const isSelected = selectedId === p.id;
            return (
              <div
                key={p.id}
                onPointerDown={(e) => handlePiecePointerDown(e, p.id)}
                onPointerMove={handlePiecePointerMove}
                onPointerUp={() => handlePiecePointerUp(p.id)}
                onPointerCancel={() => {
                  dragRef.current = null;
                }}
                style={{
                  top: `${(p.r / BOARD_ROWS) * 100}%`,
                  left: `${(p.c / BOARD_COLS) * 100}%`,
                  width: `${(p.w / BOARD_COLS) * 100}%`,
                  height: `${(p.h / BOARD_ROWS) * 100}%`,
                }}
                className="absolute p-[3px] transition-all duration-150 ease-out cursor-grab active:cursor-grabbing z-10"
              >
                <div
                  className={`w-full h-full rounded-xl flex items-center justify-center transition-shadow ${
                    isMain
                      ? 'bg-gradient-to-br from-[#FFF1C2] via-[#E5BC64] to-[#B67E22] border-2 border-[#FFF6D6] shadow-[0_4px_14px_rgba(229,188,100,0.4),inset_0_2px_3px_rgba(255,252,238,0.85)]'
                      : p.role === 'soldier'
                        ? 'bg-gradient-to-br from-[#1C386A] to-[#112447] border border-[#5B80B8] shadow-[inset_0_1px_2px_rgba(143,179,234,0.28)]'
                        : 'bg-gradient-to-br from-[#234580] to-[#152D58] border border-[#7B9ED4] shadow-[inset_0_1px_3px_rgba(167,199,245,0.32)]'
                  } ${isSelected ? 'ring-2 ring-[#FFF0BF]' : ''}`}
                >
                  {isMain ? (
                    <svg viewBox="0 0 48 48" className="w-11 h-11" fill="none" aria-hidden="true">
                      <rect
                        x="8"
                        y="8"
                        width="32"
                        height="32"
                        rx="6"
                        stroke="#734508"
                        strokeWidth="2"
                        opacity="0.7"
                      />
                      <path
                        d="M24 13 L35 24 L24 35 L13 24 Z"
                        fill="#734508"
                        opacity="0.88"
                      />
                      <circle cx="24" cy="24" r="3.5" fill="#FFF3C8" />
                    </svg>
                  ) : p.role === 'vertical' ? (
                    <div className="w-2.5 h-10 rounded-full border border-[#8FB3EA]/50 bg-[#0E1F3F]/45" />
                  ) : p.role === 'horizontal' ? (
                    <div className="w-10 h-2.5 rounded-full border border-[#8FB3EA]/50 bg-[#0E1F3F]/45" />
                  ) : (
                    <div className="w-3.5 h-3.5 rotate-45 rounded-[2px] border border-[#8FB3EA]/65 bg-[#0E1F3F]/45" />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Exit Archway Marker */}
        <div className="absolute -bottom-[2px] left-1/2 -translate-x-1/2 w-[46%] flex flex-col items-center pointer-events-none">
          <div className="w-full h-1.5 rounded-full bg-gradient-to-r from-[#C8933C] via-[#FFF0BF] to-[#C8933C]" />
          <span className="mt-0.5 text-[10px] font-label font-bold tracking-[0.22em] text-[#E5BC64] uppercase">
            {t('cultivation.klotskiExit')}
          </span>
        </div>
      </div>
    </div>
  );
}
