import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { DemoPiece } from '../data/academyFullTypes';
import type { BoardTheme, GameType } from '../types';
import type { MoveQuality, ReviewFrame } from '../utils/matchReviewAnalyzer';
import {
  CheckThreatHaloSvg,
  getBoardFitClass,
  MoveArcTrailSvg,
  OrnateBoardFrame,
  SharedVfxDefs,
} from './BoardEffects';
import { ChessPieceDefs, ChessPieceG } from './ChessPieceSvg';
import { getBoardWoodColors } from './MatchChrome';

interface BoardSpec {
  rows: number;
  cols: number;
  svgW: number;
  svgH: number;
  padX: number;
  padY: number;
  isIntersection: boolean;
}

function getSpecForGame(gameType: GameType): BoardSpec {
  switch (gameType) {
    case 'xiangqi':
      return { rows: 10, cols: 9, svgW: 380, svgH: 422, padX: 28, padY: 28, isIntersection: true };
    case 'dark-chess':
      return { rows: 4, cols: 8, svgW: 416, svgH: 224, padX: 16, padY: 16, isIntersection: false };
    case 'go':
      return { rows: 13, cols: 13, svgW: 360, svgH: 360, padX: 24, padY: 24, isIntersection: true };
    case 'chess':
      return { rows: 8, cols: 8, svgW: 360, svgH: 360, padX: 20, padY: 20, isIntersection: false };
    case 'shogi':
      return { rows: 9, cols: 9, svgW: 360, svgH: 387, padX: 18, padY: 18, isIntersection: false };
    case 'checkers':
      return { rows: 8, cols: 8, svgW: 360, svgH: 360, padX: 20, padY: 20, isIntersection: false };
    case 'othello':
      return { rows: 8, cols: 8, svgW: 360, svgH: 360, padX: 20, padY: 20, isIntersection: false };
    case 'gomoku':
      return { rows: 15, cols: 15, svgW: 380, svgH: 380, padX: 24, padY: 24, isIntersection: true };
  }
}

export const QUALITY_TIER_ORDER: MoveQuality[] = [
  'brilliant',
  'best',
  'excellent',
  'good',
  'inaccuracy',
  'mistake',
  'blunder',
];

export const QUALITY_TIER_META: Record<
  MoveQuality,
  {
    symbol: string;
    svgSymbol: string;
    labelKey: string;
    color: string;
    ringStroke: string;
  }
> = {
  brilliant: {
    symbol: '!!',
    svgSymbol: '!!',
    labelKey: 'review.qBrilliant',
    color: '#0FA39A',
    ringStroke: '#E6FFFA',
  },
  best: {
    symbol: '★',
    svgSymbol: '★',
    labelKey: 'review.qBest',
    color: '#84B833',
    ringStroke: '#F2FCE2',
  },
  excellent: {
    symbol: '👍',
    svgSymbol: '✓+',
    labelKey: 'review.qExcellent',
    color: '#8B3DFF',
    ringStroke: '#F3EAFF',
  },
  good: {
    symbol: '✓',
    svgSymbol: '✓',
    labelKey: 'review.qGood',
    color: '#2575E8',
    ringStroke: '#E8F2FF',
  },
  inaccuracy: {
    symbol: '?!',
    svgSymbol: '?!',
    labelKey: 'review.qInaccuracy',
    color: '#7C3AED',
    ringStroke: '#F5F3FF',
  },
  mistake: {
    symbol: '?',
    svgSymbol: '?',
    labelKey: 'review.qMistake',
    color: '#F97316',
    ringStroke: '#FFF3E8',
  },
  blunder: {
    symbol: '??',
    svgSymbol: '??',
    labelKey: 'review.qBlunder',
    color: '#E11D48',
    ringStroke: '#FFE8EE',
  },
};

