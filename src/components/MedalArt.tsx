import { useId } from 'react';
import type { MedalVisualTier } from '../types';
import { getBaseBadgeId } from '../utils/badgeSystem';

interface MedalArtProps {
  badgeId: string;
  tier: MedalVisualTier;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'fluid';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MedalArtProps['size']>, string> = {
  sm: 'w-14 h-[62px]',
  md: 'w-[78px] h-[86px] sm:w-[86px] sm:h-[94px]',
  lg: 'w-[146px] h-[160px]',
  xl: 'w-[214px] h-[234px]',
  fluid: 'w-full h-full',
};

interface TierPalette {
  metalStops: [string, string, string, string, string, string, string];
  metalRimStroke: string;
  wingDark: string;
  wingMid: string;
  wingLight: string;
  innerFieldCenter: string;
  innerFieldMid: string;
  innerFieldEdge: string;
  ribbonMain: string;
  ribbonLight: string;
  ribbonDark: string;
  ribbonStripe: string;
  ribbonStripeEdge: string;
  emblemLight: string;
  emblemMid: string;
  emblemDark: string;
  emblemStroke: string;
  emblemShadow: string;
  wreathColor: string;
  wreathHighlight: string;
  starFill: string;
  auraColor: string;
  sparkleColor: string;
  starCount: number;
  sheenOpacity: number;
}

const TIER_PALETTES: Record<MedalVisualTier, TierPalette> = {
  gold: {
    metalStops: ['#7A4603', '#E5B33E', '#FFFBE0', '#D9941A', '#6B3B02', '#F8D46B', '#8E5407'],
    metalRimStroke: '#5E3302',
    wingDark: '#8A4E04',
    wingMid: '#E8B540',
    wingLight: '#FFF6C4',
    innerFieldCenter: '#8F1E1A',
    innerFieldMid: '#4A0C0B',
    innerFieldEdge: '#1C0303',
    ribbonMain: '#961A18',
    ribbonLight: '#C92C27',
    ribbonDark: '#520B0A',
    ribbonStripe: '#FCE49A',
    ribbonStripeEdge: '#C78A1B',
    emblemLight: '#FFFCE0',
    emblemMid: '#F5C44E',
    emblemDark: '#9A5D0A',
    emblemStroke: '#FFF7CA',
    emblemShadow: '#160202',
    wreathColor: '#F6CB5E',
    wreathHighlight: '#FFF8D4',
    starFill: '#FFF9D1',
    auraColor: '#F8C64A',
    sparkleColor: '#FFFCE6',
    starCount: 3,
    sheenOpacity: 0.42,
  },
  silver: {
    metalStops: ['#3E4D63', '#B8C9DF', '#FFFFFF', '#879DB8', '#334054', '#E2EDF9', '#52647D'],
    metalRimStroke: '#2E3B4E',
    wingDark: '#475973',
    wingMid: '#B9CBE0',
    wingLight: '#F7FBFF',
    innerFieldCenter: '#1E4378',
    innerFieldMid: '#11264A',
    innerFieldEdge: '#071124',
    ribbonMain: '#1E3A66',
    ribbonLight: '#315A99',
    ribbonDark: '#0F1F3A',
    ribbonStripe: '#F2F7FF',
    ribbonStripeEdge: '#7D99BE',
    emblemLight: '#FFFFFF',
    emblemMid: '#D4E1F0',
    emblemDark: '#637690',
    emblemStroke: '#F8FBFF',
    emblemShadow: '#060E1B',
    wreathColor: '#E1ECF8',
    wreathHighlight: '#FFFFFF',
    starFill: '#FFFFFF',
    auraColor: '#99C7FF',
    sparkleColor: '#F0F8FF',
    starCount: 2,
    sheenOpacity: 0.36,
  },
  bronze: {
    metalStops: ['#472108', '#C27C3E', '#FBD6AC', '#A25D26', '#3D1B06', '#DF995B', '#64320E'],
    metalRimStroke: '#381805',
    wingDark: '#592B0D',
    wingMid: '#B87236',
    wingLight: '#F5CA9B',
    innerFieldCenter: '#522C16',
    innerFieldMid: '#31180B',
    innerFieldEdge: '#180B04',
    ribbonMain: '#52331E',
    ribbonLight: '#754B2E',
    ribbonDark: '#2E1B0E',
    ribbonStripe: '#F0BD85',
    ribbonStripeEdge: '#9E5E28',
    emblemLight: '#FDE4C4',
    emblemMid: '#DA9150',
    emblemDark: '#784014',
    emblemStroke: '#FAD8AE',
    emblemShadow: '#140802',
    wreathColor: '#E0A166',
    wreathHighlight: '#FDE3C2',
    starFill: '#FDE3BE',
    auraColor: '#D98F4E',
    sparkleColor: '#FDE7C8',
    starCount: 1,
    sheenOpacity: 0.24,
  },
  locked: {
    metalStops: ['#3F3C38', '#736D65', '#999288', '#5E5851', '#34312D', '#807970', '#4A4641'],
    metalRimStroke: '#2E2B28',
    wingDark: '#3A3733',
    wingMid: '#68625A',
    wingLight: '#8E877E',
    innerFieldCenter: '#3B3733',
    innerFieldMid: '#2B2825',
    innerFieldEdge: '#1D1B19',
    ribbonMain: '#524D47',
    ribbonLight: '#655F57',
    ribbonDark: '#383430',
    ribbonStripe: '#918A80',
    ribbonStripeEdge: '#5E5850',
    emblemLight: '#ACA59B',
    emblemMid: '#7D766D',
    emblemDark: '#4D4842',
    emblemStroke: '#9E978D',
    emblemShadow: '#141210',
    wreathColor: '#7D766D',
    wreathHighlight: '#9A9389',
    starFill: '#9B948A',
    auraColor: '#8B847B',
    sparkleColor: '#B5AEA4',
    starCount: 0,
    sheenOpacity: 0.08,
  },
  lost: {
    metalStops: ['#471216', '#9C3B3B', '#D98E80', '#732328', '#330A0D', '#B5534D', '#59181C'],
    metalRimStroke: '#380C0F',
    wingDark: '#4A1216',
    wingMid: '#8F3336',
    wingLight: '#D4877B',
    innerFieldCenter: '#451118',
    innerFieldMid: '#29080D',
    innerFieldEdge: '#140306',
    ribbonMain: '#5E1A22',
    ribbonLight: '#7D2832',
    ribbonDark: '#360B11',
    ribbonStripe: '#D99384',
    ribbonStripeEdge: '#803235',
    emblemLight: '#E8A89B',
    emblemMid: '#B55550',
    emblemDark: '#5C1B20',
    emblemStroke: '#E09D90',
    emblemShadow: '#140204',
    wreathColor: '#A84E4A',
    wreathHighlight: '#D99386',
    starFill: '#C77A70',
    auraColor: '#C44848',
    sparkleColor: '#F0A89C',
    starCount: 0,
    sheenOpacity: 0.14,
  },
};

const CX = 80;
const CY = 104;

function buildSunburstPath(cx: number, cy: number, points: number, outerR: number, innerR: number, angleOffset = -Math.PI / 2) {
  const cmds: string[] = [];
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const angle = (Math.PI * 2 * i) / total + angleOffset;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    cmds.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return `${cmds.join(' ')} Z`;
}

function buildPolygonPath(cx: number, cy: number, sides: number, r: number, angleOffset = -Math.PI / 2) {
  const cmds: string[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = (Math.PI * 2 * i) / sides + angleOffset;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    cmds.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return `${cmds.join(' ')} Z`;
}

function buildStarPath(cx: number, cy: number, outerR: number, innerR: number) {
  return buildSunburstPath(cx, cy, 5, outerR, innerR);
}

function buildSparklePath(cx: number, cy: number, r: number) {
  const inner = r * 0.22;
  return `M${cx},${(cy - r).toFixed(2)} Q${(cx + inner * 0.4).toFixed(2)},${(cy - inner * 0.4).toFixed(2)} ${(cx + r).toFixed(2)},${cy} Q${(cx + inner * 0.4).toFixed(2)},${(cy + inner * 0.4).toFixed(2)} ${cx},${(cy + r).toFixed(2)} Q${(cx - inner * 0.4).toFixed(2)},${(cy + inner * 0.4).toFixed(2)} ${(cx - r).toFixed(2)},${cy} Q${(cx - inner * 0.4).toFixed(2)},${(cy - inner * 0.4).toFixed(2)} ${cx},${(cy - r).toFixed(2)} Z`;
}

// Precomputed geometric silhouettes for distinct tiers
const BRONZE_OCTAGON_RIM = buildPolygonPath(CX, CY, 8, 44.2, Math.PI / 8);
const SILVER_COMPASS_STAR = buildSunburstPath(CX, CY, 8, 52.5, 40.8);
const GOLD_SPEAR_RAYS = buildSunburstPath(CX, CY, 8, 58, 42.2);
const GOLD_SUNBURST_PATH = buildSunburstPath(CX, CY, 16, 49.6, 42.2, -Math.PI / 2 + Math.PI / 16);

const BRONZE_BEADS = Array.from({ length: 24 }, (_, idx) => {
  const a = (Math.PI * 2 * idx) / 24 - Math.PI / 2;
  return {
    cx: Number((CX + Math.cos(a) * 38.4).toFixed(2)),
    cy: Number((CY + Math.sin(a) * 38.4).toFixed(2)),
  };
});

// Silver bezel-set sapphire positions (degrees, SVG y-down: 0=E, 90=S, 180=W, 270=N)
const SILVER_GEM_ANGLES = [0, 42, 138, 180, 222, 318];
// Gold imperial alternating ruby (major) & diamond (minor) bezel positions
const GOLD_RUBY_ANGLES = [0, 180, 222, 318];
const GOLD_DIAMOND_ANGLES = [36, 144, 246, 294];

const LAUREL_ANGLES = [-128, -112, -96, -80, -64, -48, -32];

function LaurelWreath({
  color,
  highlight,
  full,
}: {
  color: string;
  highlight: string;
  full: boolean;
}) {
  const angles = full ? LAUREL_ANGLES : LAUREL_ANGLES.slice(0, 5);
  const renderSide = (flip: 1 | -1) => (
    <g>
      <path
        d={
          flip === 1
            ? `M${CX} ${CY + 32} C${CX - 19} ${CY + 31} ${CX - 33} ${CY + 17} ${CX - 33} ${CY - 2} C${CX - 33} ${CY - 17} ${CX - 26} ${CY - 28} ${CX - 15} ${CY - 32}`
            : `M${CX} ${CY + 32} C${CX + 19} ${CY + 31} ${CX + 33} ${CY + 17} ${CX + 33} ${CY - 2} C${CX + 33} ${CY - 17} ${CX + 26} ${CY - 28} ${CX + 15} ${CY - 32}`
        }
        fill="none"
        stroke={color}
        strokeWidth={full ? '1.4' : '1.2'}
        strokeLinecap="round"
        opacity="0.86"
      />
      {angles.map((deg, idx) => {
        const rad = ((deg + 180) * Math.PI) / 180;
        const x = CX + flip * Math.cos(rad) * 33.4;
        const y = CY - Math.sin(rad) * 33.4;
        const rot = flip === 1 ? deg + 75 : -(deg + 75);
        return (
          <g key={`${flip}-${idx}`} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot})`}>
            <path
              d="M0,0 C-2.4,-2.4 -2.8,-6.6 0,-9.2 C2.8,-6.6 2.4,-2.4 0,0 Z"
              fill={color}
              stroke={highlight}
              strokeWidth="0.45"
            />
            <path
              d="M0,-0.8 C-4.4,-1.2 -6.4,-4 -5.6,-7.2 C-2.9,-6 -0.8,-3.6 0,-0.8 Z"
              fill={color}
              opacity="0.9"
            />
            {full && (
              <circle cx="0" cy="-2.2" r="0.9" fill={highlight} opacity="0.8" />
            )}
          </g>
        );
      })}
    </g>
  );

  return (
    <g pointerEvents="none">
      {renderSide(1)}
      {renderSide(-1)}
    </g>
  );
}

/**
 * Faceted jewel bezel inset (Sapphire for Silver, Imperial Ruby / Brilliant Diamond for Gold)
 */
function BezelGem({
  cx,
  cy,
  r,
  gemFill,
  rimFill,
  rimStroke,
  diamond = false,
}: {
  cx: number;
  cy: number;
  r: number;
  gemFill: string;
  rimFill: string;
  rimStroke: string;
  diamond?: boolean;
}) {
  if (diamond) {
    const outer = r * 1.25;
    return (
      <g transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)})`}>
        <polygon
          points={`0,${-outer} ${outer},0 0,${outer} ${-outer},0`}
          fill={rimFill}
          stroke={rimStroke}
          strokeWidth="0.65"
        />
        <polygon
          points={`0,${-r * 0.88} ${r * 0.88},0 0,${r * 0.88} ${-r * 0.88},0`}
          fill={gemFill}
          stroke="#FFFFFF"
          strokeWidth="0.35"
        />
        <circle cx={-r * 0.2} cy={-r * 0.2} r={r * 0.25} fill="#FFFFFF" opacity="0.95" />
      </g>
    );
  }
  return (
    <g transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)})`}>
      <circle r={r + 1.15} fill={rimFill} stroke={rimStroke} strokeWidth="0.6" />
      <circle r={r} fill={gemFill} stroke="#FFFFFF" strokeWidth="0.32" strokeOpacity="0.6" />
      {/* Facet table & star specular glint */}
      <polygon
        points={`0,${-r * 0.55} ${r * 0.52},0 0,${r * 0.55} ${-r * 0.52},0`}
        fill="#FFFFFF"
        opacity="0.22"
      />
      <circle cx={-r * 0.3} cy={-r * 0.32} r={r * 0.3} fill="#FFFFFF" opacity="0.92" />
    </g>
  );
}

/**
 * Silver Tier — Sweeping sculpted sterling wings (3 aerodynamic layered plumes per side)
 */
function SilverWings({ uid, rimStroke }: { uid: string; rimStroke: string }) {
  const renderWing = (flip: 1 | -1) => (
    <g transform={`translate(${CX}, ${CY}) scale(${flip}, 1)`}>
      {/* Upper sweeping sterling plume */}
      <path
        d="M34,-18 C48,-27 60,-30 68,-26 C63,-18 55,-11 40,-7 Z"
        fill={`url(#${uid}-wing)`}
        stroke={rimStroke}
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M39,-15 C49,-21 57,-23 64,-23"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="0.85"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Middle sweeping sterling plume */}
      <path
        d="M37,-5 C51,-10 61,-10 65,-4 C58,2 49,5 37,5 Z"
        fill={`url(#${uid}-wing)`}
        stroke={rimStroke}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M41,-2 C50,-5 56,-5 61,-3"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="0.75"
        strokeLinecap="round"
        opacity="0.65"
      />
      {/* Lower tucked sterling plume */}
      <path
        d="M35,6 C47,6 55,9 58,15 C50,18 42,17 33,14 Z"
        fill={`url(#${uid}-wing)`}
        stroke={rimStroke}
        strokeWidth="0.85"
        strokeLinejoin="round"
      />
      {/* Wing shoulder scroll filigree */}
      <path
        d="M35,-16 C40,-21 44,-14 39,-8"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.8"
      />
    </g>
  );

