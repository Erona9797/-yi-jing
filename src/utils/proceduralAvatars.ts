/**
 * High-complexity, richly textured procedural fine-art & atmospheric avatar generator.
 * Replaces flat minimalist vector icons with intricately layered painterly/photographic scenes
 * featuring fractal atmospheric clouds & film grain (feTurbulence), volumetric optical bokeh
 * (feGaussianBlur), multi-plane perspective ridges, lit architectural window grids, deep-space
 * ionized nebulae, Song-dynasty misty ink-wash landscapes, and sunlit botanical macro compositions.
 *
 * Generates 520 strictly unique, zero-duplicate artworks across 6 realistic artistic genres.
 */

function svgUri(svg: string): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.trim())}`;
}

/** Deterministic PRNG (Mulberry32) so every index renders a stable, unique intricate composition. */
function makeRng(seed: number): () => number {
  let a = (seed + 0x6d2b79f5) | 0;
  return () => {
    a = Math.imul(a ^ (a >>> 15), a | 1);
    a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  };
}

function f1(n: number): string {
  return n.toFixed(1);
}

// ============================================================================
// 1. ALPINE & FJORD ATMOSPHERIC LANDSCAPES (90 unique)
//    Multi-plane snow crags, spruce forest silhouettes, fractal clouds, glacial water shimmer
// ============================================================================
const ALPINE_PALETTES: Array<{
  skyTop: string;
  skyMid: string;
  skyLow: string;
  sun: string;
  glow: string;
  farPeak: string;
  midPeak: string;
  nearPeak: string;
  snow: string;
  waterTop: string;
  waterBot: string;
  pine: string;
}> = [
  { skyTop: '#0F1C36', skyMid: '#3C5B8A', skyLow: '#F4B886', sun: '#FFF5D6', glow: '#FFB870', farPeak: '#566A8F', midPeak: '#35486A', nearPeak: '#1E2C44', snow: '#F7EDE2', waterTop: '#2D486E', waterBot: '#111E33', pine: '#0F1A28' },
  { skyTop: '#1A1738', skyMid: '#7A3E65', skyLow: '#F6A77A', sun: '#FFE7B3', glow: '#FF8A5B', farPeak: '#6E4C73', midPeak: '#472D54', nearPeak: '#271734', snow: '#FFE5D8', waterTop: '#4A3154', waterBot: '#1A1026', pine: '#180E22' },
  { skyTop: '#0A2233', skyMid: '#1C5B73', skyLow: '#8ED1C6', sun: '#ECFFF9', glow: '#6CE5C2', farPeak: '#2D697A', midPeak: '#1C4A5C', nearPeak: '#0F2E3D', snow: '#E7F9F5', waterTop: '#1B5263', waterBot: '#091E2A', pine: '#091F29' },
  { skyTop: '#16263A', skyMid: '#486C8C', skyLow: '#DCE8F2', sun: '#FFFFFF', glow: '#B8D8F8', farPeak: '#6C849E', midPeak: '#445C75', nearPeak: '#26384C', snow: '#F6FAFF', waterTop: '#3B5773', waterBot: '#17283A', pine: '#142230' },
  { skyTop: '#26181A', skyMid: '#8C3B2E', skyLow: '#F2BC6B', sun: '#FFF2C6', glow: '#F59242', farPeak: '#73453E', midPeak: '#4E2A28', nearPeak: '#2D1617', snow: '#FDE8D2', waterTop: '#5E322C', waterBot: '#211011', pine: '#1C0D0E' },
  { skyTop: '#091322', skyMid: '#13314B', skyLow: '#3D7A7E', sun: '#D9FFF2', glow: '#5AF0B5', farPeak: '#1E4659', midPeak: '#132E3E', nearPeak: '#0B1C28', snow: '#D5F0EC', waterTop: '#14384A', waterBot: '#07131D', pine: '#06121A' },
  { skyTop: '#24344D', skyMid: '#5F7794', skyLow: '#E5C6A8', sun: '#FFF6E0', glow: '#F2BE8A', farPeak: '#6E7D96', midPeak: '#4A576E', nearPeak: '#2B3547', snow: '#FBF2E6', waterTop: '#4A5C75', waterBot: '#1E2838', pine: '#19222E' },
  { skyTop: '#1C2E24', skyMid: '#4D735D', skyLow: '#E8D5A7', sun: '#FFF9DF', glow: '#E6C27A', farPeak: '#526B5C', midPeak: '#344A3E', nearPeak: '#1D2E25', snow: '#F5F0E1', waterTop: '#3A5448', waterBot: '#16261E', pine: '#101F17' },
  { skyTop: '#211530', skyMid: '#52346B', skyLow: '#D993B4', sun: '#FFE8F2', glow: '#E878A8', farPeak: '#5E4278', midPeak: '#3B2652', nearPeak: '#221433', snow: '#FAEBF2', waterTop: '#422B5C', waterBot: '#190E29', pine: '#140B21' },
  { skyTop: '#0E1F2E', skyMid: '#2D5875', skyLow: '#E6B27E', sun: '#FFF3D4', glow: '#F5A562', farPeak: '#3E607A', midPeak: '#264157', nearPeak: '#152838', snow: '#F7ECE0', waterTop: '#284961', waterBot: '#0F1E2B', pine: '#0C1A24' },
];

function buildRidgePath(
  rng: () => number,
  baseY: number,
  peakMin: number,
  peakMax: number,
  segments: number
): { path: string; points: Array<[number, number]> } {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= segments; i++) {
    const x = (i / segments) * 256;
    const arch = Math.sin((i / segments) * Math.PI);
    const y = baseY - (peakMin + rng() * (peakMax - peakMin)) * (0.35 + 0.65 * arch);
    pts.push([x, y]);
  }
  const body = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${f1(x)},${f1(y)}`).join(' ');
  return { path: `${body} L256,256 L0,256 Z`, points: pts };
}

