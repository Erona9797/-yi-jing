import { useId } from 'react';
import type { BadgeTier, MedalVisualTier } from '../types';
import { getBaseBadgeId } from '../utils/badgeSystem';

interface MedalArtProps {
  badgeId: string;
  tier: MedalVisualTier;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MedalArtProps['size']>, string> = {
  sm: 'w-12 h-[58px]',
  md: 'w-[70px] h-[86px] sm:w-[76px] sm:h-[94px]',
  lg: 'w-[128px] h-[158px]',
  xl: 'w-[176px] h-[216px]',
};

interface TierPalette {
  metalStops: [string, string, string, string, string, string, string];
  metalRimStroke: string;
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
  starCount: number;
  sheenOpacity: number;
}

const TIER_PALETTES: Record<MedalVisualTier, TierPalette> = {
  gold: {
    metalStops: ['#8A5306', '#E4B242', '#FFF6CC', '#D69620', '#704103', '#F5CA61', '#99600B'],
    metalRimStroke: '#6B3D04',
    innerFieldCenter: '#681917',
    innerFieldMid: '#3B0C0B',
    innerFieldEdge: '#1A0404',
    ribbonMain: '#8E1C1A',
    ribbonLight: '#B82925',
    ribbonDark: '#570D0C',
    ribbonStripe: '#F9DE8E',
    ribbonStripeEdge: '#C28A20',
    emblemLight: '#FFF8D6',
    emblemMid: '#F1C150',
    emblemDark: '#A3660E',
    emblemStroke: '#FFF3BD',
    emblemShadow: '#160303',
    wreathColor: '#F3C75D',
    wreathHighlight: '#FFF4C7',
    starFill: '#FFF5C4',
    starCount: 3,
    sheenOpacity: 0.3,
  },
  silver: {
    metalStops: ['#455366', '#B9C7D8', '#FFFFFF', '#8D9EB3', '#3D4A5C', '#DDE7F2', '#5A697D'],
    metalRimStroke: '#384454',
    innerFieldCenter: '#273E5E',
    innerFieldMid: '#17273E',
    innerFieldEdge: '#0B1320',
    ribbonMain: '#233A5C',
    ribbonLight: '#345482',
    ribbonDark: '#132136',
    ribbonStripe: '#F0F5FC',
    ribbonStripeEdge: '#8A9EB8',
    emblemLight: '#FFFFFF',
    emblemMid: '#CEDAE8',
    emblemDark: '#6A7B92',
    emblemStroke: '#F7FAFF',
    emblemShadow: '#08101C',
    wreathColor: '#DCE6F2',
    wreathHighlight: '#FFFFFF',
    starFill: '#FFFFFF',
    starCount: 2,
    sheenOpacity: 0.28,
  },
  bronze: {
    metalStops: ['#4A240A', '#BF7A3E', '#F7CFA2', '#A15E28', '#421E07', '#DA9559', '#663410'],
    metalRimStroke: '#3E1C07',
    innerFieldCenter: '#4A2815',
    innerFieldMid: '#2D170B',
    innerFieldEdge: '#170B05',
    ribbonMain: '#4F321E',
    ribbonLight: '#6F482D',
    ribbonDark: '#2E1B0F',
    ribbonStripe: '#EBB780',
    ribbonStripeEdge: '#9C5E2A',
    emblemLight: '#FCE0BC',
    emblemMid: '#D78F50',
    emblemDark: '#7A4216',
    emblemStroke: '#F9D6AC',
    emblemShadow: '#140803',
    wreathColor: '#DFA066',
    wreathHighlight: '#FCE0BE',
    starFill: '#FCE0BA',
    starCount: 1,
    sheenOpacity: 0.22,
  },
  locked: {
    metalStops: ['#3F3C38', '#736D65', '#999288', '#5E5851', '#34312D', '#807970', '#4A4641'],
    metalRimStroke: '#2E2B28',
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
    starCount: 0,
    sheenOpacity: 0.08,
  },
  lost: {
    metalStops: ['#471216', '#9C3B3B', '#D98E80', '#732328', '#330A0D', '#B5534D', '#59181C'],
    metalRimStroke: '#380C0F',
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
    starCount: 0,
    sheenOpacity: 0.14,
  },
};

function buildSunburstPath(cx: number, cy: number, points: number, outerR: number, innerR: number) {
  const cmds: string[] = [];
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const angle = (Math.PI * 2 * i) / total - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    cmds.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return `${cmds.join(' ')} Z`;
}

function buildStarPath(cx: number, cy: number, outerR: number, innerR: number) {
  return buildSunburstPath(cx, cy, 5, outerR, innerR);
}

const GOLD_SUNBURST_PATH = buildSunburstPath(60, 96, 16, 46.5, 41.6);
const SILVER_OCTAGON_STAR = buildSunburstPath(60, 96, 8, 45.2, 41.2);

const BRONZE_BEADS = Array.from({ length: 24 }, (_, idx) => {
  const a = (Math.PI * 2 * idx) / 24 - Math.PI / 2;
  return {
    cx: Number((60 + Math.cos(a) * 38.4).toFixed(2)),
    cy: Number((96 + Math.sin(a) * 38.4).toFixed(2)),
  };
});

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
            ? 'M60 128 C41 127 27 113 27 94 C27 79 34 68 45 64'
            : 'M60 128 C79 127 93 113 93 94 C93 79 86 68 75 64'
        }
        fill="none"
        stroke={color}
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity="0.82"
      />
      {angles.map((deg, idx) => {
        const rad = ((deg + 180) * Math.PI) / 180;
        const x = 60 + flip * Math.cos(rad) * 33.4;
        const y = 96 - Math.sin(rad) * 33.4;
        const rot = flip === 1 ? deg + 75 : -(deg + 75);
        return (
          <g key={`${flip}-${idx}`} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot})`}>
            <path
              d="M0,0 C-2.2,-2.2 -2.6,-6.2 0,-8.6 C2.6,-6.2 2.2,-2.2 0,0 Z"
              fill={color}
              stroke={highlight}
              strokeWidth="0.45"
            />
            <path
              d="M0,-0.8 C-4.2,-1.2 -6.2,-3.8 -5.4,-6.8 C-2.8,-5.8 -0.8,-3.5 0,-0.8 Z"
              fill={color}
              opacity="0.88"
            />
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
          {/* Speed crescent arcs */}
          <path
            d="M-19,-8 A21,21 0 0,1 14,-15"
            fill="none"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Lightning bolt behind blade */}
          <path
            d="M5,-20 L-6,-1 L2,-1 L-7,19 L11,-4 L3,-4 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          {/* Curved sweeping saber */}
          <path
            d="M-18,14 C-11,10 -1,1 17,-16 C11,-2 2,7 -10,15 L-14,19 L-19,17 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Crossguard & hilt */}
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
          {/* Imperial Crown at top */}
          <path
            d="M-11,-7 L-13,-17 L-5,-12 L0,-20 L5,-12 L13,-17 L11,-7 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* Left-to-right sword */}
          <path
            d="M-16,16 L-12,12 L-15,9 L-13,7 L-10,10 L13,-13 L17,-15 L15,-11 L-8,12 L-5,15 L-7,17 L-10,14 L-14,18 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          {/* Right-to-left sword */}
          <path
            d="M16,16 L12,12 L15,9 L13,7 L10,10 L-13,-13 L-17,-15 L-15,-11 L8,12 L5,15 L7,17 L10,14 L14,18 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          {/* Center rivet boss */}
          <circle cx="0" cy="2" r="3.4" fill={accentFill} stroke={stroke} strokeWidth="0.9" />
        </g>
      );

    // 3. 不屈不撓 — Riveted heraldic kite shield with rising phoenix wings
    case 'badge-unyielding':
      return (
        <g>
          {/* Rising side plumes */}
          <path
            d="M-14,-4 C-22,-10 -21,-17 -12,-14 C-16,-9 -14,-6 -11,-4 Z M14,-4 C22,-10 21,-17 12,-14 C16,-9 14,-6 11,-4 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.7"
          />
          {/* Heraldic kite shield */}
          <path
            d="M0,-18 L15,-12 L14,1 C13,11 6,17 0,20 C-6,17 -13,11 -14,1 L-15,-12 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Inner raised ridge cross */}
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
          {/* Tilted checkered base */}
          <path
            d="M-17,11 L-2,17 L16,10 L1,4 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.9"
            strokeLinejoin="round"
            opacity="0.85"
          />
          {/* Sweeping comeback trajectory arrow */}
          <path
            d="M-16,7 C-10,14 2,10 10,-6 L5,-8 L16,-18 L18,-3 L13,-5 C5,14 -9,19 -18,10 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* Rising burst star */}
          <path d={buildStarPath(-7, -9, 6.2, 2.7)} fill={accentFill} stroke={stroke} strokeWidth="0.7" />
        </g>
      );

    // 5. 連戰連捷 — Blazing three-tongue victory flame above imperial brazier
    case 'badge-win-streak':
      return (
        <g>
          {/* Outer roaring flame */}
          <path
            d="M0,-21 C5,-13 15,-8 14,4 C13,12 7,17 0,18 C-7,17 -13,12 -14,4 C-15,-4 -9,-9 -7,-14 C-6,-9 -3,-8 -2,-12 C-3,-16 -1,-19 0,-21 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Inner bright flame tongue */}
          <path
            d="M0,-9 C4,-4 7,1 6,7 C5,11 3,14 0,14 C-3,14 -5,11 -6,7 C-7,2 -2,-3 0,-9 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.7"
          />
          {/* Floating sparks */}
          <circle cx="-13" cy="-12" r="1.8" fill={stroke} />
          <circle cx="14" cy="-10" r="1.6" fill={stroke} />
          <circle cx="10" cy="-17" r="1.2" fill={stroke} />
        </g>
      );

    // 6. 無懈可擊 — Faceted royal diamond seal inside hexagonal fortress bastion
    case 'badge-flawless':
      return (
        <g>
          {/* Hexagonal fortress frame */}
          <polygon
            points="0,-20 17,-10 17,10 0,20 -17,10 -17,-10"
            fill="none"
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Faceted diamond jewel */}
          <polygon
            points="-9,-10 9,-10 15,-2 0,15 -15,-2"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Internal jewel facet lines */}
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
          {/* Compass cardinal spikes */}
          <path
            d="M0,-21 L2.5,-15 L-2.5,-15 Z M0,21 L2.5,15 L-2.5,15 Z M-21,0 L-15,2.5 L-15,-2.5 Z M21,0 L15,2.5 L15,-2.5 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.6"
          />
          {/* Armillary sphere */}
          <circle cx="0" cy="0" r="14.5" fill={fillUrl} stroke={stroke} strokeWidth="1.2" />
          <ellipse cx="0" cy="0" rx="7" ry="14.5" fill="none" stroke={stroke} strokeWidth="1" />
          <ellipse cx="0" cy="0" rx="14.5" ry="6.2" fill="none" stroke={stroke} strokeWidth="1" />
          <line x1="-14.5" y1="0" x2="14.5" y2="0" stroke={stroke} strokeWidth="0.9" />
          <line x1="0" y1="-14.5" x2="0" y2="14.5" stroke={stroke} strokeWidth="0.9" />
          {/* Center gem */}
          <circle cx="0" cy="0" r="3.4" fill={accentFill} stroke={stroke} strokeWidth="0.9" />
        </g>
      );

    // 8. 常勝將軍 — Plumed general's war helm over crossed halberds
    case 'badge-ever-victorious':
      return (
        <g>
          {/* Crossed halberd shafts */}
          <path
            d="M-16,17 L15,-14 M16,17 L-15,-14"
            stroke={stroke}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Helmet plume */}
          <path
            d="M0,-21 C5,-19 8,-15 7,-11 L-7,-11 C-8,-15 -5,-19 0,-21 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.8"
          />
          {/* War helmet dome & cheek guards */}
          <path
            d="M-11,-3 C-11,-12 -6,-15 0,-15 C6,-15 11,-12 11,-3 L14,4 L10,14 L4,11 L4,4 L-4,4 L-4,11 L-10,14 L-14,4 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Visor T-slit & forehead boss */}
          <path d="M-7,-2 L7,-2 M0,-2 L0,8" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="0" cy="-9" r="2.2" fill={accentFill} stroke={stroke} strokeWidth="0.7" />
        </g>
      );

    // 9. 破局大師 — Ornate master key unlocking a crowned chess king crest
    case 'badge-endgame-master':
      return (
        <g>
          {/* Chess king crown cross at top */}
          <path
            d="M0,-21 L0,-14 M-3.5,-18 L3.5,-18"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Crowned keyhole / chess king body */}
          <path
            d="M-10,-12 L10,-12 L7,-3 L11,13 L14,17 L-14,17 L-11,13 L-7,-3 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          {/* Collar ring */}
          <rect x="-8.5" y="-5" width="17" height="3.2" rx="1.6" fill={accentFill} stroke={stroke} strokeWidth="0.7" />
          {/* Keyhole cutout */}
          <circle cx="0" cy="4" r="3" fill={stroke} opacity="0.9" />
          <path d="M-1.5,6 L1.5,6 L2.4,13 L-2.4,13 Z" fill={stroke} opacity="0.9" />
        </g>
      );

    // 10. 暗棋賭神 — Cascading dark-chess royal discs with fortune stars
    case 'badge-dark-chess-god':
      return (
        <g>
          {/* Back disc left */}
          <circle cx="-10" cy="-5" r="9.5" fill={accentFill} stroke={stroke} strokeWidth="1" />
          <circle cx="-10" cy="-5" r="6.8" fill="none" stroke={stroke} strokeWidth="0.7" strokeDasharray="2 1.8" />
          {/* Back disc right */}
          <circle cx="10" cy="-4" r="9.5" fill={accentFill} stroke={stroke} strokeWidth="1" />
          <circle cx="10" cy="-4" r="6.8" fill="none" stroke={stroke} strokeWidth="0.7" strokeDasharray="2 1.8" />
          {/* Front foreground master disc */}
          <circle cx="0" cy="6" r="12.5" fill={fillUrl} stroke={stroke} strokeWidth="1.2" />
          <circle cx="0" cy="6" r="9.6" fill="none" stroke={stroke} strokeWidth="0.9" />
          {/* Engraved auspicious four-point star & seal mark */}
          <path
            d="M0,-0.5 L2,4 L6.5,6 L2,8 L0,12.5 L-2,8 L-6.5,6 L-2,4 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.7"
          />
          {/* Fortune stars above */}
          <path d={buildStarPath(0, -16, 4.2, 1.8)} fill={stroke} />
        </g>
      );

    // 11. 持之以恆 — Sun-dial & eternal calendar ring with evergreen sprig
    case 'badge-perseverance':
      return (
        <g>
          {/* Eternal sun-dial outer ring */}
          <circle cx="0" cy="0" r="17" fill="none" stroke={stroke} strokeWidth="1.5" strokeDasharray="3.5 2.2" />
          {/* Radiating solar disc */}
          <path d={buildSunburstPath(0, 0, 12, 14.5, 10.2)} fill={fillUrl} stroke={stroke} strokeWidth="0.9" />
          <circle cx="0" cy="0" r="7.4" fill={accentFill} stroke={stroke} strokeWidth="1" />
          {/* Sun-dial gnomon hands */}
          <path d="M0,-4.5 L0,0.5 L3.8,3" fill="none" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );

    // 12. 百折不撓 — Towering mountain peaks standing unbroken above surging waves
    case 'badge-indomitable':
      return (
        <g>
          {/* Sun crest behind peak */}
          <circle cx="9" cy="-11" r="4.8" fill={accentFill} stroke={stroke} strokeWidth="0.8" />
          {/* Twin mountain range */}
          <path
            d="M-19,11 L-5,-15 L4,1 L9,-7 L19,11 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          {/* Peak snow/ridge highlight */}
          <path d="M-5,-15 L-9,-5 L-5,-7 L-1,-4 Z" fill={accentFill} />
          {/* Surging ocean waves below */}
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
          {/* Top & bottom gilded caps */}
          <rect x="-13" y="-18" width="26" height="3.6" rx="1.8" fill={fillUrl} stroke={stroke} strokeWidth="0.9" />
          <rect x="-13" y="14.4" width="26" height="3.6" rx="1.8" fill={fillUrl} stroke={stroke} strokeWidth="0.9" />
          {/* Side brass columns */}
          <line x1="-10.5" y1="-14.5" x2="-10.5" y2="14.5" stroke={stroke} strokeWidth="1.5" />
          <line x1="10.5" y1="-14.5" x2="10.5" y2="14.5" stroke={stroke} strokeWidth="1.5" />
          {/* Hourglass bulbs */}
          <path
            d="M-8,-14.4 L8,-14.4 C8,-6 2.5,-2 0,0 C2.5,2 8,6 8,14.4 L-8,14.4 C-8,6 -2.5,2 0,0 C-2.5,-2 -8,-6 -8,-14.4 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Sand stream & mounds */}
          <path d="M-4.8,-9 L4.8,-9 L0,-2.5 Z" fill={accentFill} />
          <path d="M-5.5,13.4 L5.5,13.4 L0,6.5 Z" fill={accentFill} />
          <line x1="0" y1="-1" x2="0" y2="7" stroke={stroke} strokeWidth="1.1" strokeDasharray="1.5 1.5" />
        </g>
      );

    // 14. 夜貓棋士 — Regal crescent moon with perched owl & night stars
    case 'badge-night-owl':
      return (
        <g>
          {/* Sculpted crescent moon */}
          <path
            d="M4,-18 C-7,-17 -16,-9 -16,1 C-16,12 -7,19 4,19 C10,19 15,16 18,12 C12,14 6,13 2,9 C-3,4 -3,-5 2,-11 C5,-14 9,-16 13,-16 C10,-18 7,-18 4,-18 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Perched owl silhouette on the right */}
          <path
            d="M5,-5 L7,-9 L10,-6 L13,-9 L15,-5 C16,-1 15,5 12,9 L10,12 L8,9 C5,5 4,-1 5,-5 Z"
            fill={accentFill}
            stroke={stroke}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* Owl gleaming eyes */}
          <circle cx="8.2" cy="-2.2" r="1.2" fill={stroke} />
          <circle cx="11.8" cy="-2.2" r="1.2" fill={stroke} />
          {/* Constellation stars */}
          <path d={buildStarPath(-1, -10, 3.6, 1.5)} fill={stroke} />
          <circle cx="15" cy="-14" r="1.4" fill={stroke} />
        </g>
      );

    // 15. 棋逢對手 — Twin carved chess knights facing off across a clash star
    case 'badge-worthy-rival':
    default:
      return (
        <g>
          {/* Left Knight */}
          <path
            d="M-16,15 L-4,15 L-5,10 C-5,4 -7,0 -4,-3 L-2,-2 L-1,-7 L-6,-13 L-9,-16 L-10,-12 C-14,-9 -16,-4 -15,3 L-13,10 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
          {/* Right Knight (mirrored) */}
          <path
            d="M16,15 L4,15 L5,10 C5,4 7,0 4,-3 L2,-2 L1,-7 L6,-13 L9,-16 L10,-12 C14,-9 16,-4 15,3 L13,10 Z"
            fill={fillUrl}
            stroke={stroke}
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
          {/* Shared clash spark between them */}
          <path d={buildStarPath(0, -12, 4.8, 1.9)} fill={accentFill} stroke={stroke} strokeWidth="0.7" />
          {/* Base pedestal bar */}
          <rect x="-17" y="14.5" width="34" height="3.2" rx="1.6" fill={accentFill} stroke={stroke} strokeWidth="0.8" />
        </g>
      );
  }
}

export function MedalArt({ badgeId, tier, size = 'md', className = '' }: MedalArtProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const p = TIER_PALETTES[tier];

  return (
    <svg
      viewBox="0 0 120 148"
      className={`${SIZE_CLASSES[size]} shrink-0 select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* Realistic multi-stop metallic luster gradient */}
        <linearGradient id={`${uid}-metal`} x1="12%" y1="6%" x2="88%" y2="94%">
          <stop offset="0%" stopColor={p.metalStops[0]} />
          <stop offset="18%" stopColor={p.metalStops[1]} />
          <stop offset="36%" stopColor={p.metalStops[2]} />
          <stop offset="52%" stopColor={p.metalStops[3]} />
          <stop offset="68%" stopColor={p.metalStops[4]} />
          <stop offset="85%" stopColor={p.metalStops[5]} />
          <stop offset="100%" stopColor={p.metalStops[6]} />
        </linearGradient>

        {/* Cross-angle beveled metallic gradient for inner ring contrast */}
        <linearGradient id={`${uid}-metal-rev`} x1="88%" y1="10%" x2="12%" y2="90%">
          <stop offset="0%" stopColor={p.metalStops[2]} />
          <stop offset="35%" stopColor={p.metalStops[3]} />
          <stop offset="70%" stopColor={p.metalStops[5]} />
          <stop offset="100%" stopColor={p.metalStops[0]} />
        </linearGradient>

        {/* Raised embossed relief emblem metallic gradient */}
        <linearGradient id={`${uid}-emblem`} x1="20%" y1="10%" x2="80%" y2="92%">
          <stop offset="0%" stopColor={p.emblemLight} />
          <stop offset="48%" stopColor={p.emblemMid} />
          <stop offset="100%" stopColor={p.emblemDark} />
        </linearGradient>

        {/* Cloisonné inner enamel radial depth */}
        <radialGradient id={`${uid}-field`} cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor={p.innerFieldCenter} />
          <stop offset="58%" stopColor={p.innerFieldMid} />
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

        {/* Diagonal metallic polish gleam */}
        <linearGradient id={`${uid}-sheen`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="38%" stopColor="#FFFFFF" stopOpacity={p.sheenOpacity} />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Physical drop shadow for the hanging medallion */}
        <filter id={`${uid}-shadow`} x="-18%" y="-12%" width="136%" height="134%">
          <feDropShadow dx="0" dy="4" stdDeviation="3.2" floodColor="#1A0E04" floodOpacity="0.32" />
        </filter>

        {/* Die-struck embossed shadow under the center relief emblem */}
        <filter id={`${uid}-emboss`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0.8" dy="1.8" stdDeviation="1.2" floodColor={p.emblemShadow} floodOpacity="0.72" />
        </filter>

        <clipPath id={`${uid}-disc-clip`}>
          <circle cx="60" cy="96" r="41" />
        </clipPath>
      </defs>

      <g filter={`url(#${uid}-shadow)`}>
        {/* 1. PLEATED CEREMONIAL SILK RIBBON */}
        <g>
          {/* Left & right angled silk folds */}
          <path
            d="M27,9 L56,9 L59,45 L39,45 Z"
            fill={`url(#${uid}-ribbon)`}
            stroke={p.ribbonDark}
            strokeWidth="0.8"
          />
          <path
            d="M93,9 L64,9 L61,45 L81,45 Z"
            fill={`url(#${uid}-ribbon)`}
            stroke={p.ribbonDark}
            strokeWidth="0.8"
          />
          {/* Front center overlapping drape */}
          <path
            d="M36,9 L84,9 L77,44 L43,44 Z"
            fill={`url(#${uid}-ribbon)`}
            stroke={p.ribbonDark}
            strokeWidth="0.7"
          />
          {/* Brocade silk stripes */}
          <path d="M44,9 L48,44" stroke={p.ribbonStripeEdge} strokeWidth="5.4" opacity="0.75" />
          <path d="M44,9 L48,44" stroke={p.ribbonStripe} strokeWidth="3.2" />
          <path d="M76,9 L72,44" stroke={p.ribbonStripeEdge} strokeWidth="5.4" opacity="0.75" />
          <path d="M76,9 L72,44" stroke={p.ribbonStripe} strokeWidth="3.2" />
          {/* Center gold/silver fine pinstripe on gold & silver tiers */}
          {(tier === 'gold' || tier === 'silver') && (
            <line x1="60" y1="9" x2="60" y2="44" stroke={p.ribbonStripe} strokeWidth="2.4" opacity="0.9" />
          )}
          {/* Subtle pleated shadow fold lines */}
          <path d="M36,9 L43,44 M84,9 L77,44" stroke="#000000" strokeWidth="1.2" opacity="0.22" />
          <path d="M30,12 L90,12" stroke="#000000" strokeWidth="1.4" opacity="0.24" />

          {/* Top metallic pin mounting bar */}
          <rect
            x="23"
            y="4"
            width="74"
            height="7.2"
            rx="3.6"
            fill={`url(#${uid}-metal)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.9"
          />
          <line x1="27" y1="6.1" x2="93" y2="6.1" stroke="#FFFFFF" strokeWidth="0.9" opacity="0.55" strokeLinecap="round" />
        </g>

        {/* 2. SCULPTED SUSPENSION CLASP BAR & JUMP RING */}
        <g>
          {/* Jump ring linking clasp to medallion */}
          <circle
            cx="60"
            cy="52.5"
            r="6.2"
            fill="none"
            stroke={`url(#${uid}-metal)`}
            strokeWidth="3.4"
          />
          <circle cx="60" cy="52.5" r="6.2" fill="none" stroke={p.metalRimStroke} strokeWidth="0.7" />

          {/* Ornate suspension clasp bar */}
          <path
            d="M37,41.5 C37,39.8 38.6,38.5 40.5,38.5 L79.5,38.5 C81.4,38.5 83,39.8 83,41.5 L83,45.5 C83,47.2 81.4,48.5 79.5,48.5 L67,48.5 L60,51 L53,48.5 L40.5,48.5 C38.6,48.5 37,47.2 37,45.5 Z"
            fill={`url(#${uid}-metal)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.9"
          />
          {/* Clasp inner highlight groove */}
          <line x1="41" y1="41" x2="79" y2="41" stroke="#FFFFFF" strokeWidth="0.8" opacity="0.55" strokeLinecap="round" />

          {/* Tier stars mounted right on the clasp bar */}
          {p.starCount === 3 && (
            <>
              <path d={buildStarPath(49, 43.6, 3.1, 1.35)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.45" />
              <path d={buildStarPath(60, 43.6, 3.7, 1.6)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.45" />
              <path d={buildStarPath(71, 43.6, 3.1, 1.35)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.45" />
            </>
          )}
          {p.starCount === 2 && (
            <>
              <path d={buildStarPath(54, 43.6, 3.3, 1.45)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.45" />
              <path d={buildStarPath(66, 43.6, 3.3, 1.45)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.45" />
            </>
          )}
          {p.starCount === 1 && (
            <path d={buildStarPath(60, 43.6, 3.4, 1.5)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.45" />
          )}
        </g>

        {/* 3. MEDALLION OUTER CROWN SILHOUETTE (DISTINCT PER TIER) */}
        <g>
          {/* Medallion top eyelet loop */}
          <rect
            x="55"
            y="50.5"
            width="10"
            height="8"
            rx="3.5"
            fill={`url(#${uid}-metal)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.85"
          />

          {/* Gold: 16-point Imperial Sunburst Crown */}
          {tier === 'gold' && (
            <path
              d={GOLD_SUNBURST_PATH}
              fill={`url(#${uid}-metal)`}
              stroke={p.metalRimStroke}
              strokeWidth="1"
              strokeLinejoin="round"
            />
          )}

          {/* Silver: 8-point Faceted Sterling Star-Shield Rim */}
          {tier === 'silver' && (
            <path
              d={SILVER_OCTAGON_STAR}
              fill={`url(#${uid}-metal)`}
              stroke={p.metalRimStroke}
              strokeWidth="1"
              strokeLinejoin="round"
            />
          )}

          {/* Bronze: Heavy Cast Antique Rim */}
          {tier === 'bronze' && (
            <circle
              cx="60"
              cy="96"
              r="43"
              fill={`url(#${uid}-metal)`}
              stroke={p.metalRimStroke}
              strokeWidth="1.2"
            />
          )}

          {/* Locked: Oxidized Iron Blank Rim */}
          {tier === 'locked' && (
            <circle
              cx="60"
              cy="96"
              r="41.5"
              fill={`url(#${uid}-metal)`}
              stroke={p.metalRimStroke}
              strokeWidth="1.2"
            />
          )}

          {/* Main beveled coin disc */}
          <circle
            cx="60"
            cy="96"
            r="40.5"
            fill={`url(#${uid}-metal)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.9"
          />

          {/* Reversed inner bevel for crisp 3D stepped coin edge */}
          <circle
            cx="60"
            cy="96"
            r="36.8"
            fill={`url(#${uid}-metal-rev)`}
            stroke={p.metalRimStroke}
            strokeWidth="0.7"
          />

          {/* Milled coin reeding or Bronze pearl bead border */}
          {tier === 'bronze' ? (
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
              cx="60"
              cy="96"
              r="38.7"
              fill="none"
              stroke={tier === 'locked' ? '#2A2724' : p.metalRimStroke}
              strokeWidth="1.6"
              strokeDasharray={tier === 'locked' ? '3.5 3.5' : '1.4 2.1'}
              opacity={tier === 'locked' ? 0.5 : 0.72}
            />
          )}

          {/* Sculpted Laurel Wreath on Gold (full) and Silver (lower sprigs) */}
          {(tier === 'gold' || tier === 'silver') && (
            <LaurelWreath color={p.wreathColor} highlight={p.wreathHighlight} full={tier === 'gold'} />
          )}

          {/* Inner Cloisonné Enamel Medallion Dish */}
          <circle
            cx="60"
            cy="96"
            r="29.4"
            fill={`url(#${uid}-field)`}
            stroke={p.metalRimStroke}
            strokeWidth="1.2"
          />
          {/* Inner metallic lip ring */}
          <circle
            cx="60"
            cy="96"
            r="28.1"
            fill="none"
            stroke={p.emblemLight}
            strokeWidth="0.7"
            opacity={tier === 'locked' ? 0.25 : 0.65}
          />

          {/* Subtle Guilloché sunburst engraving inside Gold & Silver enamel dish */}
          {tier !== 'locked' && (
            <g opacity={tier === 'gold' ? 0.2 : 0.14} pointerEvents="none">
              {Array.from({ length: 16 }, (_, idx) => {
                const a = (Math.PI * 2 * idx) / 16;
                return (
                  <line
                    key={idx}
                    x1={(60 + Math.cos(a) * 8).toFixed(1)}
                    y1={(96 + Math.sin(a) * 8).toFixed(1)}
                    x2={(60 + Math.cos(a) * 27.5).toFixed(1)}
                    y2={(96 + Math.sin(a) * 27.5).toFixed(1)}
                    stroke={p.emblemLight}
                    strokeWidth="0.8"
                  />
                );
              })}
            </g>
          )}

          {/* 4. BESPOKE DIE-STRUCK RELIEF EMBLEM */}
          <g
            transform="translate(60, 96)"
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

          {/* 5. SPECULAR POLISHED LIGHT SWEEP */}
          <g clipPath={`url(#${uid}-disc-clip)`} pointerEvents="none">
            <rect
              x="12"
              y="48"
              width="96"
              height="96"
              fill={`url(#${uid}-sheen)`}
            />
          </g>

          {/* 6. BOTTOM ENGRAVED TIER CARTOUCHE PLAQUE */}
          <g>
            <rect
              x="44"
              y="129.5"
              width="32"
              height="11.5"
              rx="5.75"
              fill={`url(#${uid}-metal)`}
              stroke={p.metalRimStroke}
              strokeWidth="0.95"
            />
            {tier === 'locked' ? (
              /* Miniature engraved padlock on locked plaque */
              <g transform="translate(60, 135.2)">
                <path
                  d="M-2.2,-1 L-2.2,-2.4 A2.2,2.2 0 0,1 2.2,-2.4 L2.2,-1"
                  fill="none"
                  stroke="#2B2723"
                  strokeWidth="1.1"
                />
                <rect x="-3.4" y="-1" width="6.8" height="4.4" rx="1" fill="#2B2723" />
              </g>
            ) : (
              /* Crisp raised Roman / Star crest markers on lower plaque */
              <g>
                {p.starCount === 3 && (
                  <>
                    <path d={buildStarPath(52, 135.2, 2.7, 1.15)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.4" />
                    <path d={buildStarPath(60, 135.2, 3.3, 1.4)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.4" />
                    <path d={buildStarPath(68, 135.2, 2.7, 1.15)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.4" />
                  </>
                )}
                {p.starCount === 2 && (
                  <>
                    <path d={buildStarPath(55.5, 135.2, 2.9, 1.25)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.4" />
                    <path d={buildStarPath(64.5, 135.2, 2.9, 1.25)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.4" />
                  </>
                )}
                {p.starCount === 1 && (
                  <path d={buildStarPath(60, 135.2, 3.1, 1.35)} fill={p.starFill} stroke={p.metalRimStroke} strokeWidth="0.4" />
                )}
              </g>
            )}

            {/* Tarnished Fracture Crack Overlay for Previously Earned & Lost Medals */}
            {tier === 'lost' && (
              <g clipPath={`url(#${uid}-disc-clip)`}>
                {/* Subtle crimson patina veil */}
                <circle cx="60" cy="96" r="41" fill="#3D080E" opacity="0.18" />
                {/* Primary diagonal forged fracture */}
                <path
                  d="M34,62 L49,78 L45,89 L61,100 L57,112 L75,131"
                  fill="none"
                  stroke="#180406"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M35.2,61.6 L50.2,77.6 L46.2,88.6 L62.2,99.6 L58.2,111.6 L76.2,130.6"
                  fill="none"
                  stroke="#F2B1A2"
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.72"
                />
                {/* Secondary splinter branch */}
                <path
                  d="M61,100 L77,94 L88,99"
                  fill="none"
                  stroke="#180406"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M61.6,99.3 L77.4,93.3 L88.2,98.3"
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
    </svg>
  );
}

/**
 * Compact miniature medal disc for Gold / Silver / Bronze / Lost tier counters and inline tier rows.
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
    <svg viewBox="0 0 28 32" className={`shrink-0 inline-block ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-mini`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor={p.metalStops[1]} />
          <stop offset="38%" stopColor={p.metalStops[2]} />
          <stop offset="72%" stopColor={p.metalStops[3]} />
          <stop offset="100%" stopColor={p.metalStops[0]} />
        </linearGradient>
      </defs>
      {/* Top ribbon */}
      <path d="M8,1 L20,1 L18,10 L10,10 Z" fill={p.ribbonMain} stroke={p.ribbonDark} strokeWidth="0.6" />
      <line x1="14" y1="1" x2="14" y2="10" stroke={p.ribbonStripe} strokeWidth="2.2" />
      {/* Medal coin */}
      <circle cx="14" cy="19.5" r="10.5" fill={`url(#${uid}-mini)`} stroke={p.metalRimStroke} strokeWidth="1.1" />
      <circle cx="14" cy="19.5" r="7.4" fill={p.innerFieldMid} stroke={p.emblemLight} strokeWidth="0.7" />
      {tier === 'lost' ? (
        <path
          d="M9.5,13.5 L14.5,18.8 L12.8,21.5 L18.2,26"
          fill="none"
          stroke="#F2B1A2"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path d={buildStarPath(14, 19.5, 4.4, 1.9)} fill={p.starFill} />
      )}
    </svg>
  );
}