  return (
    <g>
      {renderWing(1)}
      {renderWing(-1)}
    </g>
  );
}

/**
 * Gold Tier — Grand Imperial Phoenix Wings (5 layered scalloped golden plumes + filigree curls)
 */
function GoldPhoenixWings({ uid, rimStroke }: { uid: string; rimStroke: string }) {
  const renderWing = (flip: 1 | -1) => (
    <g transform={`translate(${CX}, ${CY}) scale(${flip}, 1)`}>
      {/* Crown-sweeping top phoenix primary feather */}
      <path
        d="M31,-23 C46,-38 62,-44 75,-39 C70,-27 59,-17 41,-12 Z"
        fill={`url(#${uid}-wing)`}
        stroke={rimStroke}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M37,-20 C49,-31 61,-36 70,-35"
        fill="none"
        stroke="#FFFBE0"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Second grand phoenix plume */}
      <path
        d="M36,-13 C52,-23 66,-24 75,-17 C67,-8 55,-3 39,-2 Z"
        fill={`url(#${uid}-wing)`}
        stroke={rimStroke}
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M41,-10 C53,-16 63,-17 70,-15"
        fill="none"
        stroke="#FFFBE0"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.8"
      />

      {/* Third middle sweeping feather */}
      <path
        d="M38,-2 C53,-6 65,-4 71,3 C62,9 51,11 38,9 Z"
        fill={`url(#${uid}-wing)`}
        stroke={rimStroke}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M42,1 C52,-1 60,0 66,3"
        fill="none"
        stroke="#FFFBE0"
        strokeWidth="0.8"
        strokeLinecap="round"
        opacity="0.72"
      />

      {/* Fourth lower sweeping feather */}
      <path
        d="M36,9 C49,9 59,13 64,20 C54,23 44,22 34,17 Z"
        fill={`url(#${uid}-wing)`}
        stroke={rimStroke}
        strokeWidth="0.85"
        strokeLinejoin="round"
      />

      {/* Fifth tail curl plume */}
      <path
        d="M32,18 C43,21 51,26 53,33 C44,33 36,30 28,24 Z"
        fill={`url(#${uid}-wing)`}
        stroke={rimStroke}
        strokeWidth="0.85"
        strokeLinejoin="round"
      />

      {/* Sculpted golden shoulder scroll */}
      <path
        d="M34,-21 C42,-26 48,-16 42,-8 C39,-4 44,2 39,9"
        fill="none"
        stroke="#FFF8D2"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.85"
      />
    </g>
  );

  return (
    <g>
      {renderWing(1)}
      {renderWing(-1)}
    </g>
  );
}

/**
 * Gold Tier — Majestic 3-Peak Imperial Sovereign Crown perched directly above the medallion
 */