function buildAlpineScenic(index: number): string {
  const rng = makeRng(1000 + index * 97);
  const p = ALPINE_PALETTES[index % ALPINE_PALETTES.length];
  const uid = `alp${index}`;
  const sunX = 48 + rng() * 160;
  const sunY = 44 + rng() * 58;
  const horizonY = 152 + rng() * 18;
  const hasAurora = index % 5 === 2;

  const far = buildRidgePath(rng, horizonY, 28, 66, 14);
  const mid = buildRidgePath(rng, horizonY + 4, 18, 52, 16);
  const near = buildRidgePath(rng, horizonY + 10, 8, 34, 18);

  // Serrated snow ridges clinging to upper faces of far & mid peaks
  const snowCaps = far.points
    .slice(1, -1)
    .map(([x, y], idx) => {
      if (idx % 2 === 1 && y > horizonY - 38) return '';
      const w = 10 + rng() * 14;
      const h = 9 + rng() * 14;
      return `<polygon points="${f1(x)},${f1(y)} ${f1(x - w * 0.6)},${f1(y + h)} ${f1(x - w * 0.1)},${f1(y + h * 0.72)} ${f1(x + w * 0.55)},${f1(y + h * 1.05)}" fill="${p.snow}" opacity="${f1(0.45 + rng() * 0.4)}"/>`;
    })
    .join('');

  // Layered foreground spruce/pine silhouettes along left & right shore
  const pines: string[] = [];
  for (let i = 0; i < 26; i++) {
    const side = i < 13 ? rng() * 98 : 158 + rng() * 98;
    const h = 16 + rng() * 34;
    const w = 5 + rng() * 6;
    const baseY = horizonY + 14 + rng() * 52;
    pines.push(
      `<path d="M${f1(side)},${f1(baseY - h)} L${f1(side - w * 0.55)},${f1(baseY - h * 0.55)} L${f1(side - w * 0.25)},${f1(baseY - h * 0.58)} L${f1(side - w * 0.85)},${f1(baseY - h * 0.22)} L${f1(side - w * 0.4)},${f1(baseY - h * 0.25)} L${f1(side - w)},${f1(baseY)} L${f1(side + w)},${f1(baseY)} L${f1(side + w * 0.4)},${f1(baseY - h * 0.25)} L${f1(side + w * 0.85)},${f1(baseY - h * 0.22)} L${f1(side + w * 0.25)},${f1(baseY - h * 0.58)} L${f1(side + w * 0.55)},${f1(baseY - h * 0.55)} Z" fill="${p.pine}" opacity="${f1(0.75 + rng() * 0.25)}"/>`
    );
  }

  // Shimmering horizontal specular water ripples below the sun
  const ripples: string[] = [];
  for (let i = 0; i < 24; i++) {
    const ry = horizonY + 6 + i * 3.8 + rng() * 2;
    if (ry > 252) break;
    const rw = (12 + (i * 2.2) + rng() * 26) * (0.65 + rng() * 0.5);
    const rx = sunX - rw / 2 + (rng() - 0.5) * (10 + i * 1.4);
    ripples.push(
      `<rect x="${f1(rx)}" y="${f1(ry)}" width="${f1(rw)}" height="${f1(1.1 + rng() * 1.4)}" rx="1" fill="${i % 3 === 0 ? p.sun : p.glow}" opacity="${f1(0.18 + (1 - i / 26) * 0.55)}"/>`
    );
  }

  const auroraMarkup = hasAurora
    ? `<path d="M-10,64 C44,18 98,92 152,38 C196,-4 228,68 272,24 L272,88 C216,112 162,74 114,108 C64,132 24,88 -10,110 Z" fill="url(#${uid}au)" filter="url(#${uid}bl)" opacity="0.62"/>`
    : '';

  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <defs>
      <linearGradient id="${uid}sk" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.skyTop}"/>
        <stop offset="48%" stop-color="${p.skyMid}"/>
        <stop offset="100%" stop-color="${p.skyLow}"/>
      </linearGradient>
      <radialGradient id="${uid}sg" cx="${f1(sunX / 256)}" cy="${f1(sunY / 256)}" r="0.52">
        <stop offset="0%" stop-color="${p.sun}" stop-opacity="0.95"/>
        <stop offset="22%" stop-color="${p.glow}" stop-opacity="0.55"/>
        <stop offset="65%" stop-color="${p.glow}" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="${p.skyMid}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}wt" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.skyLow}" stop-opacity="0.65"/>
        <stop offset="28%" stop-color="${p.waterTop}"/>
        <stop offset="100%" stop-color="${p.waterBot}"/>
      </linearGradient>
      <linearGradient id="${uid}mt" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.skyLow}" stop-opacity="0"/>
        <stop offset="100%" stop-color="${p.skyLow}" stop-opacity="0.52"/>
      </linearGradient>
      <linearGradient id="${uid}au" x1="0" y1="0" x2="1" y2="0.4">
        <stop offset="0%" stop-color="#38F2B0" stop-opacity="0.1"/>
        <stop offset="35%" stop-color="#4EF5C4" stop-opacity="0.85"/>
        <stop offset="70%" stop-color="#8B6BFF" stop-opacity="0.7"/>
        <stop offset="100%" stop-color="#38F2B0" stop-opacity="0.1"/>
      </linearGradient>
      <filter id="${uid}cl" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="${f1(0.014 + rng() * 0.012)} ${f1(0.032 + rng() * 0.018)}" numOctaves="4" seed="${index + 17}"/>
        <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 0.96  0 0 0 0 0.9  0 0 0 0.36 -0.14"/>
      </filter>
      <filter id="${uid}gr">
        <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="2" seed="${index + 99}"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.48  0 0 0 0 0.45  0 0 0 0.09 0"/>
      </filter>
      <filter id="${uid}bl"><feGaussianBlur stdDeviation="7"/></filter>
    </defs>
    <rect width="256" height="256" fill="url(#${uid}sk)"/>
    <rect width="256" height="${f1(horizonY)}" fill="url(#${uid}sg)"/>
    ${auroraMarkup}
    <rect width="256" height="${f1(horizonY - 8)}" filter="url(#${uid}cl)" opacity="0.78"/>
    <circle cx="${f1(sunX)}" cy="${f1(sunY)}" r="${f1(12 + rng() * 9)}" fill="${p.sun}" opacity="0.92"/>
    <path d="${far.path}" fill="${p.farPeak}"/>
    ${snowCaps}
    <rect y="${f1(horizonY - 38)}" width="256" height="40" fill="url(#${uid}mt)"/>
    <path d="${mid.path}" fill="${p.midPeak}" opacity="0.94"/>
    <path d="${near.path}" fill="${p.nearPeak}" opacity="0.96"/>
    <rect y="${f1(horizonY)}" width="256" height="${f1(256 - horizonY)}" fill="url(#${uid}wt)"/>
    <g transform="translate(0,${f1(horizonY * 2)}) scale(1,-0.55)" opacity="0.28">
      <path d="${far.path}" fill="${p.midPeak}"/>
      <path d="${mid.path}" fill="${p.nearPeak}"/>
    </g>
    ${ripples.join('')}
    ${pines.join('')}
    <rect width="256" height="256" filter="url(#${uid}gr)"/>
  </svg>`);
}

// ============================================================================
// 2. SONG-DYNASTY MISTY INK-WASH & PAVILION MASTERPIECES (85 unique)
//    Textured Xuan paper, 6 receding mist-shrouded peaks, waterfalls, cliff pagoda, glowing sampan
// ============================================================================
const INK_PALETTES = [
  { paperTop: '#EFE7D6', paperBot: '#D8CCB4', sun: '#C94E35', mist: '#F4EDE0', ink1: '#7D8785', ink2: '#4F5C5B', ink3: '#2C3738', ink4: '#171E20', lantern: '#FFB84D' },
  { paperTop: '#E6ECEB', paperBot: '#C4D2D1', sun: '#D16D43', mist: '#EEF4F3', ink1: '#6D858A', ink2: '#3F5A63', ink3: '#223840', ink4: '#101F24', lantern: '#FFC966' },
  { paperTop: '#F2E5D3', paperBot: '#DEC3A2', sun: '#B83A28', mist: '#F7EFE2', ink1: '#8C7A68', ink2: '#5E4E40', ink3: '#382E26', ink4: '#1D1713', lantern: '#FFAE42' },
  { paperTop: '#E5E3EA', paperBot: '#C6C3D4', sun: '#C85A5A', mist: '#F0EEF5', ink1: '#73708A', ink2: '#4B4763', ink3: '#2B283D', ink4: '#161421', lantern: '#FFD27A' },
  { paperTop: '#E4EBE0', paperBot: '#C2D1BC', sun: '#C65237', mist: '#EFF5EC', ink1: '#687D6B', ink2: '#405746', ink3: '#233629', ink4: '#111E16', lantern: '#FFC15E' },
  { paperTop: '#F0DFCA', paperBot: '#CFA982', sun: '#B63E24', mist: '#F6E8D6', ink1: '#8A6B52', ink2: '#5E4431', ink3: '#3A281C', ink4: '#1F140D', lantern: '#FFCE73' },
];

function buildInkMasterpiece(index: number): string {
  const rng = makeRng(2500 + index * 113);
  const p = INK_PALETTES[index % INK_PALETTES.length];
  const uid = `ink${index}`;
  const sunX = 52 + rng() * 152;
  const sunY = 44 + rng() * 44;
  const waterY = 176 + rng() * 16;

  // 4 organic karst peak silhouettes
  const makeKarst = (yBase: number, amp: number, count: number) => {
    let d = `M-8,${f1(yBase + 40)} L-8,${f1(yBase)}`;
    for (let i = 0; i < count; i++) {
      const x1 = (i / count) * 268;
      const xm = ((i + 0.45 + rng() * 0.2) / count) * 268;
      const x2 = ((i + 1) / count) * 268;
      const pk = yBase - (0.35 + rng() * 0.65) * amp;
      d += ` Q${f1(x1 + 10)},${f1(pk + amp * 0.22)} ${f1(xm)},${f1(pk)} Q${f1(x2 - 8)},${f1(pk + amp * 0.35)} ${f1(x2)},${f1(yBase - rng() * 16)}`;
    }
    return `${d} L268,256 L-8,256 Z`;
  };

  const k1 = makeKarst(132, 74, 4);
  const k2 = makeKarst(152, 62, 5);
  const k3 = makeKarst(172, 46, 4);

  // Delicate waterfall threads plunging from mid peak
  const wfX = 68 + rng() * 118;
  const wfY = 112 + rng() * 22;
  const waterfall = [0, 2.2, 4.5].map(
    (dx, i) => `<path d="M${f1(wfX + dx)},${f1(wfY)} Q${f1(wfX + dx + (rng() - 0.5) * 3)},${f1(wfY + 34)} ${f1(wfX + dx * 1.3)},${f1(waterY - 4)}" stroke="${p.mist}" stroke-width="${f1(1.8 - i * 0.4)}" fill="none" opacity="${f1(0.75 - i * 0.18)}"/>`
  ).join('');

  // Multi-eave Song pagoda perched on promontory
  const pagX = wfX < 128 ? 174 + rng() * 34 : 44 + rng() * 36;
  const pagY = 128 + rng() * 16;
  const pagoda = `
    <g fill="${p.ink4}" opacity="0.92">
      <rect x="${f1(pagX - 7)}" y="${f1(pagY)}" width="14" height="24"/>
      <path d="M${f1(pagX - 18)},${f1(pagY + 2)} Q${f1(pagX)},${f1(pagY - 7)} ${f1(pagX + 18)},${f1(pagY + 2)} L${f1(pagX + 12)},${f1(pagY + 6)} L${f1(pagX - 12)},${f1(pagY + 6)} Z"/>
      <path d="M${f1(pagX - 14)},${f1(pagY - 7)} Q${f1(pagX)},${f1(pagY - 15)} ${f1(pagX + 14)},${f1(pagY - 7)} L${f1(pagX + 9)},${f1(pagY - 3)} L${f1(pagX - 9)},${f1(pagY - 3)} Z"/>
      <path d="M${f1(pagX - 10)},${f1(pagY - 16)} Q${f1(pagX)},${f1(pagY - 23)} ${f1(pagX + 10)},${f1(pagY - 16)} Z"/>
      <line x1="${f1(pagX)}" y1="${f1(pagY - 27)}" x2="${f1(pagX)}" y2="${f1(pagY - 17)}" stroke="${p.ink4}" stroke-width="1.6"/>
      <rect x="${f1(pagX - 2)}" y="${f1(pagY + 9)}" width="4" height="6" fill="${p.lantern}" opacity="0.9"/>
    </g>
  `;

  // Gnarled pine branch & layered needle clusters in top corner
  const leftBranch = index % 2 === 0;
  const bx = leftBranch ? -4 : 260;
  const dir = leftBranch ? 1 : -1;
  const needles: string[] = [];
  for (let i = 0; i < 14; i++) {
    const nx = bx + dir * (20 + rng() * 76);
    const ny = 18 + rng() * 44;
    needles.push(`<ellipse cx="${f1(nx)}" cy="${f1(ny)}" rx="${f1(10 + rng() * 11)}" ry="${f1(3.2 + rng() * 2.8)}" transform="rotate(${f1((rng() - 0.5) * 32)} ${f1(nx)} ${f1(ny)})" fill="${p.ink4}" opacity="${f1(0.72 + rng() * 0.25)}"/>`);
  }

  // Drifting sampan boat with glowing lantern + water reflections
  const boatX = 86 + rng() * 84;
  const boatY = waterY + 26 + rng() * 24;
  const boat = `
    <g>
      <circle cx="${f1(boatX + 12)}" cy="${f1(boatY - 9)}" r="12" fill="url(#${uid}lg)"/>
      <path d="M${f1(boatX - 22)},${f1(boatY)} Q${f1(boatX)},${f1(boatY + 7)} ${f1(boatX + 24)},${f1(boatY - 1)} L${f1(boatX + 16)},${f1(boatY + 5)} L${f1(boatX - 16)},${f1(boatY + 5)} Z" fill="${p.ink4}"/>
      <path d="M${f1(boatX - 9)},${f1(boatY)} Q${f1(boatX - 2)},${f1(boatY - 11)} ${f1(boatX + 7)},${f1(boatY)} Z" fill="${p.ink3}"/>
      <circle cx="${f1(boatX + 12)}" cy="${f1(boatY - 9)}" r="2.2" fill="${p.lantern}"/>
      <ellipse cx="${f1(boatX + 12)}" cy="${f1(boatY + 11)}" rx="10" ry="1.8" fill="${p.lantern}" opacity="0.45"/>
      <ellipse cx="${f1(boatX + 10)}" cy="${f1(boatY + 17)}" rx="6" ry="1.2" fill="${p.lantern}" opacity="0.28"/>
    </g>
  `;

  // Distant wild geese in V-formation
  const gx = 40 + rng() * 160;
  const gy = 34 + rng() * 44;
  const birds = [0, 1, 2, 3, 4].map((b) => {
    const x = gx + b * 9 - (b % 2) * 3;
    const y = gy + Math.abs(b - 2) * 4.5;
    return `<path d="M${f1(x - 4)},${f1(y + 1)} Q${f1(x - 1.5)},${f1(y - 2)} ${f1(x)},${f1(y)} Q${f1(x + 1.5)},${f1(y - 2)} ${f1(x + 4)},${f1(y + 1)}" stroke="${p.ink3}" stroke-width="1.2" fill="none" opacity="0.72"/>`;
  }).join('');

  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <defs>
      <linearGradient id="${uid}bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.paperTop}"/>
        <stop offset="100%" stop-color="${p.paperBot}"/>
      </linearGradient>
      <linearGradient id="${uid}ms" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.mist}" stop-opacity="0"/>
        <stop offset="65%" stop-color="${p.mist}" stop-opacity="0.78"/>
        <stop offset="100%" stop-color="${p.mist}" stop-opacity="0.96"/>
      </linearGradient>
      <radialGradient id="${uid}lg" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0%" stop-color="${p.lantern}" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="${p.lantern}" stop-opacity="0"/>
      </radialGradient>
      <filter id="${uid}xp">
        <feTurbulence type="fractalNoise" baseFrequency="0.045 0.09" numOctaves="4" seed="${index + 5}"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0 0.34  0 0 0 0.16 0"/>
      </filter>
      <filter id="${uid}fg">
        <feTurbulence type="fractalNoise" baseFrequency="0.016 0.042" numOctaves="4" seed="${index + 41}"/>
        <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 0.99  0 0 0 0 0.96  0 0 0 0.55 -0.22"/>
      </filter>
    </defs>
    <rect width="256" height="256" fill="url(#${uid}bg)"/>
    <circle cx="${f1(sunX)}" cy="${f1(sunY)}" r="${f1(16 + rng() * 8)}" fill="${p.sun}" opacity="0.82"/>
    ${birds}
    <path d="${k1}" fill="${p.ink1}" opacity="0.62"/>
    <rect y="102" width="256" height="58" fill="url(#${uid}ms)"/>
    <path d="${k2}" fill="${p.ink2}" opacity="0.82"/>
    ${waterfall}
    ${pagoda}
    <rect y="138" width="256" height="44" fill="url(#${uid}ms)"/>
    <path d="${k3}" fill="${p.ink3}" opacity="0.92"/>
    <rect y="${f1(waterY)}" width="256" height="${f1(256 - waterY)}" fill="${p.paperBot}" opacity="0.92"/>
    <rect y="${f1(waterY - 26)}" width="256" height="52" filter="url(#${uid}fg)" opacity="0.72"/>
    ${boat}
    <path d="M${f1(bx)},28 Q${f1(bx + dir * 48)},24 ${f1(bx + dir * 88)},46" stroke="${p.ink4}" stroke-width="5.5" fill="none" stroke-linecap="round"/>
    <path d="M${f1(bx + dir * 32)},30 Q${f1(bx + dir * 56)},16 ${f1(bx + dir * 74)},24" stroke="${p.ink4}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${needles.join('')}
    <rect x="${leftBranch ? 222 : 18}" y="22" width="14" height="20" rx="2" fill="${p.sun}" opacity="0.78"/>
    <rect width="256" height="256" filter="url(#${uid}xp)"/>
  </svg>`);
}