export function QualityBadgeIcon({
  quality,
  size = 'md',
}: {
  quality: MoveQuality;
  size?: 'sm' | 'md';
}) {
  const meta = QUALITY_TIER_META[quality];
  const dim = size === 'sm' ? 'w-5 h-5 text-[10px]' : 'w-7 h-7 text-[12px]';
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full text-white font-extrabold leading-none shadow-xs shrink-0 select-none ${dim}`}
      style={{ backgroundColor: meta.color }}
      aria-hidden="true"
    >
      {quality === 'excellent' ? (
        <span className="material-symbols-outlined material-symbols-filled text-[14px] leading-none">
          thumb_up
        </span>
      ) : quality === 'best' ? (
        <span className="material-symbols-outlined material-symbols-filled text-[15px] leading-none">
          star
        </span>
      ) : quality === 'good' ? (
        <span className="material-symbols-outlined text-[15px] leading-none font-bold">
          check
        </span>
      ) : (
        meta.symbol
      )}
    </span>
  );
}

/** Delicate Chinese ink-wash mountain silhouette backdrop matching the warm rice-paper aesthetic. */
export function MistyMountainBackdrop({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 180"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none select-none w-full ${className}`}
    >
      <defs>
        <linearGradient id="misty-mtn-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D6C2A3" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#F4EBDD" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="misty-mtn-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C4A97E" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#EFE2CE" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="misty-mtn-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#AD8F60" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#E6D5B8" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <path
        d="M0,120 Q55,58 115,96 T235,62 T345,88 T420,54 L420,180 L0,180 Z"
        fill="url(#misty-mtn-far)"
      />
      <path
        d="M0,138 Q80,82 155,116 T300,88 T420,118 L420,180 L0,180 Z"
        fill="url(#misty-mtn-mid)"
      />
      <path
        d="M0,156 Q65,122 140,144 T285,124 T420,148 L420,180 L0,180 Z"
        fill="url(#misty-mtn-near)"
      />
    </svg>
  );
}

interface ReviewBoardCanvasProps {
  gameType: GameType;
  boardTheme: BoardTheme;
  frame: ReviewFrame;
  flipped?: boolean;
  showBestMoveArrow?: boolean;
  playerName: string;
  opponentName: string;
}