function ImperialCrown({ uid, rimStroke }: { uid: string; rimStroke: string }) {
  return (
    <g transform={`translate(${CX}, 58)`}>
      {/* Crimson imperial velvet crown cap */}
      <path
        d="M-15,5 C-14,-4 -7,-9 0,-10 C7,-9 14,-4 15,5 Z"
        fill={`url(#${uid}-ruby)`}
        stroke={rimStroke}
        strokeWidth="0.7"
      />
      {/* Sculpted 3-peak golden crown arches */}
      <path
        d="M-19,6 L-22,-6 L-11,-1 L-6,-11 L0,-5 L6,-11 L11,-1 L22,-6 L19,6 Z"
        fill={`url(#${uid}-metal)`}
        stroke={rimStroke}
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      {/* Central elevated imperial fleur-de-lis spire */}
      <path
        d="M-4,-4 L0,-16 L4,-4 Z"
        fill={`url(#${uid}-metal)`}
        stroke={rimStroke}
        strokeWidth="0.85"
        strokeLinejoin="round"
      />
      {/* Crown pearl finial orbs on peaks */}
      <circle cx="-22" cy="-7" r="2.2" fill="#FFF9D6" stroke={rimStroke} strokeWidth="0.6" />
      <circle cx="-6" cy="-12" r="2" fill="#FFF9D6" stroke={rimStroke} strokeWidth="0.55" />
      <circle cx="0" cy="-17.5" r="2.6" fill="#FFFBE6" stroke={rimStroke} strokeWidth="0.65" />
      <circle cx="6" cy="-12" r="2" fill="#FFF9D6" stroke={rimStroke} strokeWidth="0.55" />
      <circle cx="22" cy="-7" r="2.2" fill="#FFF9D6" stroke={rimStroke} strokeWidth="0.6" />
      {/* Base beaded gold crown band */}
      <rect
        x="-19.5"
        y="3.5"
        width="39"
        height="5.2"
        rx="2.6"
        fill={`url(#${uid}-metal)`}
        stroke={rimStroke}
        strokeWidth="0.85"
      />
      <line x1="-16" y1="5.2" x2="16" y2="5.2" stroke="#FFFCE6" strokeWidth="0.7" opacity="0.65" />
      {/* Center glowing imperial ruby & flanking diamond studs */}
      <BezelGem
        cx={0}
        cy={6}
        r={2.9}
        gemFill={`url(#${uid}-ruby)`}
        rimFill={`url(#${uid}-metal)`}
        rimStroke={rimStroke}
      />
      <BezelGem
        cx={-10.5}
        cy={6}
        r={1.7}
        gemFill={`url(#${uid}-diamond)`}
        rimFill={`url(#${uid}-metal)`}
        rimStroke={rimStroke}
        diamond
      />
      <BezelGem
        cx={10.5}
        cy={6}
        r={1.7}
        gemFill={`url(#${uid}-diamond)`}
        rimFill={`url(#${uid}-metal)`}
        rimStroke={rimStroke}
        diamond
      />
    </g>
  );
}

/**
 * Silver Tier — Sculpted Sterling Crescent Diadem with Center Sapphire
 */
function SilverDiadem({ uid, rimStroke }: { uid: string; rimStroke: string }) {
  return (
    <g transform={`translate(${CX}, 61)`}>
      <path
        d="M-16,4 C-11,-3 -5,-6 0,-11 C5,-6 11,-3 16,4 L11,6 C7,2 3,1 0,1 C-3,1 -7,2 -11,6 Z"
        fill={`url(#${uid}-metal)`}
        stroke={rimStroke}
        strokeWidth="0.85"
        strokeLinejoin="round"
      />
      <path
        d="M-11,2 C-6,-2 -3,-4 0,-8 C3,-4 6,-2 11,2"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="0.75"
        opacity="0.75"
      />
      <BezelGem
        cx={0}
        cy={-2.2}
        r={2.8}
        gemFill={`url(#${uid}-sapphire)`}
        rimFill={`url(#${uid}-metal)`}
        rimStroke={rimStroke}
      />
    </g>
  );
}

/**
 * 15 bespoke sculpted metallic relief emblems, drawn inside local coordinate system
 * centered at (0, 0) within radius ~22px.
 */