// ============================================================================
// 3. NOCTURNAL METROPOLIS & RAINY HARBOR SKYLINES (90 unique)
//    Multi-plane skyscraper silhouettes, hundreds of lit windows, neon reflection streaks, bokeh
// ============================================================================
const CITY_PALETTES = [
  { skyTop: '#060A17', skyBot: '#1B2D4E', haze: '#2A4E7A', bFar: '#101C33', bMid: '#0A1324', bNear: '#050912', win1: '#FFE299', win2: '#5CE1FF', accent: '#FF4F87' },
  { skyTop: '#12081F', skyBot: '#3C1B4E', haze: '#6B2A6E', bFar: '#221033', bMid: '#150922', bNear: '#0A0412', win1: '#FFCA7A', win2: '#FF5CB8', accent: '#4CE8FF' },
  { skyTop: '#08121B', skyBot: '#1E3C4C', haze: '#2E6270', bFar: '#112530', bMid: '#0A1720', bNear: '#050C12', win1: '#FFD98E', win2: '#63F2D0', accent: '#FF7D4D' },
  { skyTop: '#170E12', skyBot: '#4A2829', haze: '#8A4A3A', bFar: '#2B181A', bMid: '#1B0E11', bNear: '#0E0709', win1: '#FFE5A3', win2: '#FF9B59', accent: '#6CE3FF' },
  { skyTop: '#0A0F24', skyBot: '#213366', haze: '#3B5699', bFar: '#142042', bMid: '#0C142B', bNear: '#060A17', win1: '#FFF0BA', win2: '#89B8FF', accent: '#FF6B6B' },
  { skyTop: '#071414', skyBot: '#173B3A', haze: '#24665E', bFar: '#0D2626', bMid: '#081818', bNear: '#040C0D', win1: '#FFE194', win2: '#4CF2B8', accent: '#FF6B9D' },
];

