import type { ChessPieceType } from '../games/chessEngine';

export interface ChessPieceSvgProps {
  type: ChessPieceType;
  color: 'w' | 'b';
  /** Center X inside parent SVG (default 0) */
  cx?: number;
  /** Center Y inside parent SVG (default 0) */
  cy?: number;
  /** Target square/diameter size in SVG units (default 38 for 40x40 squares) */
  size?: number;
  /** Optional prefix for SVG gradient IDs to avoid collisions across boards */
  prefix?: string;
}

/**
 * Shared <defs> gradients & multi-layer 3D lighting filters for sculpted Staunton chess pieces.
 * Directional top-left key lighting creates unmistakable 3D cylindrical volume, crisp specular
 * highlights, rich core shadows, and edge separation on BOTH light cream and walnut dark squares.
 */
export function ChessPieceDefs({ prefix = 'cp' }: { prefix?: string }) {
  return (
    <>
      {/* 3D Turned Ivory-Marble Cylindrical Shading for White Pieces (Left Key Light -> Right Shadow -> Subtle Rim) */}
      <linearGradient id={`${prefix}-w-fill`} x1="8%" y1="10%" x2="96%" y2="86%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="26%" stopColor="#FFFDF5" />
        <stop offset="56%" stopColor="#EEDEC0" />
        <stop offset="84%" stopColor="#B89566" />
        <stop offset="100%" stopColor="#D6BA8E" />
      </linearGradient>

      {/* 3D Sculpted White Pedestal Base Gradient */}
      <linearGradient id={`${prefix}-w-base`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#FFFDF8" />
        <stop offset="28%" stopColor="#FFFFFF" />
        <stop offset="62%" stopColor="#DFC69B" />
        <stop offset="88%" stopColor="#9E7A4B" />
        <stop offset="100%" stopColor="#C8A979" />
      </linearGradient>

      {/* 3D Glossy Ebony-Obsidian Cylindrical Shading for Black Pieces (Bright Silver-Slate Specular -> Jet Core -> Warm Rim) */}
      <linearGradient id={`${prefix}-b-fill`} x1="8%" y1="8%" x2="95%" y2="88%">
        <stop offset="0%" stopColor="#8F9DB2" />
        <stop offset="20%" stopColor="#4F5A6B" />
        <stop offset="46%" stopColor="#262C37" />
        <stop offset="78%" stopColor="#0E1117" />
        <stop offset="93%" stopColor="#1B2029" />
        <stop offset="100%" stopColor="#495365" />
      </linearGradient>

      {/* 3D Sculpted Black Pedestal Base Gradient */}
      <linearGradient id={`${prefix}-b-base`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#6E7C91" />
        <stop offset="26%" stopColor="#98A6BB" />
        <stop offset="52%" stopColor="#252A34" />
        <stop offset="84%" stopColor="#0A0C10" />
        <stop offset="100%" stopColor="#454E5F" />
      </linearGradient>

      {/* Grounded 3D Ambient Shadow for White Pieces */}
      <filter id={`${prefix}-piece-shadow`} x="-24%" y="-20%" width="148%" height="154%">
        <feDropShadow dx="1.1" dy="2.1" stdDeviation="1.35" floodColor="#150A03" floodOpacity="0.5" />
      </filter>

      {/* Crisp Champagne Rim Separation + Grounded 3D Shadow for Black Pieces on Dark Squares */}
      <filter id={`${prefix}-black-halo`} x="-26%" y="-22%" width="152%" height="156%">
        <feDropShadow dx="0" dy="0" stdDeviation="1.2" floodColor="#FFF1D0" floodOpacity="0.72" />
        <feDropShadow dx="1.1" dy="2.2" stdDeviation="1.35" floodColor="#080402" floodOpacity="0.58" />
      </filter>
    </>
  );
}

/**
 * High-contrast, sculpted 3D Staunton chessmen in a 45x45 coordinate space.
 * Features directional key highlights, shadow contours, grounded pedestal shadows,
 * and bold architectural silhouettes for effortless recognition at any size.
 */
function PieceShapes({
  type,
  color,
  prefix,
}: {
  type: ChessPieceType;
  color: 'w' | 'b';
  prefix: string;
}) {
  const isWhite = color === 'w';
  const bodyFill = `url(#${prefix}-${isWhite ? 'w' : 'b'}-fill)`;
  const baseFill = `url(#${prefix}-${isWhite ? 'w' : 'b'}-base)`;
  const stroke = isWhite ? '#1A1007' : '#080A0E';
  const rimStroke = isWhite ? '#231509' : '#F7E7C4';
  const specColor = isWhite ? '#FFFFFF' : '#DCE6F7';
  const shadowColor = isWhite ? '#7A582C' : '#040508';
  const outerStrokeW = isWhite ? 1.9 : 1.65;
  const detailW = isWhite ? 1.35 : 1.5;

  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* Grounded 3D contact shadow under pedestal */}
      <ellipse cx="23.2" cy="40.6" rx="14.2" ry="3.1" fill="#120802" opacity="0.46" stroke="none" />

      {type === 'p' && (
        <g>
          {/* Main turned pawn silhouette */}
          <path
            d="M 22.5,8.5 C 19.3,8.5 16.8,11 16.8,14.1 C 16.8,16.1 17.9,17.9 19.6,18.9 C 17,20.3 15.2,23 15.2,26.1 C 15.2,28.3 16.3,30.2 18,31.5 C 14.1,33.1 11.4,36.2 11.4,39.6 L 33.6,39.6 C 33.6,36.2 30.9,33.1 27,31.5 C 28.7,30.2 29.8,28.3 29.8,26.1 C 29.8,23 28,20.3 25.4,18.9 C 27.1,17.9 28.2,16.1 28.2,14.1 C 28.2,11 25.7,8.5 22.5,8.5 Z"
            fill={bodyFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* Turned pedestal base band */}
          <path
            d="M 12.1,36.1 L 32.9,36.1 L 33.6,39.6 L 11.4,39.6 Z"
            fill={baseFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* 3D Left-side specular gloss highlights */}
          <path
            d="M 19.5,11.2 C 18.4,12.2 18.2,14 18.8,15.6"
            fill="none"
            stroke={specColor}
            strokeWidth="1.9"
            opacity={isWhite ? 0.92 : 0.78}
          />
          <path
            d="M 18.2,22.2 C 17.2,24.2 17.3,26.8 18.6,29"
            fill="none"
            stroke={specColor}
            strokeWidth="1.75"
            opacity={isWhite ? 0.85 : 0.65}
          />
          <path
            d="M 14.4,37.8 L 21.8,37.8"
            fill="none"
            stroke={specColor}
            strokeWidth="1.4"
            opacity={isWhite ? 0.85 : 0.65}
          />
          {/* Right-side sculptural shadow crescent */}
          <path
            d="M 25.4,11.6 C 26.8,13 26.8,15.6 25.3,17.3"
            fill="none"
            stroke={shadowColor}
            strokeWidth="1.8"
            opacity={isWhite ? 0.34 : 0.55}
          />
          {/* Crisp collar & base carved lines */}
          <path d="M 18,19.4 L 27,19.4" fill="none" stroke={rimStroke} strokeWidth={detailW} />
          <path d="M 17.4,31.8 L 27.6,31.8" fill="none" stroke={rimStroke} strokeWidth={detailW} />
          <path d="M 12.6,36.1 L 32.4,36.1" fill="none" stroke={rimStroke} strokeWidth={detailW} />
        </g>
      )}

      {type === 'r' && (
        <g>
          {/* Battlement turret crown */}
          <path
            d="M 10.2,14.8 L 10.2,8.5 L 15.2,8.5 L 15.2,11.6 L 19.6,11.6 L 19.6,8.5 L 25.4,8.5 L 25.4,11.6 L 29.8,11.6 L 29.8,8.5 L 34.8,8.5 L 34.8,14.8 Z"
            fill={bodyFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* Neck bevel */}
          <path
            d="M 34.8,14.8 L 31.4,18 L 13.6,18 L 10.2,14.8 Z"
            fill={bodyFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* Cylindrical castle tower shaft */}
          <path
            d="M 31.4,18 L 31.4,29.8 L 13.6,29.8 L 13.6,18 Z"
            fill={bodyFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* Lower bevel */}
          <path
            d="M 31.4,29.8 L 33.4,33 L 11.6,33 L 13.6,29.8 Z"
            fill={bodyFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* Sturdy 3D base plinth */}
          <path
            d="M 9,39.6 L 36,39.6 L 36,35.8 L 9,35.8 Z"
            fill={baseFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          <path
            d="M 11.6,35.8 L 11.6,33 L 33.4,33 L 33.4,35.8 Z"
            fill={baseFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* Dramatic 3D specular sheen on left side of tower & crenellations */}
          <path
            d="M 16.2,19.4 L 16.2,28.4"
            fill="none"
            stroke={specColor}
            strokeWidth="2.4"
            opacity={isWhite ? 0.9 : 0.72}
          />
          <path
            d="M 12.2,10.1 L 12.2,13.6 M 21.4,10.1 L 21.4,13.6"
            fill="none"
            stroke={specColor}
            strokeWidth="1.6"
            opacity={isWhite ? 0.85 : 0.65}
          />
          <path
            d="M 11.4,37.7 L 20.5,37.7"
            fill="none"
            stroke={specColor}
            strokeWidth="1.5"
            opacity={isWhite ? 0.85 : 0.65}
          />
          {/* Right-side deep architectural shadow column */}
          <path
            d="M 28.6,19.4 L 28.6,28.4"
            fill="none"
            stroke={shadowColor}
            strokeWidth="2.4"
            opacity={isWhite ? 0.28 : 0.55}
          />
          {/* Crisp architectural masonry bands */}
          <path d="M 11.4,14.8 L 33.6,14.8" fill="none" stroke={rimStroke} strokeWidth={detailW} />
          <path d="M 14.2,18 L 30.8,18" fill="none" stroke={rimStroke} strokeWidth={detailW} />
          <path d="M 14.2,29.8 L 30.8,29.8" fill="none" stroke={rimStroke} strokeWidth={detailW} />
          <path d="M 12.4,33 L 32.6,33" fill="none" stroke={rimStroke} strokeWidth={detailW} />
          <path d="M 10.2,35.8 L 34.8,35.8" fill="none" stroke={rimStroke} strokeWidth={detailW} />
        </g>
      )}

      {type === 'n' && (
        <g>
          {/* Sculpted arched mane & neck */}
          <path
            d="M 22,9.4 C 33.2,10.4 39.2,17.8 38.6,36.2 L 14.2,36.2 C 14.2,29.5 24.4,31.8 22.8,18.2"
            fill={bodyFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* Expressive carved horse head & snout */}
          <path
            d="M 23.6,18.4 C 24,21.4 18.2,25.6 15.8,27.3 C 12.8,29.3 13,31.4 10.8,31.1 C 9.8,30.1 12.1,28.1 10.7,28.2 C 9.8,28.2 10.9,29.4 9.7,30.2 C 8.6,30.2 5.6,31 5.8,26 C 5.8,24 11.8,14.2 11.8,14.2 C 11.8,14.2 13.7,12.3 13.8,10.7 C 13.1,9.7 13.3,8.6 13.4,7.6 C 14.5,6.6 16.5,10.1 16.5,10.1 L 18.6,10.1 C 18.6,10.1 19.5,8 21.3,7 C 22.4,7 22.4,10.1 22.4,10.1"
            fill={bodyFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* Solid 3D base pedestal */}
          <path
            d="M 11.5,39.6 L 39.2,39.6 L 39.2,36 L 11.5,36 Z"
            fill={baseFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* 3D Left-edge cheek & snout highlight */}
          <path
            d="M 13.2,15.2 L 8.2,24.4"
            fill="none"
            stroke={specColor}
            strokeWidth="1.8"
            opacity={isWhite ? 0.9 : 0.72}
          />
          <path
            d="M 13.8,37.8 L 24,37.8"
            fill="none"
            stroke={specColor}
            strokeWidth="1.5"
            opacity={isWhite ? 0.85 : 0.65}
          />
          {/* Sculpted flowing mane crest & eye */}
          <path
            d="M 24.4,11.4 C 31.6,13.6 34.8,21.5 35,34"
            fill="none"
            stroke={rimStroke}
            strokeWidth={detailW + 0.2}
          />
          <path
            d="M 26.8,14.6 C 31,17.4 32.6,23.5 32.6,33.2"
            fill="none"
            stroke={shadowColor}
            strokeWidth="1.8"
            opacity={isWhite ? 0.25 : 0.55}
          />
          <circle cx="15.2" cy="15.2" r="1.55" fill={rimStroke} stroke="none" />
          <circle cx="9.6" cy="25.3" r="1.05" fill={rimStroke} stroke="none" />
          <path d="M 12.8,36 L 38,36" fill="none" stroke={rimStroke} strokeWidth={detailW} />
        </g>
      )}

      {type === 'b' && (
        <g>
          {/* Sculpted twin-ribbon base */}
          <path
            d="M 8.6,36.4 C 12.2,35.4 19,36.8 22.5,34.4 C 26,36.8 32.8,35.4 36.4,36.4 C 36.4,36.4 38,37 39.4,38.5 C 38.7,39.6 37.8,39.6 36.4,39.1 C 32.8,38.1 26,39.6 22.5,37.8 C 19,39.6 12.2,38.1 8.6,39.1 C 7.2,39.6 6.3,39.6 5.6,38.5 C 7,37 8.6,36.4 8.6,36.4 Z"
            fill={baseFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* Tall pointed bishop mitre body */}
          <path
            d="M 14.5,32.6 C 17.2,35.2 27.8,35.2 30.5,32.6 C 31,31 30.5,30.4 30.5,30.4 C 30.5,27.8 27.8,26.3 27.8,26.3 C 33.6,24.6 34,14.5 22.5,10.5 C 11,14.5 11.4,24.6 17.2,26.3 C 17.2,26.3 14.5,27.8 14.5,30.4 C 14.5,30.4 14,31 14.5,32.6 Z"
            fill={bodyFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* Mitre finial orb */}
          <circle cx="22.5" cy="7.4" r="2.9" fill={bodyFill} stroke={stroke} strokeWidth={outerStrokeW} />
          {/* 3D Left-side lit mitre specular crescent */}
          <path
            d="M 19,13.6 C 15.2,16.4 14.6,21.2 16.8,24.2"
            fill="none"
            stroke={specColor}
            strokeWidth="2.1"
            opacity={isWhite ? 0.92 : 0.74}
          />
          <circle cx="21.5" cy="6.6" r="0.9" fill={specColor} stroke="none" opacity="0.9" />
          {/* Right-side depth shade */}
          <path
            d="M 26.8,14.4 C 29.8,17.2 29.8,21.6 27.6,24.4"
            fill="none"
            stroke={shadowColor}
            strokeWidth="2"
            opacity={isWhite ? 0.28 : 0.55}
          />
          {/* Unmistakable bold bishop cross & collar bands */}
          <path
            d="M 22.5,15.2 L 22.5,21.8 M 19.2,18.5 L 25.8,18.5"
            fill="none"
            stroke={rimStroke}
            strokeWidth="2.1"
          />
          <path d="M 17.2,26.3 L 27.8,26.3" fill="none" stroke={rimStroke} strokeWidth={detailW} />
          <path d="M 15.2,30.3 L 29.8,30.3" fill="none" stroke={rimStroke} strokeWidth={detailW} />
        </g>
      )}

      {type === 'q' && (
        <g>
          {/* 5 Royal Coronet Jewels */}
          <circle cx="6.2" cy="11.6" r="2.5" fill={bodyFill} stroke={stroke} strokeWidth={outerStrokeW} />
          <circle cx="14" cy="8.4" r="2.5" fill={bodyFill} stroke={stroke} strokeWidth={outerStrokeW} />
          <circle cx="22.5" cy="7" r="2.6" fill={bodyFill} stroke={stroke} strokeWidth={outerStrokeW} />
          <circle cx="31" cy="8.4" r="2.5" fill={bodyFill} stroke={stroke} strokeWidth={outerStrokeW} />
          <circle cx="38.8" cy="11.6" r="2.5" fill={bodyFill} stroke={stroke} strokeWidth={outerStrokeW} />
          {/* 5-spire regal diadem crown */}
          <path
            d="M 8.8,26.5 C 17.5,24.8 30,24.8 36.2,26.5 L 38.6,13.6 L 31.2,24.6 L 30.8,10.8 L 25.6,24.2 L 22.5,9.8 L 19.4,24.2 L 14.2,10.8 L 13.8,24.6 L 6.4,13.6 Z"
            fill={bodyFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* Sculpted royal base plinth */}
          <path
            d="M 8.8,26.5 C 8.8,28.5 10.3,28.5 11.3,30.5 C 12.3,32 12.3,31.5 11.8,34 C 10.3,35 10.3,36.6 10.3,36.6 C 8.8,38.1 10.8,39.2 10.8,39.2 C 17.5,40.2 27.5,40.2 34.2,39.2 C 34.2,39.2 36.2,38.1 34.7,36.6 C 34.7,36.6 34.7,35 33.2,34 C 32.7,31.5 32.7,32 33.7,30.5 C 34.7,28.5 36.2,28.5 36.2,26.5 C 27.5,24.8 17.5,24.8 8.8,26.5 Z"
            fill={baseFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* 3D Left specular highlights on spires & jewels */}
          <path
            d="M 9.6,18.2 L 11.4,24.4 M 15.6,16.4 L 16.4,24.1"
            fill="none"
            stroke={specColor}
            strokeWidth="1.65"
            opacity={isWhite ? 0.9 : 0.72}
          />
          <path
            d="M 13.4,37.2 C 16.5,36.8 19.5,36.8 22,36.8"
            fill="none"
            stroke={specColor}
            strokeWidth="1.5"
            opacity={isWhite ? 0.88 : 0.65}
          />
          {/* Crisp regal crown bands */}
          <path d="M 11.2,30.2 C 16.5,29 28.5,29 33.8,30.2" fill="none" stroke={rimStroke} strokeWidth={detailW} />
          <path d="M 12.2,33.8 C 17.8,32.7 27.2,32.7 32.8,33.8" fill="none" stroke={rimStroke} strokeWidth={detailW} />
          <path d="M 11,37 C 17.4,36 27.6,36 34,37" fill="none" stroke={rimStroke} strokeWidth={detailW} />
        </g>
      )}

      {type === 'k' && (
        <g>
          {/* Prominent Sculpted Sovereign Cross */}
          <path
            d="M 22.5,12.8 L 22.5,4.6 M 18.8,7.9 L 26.2,7.9"
            fill="none"
            stroke={isWhite ? '#1A1007' : '#F8E7C2'}
            strokeWidth="3.1"
          />
          <path
            d="M 22.5,12.2 L 22.5,5.2 M 19.4,7.9 L 25.6,7.9"
            fill="none"
            stroke={isWhite ? '#FFFDF7' : '#1E232D'}
            strokeWidth="1.15"
          />
          {/* Central crown crest dome */}
          <path
            d="M 22.5,25 C 22.5,25 27.2,17.4 25.6,14.2 C 25.6,14.2 24.6,11.6 22.5,11.6 C 20.4,11.6 19.4,14.2 19.4,14.2 C 17.8,17.4 22.5,25 22.5,25 Z"
            fill={bodyFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* Grand double-lobe sovereign crown body */}
          <path
            d="M 11.2,37.2 C 17,40.6 28,40.6 33.8,37.2 L 33.8,30 C 33.8,30 42.8,25.5 39.8,19.2 C 35.8,12.6 26,15.8 22.5,23.5 L 22.5,27 L 22.5,23.5 C 19,15.8 9.2,12.6 5.2,19.2 C 2.2,25.5 11.2,30 11.2,30 Z"
            fill={bodyFill}
            stroke={stroke}
            strokeWidth={outerStrokeW}
          />
          {/* 3D Left-lobe specular highlight curve */}
          <path
            d="M 9.6,18.2 C 7,20.2 7.2,23.6 10.6,26.6"
            fill="none"
            stroke={specColor}
            strokeWidth="2.1"
            opacity={isWhite ? 0.92 : 0.74}
          />
          {/* Right-lobe depth shadow */}
          <path
            d="M 35.4,18.6 C 37.8,20.8 37.4,24 34.4,26.8"
            fill="none"
            stroke={shadowColor}
            strokeWidth="2.1"
            opacity={isWhite ? 0.28 : 0.55}
          />
          {/* Crisp sovereign crown rib & base rings */}
          <path d="M 11.6,30.2 C 17.2,27.2 27.8,27.2 33.4,30.2" fill="none" stroke={rimStroke} strokeWidth={detailW} />
          <path d="M 11.6,33.7 C 17.2,30.9 27.8,30.9 33.4,33.7" fill="none" stroke={rimStroke} strokeWidth={detailW} />
          <path d="M 11.6,37.1 C 17.2,34.4 27.8,34.4 33.4,37.1" fill="none" stroke={rimStroke} strokeWidth={detailW} />
          <path d="M 22.5,24.2 L 22.5,27.8" fill="none" stroke={rimStroke} strokeWidth={detailW} />
        </g>
      )}
    </g>
  );
}

/**
 * Renders a sculpted 3D Staunton chess piece inside an existing <svg>.
 * Centered on (cx, cy) scaled cleanly to `size`.
 */
export function ChessPieceG({
  type,
  color,
  cx = 0,
  cy = 0,
  size = 38,
  prefix = 'cp',
}: ChessPieceSvgProps) {
  const scale = size / 45;
  const tx = cx - size / 2;
  const ty = cy - size / 2;

  return (
    <g
      transform={`translate(${tx}, ${ty}) scale(${scale})`}
      filter={`url(#${prefix}-${color === 'w' ? 'piece-shadow' : 'black-halo'})`}
    >
      <PieceShapes type={type} color={color} prefix={prefix} />
    </g>
  );
}

/**
 * Standalone SVG icon wrapper for promotion dialogs, move tooltips, and piece indicators.
 */
export function ChessPieceIcon({
  type,
  color,
  className = 'w-10 h-10',
}: {
  type: ChessPieceType;
  color: 'w' | 'b';
  className?: string;
}) {
  const prefix = `cpi-${type}-${color}`;
  return (
    <svg viewBox="0 0 45 45" className={`shrink-0 select-none ${className}`} aria-hidden="true">
      <defs>
        <ChessPieceDefs prefix={prefix} />
      </defs>
      <ChessPieceG type={type} color={color} cx={22.5} cy={22.5} size={42} prefix={prefix} />
    </svg>
  );
}