function ReliefEmblem({
  badgeId,
  fillUrl,
  stroke,
  accentFill,
}: {
  badgeId: string;
  fillUrl: string;
  stroke: string;
  accentFill: string;
}) {
  switch (getBaseBadgeId(badgeId)) {
    // 1. 快刀手 — Sweeping curved saber slicing a lightning bolt
    case 'badge-fast-blade':
      return (
        <g>
          <path
            d="M-19,-8 A21,21 0 0,1 14,-15"
            fill="none"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M5,-20 L-6,-1 L2,-1 L-7,19 L11,-4 L3,-4 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          <path
            d="M-18,14 C-11,10 -1,1 17,-16 C11,-2 2,7 -10,15 L-14,19 L-19,17 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M-15,9 L-7,17 M-12,13 L-18,19"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      );

    // 2. 越級斬將 — Twin crossed longswords beneath a cleft imperial crown
    case 'badge-giant-slayer':
      return (
        <g>
          <path
            d="M-11,-7 L-13,-17 L-5,-12 L0,-20 L5,-12 L13,-17 L11,-7 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <path
            d="M-16,16 L-12,12 L-15,9 L-13,7 L-10,10 L13,-13 L17,-15 L15,-11 L-8,12 L-5,15 L-7,17 L-10,14 L-14,18 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          <path
            d="M16,16 L12,12 L15,9 L13,7 L10,10 L-13,-13 L-17,-15 L-15,-11 L8,12 L5,15 L7,17 L10,14 L14,18 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="2" r="3.4" fill={accentFill} stroke={stroke} strokeWidth="0.9" />
        </g>
      );

    // 3. 不屈不撓 — Riveted heraldic kite shield with rising phoenix wings
    case 'badge-unyielding':
      return (
        <g>
          <path
            d="M-14,-4 C-22,-10 -21,-17 -12,-14 C-16,-9 -14,-6 -11,-4 Z M14,-4 C22,-10 21,-17 12,-14 C16,-9 14,-6 11,-4 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.7"
          />
          <path
            d="M0,-18 L15,-12 L14,1 C13,11 6,17 0,20 C-6,17 -13,11 -14,1 L-15,-12 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M0,-14 L0,16 M-10,-3 L10,-3"
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="0" cy="-3" r="3.2" fill={accentFill} stroke={stroke} strokeWidth="0.9" />
        </g>
      );

    // 4. 絕地翻盤 — Flipped board corner with soaring comeback phoenix arrow
    case 'badge-comeback':
      return (
        <g>
          <path
            d="M-17,11 L-2,17 L16,10 L1,4 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.9"
            strokeLinejoin="round"
            opacity="0.85"
          />
          <path
            d="M-16,7 C-10,14 2,10 10,-6 L5,-8 L16,-18 L18,-3 L13,-5 C5,14 -9,19 -18,10 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <path d={buildStarPath(-7, -9, 6.2, 2.7)} fill={accentFill} stroke={stroke} strokeWidth="0.7" />
        </g>
      );

    // 5. 連戰連捷 — Blazing three-tongue victory flame above imperial brazier
    case 'badge-win-streak':
      return (
        <g>
          <path
            d="M0,-21 C5,-13 15,-8 14,4 C13,12 7,17 0,18 C-7,17 -13,12 -14,4 C-15,-4 -9,-9 -7,-14 C-6,-9 -3,-8 -2,-12 C-3,-16 -1,-19 0,-21 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M0,-9 C4,-4 7,1 6,7 C5,11 3,14 0,14 C-3,14 -5,11 -6,7 C-7,2 -2,-3 0,-9 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.7"
          />
          <circle cx="-13" cy="-12" r="1.8" fill={stroke} />
          <circle cx="14" cy="-10" r="1.6" fill={stroke} />
          <circle cx="10" cy="-17" r="1.2" fill={stroke} />
        </g>
      );

    // 6. 無懈可擊 — Faceted royal diamond seal inside hexagonal fortress bastion
    case 'badge-flawless':
      return (
        <g>
          <polygon
            points="0,-20 17,-10 17,10 0,20 -17,10 -17,-10"
            fill="none"
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon
            points="-9,-10 9,-10 15,-2 0,15 -15,-2"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M-15,-2 L15,-2 M-9,-10 L-5,-2 L0,15 L5,-2 L9,-10 M-5,-2 L0,-10 L5,-2"
            fill="none"
            stroke={stroke}
            strokeWidth="0.85"
            opacity="0.9"
          />
        </g>
      );

    // 7. 全能棋手 — Classical armillary globe with crown & compass points
    case 'badge-all-rounder':
      return (
        <g>
          <path
            d="M0,-21 L2.5,-15 L-2.5,-15 Z M0,21 L2.5,15 L-2.5,15 Z M-21,0 L-15,2.5 L-15,-2.5 Z M21,0 L15,2.5 L15,-2.5 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.6"
          />
          <circle cx="0" cy="0" r="14.5" fill={fillUrl} stroke={stroke} strokeWidth="1.2" />
          <ellipse cx="0" cy="0" rx="7" ry="14.5" fill="none" stroke={stroke} strokeWidth="1" />
          <ellipse cx="0" cy="0" rx="14.5" ry="6.2" fill="none" stroke={stroke} strokeWidth="1" />
          <line x1="-14.5" y1="0" x2="14.5" y2="0" stroke={stroke} strokeWidth="0.9" />
          <line x1="0" y1="-14.5" x2="0" y2="14.5" stroke={stroke} strokeWidth="0.9" />
          <circle cx="0" cy="0" r="3.4" fill={accentFill} stroke={stroke} strokeWidth="0.9" />
        </g>
      );

    // 8. 常勝將軍 — Plumed general's war helm over crossed halberds
    case 'badge-ever-victorious':
      return (
        <g>
          <path
            d="M-16,17 L15,-14 M16,17 L-15,-14"
            stroke={stroke}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M0,-21 C5,-19 8,-15 7,-11 L-7,-11 C-8,-15 -5,-19 0,-21 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.8"
          />
          <path
            d="M-11,-3 C-11,-12 -6,-15 0,-15 C6,-15 11,-12 11,-3 L14,4 L10,14 L4,11 L4,4 L-4,4 L-4,11 L-10,14 L-14,4 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path d="M-7,-2 L7,-2 M0,-2 L0,8" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="0" cy="-9" r="2.2" fill={accentFill} stroke={stroke} strokeWidth="0.7" />
        </g>
      );

    // 9. 破局大師 — Ornate master key unlocking a crowned chess king crest
    case 'badge-endgame-master':
      return (
        <g>
          <path
            d="M0,-21 L0,-14 M-3.5,-18 L3.5,-18"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M-10,-12 L10,-12 L7,-3 L11,13 L14,17 L-14,17 L-11,13 L-7,-3 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <rect x="-8.5" y="-5" width="17" height="3.2" rx="1.6" fill={accentFill} stroke={stroke} strokeWidth="0.7" />
          <circle cx="0" cy="4" r="3" fill={stroke} opacity="0.9" />
          <path d="M-1.5,6 L1.5,6 L2.4,13 L-2.4,13 Z" fill={stroke} opacity="0.9" />
        </g>
      );

    // 10. 暗棋賭神 — Cascading dark-chess royal discs with fortune stars
    case 'badge-dark-chess-god':
      return (
        <g>
          <circle cx="-10" cy="-5" r="9.5" fill={accentFill} stroke={stroke} strokeWidth="1" />
          <circle cx="-10" cy="-5" r="6.8" fill="none" stroke={stroke} strokeWidth="0.7" strokeDasharray="2 1.8" />
          <circle cx="10" cy="-4" r="9.5" fill={accentFill} stroke={stroke} strokeWidth="1" />
          <circle cx="10" cy="-4" r="6.8" fill="none" stroke={stroke} strokeWidth="0.7" strokeDasharray="2 1.8" />
          <circle cx="0" cy="6" r="12.5" fill={fillUrl} stroke={stroke} strokeWidth="1.2" />
          <circle cx="0" cy="6" r="9.6" fill="none" stroke={stroke} strokeWidth="0.9" />
          <path
            d="M0,-0.5 L2,4 L6.5,6 L2,8 L0,12.5 L-2,8 L-6.5,6 L-2,4 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.7"
          />
          <path d={buildStarPath(0, -16, 4.2, 1.8)} fill={stroke} />
        </g>
      );

    // 11. 持之以恆 — Sun-dial & eternal calendar ring with evergreen sprig
    case 'badge-perseverance':
      return (
        <g>
          <circle cx="0" cy="0" r="17" fill="none" stroke={stroke} strokeWidth="1.5" strokeDasharray="3.5 2.2" />
          <path d={buildSunburstPath(0, 0, 12, 14.5, 10.2)} fill={fillUrl} stroke={stroke} strokeWidth="0.9" />
          <circle cx="0" cy="0" r="7.4" fill={accentFill} stroke={stroke} strokeWidth="1" />
          <path d="M0,-4.5 L0,0.5 L3.8,3" fill="none" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );

    // 12. 百折不撓 — Towering mountain peaks standing unbroken above surging waves
    case 'badge-indomitable':
      return (
        <g>
          <circle cx="9" cy="-11" r="4.8" fill={accentFill} stroke={stroke} strokeWidth="0.8" />
          <path
            d="M-19,11 L-5,-15 L4,1 L9,-7 L19,11 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path d="M-5,-15 L-9,-5 L-5,-7 L-1,-4 Z" fill={accentFill} />
          <path
            d="M-18,14 C-13,10 -8,10 -4,14 C0,18 5,18 9,14 C13,10 16,11 18,14"
            fill="none"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M-14,18 C-9,15 -5,15 0,18 C5,20 9,20 14,17"
            fill="none"
            stroke={stroke}
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>
      );

    // 13. 深思熟慮 — Ornate brass hourglass with flowing sand & pillars
    case 'badge-deep-thinker':
      return (
        <g>
          <rect x="-13" y="-18" width="26" height="3.6" rx="1.8" fill={fillUrl} stroke={stroke} strokeWidth="0.9" />
          <rect x="-13" y="14.4" width="26" height="3.6" rx="1.8" fill={fillUrl} stroke={stroke} strokeWidth="0.9" />
          <line x1="-10.5" y1="-14.5" x2="-10.5" y2="14.5" stroke={stroke} strokeWidth="1.5" />
          <line x1="10.5" y1="-14.5" x2="10.5" y2="14.5" stroke={stroke} strokeWidth="1.5" />
          <path
            d="M-8,-14.4 L8,-14.4 C8,-6 2.5,-2 0,0 C2.5,2 8,6 8,14.4 L-8,14.4 C-8,6 -2.5,2 0,0 C-2.5,-2 -8,-6 -8,-14.4 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path d="M-4.8,-9 L4.8,-9 L0,-2.5 Z" fill={accentFill} />
          <path d="M-5.5,13.4 L5.5,13.4 L0,6.5 Z" fill={accentFill} />
          <line x1="0" y1="-1" x2="0" y2="7" stroke={stroke} strokeWidth="1.1" strokeDasharray="1.5 1.5" />
        </g>
      );

    // 14. 夜貓棋士 — Regal crescent moon with perched owl & night stars
    case 'badge-night-owl':
      return (
        <g>
          <path
            d="M4,-18 C-7,-17 -16,-9 -16,1 C-16,12 -7,19 4,19 C10,19 15,16 18,12 C12,14 6,13 2,9 C-3,4 -3,-5 2,-11 C5,-14 9,-16 13,-16 C10,-18 7,-18 4,-18 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M5,-5 L7,-9 L10,-6 L13,-9 L15,-5 C16,-1 15,5 12,9 L10,12 L8,9 C5,5 4,-1 5,-5 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <circle cx="8.2" cy="-2.2" r="1.2" fill={stroke} />
          <circle cx="11.8" cy="-2.2" r="1.2" fill={stroke} />
          <path d={buildStarPath(-1, -10, 3.6, 1.5)} fill={stroke} />
          <circle cx="15" cy="-14" r="1.4" fill={stroke} />
        </g>
      );

    // 15. 棋逢對手 — Twin carved chess knights facing off across a clash star
    case 'badge-worthy-rival':
    default:
      return (
        <g>
          <path
            d="M-16,15 L-4,15 L-5,10 C-5,4 -7,0 -4,-3 L-2,-2 L-1,-7 L-6,-13 L-9,-16 L-10,-12 C-14,-9 -16,-4 -15,3 L-13,10 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
          <path
            d="M16,15 L4,15 L5,10 C5,4 7,0 4,-3 L2,-2 L1,-7 L6,-13 L9,-16 L10,-12 C14,-9 16,-4 15,3 L13,10 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
          <path d={buildStarPath(0, -12, 4.8, 1.9)} fill={accentFill} stroke={stroke} strokeWidth="0.7" />
          <rect x="-17" y="14.5" width="34" height="3.2" rx="1.6" fill={accentFill} stroke={stroke} strokeWidth="0.8" />
        </g>
      );
  }
}