function buildCityNocturne(index: number): string {
  const rng = makeRng(4200 + index * 131);
  const p = CITY_PALETTES[index % CITY_PALETTES.length];
  const uid = `cty${index}`;
  const waterY = 172 + rng() * 14;
  const moonX = 46 + rng() * 164;
  const moonY = 38 + rng() * 44;

  const buildings: string[] = [];
  const reflections: string[] = [];

  // 3 depth layers of skyscrapers with dense lit window grids
  const layers = [
    { count: 11, minH: 52, maxH: 108, fill: p.bFar, winOp: 0.45 },
    { count: 9, minH: 40, maxH: 94, fill: p.bMid, winOp: 0.72 },
    { count: 7, minH: 26, maxH: 76, fill: p.bNear, winOp: 0.92 },
  ];

  layers.forEach((layer, li) => {
    for (let i = 0; i < layer.count; i++) {
      const w = 16 + rng() * 24;
      const h = layer.minH + rng() * (layer.maxH - layer.minH);
      const x = -6 + (i / layer.count) * 260 + (rng() - 0.5) * 14;
      const y = waterY - h;

      buildings.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h + 4)}" fill="${layer.fill}"/>`);
      if (rng() > 0.55) {
        const sx = x + w * (0.3 + rng() * 0.4);
        const sh = 10 + rng() * 18;
        buildings.push(`<line x1="${f1(sx)}" y1="${f1(y)}" x2="${f1(sx)}" y2="${f1(y - sh)}" stroke="${layer.fill}" stroke-width="1.3"/>`);
        buildings.push(`<circle cx="${f1(sx)}" cy="${f1(y - sh)}" r="1.4" fill="${p.accent}"/>`);
      }

      // Dense lit office/apartment windows
      const cols = Math.max(2, Math.floor((w - 5) / 4.2));
      const rows = Math.max(3, Math.floor((h - 8) / 5.5));
      for (let r = 0; r < rows; r++) {
        if (rng() > 0.68) continue;
        for (let c = 0; c < cols; c++) {
          if (rng() > 0.52) continue;
          const wx = x + 3 + c * 4.1;
          const wy = y + 4 + r * 5.2;
          const color = rng() > 0.28 ? p.win1 : rng() > 0.45 ? p.win2 : p.accent;
          buildings.push(`<rect x="${f1(wx)}" y="${f1(wy)}" width="2.3" height="2.6" fill="${color}" opacity="${f1(layer.winOp * (0.55 + rng() * 0.45))}"/>`);
        }
      }

      // Vertical shimmer reflections in rainy river/harbor
      if (li >= 1) {
        const rc = rng() > 0.42 ? p.win1 : rng() > 0.5 ? p.win2 : p.accent;
        for (let s = 0; s < 5; s++) {
          const ry = waterY + 4 + s * 11 + rng() * 6;
          if (ry > 250) break;
          const rw = 3 + rng() * (w * 0.55);
          reflections.push(
            `<rect x="${f1(x + rng() * Math.max(2, w - rw))}" y="${f1(ry)}" width="${f1(rw)}" height="${f1(1.6 + rng() * 1.8)}" rx="0.9" fill="${rc}" opacity="${f1(0.16 + (1 - s / 5) * 0.44)}"/>`
          );
        }
      }
    }
  });

  // Soft foreground photographic lens bokeh orbs
  const bokeh = Array.from({ length: 8 }, () => {
    const bx = rng() * 256;
    const by = 186 + rng() * 68;
    const br = 4 + rng() * 10;
    const bc = rng() > 0.5 ? p.win1 : rng() > 0.5 ? p.win2 : p.accent;
    return `<circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(br)}" fill="${bc}" opacity="${f1(0.12 + rng() * 0.16)}" filter="url(#${uid}bk)"/>`;
  }).join('');

  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <defs>
      <linearGradient id="${uid}sk" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.skyTop}"/>
        <stop offset="68%" stop-color="${p.skyBot}"/>
        <stop offset="100%" stop-color="${p.haze}"/>
      </linearGradient>
      <linearGradient id="${uid}wt" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.bFar}"/>
        <stop offset="100%" stop-color="${p.bNear}"/>
      </linearGradient>
      <radialGradient id="${uid}mg" cx="${f1(moonX / 256)}" cy="${f1(moonY / 256)}" r="0.34">
        <stop offset="0%" stop-color="#FFFDF5" stop-opacity="0.72"/>
        <stop offset="35%" stop-color="${p.haze}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${p.skyTop}" stop-opacity="0"/>
      </radialGradient>
      <filter id="${uid}cl">
        <feTurbulence type="fractalNoise" baseFrequency="0.018 0.044" numOctaves="4" seed="${index + 7}"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0.7  0 0 0 0 0.8  0 0 0 0 1  0 0 0 0.26 -0.1"/>
      </filter>
      <filter id="${uid}bk"><feGaussianBlur stdDeviation="3.2"/></filter>
    </defs>
    <rect width="256" height="${f1(waterY)}" fill="url(#${uid}sk)"/>
    <rect width="256" height="${f1(waterY)}" fill="url(#${uid}mg)"/>
    <circle cx="${f1(moonX)}" cy="${f1(moonY)}" r="${f1(8 + rng() * 6)}" fill="#FFF9E6" opacity="0.88"/>
    <rect width="256" height="${f1(waterY - 20)}" filter="url(#${uid}cl)" opacity="0.75"/>
    ${buildings.join('')}
    <rect y="${f1(waterY)}" width="256" height="${f1(256 - waterY)}" fill="url(#${uid}wt)"/>
    <line x1="0" y1="${f1(waterY)}" x2="256" y2="${f1(waterY)}" stroke="${p.win2}" stroke-width="1" opacity="0.32"/>
    ${reflections.join('')}
    ${bokeh}
  </svg>`);
}

// ============================================================================
// 4. DEEP-SPACE ASTROPHOTOGRAPHY & NEBULAE (85 unique)
//    Ionized gas clouds, realistic ringed/crescent planets, dense starfields, diffraction spikes
// ============================================================================
const ASTRO_PALETTES = [
  { bg1: '#050612', bg2: '#12183A', neb1: '#5E4AE3', neb2: '#E35B9B', neb3: '#4AD5FF', planet1: '#E5B285', planet2: '#6B3E2E', ring: '#F4D8B5' },
  { bg1: '#040914', bg2: '#0F2B3F', neb1: '#1E8FA8', neb2: '#42E6B8', neb3: '#F5B864', planet1: '#7CC6E6', planet2: '#1A4469', ring: '#C9EEFF' },
  { bg1: '#0C0612', bg2: '#2A1238', neb1: '#A83279', neb2: '#FF7B54', neb3: '#FFD36E', planet1: '#E89B74', planet2: '#5C2228', ring: '#FFDCC2' },
  { bg1: '#050816', bg2: '#162447', neb1: '#3D5AF1', neb2: '#22D1EE', neb3: '#E2F3F5', planet1: '#B5C7E8', planet2: '#2C3D63', ring: '#DCE7FA' },
  { bg1: '#090910', bg2: '#212238', neb1: '#C98A3E', neb2: '#8F3E5C', neb3: '#5A78C9', planet1: '#D9C29C', planet2: '#4D3D2A', ring: '#F2E4C9' },
  { bg1: '#040C10', bg2: '#123338', neb1: '#2EA89E', neb2: '#7F5AF0', neb3: '#FF89A6', planet1: '#9CE3D8', planet2: '#1B4F54', ring: '#D6FAF4' },
];

function buildAstroPhoto(index: number): string {
  const rng = makeRng(6100 + index * 149);
  const p = ASTRO_PALETTES[index % ASTRO_PALETTES.length];
  const uid = `ast${index}`;
  const cx = 74 + rng() * 108;
  const cy = 78 + rng() * 100;
  const pr = 26 + rng() * 26;
  const hasRings = index % 3 !== 1;
  const tilt = -32 + rng() * 64;

  // 75 magnitude-varied stars + 4-point optical diffraction spikes on brightest stars
  const stars: string[] = [];
  for (let i = 0; i < 74; i++) {
    const sx = rng() * 256;
    const sy = rng() * 256;
    const sr = 0.4 + Math.pow(rng(), 3) * 1.9;
    const sc = i % 7 === 0 ? '#FFDDB8' : i % 5 === 0 ? '#C7E6FF' : '#FFFFFF';
    stars.push(`<circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(sr)}" fill="${sc}" opacity="${f1(0.35 + rng() * 0.65)}"/>`);
    if (i < 6) {
      const sp = 6 + rng() * 11;
      stars.push(
        `<path d="M${f1(sx - sp)},${f1(sy)} L${f1(sx + sp)},${f1(sy)} M${f1(sx)},${f1(sy - sp)} L${f1(sx)},${f1(sy + sp)}" stroke="${sc}" stroke-width="0.7" opacity="0.68"/>`
      );
    }
  }

  const ringBack = hasRings
    ? `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(pr * 2.15)}" ry="${f1(pr * 0.46)}" transform="rotate(${f1(tilt)} ${f1(cx)} ${f1(cy)})" fill="none" stroke="${p.ring}" stroke-width="${f1(pr * 0.22)}" opacity="0.38"/>`
    : '';
  const ringFront = hasRings
    ? `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(pr * 2.15)}" ry="${f1(pr * 0.46)}" transform="rotate(${f1(tilt)} ${f1(cx)} ${f1(cy)})" fill="none" stroke="${p.ring}" stroke-width="${f1(pr * 0.14)}" stroke-dasharray="${f1(pr * 4.2)} ${f1(pr * 6)}" opacity="0.76"/>`
    : '';

  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <defs>
      <radialGradient id="${uid}bg" cx="${f1(0.25 + rng() * 0.5)}" cy="${f1(0.25 + rng() * 0.5)}" r="0.82">
        <stop offset="0%" stop-color="${p.bg2}"/>
        <stop offset="100%" stop-color="${p.bg1}"/>
      </radialGradient>
      <radialGradient id="${uid}n1" cx="${f1(0.2 + rng() * 0.6)}" cy="${f1(0.2 + rng() * 0.6)}" r="0.62">
        <stop offset="0%" stop-color="${p.neb1}" stop-opacity="0.72"/>
        <stop offset="55%" stop-color="${p.neb2}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${p.bg1}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${uid}n2" cx="${f1(0.2 + rng() * 0.6)}" cy="${f1(0.2 + rng() * 0.6)}" r="0.52">
        <stop offset="0%" stop-color="${p.neb3}" stop-opacity="0.55"/>
        <stop offset="60%" stop-color="${p.neb1}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="${p.bg1}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${uid}pl" cx="0.32" cy="0.28" r="0.78">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95"/>
        <stop offset="28%" stop-color="${p.planet1}"/>
        <stop offset="76%" stop-color="${p.planet2}"/>
        <stop offset="100%" stop-color="#05060C"/>
      </radialGradient>
      <filter id="${uid}nb">
        <feTurbulence type="fractalNoise" baseFrequency="${f1(0.015 + rng() * 0.014)}" numOctaves="5" seed="${index + 23}"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0.9  0 0 0 0 0.72  0 0 0 0 1  0 0 0 0.62 -0.22"/>
      </filter>
      <filter id="${uid}gl"><feGaussianBlur stdDeviation="6"/></filter>
    </defs>
    <rect width="256" height="256" fill="url(#${uid}bg)"/>
    <rect width="256" height="256" fill="url(#${uid}n1)"/>
    <rect width="256" height="256" fill="url(#${uid}n2)"/>
    <rect width="256" height="256" filter="url(#${uid}nb)" opacity="0.62"/>
    ${stars.join('')}
    ${ringBack}
    <circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(pr * 1.18)}" fill="${p.neb3}" opacity="0.24" filter="url(#${uid}gl)"/>
    <circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(pr)}" fill="url(#${uid}pl)"/>
    ${ringFront}
  </svg>`);
}

// ============================================================================
// 5. BOTANICAL MACRO & SUNLIT OIL-PAINTED FLORA (85 unique)
//    Deep garden bokeh, multi-tiered shaded petals with veining, golden stamens, glistening dewdrops
// ============================================================================
const BOTANICAL_PALETTES = [
  { bg1: '#152B22', bg2: '#091410', bokeh: '#F7D27A', pOuter: '#B8335B', pMid: '#E6678E', pInner: '#FFD1DF', core: '#FFC947', leaf: '#234D38' },
  { bg1: '#1E2138', bg2: '#0D0E1C', bokeh: '#A9C4FF', pOuter: '#5E43A8', pMid: '#9378DB', pInner: '#E4DBFF', core: '#FFE07A', leaf: '#263B4D' },
  { bg1: '#2E1814', bg2: '#140907', bokeh: '#FFB973', pOuter: '#A62B22', pMid: '#DE5A3C', pInner: '#FFC39E', core: '#FFE278', leaf: '#3D2B1F' },
  { bg1: '#10292B', bg2: '#061416', bokeh: '#9EF0E6', pOuter: '#C75C78', pMid: '#F29EB5', pInner: '#FFF0F5', core: '#FFD466', leaf: '#1B4A4A' },
  { bg1: '#262414', bg2: '#111008', bokeh: '#FFF0A6', pOuter: '#C77A1C', pMid: '#F0AE43', pInner: '#FFF1BF', core: '#8A3B12', leaf: '#364A23' },
  { bg1: '#1A242E', bg2: '#0A1017', bokeh: '#D6E8FF', pOuter: '#B5C4D4', pMid: '#E6EFF7', pInner: '#FFFFFF', core: '#F5C451', leaf: '#26423E' },
];

function buildBotanicalOil(index: number): string {
  const rng = makeRng(7800 + index * 163);
  const p = BOTANICAL_PALETTES[index % BOTANICAL_PALETTES.length];
  const uid = `bot${index}`;
  const cx = 114 + rng() * 28;
  const cy = 114 + rng() * 28;
  const rotBase = rng() * 360;
  const petalCounts = [8, 10, 12];

  // Rich soft garden bokeh background
  const bokeh = Array.from({ length: 14 }, () => {
    const x = rng() * 256;
    const y = rng() * 256;
    const r = 10 + rng() * 26;
    const col = rng() > 0.35 ? p.bokeh : p.pInner;
    return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${col}" opacity="${f1(0.08 + rng() * 0.16)}" filter="url(#${uid}bk)"/>`;
  }).join('');

  // Deep shaded background leaves
  const leaves = Array.from({ length: 6 }, (_, i) => {
    const ang = rotBase + i * 60 + (rng() - 0.5) * 18;
    const len = 72 + rng() * 26;
    return `<path d="M${f1(cx)},${f1(cy)} C${f1(cx - 24)},${f1(cy - len * 0.45)} ${f1(cx - 18)},${f1(cy - len * 0.85)} ${f1(cx)},${f1(cy - len)} C${f1(cx + 18)},${f1(cy - len * 0.85)} ${f1(cx + 24)},${f1(cy - len * 0.45)} ${f1(cx)},${f1(cy)} Z" fill="${p.leaf}" opacity="${f1(0.68 + rng() * 0.25)}" transform="rotate(${f1(ang)} ${f1(cx)} ${f1(cy)})"/>`;
  }).join('');

  // 3 layered tiers of realistic shaded petals with subtle central veining
  const tiers = [
    { n: petalCounts[index % 3], len: 74, w: 30, grad: `${uid}p1`, op: 0.94, offset: 0 },
    { n: petalCounts[(index + 1) % 3], len: 56, w: 23, grad: `${uid}p2`, op: 0.96, offset: 18 },
    { n: 7, len: 36, w: 16, grad: `${uid}p3`, op: 0.98, offset: 33 },
  ];

  const petals: string[] = [];
  tiers.forEach((tier) => {
    for (let i = 0; i < tier.n; i++) {
      const ang = rotBase + tier.offset + (i / tier.n) * 360 + (rng() - 0.5) * 9;
      const len = tier.len * (0.9 + rng() * 0.18);
      const w = tier.w * (0.9 + rng() * 0.16);
      petals.push(`
        <g transform="rotate(${f1(ang)} ${f1(cx)} ${f1(cy)})">
          <path d="M${f1(cx)},${f1(cy)} C${f1(cx - w)},${f1(cy - len * 0.35)} ${f1(cx - w * 0.78)},${f1(cy - len * 0.84)} ${f1(cx)},${f1(cy - len)} C${f1(cx + w * 0.78)},${f1(cy - len * 0.84)} ${f1(cx + w)},${f1(cy - len * 0.35)} ${f1(cx)},${f1(cy)} Z" fill="url(#${tier.grad})" opacity="${tier.op}"/>
          <path d="M${f1(cx)},${f1(cy - 6)} Q${f1(cx + 1.5)},${f1(cy - len * 0.48)} ${f1(cx)},${f1(cy - len * 0.86)}" stroke="${p.pInner}" stroke-width="0.8" fill="none" opacity="0.38"/>
        </g>
      `);
    }
  });

  // Glowing golden stamen filaments & pollen tips
  const stamens = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2 + rng() * 0.2;
    const r = 10 + rng() * 14;
    const ex = cx + Math.cos(a) * r;
    const ey = cy + Math.sin(a) * r;
    return `<line x1="${f1(cx)}" y1="${f1(cy)}" x2="${f1(ex)}" y2="${f1(ey)}" stroke="${p.core}" stroke-width="1" opacity="0.78"/><circle cx="${f1(ex)}" cy="${f1(ey)}" r="${f1(1.5 + rng() * 1.2)}" fill="#FFF8D6"/>`;
  }).join('');

  // Glistening dewdrops on petals
  const dewdrops = Array.from({ length: 5 }, () => {
    const a = rng() * Math.PI * 2;
    const d = 24 + rng() * 38;
    const dx = cx + Math.cos(a) * d;
    const dy = cy + Math.sin(a) * d;
    const dr = 2.2 + rng() * 2.2;
    return `<circle cx="${f1(dx)}" cy="${f1(dy)}" r="${f1(dr)}" fill="#FFFFFF" opacity="0.28"/><circle cx="${f1(dx - dr * 0.35)}" cy="${f1(dy - dr * 0.35)}" r="${f1(dr * 0.36)}" fill="#FFFFFF" opacity="0.92"/>`;
  }).join('');

  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <defs>
      <radialGradient id="${uid}bg" cx="0.45" cy="0.42" r="0.75">
        <stop offset="0%" stop-color="${p.bg1}"/>
        <stop offset="100%" stop-color="${p.bg2}"/>
      </radialGradient>
      <linearGradient id="${uid}p1" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="${p.pOuter}"/>
        <stop offset="62%" stop-color="${p.pMid}"/>
        <stop offset="100%" stop-color="${p.pInner}"/>
      </linearGradient>
      <linearGradient id="${uid}p2" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="${p.pMid}"/>
        <stop offset="100%" stop-color="${p.pInner}"/>
      </linearGradient>
      <linearGradient id="${uid}p3" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="${p.core}" stop-opacity="0.85"/>
        <stop offset="45%" stop-color="${p.pMid}"/>
        <stop offset="100%" stop-color="#FFFFFF"/>
      </linearGradient>
      <radialGradient id="${uid}cr" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0%" stop-color="#FFFBE0"/>
        <stop offset="55%" stop-color="${p.core}"/>
        <stop offset="100%" stop-color="${p.pOuter}" stop-opacity="0"/>
      </radialGradient>
      <filter id="${uid}bk"><feGaussianBlur stdDeviation="5.5"/></filter>
      <filter id="${uid}cv">
        <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="2" seed="${index + 31}"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0.6  0 0 0 0 0.55  0 0 0 0 0.5  0 0 0 0.08 0"/>
      </filter>
    </defs>
    <rect width="256" height="256" fill="url(#${uid}bg)"/>
    ${bokeh}
    ${leaves}
    ${petals.join('')}
    <circle cx="${f1(cx)}" cy="${f1(cy)}" r="16" fill="url(#${uid}cr)"/>
    ${stamens}
    ${dewdrops}
    <rect width="256" height="256" filter="url(#${uid}cv)"/>
  </svg>`);
}

// ============================================================================
// 6. GOLDEN-HOUR MARITIME & COASTAL HORIZONS (85 unique)
//    Dramatic cumulus clouds, coastal cliff / lighthouse / tall ship, shimmering ocean swells
// ============================================================================
const COASTAL_PALETTES = [
  { sky1: '#142342', sky2: '#6B4E75', sky3: '#F5A362', sun: '#FFF6D4', sea1: '#2C496E', sea2: '#0E1C30', cliff: '#141A26', foam: '#FFE0B5' },
  { sky1: '#0D2A3A', sky2: '#2B6E80', sky3: '#F2CA8C', sun: '#FFFCE6', sea1: '#1B5A6E', sea2: '#092430', cliff: '#122129', foam: '#FFF0CC' },
  { sky1: '#2B1424', sky2: '#8F3949', sky3: '#F7B772', sun: '#FFF2C2', sea1: '#542A40', sea2: '#1C0D1A', cliff: '#1A0B14', foam: '#FFD3A6' },
  { sky1: '#1A2636', sky2: '#46617A', sky3: '#D9C2A3', sun: '#FFF8EB', sea1: '#304961', sea2: '#121E2B', cliff: '#161D26', foam: '#EFE2CF' },
  { sky1: '#0A162B', sky2: '#234473', sky3: '#E09A7E', sun: '#FFEED4', sea1: '#1B365E', sea2: '#091529', cliff: '#0E1626', foam: '#FAD0B6' },
  { sky1: '#1F1B16', sky2: '#6E5338', sky3: '#F0C778', sun: '#FFF7DB', sea1: '#423628', sea2: '#17120D', cliff: '#17120C', foam: '#F7DFB0' },
];

function buildCoastalSunset(index: number): string {
  const rng = makeRng(9400 + index * 179);
  const p = COASTAL_PALETTES[index % COASTAL_PALETTES.length];
  const uid = `cst${index}`;
  const horizonY = 142 + rng() * 18;
  const sunX = 58 + rng() * 140;
  const sunY = horizonY - 12 - rng() * 28;
  const hasShip = index % 2 === 0;
  const cliffLeft = index % 3 !== 0;

  // Sun-path ocean glitter waves (36 staggered shimmering crests)
  const waves: string[] = [];
  for (let i = 0; i < 36; i++) {
    const t = i / 36;
    const wy = horizonY + 4 + t * (252 - horizonY);
    const spread = 14 + t * 94;
    const wx = sunX + (rng() - 0.5) * spread;
    const ww = 10 + t * 44 + rng() * 18;
    waves.push(
      `<path d="M${f1(wx - ww / 2)},${f1(wy)} Q${f1(wx)},${f1(wy - 1.6 - t * 2)} ${f1(wx + ww / 2)},${f1(wy)}" stroke="${i % 3 === 0 ? p.sun : p.foam}" stroke-width="${f1(1 + t * 1.4)}" fill="none" opacity="${f1(0.22 + (1 - t * 0.55) * 0.55)}" stroke-linecap="round"/>`
    );
  }

  // Headland cliff + optional lighthouse beam
  const headland = cliffLeft
    ? `<path d="M-4,${f1(horizonY + 8)} L-4,${f1(horizonY - 32)} Q34,${f1(horizonY - 38)} 66,${f1(horizonY - 12)} L88,${f1(horizonY + 8)} Z" fill="${p.cliff}"/>`
    : `<path d="M260,${f1(horizonY + 8)} L260,${f1(horizonY - 34)} Q222,${f1(horizonY - 36)} 188,${f1(horizonY - 10)} L168,${f1(horizonY + 8)} Z" fill="${p.cliff}"/>`;

  const lhX = cliffLeft ? 34 : 222;
  const lhY = horizonY - 34;
  const lighthouse = !hasShip
    ? `<g>
        <polygon points="${f1(lhX - 4)},${f1(lhY + 6)} ${f1(lhX - 2.5)},${f1(lhY - 22)} ${f1(lhX + 2.5)},${f1(lhY - 22)} ${f1(lhX + 4)},${f1(lhY + 6)}" fill="${p.cliff}"/>
        <circle cx="${f1(lhX)}" cy="${f1(lhY - 23)}" r="3" fill="${p.sun}"/>
        <polygon points="${f1(lhX)},${f1(lhY - 23)} ${f1(lhX + (cliffLeft ? 130 : -130))},${f1(lhY - 40)} ${f1(lhX + (cliffLeft ? 130 : -130))},${f1(lhY - 8)}" fill="url(#${uid}bm)" opacity="0.45"/>
      </g>`
    : '';

  // Detailed three-masted sailboat / tall ship silhouette on horizon
  const shipX = cliffLeft ? 154 + rng() * 44 : 58 + rng() * 44;
  const shipY = horizonY + 8;
  const ship = hasShip
    ? `<g fill="${p.cliff}" opacity="0.92">
        <path d="M${f1(shipX - 22)},${f1(shipY)} L${f1(shipX + 22)},${f1(shipY)} L${f1(shipX + 15)},${f1(shipY + 6)} L${f1(shipX - 16)},${f1(shipY + 6)} Z"/>
        <line x1="${f1(shipX - 2)}" y1="${f1(shipY)}" x2="${f1(shipX - 2)}" y2="${f1(shipY - 36)}" stroke="${p.cliff}" stroke-width="1.6"/>
        <path d="M${f1(shipX - 2)},${f1(shipY - 34)} Q${f1(shipX + 16)},${f1(shipY - 20)} ${f1(shipX - 2)},${f1(shipY - 4)} Z"/>
        <path d="M${f1(shipX - 5)},${f1(shipY - 28)} Q${f1(shipX - 19)},${f1(shipY - 16)} ${f1(shipX - 5)},${f1(shipY - 4)} Z" opacity="0.82"/>
      </g>`
    : '';

  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
    <defs>
      <linearGradient id="${uid}sk" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.sky1}"/>
        <stop offset="52%" stop-color="${p.sky2}"/>
        <stop offset="100%" stop-color="${p.sky3}"/>
      </linearGradient>
      <radialGradient id="${uid}sg" cx="${f1(sunX / 256)}" cy="${f1(sunY / 256)}" r="0.55">
        <stop offset="0%" stop-color="${p.sun}" stop-opacity="0.96"/>
        <stop offset="28%" stop-color="${p.sky3}" stop-opacity="0.58"/>
        <stop offset="100%" stop-color="${p.sky1}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}se" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.sky3}" stop-opacity="0.72"/>
        <stop offset="30%" stop-color="${p.sea1}"/>
        <stop offset="100%" stop-color="${p.sea2}"/>
      </linearGradient>
      <linearGradient id="${uid}bm" x1="${cliffLeft ? 0 : 1}" y1="0" x2="${cliffLeft ? 1 : 0}" y2="0">
        <stop offset="0%" stop-color="${p.sun}" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="${p.sun}" stop-opacity="0"/>
      </linearGradient>
      <filter id="${uid}cl">
        <feTurbulence type="fractalNoise" baseFrequency="0.015 0.038" numOctaves="5" seed="${index + 61}"/>
        <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 0.88  0 0 0 0 0.72  0 0 0 0.44 -0.15"/>
      </filter>
      <filter id="${uid}gr">
        <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="${index + 12}"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.46  0 0 0 0 0.42  0 0 0 0.08 0"/>
      </filter>
    </defs>
    <rect width="256" height="${f1(horizonY)}" fill="url(#${uid}sk)"/>
    <rect width="256" height="${f1(horizonY)}" fill="url(#${uid}sg)"/>
    <rect width="256" height="${f1(horizonY - 4)}" filter="url(#${uid}cl)" opacity="0.84"/>
    <circle cx="${f1(sunX)}" cy="${f1(sunY)}" r="${f1(14 + rng() * 8)}" fill="${p.sun}" opacity="0.94"/>
    <rect y="${f1(horizonY)}" width="256" height="${f1(256 - horizonY)}" fill="url(#${uid}se)"/>
    ${waves.join('')}
    ${headland}
    ${lighthouse}
    ${ship}
    <rect width="256" height="256" filter="url(#${uid}gr)"/>
  </svg>`);
}