export function ReviewBoardCanvas({
  gameType,
  boardTheme,
  frame,
  flipped = false,
  showBestMoveArrow = false,
  playerName: _playerName,
  opponentName: _opponentName,
}: ReviewBoardCanvasProps) {
  const { t } = useTranslation();
  const wood = getBoardWoodColors(boardTheme);
  const spec = useMemo(() => getSpecForGame(gameType), [gameType]);

  const cellW = spec.isIntersection
    ? (spec.svgW - spec.padX * 2) / (spec.cols - 1)
    : (spec.svgW - spec.padX * 2) / spec.cols;
  const cellH = spec.isIntersection
    ? (spec.svgH - spec.padY * 2) / (spec.rows - 1)
    : (spec.svgH - spec.padY * 2) / spec.rows;

  const pieceRadius = Math.min(cellW, cellH) * (spec.isIntersection ? 0.44 : 0.41);

  const mapRC = (r: number, c: number) =>
    flipped
      ? { r: spec.rows - 1 - r, c: spec.cols - 1 - c }
      : { r, c };

  const getCoord = (r: number, c: number) => {
    const mapped = mapRC(r, c);
    if (spec.isIntersection) {
      return { x: spec.padX + mapped.c * cellW, y: spec.padY + mapped.r * cellH };
    }
    return {
      x: spec.padX + mapped.c * cellW + cellW / 2,
      y: spec.padY + mapped.r * cellH + cellH / 2,
    };
  };

  const renderBoardSurface = () => {
    if (gameType === 'xiangqi') {
      const left = spec.padX;
      const right = spec.svgW - spec.padX;
      const top = spec.padY;
      const bottom = spec.svgH - spec.padY;
      const y4 = top + 4 * cellH;
      const y5 = top + 5 * cellH;
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
          <rect x="8" y="8" width={spec.svgW - 16} height={spec.svgH - 16} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
          <rect x="12" y="12" width={spec.svgW - 24} height={spec.svgH - 24} rx="3" fill="none" stroke="#C59852" strokeWidth="1" />
          <rect x={left} y={y4} width={right - left} height={y5 - y4} fill={wood.river} />
          <g stroke="#4E3416" strokeWidth="1.1">
            {Array.from({ length: 10 }, (_, r) => (
              <line key={`rv-xq-h-${r}`} x1={left} y1={top + r * cellH} x2={right} y2={top + r * cellH} />
            ))}
            {Array.from({ length: 9 }, (_, c) => {
              const x = left + c * cellW;
              if (c === 0 || c === 8) {
                return <line key={`rv-xq-v-${c}`} x1={x} y1={top} x2={x} y2={bottom} />;
              }
              return (
                <g key={`rv-xq-v-${c}`}>
                  <line x1={x} y1={top} x2={x} y2={y4} />
                  <line x1={x} y1={y5} x2={x} y2={bottom} />
                </g>
              );
            })}
            <line x1={left + 3 * cellW} y1={top} x2={left + 5 * cellW} y2={top + 2 * cellH} />
            <line x1={left + 5 * cellW} y1={top} x2={left + 3 * cellW} y2={top + 2 * cellH} />
            <line x1={left + 3 * cellW} y1={top + 7 * cellH} x2={left + 5 * cellW} y2={bottom} />
            <line x1={left + 5 * cellW} y1={top + 7 * cellH} x2={left + 3 * cellW} y2={bottom} />
          </g>
          <text x={left + 2 * cellW} y={(y4 + y5) / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontSize="16" fontWeight="700" fill="#5C3D1A" opacity="0.82">
            楚 河
          </text>
          <text x={left + 6 * cellW} y={(y4 + y5) / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontSize="16" fontWeight="700" fill="#5C3D1A" opacity="0.82">
            漢 界
          </text>
        </>
      );
    }

    if (gameType === 'chess' || gameType === 'checkers') {
      const files = flipped ? 'hgfedcba' : 'abcdefgh';
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill="#4B2E17" />
          {Array.from({ length: 8 }, (_, r) =>
            Array.from({ length: 8 }, (__, c) => (
              <rect
                key={`rv-sq-${r}-${c}`}
                x={spec.padX + c * cellW}
                y={spec.padY + r * cellH}
                width={cellW}
                height={cellH}
                fill={(r + c) % 2 === 1 ? '#9B6C43' : '#F3E5CE'}
              />
            ))
          )}
          <rect x={spec.padX} y={spec.padY} width={cellW * 8} height={cellH * 8} fill="none" stroke="#D4A860" strokeWidth="1.5" />
          {Array.from({ length: 8 }, (_, i) => (
            <g key={`rv-coord-${i}`} fill="#E8C988" fontSize="9.5" fontWeight="600" opacity="0.9">
              <text x={spec.padX + i * cellW + cellW / 2} y={spec.svgH - 6} textAnchor="middle">
                {files[i]}
              </text>
              <text x={9} y={spec.padY + i * cellH + cellH / 2 + 3} textAnchor="middle">
                {flipped ? i + 1 : 8 - i}
              </text>
            </g>
          ))}
        </>
      );
    }

    if (gameType === 'othello') {
      const files = 'ABCDEFGH';
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill="#3C2512" />
          <rect x={spec.padX} y={spec.padY} width={cellW * 8} height={cellH * 8} fill="#164B30" />
          <g stroke="#C8A054" strokeWidth="1" opacity="0.74">
            {Array.from({ length: 9 }, (_, i) => (
              <g key={`rv-ot-l-${i}`}>
                <line x1={spec.padX} y1={spec.padY + i * cellH} x2={spec.padX + cellW * 8} y2={spec.padY + i * cellH} />
                <line x1={spec.padX + i * cellW} y1={spec.padY} x2={spec.padX + i * cellW} y2={spec.padY + cellH * 8} />
              </g>
            ))}
          </g>
          {Array.from({ length: 8 }, (_, i) => (
            <g key={`rv-ot-c-${i}`} fill="#E8C988" fontSize="9" fontWeight="600" opacity="0.88">
              <text x={spec.padX + i * cellW + cellW / 2} y={spec.svgH - 6} textAnchor="middle">
                {flipped ? files[7 - i] : files[i]}
              </text>
              <text x={9} y={spec.padY + i * cellH + cellH / 2 + 3} textAnchor="middle">
                {flipped ? 8 - i : i + 1}
              </text>
            </g>
          ))}
          {[
            [2, 2],
            [2, 6],
            [6, 2],
            [6, 6],
          ].map(([r, c]) => (
            <circle key={`rv-ot-d-${r}-${c}`} cx={spec.padX + c * cellW} cy={spec.padY + r * cellH} r="2.4" fill="#E5C075" />
          ))}
        </>
      );
    }

    if (gameType === 'shogi') {
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
          <rect x="6" y="6" width={spec.svgW - 12} height={spec.svgH - 12} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
          <rect x="10" y="10" width={spec.svgW - 20} height={spec.svgH - 20} rx="3" fill="none" stroke="#C59852" strokeWidth="1" />
          <rect x={spec.padX} y={spec.padY} width={cellW * 9} height={cellH * 3} fill="#A62520" fillOpacity="0.07" />
          <rect x={spec.padX} y={spec.padY + cellH * 6} width={cellW * 9} height={cellH * 3} fill="#2E6B47" fillOpacity="0.06" />
          <g stroke="#4E3416" strokeWidth="1.05">
            {Array.from({ length: 10 }, (_, i) => (
              <g key={`rv-sg-l-${i}`}>
                <line x1={spec.padX} y1={spec.padY + i * cellH} x2={spec.padX + cellW * 9} y2={spec.padY + i * cellH} />
                <line x1={spec.padX + i * cellW} y1={spec.padY} x2={spec.padX + i * cellW} y2={spec.padY + cellH * 9} />
              </g>
            ))}
          </g>
        </>
      );
    }

    if (gameType === 'go' || gameType === 'gomoku') {
      const n = spec.rows;
      const stars =
        gameType === 'go'
          ? [
              [3, 3],
              [3, 9],
              [6, 6],
              [9, 3],
              [9, 9],
            ]
          : [
              [3, 3],
              [3, 11],
              [7, 7],
              [11, 3],
              [11, 11],
            ];
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
          <rect x="7" y="7" width={spec.svgW - 14} height={spec.svgH - 14} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
          <rect x="11" y="11" width={spec.svgW - 22} height={spec.svgH - 22} rx="3" fill="none" stroke="#C59852" strokeWidth="1" />
          <g stroke="#4E381C" strokeWidth="0.95">
            {Array.from({ length: n }, (_, i) => (
              <g key={`rv-gg-l-${i}`}>
                <line x1={spec.padX} y1={spec.padY + i * cellH} x2={spec.svgW - spec.padX} y2={spec.padY + i * cellH} />
                <line x1={spec.padX + i * cellW} y1={spec.padY} x2={spec.padX + i * cellW} y2={spec.svgH - spec.padY} />
              </g>
            ))}
          </g>
          {stars.map(([r, c]) => (
            <circle key={`rv-gg-s-${r}-${c}`} cx={spec.padX + c * cellW} cy={spec.padY + r * cellH} r="2.8" fill="#4E381C" />
          ))}
        </>
      );
    }

    // Dark Chess 4x8
    return (
      <>
        <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
        <rect x="6" y="6" width={spec.svgW - 12} height={spec.svgH - 12} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
        <g stroke="#4E3416" strokeWidth="1.2">
          {Array.from({ length: 5 }, (_, r) => (
            <line key={`rv-dc-h-${r}`} x1={spec.padX} y1={spec.padY + r * cellH} x2={spec.padX + cellW * 8} y2={spec.padY + r * cellH} />
          ))}
          {Array.from({ length: 9 }, (_, c) => (
            <line key={`rv-dc-v-${c}`} x1={spec.padX + c * cellW} y1={spec.padY} x2={spec.padX + c * cellW} y2={spec.padY + cellH * 4} />
          ))}
        </g>
      </>
    );
  };

  const renderPiece = (p: DemoPiece, idx: number) => {
    const { x, y } = getCoord(p.r, p.c);
    const r = pieceRadius;

    if (gameType === 'go' || gameType === 'gomoku' || gameType === 'othello') {
      const sr = gameType === 'othello' ? r * 0.88 : r * 0.96;
      const isLast = Boolean(frame.trail && frame.trail.toR === p.r && frame.trail.toC === p.c);
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
          <circle cx="1.2" cy="2" r={sr} fill="#140B04" opacity="0.38" />
          <circle
            cx="0"
            cy="0"
            r={sr}
            fill={p.side === 'black' ? 'url(#rv-stone-black)' : 'url(#rv-stone-white)'}
            stroke={gameType === 'othello' ? '#C89B54' : p.side === 'white' ? '#B0A08A' : 'none'}
            strokeWidth={gameType === 'othello' ? '1.2' : '0.7'}
          />
          {isLast && (
            <circle
              cx="0"
              cy="0"
              r={sr * 0.36}
              fill="none"
              stroke={p.side === 'black' ? '#F3C767' : '#C8322B'}
              strokeWidth="2"
            />
          )}
        </g>
      );
    }

    if (gameType === 'chess') {
      const pieceType = p.chessType ?? 'p';
      const pieceColor = p.side === 'white' ? 'w' : 'b';
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
          <ChessPieceG
            type={pieceType}
            color={pieceColor}
            cx={0}
            cy={0}
            size={r * 2.22}
            prefix="rvcp"
          />
        </g>
      );
    }

    if (gameType === 'checkers') {
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
          <ellipse cx="1.2" cy="3.4" rx={r * 0.92} ry={r * 0.84} fill="#120904" opacity="0.45" />
          <circle
            cx="0"
            cy="0"
            r={r * 0.9}
            fill={p.side === 'white' ? 'url(#rv-ivory)' : 'url(#rv-ebony)'}
            stroke={p.king ? '#F3C767' : p.side === 'white' ? '#B59360' : '#856542'}
            strokeWidth={p.king ? '2.2' : '1.4'}
          />
          <circle cx="0" cy="0" r={r * 0.65} fill="none" stroke={p.side === 'white' ? '#CBB084' : '#6A5643'} strokeWidth="1" opacity="0.8" />
          {p.king && (
            <text y="0.8" textAnchor="middle" dominantBaseline="central" fontSize={r * 0.85} fill={p.side === 'white' ? '#9C6B16' : '#F8D47C'}>
              ♛
            </text>
          )}
        </g>
      );
    }

    if (gameType === 'shogi') {
      const rot = (p.side === 'black') !== flipped ? 180 : 0;
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
          <g transform={`rotate(${rot})`}>
            <polygon points="0,-16 12,-11 14,15 -14,15 -12,-11" fill="#1D1106" opacity="0.34" transform="translate(1, 2.2)" />
            <polygon
              points="0,-16 12,-11 14,15 -14,15 -12,-11"
              fill="url(#rv-wood-disc)"
              stroke={p.promoted ? '#A62520' : '#7D572A'}
              strokeWidth="1.2"
            />
            <text y="2" textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontWeight="800" fontSize="15" fill={p.promoted ? '#B31F1A' : '#1E140B'}>
              {p.label}
            </text>
          </g>
        </g>
      );
    }

    if (p.hidden) {
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
          <ellipse cx="1.6" cy="3.2" rx={r} ry={r * 0.92} fill="#1A0E04" opacity="0.42" />
          <ellipse cx="0" cy="0" rx={r} ry={r * 0.92} fill="url(#rv-back-disc)" />
          <ellipse cx="0" cy="0" rx={r * 0.76} ry={r * 0.7} fill="none" stroke="#F1CF86" strokeWidth="1.1" opacity="0.82" />
          <path d="M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2 Z" fill="#F3D186" opacity="0.88" />
        </g>
      );
    }

    const isXiangqi = gameType === 'xiangqi';
    const dr = isXiangqi ? r * 1.08 : r;
    return (
      <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
        <ellipse cx="1.5" cy="3.2" rx={dr} ry={dr * 0.94} fill="#1A0E04" opacity="0.4" />
        <ellipse cx="0" cy="0" rx={dr} ry={dr * 0.94} fill="url(#rv-wood-disc)" />
        <ellipse
          cx="0"
          cy="0"
          rx={dr * 0.84}
          ry={dr * 0.79}
          fill="none"
          stroke={p.side === 'red' ? '#9E2B25' : '#25180B'}
          strokeWidth="1.4"
          opacity="0.92"
        />
        <text y="0.2" textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontWeight="800" fontSize={isXiangqi ? dr * 1.24 : dr * 1.12} fill={p.side === 'red' ? '#9E2B25' : '#1E140A'}>
          {p.label}
        </text>
      </g>
    );
  };

  const fromCoord = frame.trail ? getCoord(frame.trail.fromR, frame.trail.fromC) : null;
  const toCoord = frame.trail ? getCoord(frame.trail.toR, frame.trail.toC) : null;
  const bestFromCoord =
    showBestMoveArrow && frame.bestMove
      ? getCoord(frame.bestMove.fromR, frame.bestMove.fromC)
      : null;
  const bestToCoord =
    showBestMoveArrow && frame.bestMove
      ? getCoord(frame.bestMove.toR, frame.bestMove.toC)
      : null;
  const badge = frame.quality ? QUALITY_TIER_META[frame.quality] : null;
  const oppWinPct = 100 - frame.playerWinPct;
  const cpLabel =
    frame.evalScoreCp === 0
      ? '0'
      : frame.evalScoreCp > 0
      ? `${frame.evalScoreCp}`
      : `${frame.evalScoreCp}`;

  const renderVectorArrow = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    markerId: string,
    dashedOrigin = true
  ) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      return (
        <g pointerEvents="none">
          <circle
            cx={x2}
            cy={y2}
            r={pieceRadius * 1.16}
            fill={color}
            fillOpacity="0.18"
            stroke={color}
            strokeWidth="2.8"
            strokeDasharray="4 3"
          />
        </g>
      );
    }
    const trimEnd = Math.min(pieceRadius * 0.45, dist * 0.25);
    const ux = dx / dist;
    const uy = dy / dist;
    const ex = x2 - ux * trimEnd;
    const ey = y2 - uy * trimEnd;
    return (
      <g pointerEvents="none">
        {dashedOrigin && (
          <g>
            <circle
              cx={x1}
              cy={y1}
              r={pieceRadius * 0.46}
              fill="none"
              stroke="#D97706"
              strokeWidth="2.4"
              strokeDasharray="4 3"
            />
            <circle cx={x1} cy={y1} r={pieceRadius * 0.24} fill="#EA580C" />
          </g>
        )}
        <line
          x1={x1}
          y1={y1}
          x2={ex}
          y2={ey}
          stroke={color}
          strokeWidth="5.2"
          strokeLinecap="round"
          strokeOpacity="0.88"
          markerEnd={`url(#${markerId})`}
        />
      </g>
    );
  };

  return (
    <div className="flex items-stretch justify-center gap-2 sm:gap-2.5 w-full">
      {/* Signature Left-Edge Vertical Evaluation Bar (Screenshot 5 Spec) */}
      <div
        className="flex flex-col items-center shrink-0 w-[22px] sm:w-[26px] select-none py-0.5"
        role="progressbar"
        aria-valuenow={frame.playerWinPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t('review.winProbLabel')}
      >
        <span
          className={`mb-1 px-1 py-0.5 rounded text-[10px] font-bold tabular-nums leading-none border shadow-2xs ${
            frame.evalScoreCp >= 0
              ? 'bg-surface text-gold-deep border-line'
              : 'bg-[#271B10] text-[#FFF6DE] border-[#4A3520]'
          }`}
        >
          {cpLabel}
        </span>
        <div className="relative flex-1 w-[14px] sm:w-[16px] rounded-full overflow-hidden border border-line bg-[#271B10] shadow-inner flex flex-col">
          {/* Opponent (top, obsidian walnut) */}
          <div
            className="w-full bg-[#271B10] transition-[height] duration-300"
            style={{ height: `${oppWinPct}%` }}
          />
          {/* Player (bottom, imperial gold) */}
          <div
            className="w-full bg-gradient-to-t from-[#9C6B23] via-[#C8973E] to-[#E8C472] transition-[height] duration-300"
            style={{ height: `${frame.playerWinPct}%` }}
          />
          {/* Center 50% equilibrium hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 h-[1.5px] bg-white/60"
          />
        </div>
      </div>

      {/* Crisp Interactive SVG Board */}
      <div className={`flex-1 min-w-0 ${getBoardFitClass(gameType)}`}>
        <OrnateBoardFrame ariaLabel={t('review.boardAria', { ply: frame.ply })}>
          <svg
            viewBox={`0 0 ${spec.svgW} ${spec.svgH}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label={t('review.boardAria', { ply: frame.ply })}
          >
            <defs>
              <SharedVfxDefs prefix="rv" />
              <ChessPieceDefs prefix="rvcp" />
              <marker
                id="rv-arrow-green"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#4EB848" />
              </marker>
              <marker
                id="rv-arrow-amber"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#E07A2B" />
              </marker>
              <marker
                id="rv-arrow-red"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#E11D48" />
              </marker>
              <radialGradient id="rv-wood-disc" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFF7E4" />
                <stop offset="65%" stopColor="#EAD2A3" />
                <stop offset="100%" stopColor="#C19A5B" />
              </radialGradient>
              <radialGradient id="rv-back-disc" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#8C592C" />
                <stop offset="68%" stopColor="#5D3616" />
                <stop offset="100%" stopColor="#3B200B" />
              </radialGradient>
              <radialGradient id="rv-ivory" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="65%" stopColor="#F1E4C8" />
                <stop offset="100%" stopColor="#C8B185" />
              </radialGradient>
              <radialGradient id="rv-ebony" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#564538" />
                <stop offset="55%" stopColor="#2A2018" />
                <stop offset="100%" stopColor="#120C08" />
              </radialGradient>
              <radialGradient id="rv-stone-black" cx="32%" cy="28%" r="68%">
                <stop offset="0%" stopColor="#5C5854" />
                <stop offset="45%" stopColor="#23201E" />
                <stop offset="100%" stopColor="#0A0908" />
              </radialGradient>
              <radialGradient id="rv-stone-white" cx="32%" cy="28%" r="68%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="68%" stopColor="#EFECE4" />
                <stop offset="100%" stopColor="#C6BFB0" />
              </radialGradient>
            </defs>

            {renderBoardSurface()}

            {/* Last-Move Square Highlight (for square-grid boards) */}
            {!spec.isIntersection && frame.trail && (
              <>
                {(() => {
                  const mFrom = mapRC(frame.trail.fromR, frame.trail.fromC);
                  const mTo = mapRC(frame.trail.toR, frame.trail.toC);
                  const isBad = frame.quality === 'blunder' || frame.quality === 'mistake';
                  const hiFill = isBad ? '#E11D48' : '#84B833';
                  return (
                    <>
                      {(frame.trail.fromR !== frame.trail.toR ||
                        frame.trail.fromC !== frame.trail.toC) && (
                        <rect
                          x={spec.padX + mFrom.c * cellW}
                          y={spec.padY + mFrom.r * cellH}
                          width={cellW}
                          height={cellH}
                          fill={hiFill}
                          fillOpacity="0.22"
                        />
                      )}
                      <rect
                        x={spec.padX + mTo.c * cellW}
                        y={spec.padY + mTo.r * cellH}
                        width={cellW}
                        height={cellH}
                        fill={hiFill}
                        fillOpacity="0.34"
                      />
                    </>
                  );
                })()}
              </>
            )}

            {/* Subtle Move Arc Trail behind pieces */}
            {fromCoord &&
              toCoord &&
              (fromCoord.x !== toCoord.x || fromCoord.y !== toCoord.y) && (
                <MoveArcTrailSvg
                  key={`rv-trail-${frame.ply}`}
                  prefix="rv"
                  fromX={fromCoord.x}
                  fromY={fromCoord.y}
                  toX={toCoord.x}
                  toY={toCoord.y}
                  isCapture={Boolean(frame.trail?.isCapture)}
                />
              )}

            {/* Gomoku Win Line */}
            {frame.winLine && frame.winLine.length >= 2 && (() => {
              const p1 = getCoord(frame.winLine[0].r, frame.winLine[0].c);
              const p2 = getCoord(
                frame.winLine[frame.winLine.length - 1].r,
                frame.winLine[frame.winLine.length - 1].c
              );
              return (
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#E5B84B"
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.88"
                />
              );
            })()}

            {/* Pieces */}
            {frame.pieces.map((p, idx) => renderPiece(p, idx))}

            {/* Destination Orange/Green Ring Highlight (Screenshot 5 Detail) */}
            {toCoord && (
              <circle
                cx={toCoord.x}
                cy={toCoord.y}
                r={pieceRadius * 1.07}
                fill="none"
                stroke={
                  frame.quality === 'blunder'
                    ? '#E11D48'
                    : frame.quality === 'mistake'
                    ? '#F97316'
                    : '#7C3AED'
                }
                strokeWidth="2.8"
                pointerEvents="none"
              />
            )}

            {/* Played-Move Crisp Directional Coach Arrow */}
            {fromCoord &&
              toCoord &&
              !showBestMoveArrow &&
              renderVectorArrow(
                fromCoord.x,
                fromCoord.y,
                toCoord.x,
                toCoord.y,
                frame.quality === 'blunder'
                  ? '#E11D48'
                  : frame.quality === 'mistake' || frame.quality === 'inaccuracy'
                  ? '#E07A2B'
                  : '#4EB848',
                frame.quality === 'blunder'
                  ? 'rv-arrow-red'
                  : frame.quality === 'mistake' || frame.quality === 'inaccuracy'
                  ? 'rv-arrow-amber'
                  : 'rv-arrow-green',
                true
              )}

            {/* Engine Recommended Best-Move Emerald Arrow (when toggled on a mistake/blunder) */}
            {bestFromCoord &&
              bestToCoord &&
              renderVectorArrow(
                bestFromCoord.x,
                bestFromCoord.y,
                bestToCoord.x,
                bestToCoord.y,
                '#4EB848',
                'rv-arrow-green',
                true
              )}

            {/* Check Halos */}
            {frame.checkRings.map((ring, idx) => {
              const pt = getCoord(ring.r, ring.c);
              return (
                <CheckThreatHaloSvg
                  key={`rv-chk-${idx}-${frame.ply}`}
                  prefix="rv"
                  x={pt.x}
                  y={pt.y}
                  radius={pieceRadius * 1.15}
                  boardWidth={spec.svgW}
                  boardHeight={spec.svgH}
                />
              );
            })}

            {/* 7-Tier Move Quality Badge pinned to top-right corner of destination piece */}
            {badge && toCoord && (
              <g
                transform={`translate(${Math.min(spec.svgW - 14, toCoord.x + pieceRadius * 0.78)}, ${Math.max(14, toCoord.y - pieceRadius * 0.78)})`}
              >
                <circle r="11" fill={badge.color} stroke="#FFFFFF" strokeWidth="1.8" />
                <text
                  y="0.5"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={badge.svgSymbol.length > 1 ? '9' : '11'}
                  fontWeight="800"
                  fill="#FFFFFF"
                >
                  {badge.svgSymbol}
                </text>
              </g>
            )}
          </svg>
        </OrnateBoardFrame>
      </div>
    </div>
  );
}

interface WinProbabilityChartProps {
  frames: ReviewFrame[];
  activePly: number;
  onSelectPly: (ply: number) => void;
  compact?: boolean;
}

/**
 * Dual-tone evaluation graph matching Screenshot 4:
 * Warm crimson-rose shading above the equilibrium line (player advantage),
 * cool charcoal shading below the equilibrium line (opponent advantage),
 * with colored milestone dots for brilliant / best / blunder turning points.
 */
export function WinProbabilityChart({
  frames,
  activePly,
  onSelectPly,
  compact = false,
}: WinProbabilityChartProps) {
  const { t } = useTranslation();
  if (frames.length < 2) return null;

  const width = 400;
  const height = compact ? 92 : 118;
  const padX = 6;
  const padY = 10;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const maxIdx = Math.max(1, frames.length - 1);
  const midY = padY + plotH / 2;

  const points = frames.map((fr, idx) => {
    const x = padX + (idx / maxIdx) * plotW;
    const y = padY + ((100 - fr.playerWinPct) / 100) * plotH;
    return { x, y, fr };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const fullAreaPath = [
    `M ${points[0].x.toFixed(1)} ${midY.toFixed(1)}`,
    ...points.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`),
    `L ${points[points.length - 1].x.toFixed(1)} ${midY.toFixed(1)}`,
    'Z',
  ].join(' ');

  const activePoint = points[Math.min(activePly, points.length - 1)] ?? points[0];

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const ratio = Math.max(0, Math.min(1, (relX - padX) / plotW));
    const chosenIdx = Math.round(ratio * maxIdx);
    onSelectPly(chosenIdx);
  };

  // Pick up to 5 clean milestone dots (blunders, brilliant, biggest best surge)
  const milestoneDots = points.filter((pt, idx) => {
    if (idx === 0) return false;
    return (
      pt.fr.quality === 'blunder' ||
      pt.fr.quality === 'brilliant' ||
      (pt.fr.quality === 'best' && Math.abs(pt.fr.winPctDelta) >= 8)
    );
  });

  return (
    <div className="w-full bg-surface border-y border-line/85">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={`w-full block cursor-pointer select-none ${compact ? 'h-[86px]' : 'h-[116px]'}`}
        onClick={handleSvgClick}
        role="img"
        aria-label={t('review.winCurveTitle')}
      >
        <defs>
          <clipPath id="eval-above-mid">
            <rect x="0" y="0" width={width} height={midY} />
          </clipPath>
          <clipPath id="eval-below-mid">
            <rect x="0" y={midY} width={width} height={height - midY} />
          </clipPath>
        </defs>

        {/* Left gold axis baseline */}
        <line x1={padX} y1="0" x2={padX} y2={height} stroke="#B88632" strokeWidth="1.5" />

        {/* Above-midline warm imperial gold area (player advantage) */}
        <path
          d={fullAreaPath}
          fill="#C8973E"
          fillOpacity="0.28"
          clipPath="url(#eval-above-mid)"
        />
        {/* Below-midline walnut charcoal area (opponent advantage) */}
        <path
          d={fullAreaPath}
          fill="#3B2E1E"
          fillOpacity="0.24"
          clipPath="url(#eval-below-mid)"
        />

        {/* Equilibrium midline */}
        <line
          x1={padX}
          y1={midY}
          x2={width - padX}
          y2={midY}
          stroke="#A88653"
          strokeWidth="1.1"
          strokeOpacity="0.7"
        />

        {/* Crisp bronze-gold evaluation curve */}
        <polyline
          points={polyline}
          fill="none"
          stroke="#8A5D19"
          strokeWidth="1.8"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Milestone quality dots */}
        {milestoneDots.slice(0, 6).map((pt) => {
          const color =
            pt.fr.quality === 'blunder'
              ? '#E11D48'
              : pt.fr.quality === 'brilliant'
              ? '#0FA39A'
              : '#84B833';
          return (
            <circle
              key={`ms-${pt.fr.ply}`}
              cx={pt.x}
              cy={pt.y}
              r="3.8"
              fill={color}
              stroke="#FFFFFF"
              strokeWidth="1.2"
            />
          );
        })}

        {/* Active playhead (only when activePly > 0) */}
        {activePly > 0 && (
          <>
            <line
              x1={activePoint.x}
              y1={padY - 4}
              x2={activePoint.x}
              y2={height - padY + 4}
              stroke="#8A5D19"
              strokeWidth="1.4"
              strokeDasharray="3 2"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="4.5"
              fill="#8A5D19"
              stroke="#FFFBF2"
              strokeWidth="1.8"
            />
          </>
        )}
      </svg>
    </div>
  );
}
