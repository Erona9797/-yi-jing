import type { DemoPiece } from '../data/academyFullTypes';
import type { BoardTheme, GameType } from '../types';
import { ChessPieceDefs, ChessPieceG } from './ChessPieceSvg';
import { getBoardWoodColors } from './MatchChrome';

export interface UnifiedBoardSpec {
  rows: number;
  cols: number;
  svgW: number;
  svgH: number;
  padX: number;
  padY: number;
  isIntersection: boolean;
}

export function getUnifiedBoardSpec(gameType: GameType): UnifiedBoardSpec {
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

export function getUnifiedCellMetrics(spec: UnifiedBoardSpec) {
  const cellW = spec.isIntersection
    ? (spec.svgW - spec.padX * 2) / (spec.cols - 1)
    : (spec.svgW - spec.padX * 2) / spec.cols;
  const cellH = spec.isIntersection
    ? (spec.svgH - spec.padY * 2) / (spec.rows - 1)
    : (spec.svgH - spec.padY * 2) / spec.rows;
  const pieceRadius = Math.min(cellW, cellH) * 0.43;

  const getCoord = (r: number, c: number) => {
    if (spec.isIntersection) {
      return { x: spec.padX + c * cellW, y: spec.padY + r * cellH };
    }
    return {
      x: spec.padX + c * cellW + cellW / 2,
      y: spec.padY + r * cellH + cellH / 2,
    };
  };

  return { cellW, cellH, pieceRadius, getCoord };
}

export function UnifiedBoardDefs({ prefix }: { prefix: string }) {
  return (
    <>
      <ChessPieceDefs prefix={prefix} />
      <radialGradient id={`${prefix}-wood-disc`} cx="32%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="38%" stopColor="#FAF0DF" />
        <stop offset="80%" stopColor="#DEC6A2" />
        <stop offset="100%" stopColor="#B8976B" />
      </radialGradient>
      <radialGradient id={`${prefix}-back-disc`} cx="32%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#C49357" />
        <stop offset="45%" stopColor="#8A5E30" />
        <stop offset="100%" stopColor="#3D260E" />
      </radialGradient>
      <radialGradient id={`${prefix}-stone-black`} cx="32%" cy="28%" r="68%">
        <stop offset="0%" stopColor="#776552" />
        <stop offset="32%" stopColor="#32271B" />
        <stop offset="100%" stopColor="#0C0804" />
      </radialGradient>
      <radialGradient id={`${prefix}-stone-white`} cx="32%" cy="28%" r="68%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="56%" stopColor="#F5EFE5" />
        <stop offset="100%" stopColor="#B9A78E" />
      </radialGradient>
      <radialGradient id={`${prefix}-ivory`} cx="32%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#FFFDF8" />
        <stop offset="65%" stopColor="#EDE0C9" />
        <stop offset="100%" stopColor="#BDA682" />
      </radialGradient>
      <radialGradient id={`${prefix}-ebony`} cx="32%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#5D6472" />
        <stop offset="55%" stopColor="#272C36" />
        <stop offset="100%" stopColor="#12141A" />
      </radialGradient>
    </>
  );
}

export function UnifiedBoardSurfaceSvg({
  gameType,
  boardTheme,
  spec,
  cellW,
  cellH,
}: {
  gameType: GameType;
  boardTheme: BoardTheme;
  spec: UnifiedBoardSpec;
  cellW: number;
  cellH: number;
}) {
  const wood = getBoardWoodColors(boardTheme);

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
        <rect
          x="8"
          y="8"
          width={spec.svgW - 16}
          height={spec.svgH - 16}
          rx="5"
          fill="none"
          stroke="#5C3D1A"
          strokeWidth="2"
        />
        <rect
          x="12"
          y="12"
          width={spec.svgW - 24}
          height={spec.svgH - 24}
          rx="3"
          fill="none"
          stroke="#C59852"
          strokeWidth="1"
        />
        <rect x={left} y={y4} width={right - left} height={y5 - y4} fill={wood.river} />
        <g stroke="#4E3416" strokeWidth="1.1">
          {Array.from({ length: 10 }, (_, r) => (
            <line
              key={`xq-h-${r}`}
              x1={left}
              y1={top + r * cellH}
              x2={right}
              y2={top + r * cellH}
            />
          ))}
          {Array.from({ length: 9 }, (_, c) => {
            const x = left + c * cellW;
            if (c === 0 || c === 8) {
              return <line key={`xq-v-${c}`} x1={x} y1={top} x2={x} y2={bottom} />;
            }
            return (
              <g key={`xq-v-${c}`}>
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
        <text
          x={left + 2 * cellW}
          y={(y4 + y5) / 2 + 1}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="serif"
          fontSize="16"
          fontWeight="700"
          fill="#5C3D1A"
          opacity="0.82"
        >
          楚 河
        </text>
        <text
          x={left + 6 * cellW}
          y={(y4 + y5) / 2 + 1}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="serif"
          fontSize="16"
          fontWeight="700"
          fill="#5C3D1A"
          opacity="0.82"
        >
          漢 界
        </text>
      </>
    );
  }

  if (gameType === 'chess' || gameType === 'checkers') {
    const files = 'abcdefgh';
    return (
      <>
        <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill="#4B2E17" />
        {Array.from({ length: 8 }, (_, r) =>
          Array.from({ length: 8 }, (__, c) => (
            <rect
              key={`sq-${r}-${c}`}
              x={spec.padX + c * cellW}
              y={spec.padY + r * cellH}
              width={cellW}
              height={cellH}
              fill={(r + c) % 2 === 1 ? '#9B6C43' : '#F4E7CF'}
            />
          ))
        )}
        <rect
          x={spec.padX}
          y={spec.padY}
          width={cellW * 8}
          height={cellH * 8}
          fill="none"
          stroke="#D4A860"
          strokeWidth="1.5"
        />
        {Array.from({ length: 8 }, (_, i) => (
          <g key={`coord-${i}`} fill="#E8C988" fontSize="9.5" fontWeight="600" opacity="0.88">
            <text x={spec.padX + i * cellW + cellW / 2} y={spec.svgH - 6} textAnchor="middle">
              {files[i]}
            </text>
            <text x={9} y={spec.padY + i * cellH + cellH / 2 + 3} textAnchor="middle">
              {8 - i}
            </text>
          </g>
        ))}
      </>
    );
  }

  if (gameType === 'othello') {
    return (
      <>
        <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill="#3C2512" />
        <rect
          x={spec.padX}
          y={spec.padY}
          width={cellW * 8}
          height={cellH * 8}
          fill="#164B30"
        />
        <g stroke="#C8A054" strokeWidth="1" opacity="0.74">
          {Array.from({ length: 9 }, (_, i) => (
            <g key={`ot-l-${i}`}>
              <line
                x1={spec.padX}
                y1={spec.padY + i * cellH}
                x2={spec.padX + cellW * 8}
                y2={spec.padY + i * cellH}
              />
              <line
                x1={spec.padX + i * cellW}
                y1={spec.padY}
                x2={spec.padX + i * cellW}
                y2={spec.padY + cellH * 8}
              />
            </g>
          ))}
        </g>
        {[
          [2, 2],
          [2, 6],
          [6, 2],
          [6, 6],
        ].map(([r, c]) => (
          <circle
            key={`ot-d-${r}-${c}`}
            cx={spec.padX + c * cellW}
            cy={spec.padY + r * cellH}
            r="2.4"
            fill="#E5C075"
          />
        ))}
      </>
    );
  }

  if (gameType === 'shogi') {
    return (
      <>
        <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
        <rect
          x="6"
          y="6"
          width={spec.svgW - 12}
          height={spec.svgH - 12}
          rx="5"
          fill="none"
          stroke="#5C3D1A"
          strokeWidth="2"
        />
        <rect
          x="10"
          y="10"
          width={spec.svgW - 20}
          height={spec.svgH - 20}
          rx="3"
          fill="none"
          stroke="#C59852"
          strokeWidth="1"
        />
        <rect
          x={spec.padX}
          y={spec.padY}
          width={cellW * 9}
          height={cellH * 3}
          fill="#A62520"
          fillOpacity="0.06"
        />
        <rect
          x={spec.padX}
          y={spec.padY + cellH * 6}
          width={cellW * 9}
          height={cellH * 3}
          fill="#2E6B47"
          fillOpacity="0.05"
        />
        <g stroke="#4E3416" strokeWidth="1.05">
          {Array.from({ length: 10 }, (_, i) => (
            <g key={`sg-l-${i}`}>
              <line
                x1={spec.padX}
                y1={spec.padY + i * cellH}
                x2={spec.padX + cellW * 9}
                y2={spec.padY + i * cellH}
              />
              <line
                x1={spec.padX + i * cellW}
                y1={spec.padY}
                x2={spec.padX + i * cellW}
                y2={spec.padY + cellH * 9}
              />
            </g>
          ))}
        </g>
        {[
          [3, 3],
          [3, 6],
          [6, 3],
          [6, 6],
        ].map(([r, c]) => (
          <circle
            key={`sg-d-${r}-${c}`}
            cx={spec.padX + c * cellW}
            cy={spec.padY + r * cellH}
            r="2.4"
            fill="#4E3416"
          />
        ))}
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
        <rect
          x="7"
          y="7"
          width={spec.svgW - 14}
          height={spec.svgH - 14}
          rx="5"
          fill="none"
          stroke="#5C3D1A"
          strokeWidth="2"
        />
        <rect
          x="11"
          y="11"
          width={spec.svgW - 22}
          height={spec.svgH - 22}
          rx="3"
          fill="none"
          stroke="#C59852"
          strokeWidth="1"
        />
        <g stroke="#4E381C" strokeWidth="0.95">
          {Array.from({ length: n }, (_, i) => (
            <g key={`gg-l-${i}`}>
              <line
                x1={spec.padX}
                y1={spec.padY + i * cellH}
                x2={spec.svgW - spec.padX}
                y2={spec.padY + i * cellH}
              />
              <line
                x1={spec.padX + i * cellW}
                y1={spec.padY}
                x2={spec.padX + i * cellW}
                y2={spec.svgH - spec.padY}
              />
            </g>
          ))}
        </g>
        {stars.map(([r, c]) => (
          <circle
            key={`gg-s-${r}-${c}`}
            cx={spec.padX + c * cellW}
            cy={spec.padY + r * cellH}
            r="2.8"
            fill="#4E381C"
          />
        ))}
      </>
    );
  }

  // Dark Chess 4x8 full board
  return (
    <>
      <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
      <rect
        x="6"
        y="6"
        width={spec.svgW - 12}
        height={spec.svgH - 12}
        rx="5"
        fill="none"
        stroke="#5C3D1A"
        strokeWidth="2"
      />
      <g stroke="#4E3416" strokeWidth="1.2">
        {Array.from({ length: 5 }, (_, r) => (
          <line
            key={`dc-h-${r}`}
            x1={spec.padX}
            y1={spec.padY + r * cellH}
            x2={spec.padX + cellW * 8}
            y2={spec.padY + r * cellH}
          />
        ))}
        {Array.from({ length: 9 }, (_, c) => (
          <line
            key={`dc-v-${c}`}
            x1={spec.padX + c * cellW}
            y1={spec.padY}
            x2={spec.padX + c * cellW}
            y2={spec.padY + cellH * 4}
          />
        ))}
      </g>
    </>
  );
}

export function UnifiedBoardPieceSvg({
  gameType,
  piece,
  x,
  y,
  cellW,
  cellH,
  pieceRadius,
  prefix,
  isSelected = false,
  isShaking = false,
  isLanding = false,
}: {
  gameType: GameType;
  piece: DemoPiece;
  x: number;
  y: number;
  cellW: number;
  cellH: number;
  pieceRadius: number;
  prefix: string;
  isSelected?: boolean;
  isShaking?: boolean;
  isLanding?: boolean;
}) {
  const r = pieceRadius;
  const motionClass = isShaking
    ? 'animate-tutorial-shake'
    : isLanding
    ? 'animate-piece-land'
    : undefined;

  if (gameType === 'go' || gameType === 'gomoku' || gameType === 'othello') {
    const sr = gameType === 'othello' ? r * 0.88 : r * 0.96;
    return (
      <g transform={`translate(${x}, ${y})`}>
        <g className={motionClass}>
          <circle cx="1.2" cy="2" r={sr} fill="#140B04" opacity="0.38" />
          <circle
            cx="0"
            cy="0"
            r={sr}
            fill={
              piece.side === 'black'
                ? `url(#${prefix}-stone-black)`
                : `url(#${prefix}-stone-white)`
            }
            stroke={
              gameType === 'othello' ? '#C89B54' : piece.side === 'white' ? '#B0A08A' : 'none'
            }
            strokeWidth={gameType === 'othello' ? '1.2' : '0.7'}
          />
        </g>
      </g>
    );
  }

  if (gameType === 'chess') {
    const pieceType = piece.chessType ?? 'p';
    const pieceColor = piece.side === 'white' ? 'w' : 'b';
    return (
      <g transform={`translate(${x}, ${isSelected ? y - 3 : y})`}>
        <g className={motionClass}>
          <ChessPieceG
            type={pieceType}
            color={pieceColor}
            cx={0}
            cy={0}
            size={Math.min(cellW, cellH) * 0.94}
            prefix={prefix}
          />
        </g>
      </g>
    );
  }

  if (gameType === 'checkers') {
    return (
      <g transform={`translate(${x}, ${isSelected ? y - 3 : y})`}>
        <g className={motionClass}>
          <ellipse cx="1.2" cy="3.4" rx={r * 0.92} ry={r * 0.84} fill="#120904" opacity="0.45" />
          <circle
            cx="0"
            cy="0"
            r={r * 0.9}
            fill={piece.side === 'white' ? `url(#${prefix}-ivory)` : `url(#${prefix}-ebony)`}
            stroke={piece.king ? '#F3C767' : piece.side === 'white' ? '#B59360' : '#856542'}
            strokeWidth={piece.king ? '2.2' : '1.4'}
          />
          <circle
            cx="0"
            cy="0"
            r={r * 0.65}
            fill="none"
            stroke={piece.side === 'white' ? '#CBB084' : '#6A5643'}
            strokeWidth="1"
            opacity="0.8"
          />
          {piece.king && (
            <text
              y="0.8"
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={r * 0.85}
              fill={piece.side === 'white' ? '#9C6B16' : '#F8D47C'}
            >
              ♛
            </text>
          )}
        </g>
      </g>
    );
  }

  if (gameType === 'shogi') {
    const rot = piece.side === 'black' ? 180 : 0;
    return (
      <g transform={`translate(${x}, ${isSelected ? y - 2.5 : y})`}>
        <g className={motionClass}>
          <g transform={`rotate(${rot})`}>
            <polygon
              points="0,-16 12,-11 14,15 -14,15 -12,-11"
              fill="#1D1106"
              opacity="0.34"
              transform="translate(1, 2.2)"
            />
            <polygon
              points="0,-16 12,-11 14,15 -14,15 -12,-11"
              fill={`url(#${prefix}-wood-disc)`}
              stroke={piece.promoted ? '#A62520' : '#7D572A'}
              strokeWidth="1.2"
            />
            <text
              y="2"
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="serif"
              fontWeight="800"
              fontSize="15"
              fill={piece.promoted ? '#B31F1A' : '#1E140B'}
            >
              {piece.label}
            </text>
          </g>
        </g>
      </g>
    );
  }

  // Dark Chess face-down tile
  if (piece.hidden) {
    return (
      <g transform={`translate(${x}, ${y})`}>
        <g className={motionClass}>
          <ellipse cx="1.6" cy="3.2" rx={r} ry={r * 0.92} fill="#1A0E04" opacity="0.42" />
          <ellipse cx="0" cy="0" rx={r} ry={r * 0.92} fill={`url(#${prefix}-back-disc)`} />
          <ellipse
            cx="0"
            cy="0"
            rx={r * 0.76}
            ry={r * 0.7}
            fill="none"
            stroke="#F1CF86"
            strokeWidth="1.1"
            opacity="0.82"
          />
          <path
            d="M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2 Z"
            fill="#F3D186"
            opacity="0.88"
          />
        </g>
      </g>
    );
  }

  // Xiangqi & Dark Chess revealed wooden disc
  const isXiangqi = gameType === 'xiangqi';
  const dr = isXiangqi ? r * 1.1 : r;
  return (
    <g transform={`translate(${x}, ${isSelected ? y - 3 : y})`}>
      <g className={motionClass}>
        <ellipse cx="1.5" cy="3.2" rx={dr} ry={dr * 0.94} fill="#1A0E04" opacity="0.4" />
        <ellipse cx="0" cy="0" rx={dr} ry={dr * 0.94} fill={`url(#${prefix}-wood-disc)`} />
        <ellipse
          cx="0"
          cy="0"
          rx={dr * 0.84}
          ry={dr * 0.79}
          fill="none"
          stroke={piece.side === 'red' ? '#9E2B25' : '#25180B'}
          strokeWidth="1.4"
          opacity="0.88"
        />
        <text
          y="0.2"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="serif"
          fontWeight="800"
          fontSize={isXiangqi ? dr * 1.24 : dr * 1.12}
          fill={piece.side === 'red' ? '#9E2B25' : '#1E140A'}
        >
          {piece.label}
        </text>
      </g>
    </g>
  );
}