/**
 * Generates 520 intricately layered, textured fine-art & atmospheric artworks
 * interleaved across 6 realistic genres (Alpine Landscapes, Song Ink-Wash Masterpieces,
 * Nocturnal Metropolis Skylines, Deep-Space Astrophotography, Botanical Macro Oil Paintings,
 * and Golden-Hour Coastal Horizons) — completely eliminating flat minimalist cartoons.
 */
export function buildProceduralAvatarGallery(): string[] {
  const alpine = Array.from({ length: 90 }, (_, i) => buildAlpineScenic(i));
  const ink = Array.from({ length: 85 }, (_, i) => buildInkMasterpiece(i));
  const city = Array.from({ length: 90 }, (_, i) => buildCityNocturne(i));
  const astro = Array.from({ length: 85 }, (_, i) => buildAstroPhoto(i));
  const botanical = Array.from({ length: 85 }, (_, i) => buildBotanicalOil(i));
  const coastal = Array.from({ length: 85 }, (_, i) => buildCoastalSunset(i));

  const buckets = [alpine, city, ink, botanical, astro, coastal];
  const interleaved: string[] = [];
  const maxLen = Math.max(...buckets.map((b) => b.length));
  for (let i = 0; i < maxLen; i++) {
    for (const bucket of buckets) {
      if (i < bucket.length) {
        interleaved.push(bucket[i]);
      }
    }
  }
  return interleaved;
}