export function MedalArt({ badgeId, tier, size = 'md', className = '' }: MedalArtProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const p = TIER_PALETTES[tier];
  const isGold = tier === 'gold';
  const isSilver = tier === 'silver';
  const isBronze = tier === 'bronze';
  const isAnimatedTier = isGold || isSilver;
  const showRichFX = size !== 'sm' && size !== 'fluid';

  return (
    <svg
      viewBox="0 0 160 176"
      className={`${SIZE_CLASSES[size]} shrink-0 select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* Multi-stop sculptural metallic gradient */}
        <linearGradient id={`${uid}-metal`} x1="10%" y1="5%" x2="90%" y2="95%">
          <stop offset="0%" stopColor={p.metalStops[0]} />
          <stop offset="18%" stopColor={p.metalStops[1]} />
          <stop offset="35%" stopColor={p.metalStops[2]} />
          <stop offset="52%" stopColor={p.metalStops[3]} />
          <stop offset="68%" stopColor={p.metalStops[4]} />
          <stop offset="85%" stopColor={p.metalStops[5]} />
          <stop offset="100%" stopColor={p.metalStops[6]} />
        </linearGradient>

        {/* Cross-angle beveled inner metallic gradient */}
        <linearGradient id={`${uid}-metal-rev`} x1="90%" y1="8%" x2="10%" y2="92%">
          <stop offset="0%" stopColor={p.metalStops[2]} />
          <stop offset="32%" stopColor={p.metalStops[3]} />
          <stop offset="70%" stopColor={p.metalStops[5]} />
          <stop offset="100%" stopColor={p.metalStops[0]} />
        </linearGradient>

        {/* Sculpted wing metallic plume gradient */}
        <linearGradient id={`${uid}-wing`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={p.wingLight} />
          <stop offset="46%" stopColor={p.wingMid} />
          <stop offset="100%" stopColor={p.wingDark} />
        </linearGradient>

        {/* Raised embossed relief emblem metallic gradient */}
        <linearGradient id={`${uid}-emblem`} x1="18%" y1="8%" x2="82%" y2="92%">
          <stop offset="0%" stopColor={p.emblemLight} />
          <stop offset="48%" stopColor={p.emblemMid} />
          <stop offset="100%" stopColor={p.emblemDark} />
        </linearGradient>

        {/* Cloisonné inner enamel radial depth */}
        <radialGradient id={`${uid}-field`} cx="38%" cy="30%" r="74%">
          <stop offset="0%" stopColor={p.innerFieldCenter} />
          <stop offset="56%" stopColor={p.innerFieldMid} />
          <stop offset="100%" stopColor={p.innerFieldEdge} />
        </radialGradient>

        {/* Ceremonial pleated silk ribbon gradient */}
        <linearGradient id={`${uid}-ribbon`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={p.ribbonDark} />
          <stop offset="22%" stopColor={p.ribbonMain} />
          <stop offset="50%" stopColor={p.ribbonLight} />
          <stop offset="78%" stopColor={p.ribbonMain} />
          <stop offset="100%" stopColor={p.ribbonDark} />
        </linearGradient>

        {/* Gemstone gradients */}
        <radialGradient id={`${uid}-ruby`} cx="34%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FF9CA6" />
          <stop offset="32%" stopColor="#E11D3B" />
          <stop offset="72%" stopColor="#8F0A1E" />
          <stop offset="100%" stopColor="#42020B" />
        </radialGradient>
        <radialGradient id={`${uid}-sapphire`} cx="34%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#B8E4FF" />
          <stop offset="34%" stopColor="#2563EB" />
          <stop offset="72%" stopColor="#14327A" />
          <stop offset="100%" stopColor="#071236" />
        </radialGradient>
        <radialGradient id={`${uid}-diamond`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="48%" stopColor="#E5F1FF" />
          <stop offset="82%" stopColor="#9DBCE0" />
          <stop offset="100%" stopColor="#5D7899" />
        </radialGradient>

        {/* Ambient celestial radial aura behind Silver & Gold medals */}
        <radialGradient id={`${uid}-aura`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={p.auraColor} stopOpacity={isGold ? '0.58' : '0.42'} />
          <stop offset="54%" stopColor={p.auraColor} stopOpacity={isGold ? '0.2' : '0.12'} />
          <stop offset="100%" stopColor={p.auraColor} stopOpacity="0" />
        </radialGradient>

        {/* Static polish glaze */}
        <linearGradient id={`${uid}-sheen`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="36%" stopColor="#FFFFFF" stopOpacity={p.sheenOpacity} />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Animated sweeping metallic glare bar */}
        <linearGradient id={`${uid}-glare`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="42%" stopColor={isGold ? '#FFF8CC' : '#FFFFFF'} stopOpacity={isGold ? '0.62' : '0.52'} />
          <stop offset="54%" stopColor="#FFFFFF" stopOpacity={isGold ? '0.82' : '0.7'} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Physical drop shadow for the hanging medallion */}
        <filter id={`${uid}-shadow`} x="-22%" y="-14%" width="144%" height="136%">
          <feDropShadow
            dx="0"
            dy={isGold ? '4.5' : '3.8'}
            stdDeviation={isGold ? '3.8' : '3'}
            floodColor={isGold ? '#2B1402' : '#140C04'}
            floodOpacity={isGold ? '0.42' : '0.32'}
          />
        </filter>

        {/* Die-struck embossed shadow under the center relief emblem */}
        <filter id={`${uid}-emboss`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0.8" dy="1.9" stdDeviation="1.25" floodColor={p.emblemShadow} floodOpacity="0.78" />
        </filter>

        <clipPath id={`${uid}-disc-clip`}>
          <circle cx={CX} cy={CY} r="41" />
        </clipPath>
      </defs>

      {/* 0. RADIANT AMBIENT AURA & ROTATING IMPERIAL GOD-RAYS (BEHIND MEDAL) */}
      {isAnimatedTier && (
        <g pointerEvents="none">
          <circle
            cx={CX}
            cy={CY}
            r={isGold ? 74 : 62}
            fill={`url(#${uid}-aura)`}
            className={showRichFX ? 'animate-medal-aura' : undefined}
          />
          {isGold && (
            <>
              {/* Rotating 24-ray celestial imperial solar halo */}
              <g className={showRichFX ? 'animate-medal-halo' : undefined} opacity={showRichFX ? 0.62 : 0.42}>
                {Array.from({ length: 24 }, (_, idx) => {
                  const a = (Math.PI * 2 * idx) / 24;
                  const long = idx % 2 === 0;
                  const r1 = 44;
                  const r2 = long ? 74 : 62;
                  return (
                    <line
                      key={idx}
                      x1={(CX + Math.cos(a) * r1).toFixed(1)}
                      y1={(CY + Math.sin(a) * r1).toFixed(1)}
                      x2={(CX + Math.cos(a) * r2).toFixed(1)}
                      y2={(CY + Math.sin(a) * r2).toFixed(1)}
                      stroke={long ? '#FFE485' : '#F2B83C'}
                      strokeWidth={long ? '1.8' : '1'}
                      strokeLinecap="round"
                      opacity={long ? 0.78 : 0.45}
                    />
                  );
                })}
              </g>
              {/* Delicate counter-rotating golden celestial filigree orbit */}
              {showRichFX && (
                <circle
                  cx={CX}
                  cy={CY}
                  r="60"
                  fill="none"
                  stroke="#FCE188"
                  strokeWidth="0.9"
                  strokeDasharray="3 5.5"
                  opacity="0.45"
                  className="animate-medal-halo-rev"
                />
              )}
            </>
          )}
        </g>
      )}

      <g filter={`url(#${uid}-shadow)`}>
        {/* 1. PLEATED CEREMONIAL SILK RIBBON (WIDTH & BROCADE EVOLVE BY TIER) */}
        <g>
          {isGold ? (
            <>
              {/* Broad Imperial Crimson-Gold Velvet Ribbon */}
              <path
                d="M40,9 L76,9 L79,48 L53,48 Z"
                fill={`url(#${uid}-ribbon)`}
                stroke={p.ribbonDark}
                strokeWidth="0.8"
              />
              <path
                d="M120,9 L84,9 L81,48 L107,48 Z"
                fill={`url(#${uid}-ribbon)`}
                stroke={p.ribbonDark}
                strokeWidth="0.8"
              />
              <path
                d="M50,9 L110,9 L101,46 L59,46 Z"
                fill={`url(#${uid}-ribbon)`}
                stroke={p.ribbonDark}
                strokeWidth="0.7"
              />
              {/* Woven golden brocade stripes & royal V-chevron */}
              <path d="M58,9 L63,46" stroke={p.ribbonStripeEdge} strokeWidth="6" opacity="0.8" />
              <path d="M58,9 L63,46" stroke={p.ribbonStripe} strokeWidth="3.4" />
              <path d="M102,9 L97,46" stroke={p.ribbonStripeEdge} strokeWidth="6" opacity="0.8" />
              <path d="M102,9 L97,46" stroke={p.ribbonStripe} strokeWidth="3.4" />
              <line x1={CX} y1="9" x2={CX} y2="46" stroke={p.ribbonStripe} strokeWidth="3.2" opacity="0.95" />
              <path
                d="M62,18 L80,31 L98,18"
                fill="none"
                stroke="#FFF4C2"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.72"
              />
              <path
                d="M64,25 L80,37 L96,25"
                fill="none"
                stroke="#F5CA61"
                strokeWidth="1.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.6"
              />
              {/* Imperial top finial mounting bar */}
              <rect
                x="35"
                y="3.5"
                width="90"
                height="7.6"
                rx="3.8"
                fill={`url(#${uid}-metal)`}
                stroke={p.metalRimStroke}
                strokeWidth="0.95"
              />
              <circle cx="35.5" cy="7.3" r="3.4" fill={`url(#${uid}-metal)`} stroke={p.metalRimStroke} strokeWidth="0.8" />
              <circle cx="124.5" cy="7.3" r="3.4" fill={`url(#${uid}-metal)`} stroke={p.metalRimStroke} strokeWidth="0.8" />
              <line x1="40" y1="5.7" x2="120" y2="5.7" stroke="#FFFCE0" strokeWidth="1" opacity="0.72" strokeLinecap="round" />
            </>
          ) : isSilver ? (
            <>
              {/* Broad Royal-Navy & Sterling Ceremonial Ribbon */}
              <path
                d="M44,9 L76,9 L79,47 L56,47 Z"
                fill={`url(#${uid}-ribbon)`}
                stroke={p.ribbonDark}
                strokeWidth="0.8"
              />
              <path
                d="M116,9 L84,9 L81,47 L104,47 Z"
                fill={`url(#${uid}-ribbon)`}
                stroke={p.ribbonDark}
                strokeWidth="0.8"
              />
              <path
                d="M53,9 L107,9 L99,45 L61,45 Z"
                fill={`url(#${uid}-ribbon)`}
                stroke={p.ribbonDark}
                strokeWidth="0.7"
              />
              <path d="M61,9 L66,45" stroke={p.ribbonStripeEdge} strokeWidth="5.2" opacity="0.75" />
              <path d="M61,9 L66,45" stroke={p.ribbonStripe} strokeWidth="3" />
              <path d="M99,9 L94,45" stroke={p.ribbonStripeEdge} strokeWidth="5.2" opacity="0.75" />
              <path d="M99,9 L94,45" stroke={p.ribbonStripe} strokeWidth="3" />
              <line x1={CX} y1="9" x2={CX} y2="45" stroke={p.ribbonStripe} strokeWidth="2.4" opacity="0.92" />
              <path
                d="M66,21 L80,31 L94,21"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.58"
              />
              {/* Finialed sterling top pin bar */}
              <rect
                x="39"
                y="4"
                width="82"
                height="7.2"
                rx="3.6"
                fill={`url(#${uid}-metal)`}
                stroke={p.metalRimStroke}
                strokeWidth="0.9"
              />
              <circle cx="40" cy="7.6" r="2.7" fill={`url(#${uid}-metal)`} stroke={p.metalRimStroke} strokeWidth="0.75" />
              <circle cx="120" cy="7.6" r="2.7" fill={`url(#${uid}-metal)`} stroke={p.metalRimStroke} strokeWidth="0.75" />
              <line x1="44" y1="6.1" x2="116" y2="6.1" stroke="#FFFFFF" strokeWidth="0.9" opacity="0.65" strokeLinecap="round" />
            </>
          ) : (
            <>
              {/* Classic Bronze / Locked / Lost Pleated Ribbon */}
              <path
                d="M48,9 L76,9 L79,48 L60,48 Z"
                fill={`url(#${uid}-ribbon)`}
                stroke={p.ribbonDark}
                strokeWidth="0.8"
              />
              <path
                d="M112,9 L84,9 L81,48 L100,48 Z"
                fill={`url(#${uid}-ribbon)`}
                stroke={p.ribbonDark}
                strokeWidth="0.8"
              />
              <path
                d="M57,9 L103,9 L96,46 L64,46 Z"
                fill={`url(#${uid}-ribbon)`}
                stroke={p.ribbonDark}
                strokeWidth="0.7"
              />
              <path d="M64,9 L68,46" stroke={p.ribbonStripeEdge} strokeWidth="4.8" opacity="0.72" />
              <path d="M64,9 L68,46" stroke={p.ribbonStripe} strokeWidth="2.8" />
              <path d="M96,9 L92,46" stroke={p.ribbonStripeEdge} strokeWidth="4.8" opacity="0.72" />
              <path d="M96,9 L92,46" stroke={p.ribbonStripe} strokeWidth="2.8" />
              <rect
                x="44"
                y="4"
                width="72"
                height="7"
                rx="3.5"
                fill={`url(#${uid}-metal)`}
                stroke={p.metalRimStroke}
                strokeWidth="0.9"
              />
              <line x1="48" y1="6.1" x2="112" y2="6.1" stroke="#FFFFFF" strokeWidth="0.85" opacity="0.48" strokeLinecap="round" />
            </>
          )}
          {/* Subtle shadow folds under pin bar */}
          <path d="M50,12 L110,12" stroke="#000000" strokeWidth="1.4" opacity="0.22" />
        </g>

        {/* 2. SCULPTED SUSPENSION CLASP BAR (EVOLVES FROM PLAIN -> WINGED CRESCENT -> ROYAL SCROLL) */}
        <g>
          {isGold ? (
            <>
              {/* Royal Scroll-Filigree Clasp */}
              <path
                d="M47,43 C47,39 51,37 56,38.5 L104,38.5 C109,37 113,39 113,43 C113,47.2 108.5,49.5 103,48.5 L89,48.5 L80,52.5 L71,48.5 L57,48.5 C51.5,49.5 47,47.2 47,43 Z"
                fill={`url(#${uid}-metal)`}
                stroke={p.metalRimStroke}
                strokeWidth="0.95"
              />
              <line x1="54" y1="41" x2="106" y2="41" stroke="#FFFCE6" strokeWidth="0.9" opacity="0.65" strokeLinecap="round" />
              {/* 3 Blazing Gold Stars on Clasp */}
              <path d={buildStarPath(67, 43.6, 3.2, 1.4)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.45" />
              <path d={buildStarPath(CX, 43.1, 4.1, 1.75)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.45" />
              <path d={buildStarPath(93, 43.6, 3.2, 1.4)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.45" />
              <circle cx="53.5" cy="43.5" r="1.6" fill="#FFF9D6" stroke={p.metalRimStroke} strokeWidth="0.45" />
              <circle cx="106.5" cy="43.5" r="1.6" fill="#FFF9D6" stroke={p.metalRimStroke} strokeWidth="0.45" />
            </>
          ) : isSilver ? (
            <>
              {/* Winged Crescent Sterling Clasp with Center Sapphire */}
              <path
                d="M52,43.5 C52,40.5 55,39 59,39.5 L101,39.5 C105,39 108,40.5 108,43.5 C108,46.8 104.8,48.5 101,48.2 L88,48.2 L80,51.6 L72,48.2 L59,48.2 C55.2,48.5 52,46.8 52,43.5 Z"
                fill={`url(#${uid}-metal)`}
                stroke={p.metalRimStroke}
                strokeWidth="0.9"
              />
              <line x1="58" y1="41.4" x2="102" y2="41.4" stroke="#FFFFFF" strokeWidth="0.85" opacity="0.6" strokeLinecap="round" />
              <path d={buildStarPath(67.5, 43.8, 3.2, 1.4)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.45" />
              <path d={buildStarPath(92.5, 43.8, 3.2, 1.4)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.45" />
              <BezelGem
                cx={CX}
                cy={43.8}
                r={2.4}
                gemFill={`url(#${uid}-sapphire)`}
                rimFill={`url(#${uid}-metal)`}
                rimStroke={p.metalRimStroke}
              />
            </>
          ) : (
            <>
              {/* Classic Cast Suspension Jump Ring & Clasp */}
              <circle
                cx={CX}
                cy="56"
                r="6"
                fill="none"
                stroke={`url(#${uid}-metal)`}
                strokeWidth="3.2"
              />
              <circle cx={CX} cy="56" r="6" fill="none" stroke={p.metalRimStroke} strokeWidth="0.7" />
              <path
                d="M57,43.5 C57,41.8 58.6,40.5 60.5,40.5 L99.5,40.5 C101.4,40.5 103,41.8 103,43.5 L103,47.5 C103,49.2 101.4,50.5 99.5,50.5 L87,50.5 L80,53 L73,50.5 L60.5,50.5 C58.6,50.5 57,49.2 57,47.5 Z"
                fill={`url(#${uid}-metal)`}
                stroke={p.metalRimStroke}
                strokeWidth="0.9"
              />
              <line x1="61" y1="43" x2="99" y2="43" stroke="#FFFFFF" strokeWidth="0.8" opacity="0.48" strokeLinecap="round" />
              {p.starCount === 1 && (
                <path d={buildStarPath(CX, 45.6, 3.4, 1.5)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.45" />
              )}
            </>
          )}
        </g>

        {/* 3. DRAMATIC STRUCTURAL WINGS & OUTER SILHOUETTE (DISTINCT PER TIER!) */}
        <g>
          {/* Gold: Grand Sweeping Imperial Phoenix Wings + Dual-Layer Sunburst */}
          {isGold && (
            <>
              <GoldPhoenixWings uid={uid} rimStroke={p.metalRimStroke} />
              <path
                d={GOLD_SPEAR_RAYS}
                fill={`url(#${uid}-metal-rev)`}
                stroke={p.metalRimStroke}
                strokeWidth="1"
                strokeLinejoin="round"
              />
              <path
                d={GOLD_SUNBURST_PATH}
                fill={`url(#${uid}-metal)`}
                stroke={p.metalRimStroke}
                strokeWidth="0.95"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Silver: Sweeping Twin Sterling Wings + Sharp 8-Point Faceted Compass Starburst */}
          {isSilver && (
            <>
              <SilverWings uid={uid} rimStroke={p.metalRimStroke} />
              <path
                d={SILVER_COMPASS_STAR}
                fill={`url(#${uid}-metal)`}
                stroke={p.metalRimStroke}
                strokeWidth="1"
                strokeLinejoin="round"
              />
              {/* Faceted ridge lines on the 8 compass spikes */}
              {Array.from({ length: 8 }, (_, idx) => {
                const a = (Math.PI * 2 * idx) / 8 - Math.PI / 2;
                return (
                  <line
                    key={idx}
                    x1={(CX + Math.cos(a) * 41).toFixed(1)}
                    y1={(CY + Math.sin(a) * 41).toFixed(1)}
                    x2={(CX + Math.cos(a) * 51.5).toFixed(1)}
                    y2={(CY + Math.sin(a) * 51.5).toFixed(1)}
                    stroke="#FFFFFF"
                    strokeWidth="0.85"
                    opacity="0.72"
                  />
                );
              })}
            </>
          )}

          {/* Bronze: Heavy Cast Octagonal-Bevel Antique Rim */}
          {isBronze && (
            <path
              d={BRONZE_OCTAGON_RIM}
              fill={`url(#${uid}-metal-rev)`}
              stroke={p.metalRimStroke}
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          )}

          {/* Locked / Lost: Simple Cast Iron / Tarnished Rim */}
          {(tier === 'locked' || tier === 'lost') && (
            <circle
              cx={CX}
              cy={CY}
              r="41.5"
              fill={`url(#${uid}-metal)`}
              stroke={p.metalRimStroke}
              strokeWidth="1.2"
            />
          )}

          {/* Top Medallion Crest: Plain Eyelet (Bronze/Locked) -> Sterling Diadem (Silver) -> Imperial Crown (Gold) */}
          {isGold ? (
            <ImperialCrown uid={uid} rimStroke={p.metalRimStroke} />
          ) : isSilver ? (
            <SilverDiadem uid={uid} rimStroke={p.metalRimStroke} />
          ) : (
            <rect
              x={CX - 5}
              y="56"
              width="10"
              height="8"
              rx="3.5"
              fill={`url(#${uid}-metal)`}
              stroke={p.metalRimStroke}
              strokeWidth="0.85"
            />
          )}

          {/* Main Beveled Coin Disc */}
          <circle
            cx={CX}
            cy={CY}
            r="40.5"
            fill={`url(#${uid}-metal)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.95"
          />

          {/* Reversed Inner Bevel for Crisp 3D Stepped Coin Edge */}
          <circle
            cx={CX}
            cy={CY}
            r="36.8"
            fill={`url(#${uid}-metal-rev)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.7"
          />

          {/* Rim Craftsmanship Detail: Bronze Rivet Beads vs Silver/Gold Filigree & Bezel-Set Gemstones */}
          {isBronze ? (
            <g>
              {BRONZE_BEADS.map((b, i) => (
                <circle
                  key={i}
                  cx={b.cx}
                  cy={b.cy}
                  r="1.35"
                  fill={p.emblemLight}
                  stroke={p.metalRimStroke}
                  strokeWidth="0.45"
                />
              ))}
            </g>
          ) : (
            <circle
              cx={CX}
              cy={CY}
              r="38.7"
              fill="none"
              stroke={tier === 'locked' ? '#2A2724' : p.metalRimStroke}
              strokeWidth="1.6"
              strokeDasharray={tier === 'locked' ? '3.5 3.5' : '1.4 2.1'}
              opacity={tier === 'locked' ? 0.5 : 0.72}
            />
          )}

          {/* Silver: 6 Bezel-Set Faceted Sapphires */}
          {isSilver && (
            <g>
              {SILVER_GEM_ANGLES.map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <BezelGem
                    key={deg}
                    cx={CX + Math.cos(rad) * 38.8}
                    cy={CY + Math.sin(rad) * 38.8}
                    r={deg === 0 || deg === 180 ? 2.7 : 2.2}
                    gemFill={`url(#${uid}-sapphire)`}
                    rimFill={`url(#${uid}-metal)`}
                    rimStroke={p.metalRimStroke}
                  />
                );
              })}
            </g>
          )}

          {/* Gold: 4 Imperial Crimson Rubies + 4 Brilliant-Cut Diamonds */}
          {isGold && (
            <g>
              {GOLD_RUBY_ANGLES.map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <BezelGem
                    key={`ruby-${deg}`}
                    cx={CX + Math.cos(rad) * 38.9}
                    cy={CY + Math.sin(rad) * 38.9}
                    r={deg === 0 || deg === 180 ? 3.1 : 2.5}
                    gemFill={`url(#${uid}-ruby)`}
                    rimFill={`url(#${uid}-metal)`}
                    rimStroke={p.metalRimStroke}
                  />
                );
              })}
              {GOLD_DIAMOND_ANGLES.map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <BezelGem
                    key={`dia-${deg}`}
                    cx={CX + Math.cos(rad) * 38.9}
                    cy={CY + Math.sin(rad) * 38.9}
                    r={2.1}
                    gemFill={`url(#${uid}-diamond)`}
                    rimFill={`url(#${uid}-metal)`}
                    rimStroke={p.metalRimStroke}
                    diamond
                  />
                );
              })}
            </g>
          )}

          {/* Sculpted Laurel Wreath on Gold (full double-tier) and Silver (lower sprigs) */}
          {(isGold || isSilver) && (
            <LaurelWreath color={p.wreathColor} highlight={p.wreathHighlight} full={isGold} />
          )}

          {/* Inner Cloisonné Enamel Medallion Dish */}
          <circle
            cx={CX}
            cy={CY}
            r="29.4"
            fill={`url(#${uid}-field)`}
            stroke={p.metalRimStroke}
            strokeWidth="1.2"
          />
          {/* Inner metallic lip ring */}
          <circle
            cx={CX}
            cy={CY}
            r="28.1"
            fill="none"
            stroke={p.emblemLight}
            strokeWidth={isGold ? '0.9' : '0.7'}
            opacity={tier === 'locked' ? 0.25 : 0.72}
          />
          {/* Extra inner filigree hairline ring on Gold & Silver */}
          {(isGold || isSilver) && (
            <circle
              cx={CX}
              cy={CY}
              r="25.8"
              fill="none"
              stroke={p.emblemLight}
              strokeWidth="0.6"
              strokeDasharray={isGold ? '1.5 2.4' : '3 3'}
              opacity={isGold ? 0.5 : 0.34}
            />
          )}

          {/* Guilloché Sunburst Engraving inside Enamel Dish */}
          {tier !== 'locked' && (
            <g opacity={isGold ? 0.26 : isSilver ? 0.18 : 0.12} pointerEvents="none">
              {Array.from({ length: isGold ? 24 : 16 }, (_, idx) => {
                const count = isGold ? 24 : 16;
                const a = (Math.PI * 2 * idx) / count;
                return (
                  <line
                    key={idx}
                    x1={(CX + Math.cos(a) * 7.5).toFixed(1)}
                    y1={(CY + Math.sin(a) * 7.5).toFixed(1)}
                    x2={(CX + Math.cos(a) * 27.5).toFixed(1)}
                    y2={(CY + Math.sin(a) * 27.5).toFixed(1)}
                    stroke={p.emblemLight}
                    strokeWidth="0.75"
                  />
                );
              })}
            </g>
          )}

          {/* 4. BESPOKE DIE-STRUCK RELIEF EMBLEM */}
          <g
            transform={`translate(${CX}, ${CY})`}
            filter={`url(#${uid}-emboss)`}
            opacity={tier === 'locked' ? 0.62 : 1}
          >
            <ReliefEmblem
              badgeId={badgeId}
              fillUrl={`url(#${uid}-emblem)`}
              stroke={p.emblemStroke}
              accentFill={p.wreathColor}
            />
          </g>

          {/* 5. SPECULAR POLISH & ANIMATED METALLIC LIGHT SWEEP */}
          <g clipPath={`url(#${uid}-disc-clip)`} pointerEvents="none">
            <rect
              x={CX - 48}
              y={CY - 48}
              width="96"
              height="96"
              fill={`url(#${uid}-sheen)`}
            />
            {isAnimatedTier && showRichFX && (
              <rect
                x={CX - 22}
                y={CY - 52}
                width="34"
                height="104"
                fill={`url(#${uid}-glare)`}
                className={isGold ? 'animate-medal-sheen-fast' : 'animate-medal-sheen'}
              />
            )}
          </g>

          {/* 6. BOTTOM ENGRAVED CARTOUCHE (PLAIN PLAQUE -> SWALLOWTAIL SCROLL -> WINGED IMPERIAL BANNER) */}
          <g>
            {isGold ? (
              <>
                {/* Grand Winged Imperial Scroll Banner */}
                <path
                  d="M42,143 L52,138 L108,138 L118,143 L113,150 L117,156 L101,152 L59,152 L43,156 L47,150 Z"
                  fill={`url(#${uid}-metal-rev)`}
                  stroke={p.metalRimStroke}
                  strokeWidth="0.9"
                  strokeLinejoin="round"
                />
                <path
                  d="M52,137 C52,135 55,134 59,134 L101,134 C105,134 108,135 108,137 L106,149 C106,151.5 103,153 99,153 L61,153 C57,153 54,151.5 54,149 Z"
                  fill={`url(#${uid}-metal)`}
                  stroke={p.metalRimStroke}
                  strokeWidth="1"
                />
                <line x1="58" y1="136.6" x2="102" y2="136.6" stroke="#FFFCE6" strokeWidth="0.8" opacity="0.68" strokeLinecap="round" />
                {/* 3 Blazing Stars + Central Ruby Cabochon */}
                <path d={buildStarPath(66, 143.5, 3.2, 1.4)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.4" />
                <path d={buildStarPath(94, 143.5, 3.2, 1.4)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.4" />
                <BezelGem
                  cx={CX}
                  cy={143.5}
                  r={3.2}
                  gemFill={`url(#${uid}-ruby)`}
                  rimFill={`url(#${uid}-metal)`}
                  rimStroke={p.metalRimStroke}
                />
              </>
            ) : isSilver ? (
              <>
                {/* Sculpted Swallowtail Sterling Scroll */}
                <path
                  d="M50,143 L58,139 L102,139 L110,143 L106,151 L54,151 Z"
                  fill={`url(#${uid}-metal-rev)`}
                  stroke={p.metalRimStroke}
                  strokeWidth="0.85"
                  strokeLinejoin="round"
                />
                <rect
                  x="57"
                  y="136.5"
                  width="46"
                  height="13.5"
                  rx="6.75"
                  fill={`url(#${uid}-metal)`}
                  stroke={p.metalRimStroke}
                  strokeWidth="0.95"
                />
                <line x1="63" y1="138.8" x2="97" y2="138.8" stroke="#FFFFFF" strokeWidth="0.75" opacity="0.6" strokeLinecap="round" />
                <path d={buildStarPath(70.5, 143.2, 3.1, 1.35)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.4" />
                <path d={buildStarPath(89.5, 143.2, 3.1, 1.35)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.4" />
                <circle cx={CX} cy="143.2" r="1.8" fill={`url(#${uid}-sapphire)`} stroke="#FFFFFF" strokeWidth="0.35" />
              </>
            ) : (
              <>
                {/* Classic Forged Bronze / Locked Capsule Plaque */}
                <rect
                  x="63"
                  y="137.5"
                  width="34"
                  height="12"
                  rx="6"
                  fill={`url(#${uid}-metal)`}
                  stroke={p.metalRimStroke}
                  strokeWidth="0.95"
                />
                {tier === 'locked' ? (
                  <g transform={`translate(${CX}, 143.5)`}>
                    <path
                      d="M-2.2,-1 L-2.2,-2.4 A2.2,2.2 0 0,1 2.2,-2.4 L2.2,-1"
                      fill="none"
                      stroke="#2B2723"
                      strokeWidth="1.1"
                    />
                    <rect x="-3.4" y="-1" width="6.8" height="4.4" rx="1" fill="#2B2723" />
                  </g>
                ) : p.starCount === 1 ? (
                  <>
                    <circle cx="69" cy="143.5" r="1.1" fill={p.emblemLight} stroke={p.metalRimStroke} strokeWidth="0.4" />
                    <path d={buildStarPath(CX, 143.5, 3.2, 1.4)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.4" />
                    <circle cx="91" cy="143.5" r="1.1" fill={p.emblemLight} stroke={p.metalRimStroke} strokeWidth="0.4" />
                  </>
                ) : null}
              </>
            )}

            {/* Tarnished Fracture Crack Overlay for Previously Earned & Lost Medals */}
            {tier === 'lost' && (
              <g clipPath={`url(#${uid}-disc-clip)`}>
                <circle cx={CX} cy={CY} r="41" fill="#3D080E" opacity="0.18" />
                <path
                  d="M54,70 L69,86 L65,97 L81,108 L77,120 L95,139"
                  fill="none"
                  stroke="#180406"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M55.2,69.6 L70.2,85.6 L66.2,96.6 L82.2,107.6 L78.2,119.6 L96.2,138.6"
                  fill="none"
                  stroke="#F2B1A2"
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.72"
                />
                <path
                  d="M81,108 L97,102 L108,107"
                  fill="none"
                  stroke="#180406"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M81.6,107.3 L97.4,101.3 L108.2,106.3"
                  fill="none"
                  stroke="#E59C8C"
                  strokeWidth="0.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.65"
                />
              </g>
            )}
          </g>
        </g>
      </g>

      {/* 7. STAGGERED 4-POINT DIAMOND SPARKLE GLINTS (SILVER & GOLD) */}
      {isAnimatedTier && showRichFX && (
        <g pointerEvents="none">
          {isGold ? (
            <>
              <path
                d={buildSparklePath(CX, 40.5, 6.2)}
                fill={p.sparkleColor}
                className="animate-medal-sparkle"
                style={{ animationDelay: '0s' }}
              />
              <path
                d={buildSparklePath(146, 68, 5.4)}
                fill={p.sparkleColor}
                className="animate-medal-sparkle"
                style={{ animationDelay: '0.7s' }}
              />
              <path
                d={buildSparklePath(15, 72, 4.8)}
                fill={p.sparkleColor}
                className="animate-medal-sparkle"
                style={{ animationDelay: '1.35s' }}
              />
              <path
                d={buildSparklePath(112, 134, 5)}
                fill={p.sparkleColor}
                className="animate-medal-sparkle"
                style={{ animationDelay: '2.0s' }}
              />
              <path
                d={buildSparklePath(48, 146, 4.2)}
                fill={p.sparkleColor}
                className="animate-medal-sparkle"
                style={{ animationDelay: '1.05s' }}
              />
            </>
          ) : (
            <>
              <path
                d={buildSparklePath(CX, 54, 4.8)}
                fill={p.sparkleColor}
                className="animate-medal-sparkle"
                style={{ animationDelay: '0.2s' }}
              />
              <path
                d={buildSparklePath(142, 82, 4.4)}
                fill={p.sparkleColor}
                className="animate-medal-sparkle"
                style={{ animationDelay: '1.2s' }}
              />
              <path
                d={buildSparklePath(20, 86, 4.1)}
                fill={p.sparkleColor}
                className="animate-medal-sparkle"
                style={{ animationDelay: '2.1s' }}
              />
            </>
          )}
        </g>
      )}
    </svg>
  );
}

/**
 * Compact miniature medal emblem with distinct silhouette evolution per tier:
 * Bronze = classic cast round crest
 * Silver = twin sterling side wings + 8-point compass star + sapphire core
 * Gold   = imperial 3-peak crown + sweeping phoenix wings + 12-point sunburst + glowing ruby core
 */
export function MiniTierMedal({
  tier,
  className = 'w-5 h-5',
}: {
  tier: Exclude<MedalVisualTier, 'locked'>;
  className?: string;
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const p = TIER_PALETTES[tier];

  return (
    <svg viewBox="0 0 36 38" className={`shrink-0 inline-block overflow-visible ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-mini`} x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor={p.metalStops[1]} />
          <stop offset="36%" stopColor={p.metalStops[2]} />
          <stop offset="72%" stopColor={p.metalStops[3]} />
          <stop offset="100%" stopColor={p.metalStops[0]} />
        </linearGradient>
      </defs>

      {tier === 'gold' && (
        <>
          {/* Sweeping mini golden phoenix wings */}
          <path
            d="M11,17 C5,14 2,13 1,16 C3,19 6,21 10,21 Z M25,17 C31,14 34,13 35,16 C33,19 30,21 26,21 Z"
            fill={`url(#${uid}-mini)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.7"
            strokeLinejoin="round"
          />
          <path
            d="M11,22 C6,22 3,24 3,27 C6,28 9,27 12,25 Z M25,22 C30,22 33,24 33,27 C30,28 27,27 24,25 Z"
            fill={`url(#${uid}-mini)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.65"
            strokeLinejoin="round"
          />
          {/* Imperial crimson ribbon + gold center stripe */}
          <path d="M11,2 L25,2 L23,10 L13,10 Z" fill={p.ribbonMain} stroke={p.ribbonDark} strokeWidth="0.65" />
          <line x1="18" y1="2" x2="18" y2="10" stroke={p.ribbonStripe} strokeWidth="2.4" />
          {/* Sculpted 3-peak imperial mini crown */}
          <path
            d="M11.5,12.5 L10.5,7.2 L14.5,10 L18,5.5 L21.5,10 L25.5,7.2 L24.5,12.5 Z"
            fill={`url(#${uid}-mini)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.75"
            strokeLinejoin="round"
          />
          {/* 12-point golden imperial sunburst disc */}
          <path
            d={buildSunburstPath(18, 22.5, 12, 12.6, 10.1)}
            fill={`url(#${uid}-mini)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.85"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="22.5" r="7.8" fill={p.innerFieldCenter} stroke={p.emblemLight} strokeWidth="0.8" />
          <path d={buildStarPath(18, 22.5, 5.1, 2.2)} fill={p.starFill} />
          {/* Tiny diamond glint at crown tip */}
          <circle cx="18" cy="5.2" r="1.25" fill="#FFFCE6" />
        </>
      )}

      {tier === 'silver' && (
        <>
          {/* Sculpted mini sterling side wings */}
          <path
            d="M11,18.5 C6,16.5 3.5,16.5 2.5,19 C4.5,21.5 7.5,22.5 11,22.5 Z M25,18.5 C30,16.5 32.5,16.5 33.5,19 C31.5,21.5 28.5,22.5 25,22.5 Z"
            fill={`url(#${uid}-mini)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.7"
            strokeLinejoin="round"
          />
          {/* Royal-navy ribbon */}
          <path d="M11.5,2 L24.5,2 L22.5,11.5 L13.5,11.5 Z" fill={p.ribbonMain} stroke={p.ribbonDark} strokeWidth="0.65" />
          <line x1="18" y1="2" x2="18" y2="11.5" stroke={p.ribbonStripe} strokeWidth="2.2" />
          {/* 8-point faceted silver compass star */}
          <path
            d={buildSunburstPath(18, 22.5, 8, 12.4, 9.6)}
            fill={`url(#${uid}-mini)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="22.5" r="7.4" fill={p.innerFieldCenter} stroke={p.emblemLight} strokeWidth="0.75" />
          <path d={buildStarPath(18, 22.5, 4.7, 2)} fill={p.starFill} />
        </>
      )}

      {tier === 'bronze' && (
        <>
          {/* Classic pleated bronze ribbon */}
          <path d="M12,2.5 L24,2.5 L22,12 L14,12 Z" fill={p.ribbonMain} stroke={p.ribbonDark} strokeWidth="0.65" />
          <line x1="18" y1="2.5" x2="18" y2="12" stroke={p.ribbonStripe} strokeWidth="2" />
          {/* Classic forged antique round disc */}
          <circle cx="18" cy="22.5" r="10.8" fill={`url(#${uid}-mini)`} stroke={p.metalRimStroke} strokeWidth="1.1" />
          <circle cx="18" cy="22.5" r="7.4" fill={p.innerFieldMid} stroke={p.emblemLight} strokeWidth="0.7" />
          <path d={buildStarPath(18, 22.5, 4.4, 1.9)} fill={p.starFill} />
        </>
      )}

      {tier === 'lost' && (
        <>
          <path d="M12,2.5 L24,2.5 L22,12 L14,12 Z" fill={p.ribbonMain} stroke={p.ribbonDark} strokeWidth="0.65" />
          <circle cx="18" cy="22.5" r="10.5" fill={`url(#${uid}-mini)`} stroke={p.metalRimStroke} strokeWidth="1.1" />
          <circle cx="18" cy="22.5" r="7.4" fill={p.innerFieldMid} stroke={p.emblemLight} strokeWidth="0.7" />
          <path
            d="M13.2,16.5 L18.5,21.8 L16.8,24.5 L22.2,29"
            fill="none"
            stroke="#F2B1A2"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}
