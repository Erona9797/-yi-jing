// Procedural multi-genre illustrated SVG avatar generators for 《弈境》.
// Produces 310+ visually distinct, zero-repeat avatars across 8 rich styles:
// Landscapes, Anime Portraits, Cute Pets, Architecture & Skylines,
// Flowers & Botanicals, Cosmic Space, Cozy Lifestyle, and Classical Art.

function svgUri(svg: string): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.trim())}`;
}

/* ============================================================================
 * 1. LANDSCAPES (52 unique scenic avatars)
 * ============================================================================ */
type LandscapeType = 'alpine' | 'coast' | 'aurora' | 'blossomHill' | 'desert' | 'inkPeak';

interface LandscapeSpec {
  type: LandscapeType;
  skyTop: string;
  skyMid: string;
  skyBot: string;
  celestial: string;
  celestialX: number;
  celestialY: number;
  farColor: string;
  midColor: string;
  nearColor: string;
  waterColor: string;
  accent: string;
  isNight?: boolean;
}

const LANDSCAPE_SPECS: LandscapeSpec[] = [
  // Alpine peaks (10)
  { type: 'alpine', skyTop: '#1A2B5E', skyMid: '#D86A5B', skyBot: '#FBD590', celestial: '#FFF0B8', celestialX: 92, celestialY: 32, farColor: '#4B578C', midColor: '#313C6B', nearColor: '#1E2749', waterColor: '#263864', accent: '#FFF8F0' },
  { type: 'alpine', skyTop: '#2466A6', skyMid: '#6BB0DF', skyBot: '#D6EFFC', celestial: '#FFF9D6', celestialX: 34, celestialY: 28, farColor: '#6D92B8', midColor: '#456D94', nearColor: '#254459', waterColor: '#3675A8', accent: '#FFFFFF' },
  { type: 'alpine', skyTop: '#0E1633', skyMid: '#243466', skyBot: '#4A5F94', celestial: '#FFF5CC', celestialX: 98, celestialY: 26, farColor: '#2C3D6E', midColor: '#1C294D', nearColor: '#101830', waterColor: '#182A52', accent: '#DCE8FF', isNight: true },
  { type: 'alpine', skyTop: '#4A2C5E', skyMid: '#C85E7A', skyBot: '#F7B58C', celestial: '#FFE6A8', celestialX: 64, celestialY: 42, farColor: '#6E466E', midColor: '#4B2F54', nearColor: '#2A1B38', waterColor: '#3F2D59', accent: '#FFECE6' },
  { type: 'alpine', skyTop: '#1E4D4F', skyMid: '#4E948C', skyBot: '#CBE8DC', celestial: '#FFFCE0', celestialX: 88, celestialY: 30, farColor: '#4D7D7A', midColor: '#2E5959', nearColor: '#193638', waterColor: '#2A6366', accent: '#F2FFF9' },
  { type: 'alpine', skyTop: '#2B1F47', skyMid: '#8C4363', skyBot: '#F29F67', celestial: '#FFD88A', celestialX: 38, celestialY: 36, farColor: '#5B3A63', midColor: '#3B2547', nearColor: '#22152E', waterColor: '#38254D', accent: '#FFF1DE' },
  { type: 'alpine', skyTop: '#163554', skyMid: '#3C7CA6', skyBot: '#9AD1E8', celestial: '#FFF6D6', celestialX: 74, celestialY: 24, farColor: '#4E7D9E', midColor: '#305B78', nearColor: '#1B3A4F', waterColor: '#286085', accent: '#F0FAFF' },
  { type: 'alpine', skyTop: '#362338', skyMid: '#A64D4D', skyBot: '#F2C179', celestial: '#FFF0B0', celestialX: 28, celestialY: 40, farColor: '#693B4A', midColor: '#472536', nearColor: '#291522', waterColor: '#4A2B3D', accent: '#FFF3E0' },
  { type: 'alpine', skyTop: '#0F2429', skyMid: '#26535E', skyBot: '#6DA3AD', celestial: '#EAF8FF', celestialX: 94, celestialY: 28, farColor: '#3A636E', midColor: '#23424A', nearColor: '#12262B', waterColor: '#1E4652', accent: '#E8FAFF', isNight: true },
  { type: 'alpine', skyTop: '#59335E', skyMid: '#B56B8D', skyBot: '#FAD2CC', celestial: '#FFF7E0', celestialX: 52, celestialY: 34, farColor: '#7A547D', midColor: '#54385C', nearColor: '#32203B', waterColor: '#4E3961', accent: '#FFF5F8' },
  // Coastal horizons (9)
  { type: 'coast', skyTop: '#1B366B', skyMid: '#E37A59', skyBot: '#FCE09B', celestial: '#FFF1B5', celestialX: 64, celestialY: 56, farColor: '#264F7D', midColor: '#1E3F66', nearColor: '#142942', waterColor: '#2A5985', accent: '#FFE69C' },
  { type: 'coast', skyTop: '#1F78B4', skyMid: '#68C4E0', skyBot: '#D8F5FA', celestial: '#FFF9D4', celestialX: 90, celestialY: 28, farColor: '#1C85A8', midColor: '#156A8A', nearColor: '#2F5E4E', waterColor: '#2596B8', accent: '#FFFFFF' },
  { type: 'coast', skyTop: '#0D1838', skyMid: '#1F3A6E', skyBot: '#3E6099', celestial: '#FFF4C9', celestialX: 30, celestialY: 30, farColor: '#172E59', midColor: '#112245', nearColor: '#0A142B', waterColor: '#193563', accent: '#D6E8FF', isNight: true },
  { type: 'coast', skyTop: '#572859', skyMid: '#D95D7A', skyBot: '#FFBC80', celestial: '#FFE9A3', celestialX: 64, celestialY: 52, farColor: '#4D2B59', midColor: '#361E45', nearColor: '#21112E', waterColor: '#5E3466', accent: '#FFD699' },
  { type: 'coast', skyTop: '#1E5259', skyMid: '#4FB0A8', skyBot: '#CEF2E6', celestial: '#FFFBE0', celestialX: 36, celestialY: 32, farColor: '#227578', midColor: '#185A5E', nearColor: '#2D4D3E', waterColor: '#2E8F8F', accent: '#F2FFF9' },
  { type: 'coast', skyTop: '#2E2654', skyMid: '#7F599E', skyBot: '#F2A7B5', celestial: '#FFF0C2', celestialX: 88, celestialY: 42, farColor: '#3E336B', midColor: '#2A214D', nearColor: '#1A1333', waterColor: '#4C3D7A', accent: '#FFE0E8' },
  { type: 'coast', skyTop: '#1B4B72', skyMid: '#4A93C2', skyBot: '#A8DDF5', celestial: '#FFF8D6', celestialX: 50, celestialY: 30, farColor: '#236994', midColor: '#1A5278', nearColor: '#4D4036', waterColor: '#2B7AA8', accent: '#E8F7FF' },
  { type: 'coast', skyTop: '#4A2133', skyMid: '#B8474F', skyBot: '#F5B06B', celestial: '#FFEB9E', celestialX: 74, celestialY: 54, farColor: '#4D2236', midColor: '#361726', nearColor: '#1F0D17', waterColor: '#6B2F42', accent: '#FFD48F' },
  { type: 'coast', skyTop: '#0F293B', skyMid: '#235B78', skyBot: '#6CB8C7', celestial: '#F5FDFF', celestialX: 92, celestialY: 28, farColor: '#19455E', midColor: '#113247', nearColor: '#0B202E', waterColor: '#1F5673', accent: '#CCF6FF', isNight: true },
  // Aurora fjords (8)
  { type: 'aurora', skyTop: '#081224', skyMid: '#122947', skyBot: '#1B425E', celestial: '#3AF2A2', celestialX: 64, celestialY: 28, farColor: '#1B344D', midColor: '#112438', nearColor: '#0A1624', waterColor: '#102B42', accent: '#8E6BFF', isNight: true },
  { type: 'aurora', skyTop: '#0E0B26', skyMid: '#221C4D', skyBot: '#342A6B', celestial: '#6BF5D6', celestialX: 54, celestialY: 24, farColor: '#252154', midColor: '#18153B', nearColor: '#0E0C26', waterColor: '#1E1D4A', accent: '#E06BFF', isNight: true },
  { type: 'aurora', skyTop: '#071B21', skyMid: '#123B40', skyBot: '#1D595C', celestial: '#7BFF9E', celestialX: 76, celestialY: 26, farColor: '#174045', midColor: '#0E2B30', nearColor: '#081A1E', waterColor: '#12383D', accent: '#42D9FF', isNight: true },
  { type: 'aurora', skyTop: '#140C29', skyMid: '#2E1B52', skyBot: '#47286E', celestial: '#FF7AD9', celestialX: 48, celestialY: 28, farColor: '#302054', midColor: '#1F143B', nearColor: '#120A24', waterColor: '#281A47', accent: '#5CF2C8', isNight: true },
  { type: 'aurora', skyTop: '#0A172B', skyMid: '#193557', skyBot: '#295478', celestial: '#52F5FF', celestialX: 68, celestialY: 22, farColor: '#1C3B5C', midColor: '#122842', nearColor: '#0A1729', waterColor: '#163452', accent: '#75FFA8', isNight: true },
  { type: 'aurora', skyTop: '#0F1426', skyMid: '#242F52', skyBot: '#3B4873', celestial: '#A6FF7A', celestialX: 42, celestialY: 26, farColor: '#273459', midColor: '#192240', nearColor: '#0F1529', waterColor: '#202E52', accent: '#5CD4FF', isNight: true },
  { type: 'aurora', skyTop: '#1A0E26', skyMid: '#3B204F', skyBot: '#57336B', celestial: '#FFD166', celestialX: 70, celestialY: 24, farColor: '#39224D', midColor: '#261536', nearColor: '#160B21', waterColor: '#301C42', accent: '#5CF5B5', isNight: true },
  { type: 'aurora', skyTop: '#081829', skyMid: '#143854', skyBot: '#235975', celestial: '#88F5FF', celestialX: 58, celestialY: 26, farColor: '#1B415E', midColor: '#112B42', nearColor: '#091A29', waterColor: '#153852', accent: '#B87BFF', isNight: true },
  // Blossom & seasonal hills (9)
  { type: 'blossomHill', skyTop: '#689CE0', skyMid: '#B8D9FA', skyBot: '#FFE5EC', celestial: '#FFF9D6', celestialX: 88, celestialY: 26, farColor: '#8FB07C', midColor: '#6A9459', nearColor: '#4B753E', waterColor: '#FF9EBB', accent: '#FFD1DF' },
  { type: 'blossomHill', skyTop: '#47548C', skyMid: '#CF7E6D', skyBot: '#FAD69E', celestial: '#FFF0B8', celestialX: 34, celestialY: 36, farColor: '#A65B38', midColor: '#8A3E24', nearColor: '#5E2414', waterColor: '#E35B34', accent: '#FFAE42' },
  { type: 'blossomHill', skyTop: '#4A3D82', skyMid: '#9B72B0', skyBot: '#F5C2C7', celestial: '#FFF5D1', celestialX: 64, celestialY: 38, farColor: '#7D5BA6', midColor: '#62418A', nearColor: '#472B6B', waterColor: '#B894E3', accent: '#E5D1FF' },
  { type: 'blossomHill', skyTop: '#2E7D8C', skyMid: '#7EC4BA', skyBot: '#E6F7E8', celestial: '#FFFCE0', celestialX: 90, celestialY: 28, farColor: '#6EA868', midColor: '#4D8A4B', nearColor: '#2E6633', waterColor: '#FFD659', accent: '#FFF2A6' },
  { type: 'blossomHill', skyTop: '#293561', skyMid: '#6E7DB3', skyBot: '#DCE6FA', celestial: '#FFF7E0', celestialX: 32, celestialY: 28, farColor: '#8AA0BD', midColor: '#647C9C', nearColor: '#3E5370', waterColor: '#FFFFFF', accent: '#D4E8FF' },
  { type: 'blossomHill', skyTop: '#78486B', skyMid: '#E08C86', skyBot: '#FDE2B8', celestial: '#FFF6CC', celestialX: 78, celestialY: 34, farColor: '#876359', midColor: '#63433D', nearColor: '#422B28', waterColor: '#FF8AA8', accent: '#FFC9D7' },
  { type: 'blossomHill', skyTop: '#336B5E', skyMid: '#7BB59D', skyBot: '#E2F2D5', celestial: '#FFF7C2', celestialX: 44, celestialY: 30, farColor: '#5C8F66', midColor: '#3D6E4B', nearColor: '#244C32', waterColor: '#F5C542', accent: '#FFE68F' },
  { type: 'blossomHill', skyTop: '#252147', skyMid: '#594885', skyBot: '#C792B5', celestial: '#FFF0C7', celestialX: 86, celestialY: 28, farColor: '#4E3F73', midColor: '#362A57', nearColor: '#22193B', waterColor: '#FF9EC7', accent: '#FFE0EE', isNight: true },
  { type: 'blossomHill', skyTop: '#3B6EA5', skyMid: '#8ABCE6', skyBot: '#F2F7E4', celestial: '#FFF9C4', celestialX: 60, celestialY: 28, farColor: '#80A862', midColor: '#5D8A42', nearColor: '#3D662A', waterColor: '#F29F3D', accent: '#FFE082' },
  // Desert dunes (8)
  { type: 'desert', skyTop: '#2D2759', skyMid: '#C95A49', skyBot: '#F7C274', celestial: '#FFF0B0', celestialX: 78, celestialY: 38, farColor: '#C97B48', midColor: '#A65B32', nearColor: '#75391D', waterColor: '#4A2112', accent: '#FFE39E' },
  { type: 'desert', skyTop: '#161C3B', skyMid: '#344073', skyBot: '#7B749E', celestial: '#FFF5CC', celestialX: 32, celestialY: 28, farColor: '#5E5378', midColor: '#423859', nearColor: '#27203B', waterColor: '#161226', accent: '#FFF2C2', isNight: true },
  { type: 'desert', skyTop: '#4A8BC2', skyMid: '#A6D0E8', skyBot: '#FAE6B8', celestial: '#FFF8CF', celestialX: 90, celestialY: 28, farColor: '#E0AA63', midColor: '#C78A42', nearColor: '#9C6327', waterColor: '#693F14', accent: '#FFF2CC' },
  { type: 'desert', skyTop: '#471F47', skyMid: '#B84B6E', skyBot: '#FAAB78', celestial: '#FFE69E', celestialX: 52, celestialY: 40, farColor: '#A64D57', midColor: '#7D3242', nearColor: '#4F1B2B', waterColor: '#2E0D19', accent: '#FFD699' },
  { type: 'desert', skyTop: '#264259', skyMid: '#738C9E', skyBot: '#E8C59B', celestial: '#FFF5D1', celestialX: 38, celestialY: 34, farColor: '#BF8E5E', midColor: '#996A42', nearColor: '#6B4527', waterColor: '#422814', accent: '#FFE8BA' },
  { type: 'desert', skyTop: '#331E36', skyMid: '#8C3B4A', skyBot: '#E89B63', celestial: '#FFE9A8', celestialX: 84, celestialY: 34, farColor: '#9E5442', midColor: '#75362D', nearColor: '#4A1F1C', waterColor: '#290F0E', accent: '#FFD894' },
  { type: 'desert', skyTop: '#1A3647', skyMid: '#467D8C', skyBot: '#F2D29B', celestial: '#FFF4C2', celestialX: 66, celestialY: 36, farColor: '#CFA063', midColor: '#AD7B42', nearColor: '#7D5327', waterColor: '#4D3115', accent: '#FFEBB3' },
  { type: 'desert', skyTop: '#121830', skyMid: '#2D3A66', skyBot: '#9E6E78', celestial: '#FFE8B0', celestialX: 28, celestialY: 32, farColor: '#6B4E63', midColor: '#4C344A', nearColor: '#2E1E30', waterColor: '#1A101C', accent: '#FFECC2', isNight: true },
  // Ink-wash peaks (8)
  { type: 'inkPeak', skyTop: '#F7F0E2', skyMid: '#EAE0CC', skyBot: '#D6C8AE', celestial: '#C94032', celestialX: 90, celestialY: 30, farColor: '#9AA3A1', midColor: '#5B6B6E', nearColor: '#263338', waterColor: '#F5EFE2', accent: '#C94032' },
  { type: 'inkPeak', skyTop: '#EAF2F5', skyMid: '#D4E4EB', skyBot: '#B8CFD9', celestial: '#D95745', celestialX: 34, celestialY: 28, farColor: '#7D99A6', midColor: '#446373', nearColor: '#1C3240', waterColor: '#EBF4F7', accent: '#D95745' },
  { type: 'inkPeak', skyTop: '#F5ECE8', skyMid: '#E6D4CE', skyBot: '#CFAFA6', celestial: '#B83232', celestialX: 82, celestialY: 34, farColor: '#9C8787', midColor: '#665257', nearColor: '#33252A', waterColor: '#F5EAE6', accent: '#B83232' },
  { type: 'inkPeak', skyTop: '#EEF5EC', skyMid: '#D6E6D3', skyBot: '#B8CFB6', celestial: '#CC4E3B', celestialX: 44, celestialY: 30, farColor: '#7D9E85', midColor: '#456950', nearColor: '#1D3626', waterColor: '#EEF5EC', accent: '#CC4E3B' },
  { type: 'inkPeak', skyTop: '#F7F3E6', skyMid: '#E8DEC3', skyBot: '#D4C298', celestial: '#C4452B', celestialX: 94, celestialY: 28, farColor: '#A3987E', midColor: '#6E634D', nearColor: '#363024', waterColor: '#F7F2E4', accent: '#C4452B' },
  { type: 'inkPeak', skyTop: '#242F3D', skyMid: '#3E5166', skyBot: '#6B8299', celestial: '#F5E6B8', celestialX: 88, celestialY: 28, farColor: '#4B6075', midColor: '#2B3B4D', nearColor: '#141D29', waterColor: '#8CA3BA', accent: '#F5E6B8', isNight: true },
  { type: 'inkPeak', skyTop: '#F2EEF5', skyMid: '#DFD6E8', skyBot: '#C4B5D4', celestial: '#B83D5E', celestialX: 36, celestialY: 32, farColor: '#8C81A3', midColor: '#564B6E', nearColor: '#29223B', waterColor: '#F2EDF7', accent: '#B83D5E' },
  { type: 'inkPeak', skyTop: '#F5EFE6', skyMid: '#E8D6BE', skyBot: '#D4B690', celestial: '#C94A29', celestialX: 68, celestialY: 32, farColor: '#9C8A78', midColor: '#665445', nearColor: '#33271E', waterColor: '#F5EEE4', accent: '#C94A29' },
];

function buildLandscapeAvatar(spec: LandscapeSpec, idx: number): string {
  const g = `ls${idx}`;
  const stars = spec.isNight
    ? `<circle cx="18" cy="18" r="1.2" fill="#FFF" opacity="0.85"/><circle cx="42" cy="14" r="1.5" fill="#FFEAA7" opacity="0.9"/><circle cx="76" cy="18" r="1.1" fill="#FFF" opacity="0.8"/><circle cx="108" cy="20" r="1.4" fill="#FFF" opacity="0.85"/><circle cx="58" cy="28" r="1" fill="#FFF" opacity="0.7"/>`
    : '';

  if (spec.type === 'alpine') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${spec.skyTop}"/><stop offset="52%" stop-color="${spec.skyMid}"/><stop offset="100%" stop-color="${spec.skyBot}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/>${stars}
      <circle cx="${spec.celestialX}" cy="${spec.celestialY}" r="14" fill="${spec.celestial}" opacity="0.92"/>
      <polygon points="0,86 30,44 58,74 88,36 128,86" fill="${spec.farColor}"/>
      <polygon points="88,36 77,51 84,49 88,55 93,48 100,51" fill="${spec.accent}" opacity="0.9"/>
      <polygon points="30,44 21,57 28,54 31,59 35,54 40,56" fill="${spec.accent}" opacity="0.85"/>
      <polygon points="-4,92 22,62 50,86 78,56 108,82 132,68 132,96 -4,96" fill="${spec.midColor}"/>
      <rect y="90" width="128" height="38" fill="${spec.waterColor}"/>
      <ellipse cx="${spec.celestialX}" cy="100" rx="16" ry="2.2" fill="${spec.celestial}" opacity="0.65"/>
      <ellipse cx="${spec.celestialX}" cy="108" rx="10" ry="1.6" fill="${spec.celestial}" opacity="0.45"/>
      <path d="M0 96l10-12 8 10 9-14 10 14 8-8 8 10v32H0zM84 96l10-12 9 11 11-16 14 17v32H84z" fill="${spec.nearColor}"/>
    </svg>`);
  }

  if (spec.type === 'coast') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${spec.skyTop}"/><stop offset="56%" stop-color="${spec.skyMid}"/><stop offset="100%" stop-color="${spec.skyBot}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/>${stars}
      <circle cx="${spec.celestialX}" cy="${spec.celestialY}" r="16" fill="${spec.celestial}" opacity="0.92"/>
      <rect y="74" width="128" height="54" fill="${spec.waterColor}"/>
      <path d="M0 78q22-5 44 0t44 0 40-2v52H0z" fill="${spec.farColor}" opacity="0.6"/>
      <ellipse cx="${spec.celestialX}" cy="84" rx="20" ry="2.5" fill="${spec.accent}" opacity="0.72"/>
      <ellipse cx="${spec.celestialX}" cy="94" rx="13" ry="2" fill="${spec.accent}" opacity="0.55"/>
      <ellipse cx="${spec.celestialX}" cy="104" rx="8" ry="1.5" fill="${spec.accent}" opacity="0.4"/>
      <polygon points="38,76 48,48 52,76" fill="${spec.accent}" opacity="0.9"/>
      <polygon points="50,54 60,76 50,76" fill="${spec.midColor}" opacity="0.9"/>
      <path d="M34 76h30l-5 6H39z" fill="${spec.nearColor}"/>
      <path d="M0 106q30-10 62 6t66-4v20H0z" fill="${spec.nearColor}"/>
    </svg>`);
  }

  if (spec.type === 'aurora') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs>
        <linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${spec.skyTop}"/><stop offset="60%" stop-color="${spec.skyMid}"/><stop offset="100%" stop-color="${spec.skyBot}"/></linearGradient>
        <linearGradient id="${g}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${spec.celestial}" stop-opacity="0.85"/><stop offset="55%" stop-color="${spec.accent}" stop-opacity="0.65"/><stop offset="100%" stop-color="${spec.celestial}" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="128" height="128" fill="url(#${g})"/>${stars}
      <path d="M-8 56C18 16 44 58 70 22s44 12 66-8v34c-24 22-46-6-72 20S16 52-8 74z" fill="url(#${g}a)"/>
      <path d="M8 66C34 36 62 56 90 30s32 10 46 2v16c-18 14-34 2-54 18S34 56 8 76z" fill="${spec.celestial}" opacity="0.28"/>
      <polygon points="0,92 34,62 64,84 96,56 128,90 128,96 0,96" fill="${spec.farColor}"/>
      <rect y="92" width="128" height="36" fill="${spec.waterColor}"/>
      <path d="M18 102q32-6 64 2t38-2" fill="none" stroke="${spec.celestial}" stroke-width="3" opacity="0.45"/>
      <path d="M0 96l8-14 8 14 7-12 9 14v30H0zM92 96l9-16 8 14 9-14 10 16v30H92z" fill="${spec.nearColor}"/>
      <rect x="52" y="84" width="18" height="12" fill="${spec.midColor}"/><polygon points="49,84 61,75 73,84" fill="${spec.nearColor}"/><rect x="58" y="88" width="5" height="5" fill="#FFE082"/>
    </svg>`);
  }

  if (spec.type === 'blossomHill') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${spec.skyTop}"/><stop offset="55%" stop-color="${spec.skyMid}"/><stop offset="100%" stop-color="${spec.skyBot}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/>${stars}
      <circle cx="${spec.celestialX}" cy="${spec.celestialY}" r="14" fill="${spec.celestial}" opacity="0.9"/>
      <path d="M0 82q38-20 76 0t52-8v54H0z" fill="${spec.farColor}"/>
      <path d="M0 96q46-18 92 2t36-6v36H0z" fill="${spec.midColor}"/>
      <path d="M0 112q42-12 88 2t40-4v18H0z" fill="${spec.nearColor}"/>
      <rect x="28" y="76" width="6" height="26" fill="#4A3224"/>
      <circle cx="31" cy="64" r="18" fill="${spec.waterColor}"/><circle cx="18" cy="70" r="12" fill="${spec.accent}"/><circle cx="44" cy="70" r="13" fill="${spec.accent}"/>
      <circle cx="76" cy="54" r="2.6" fill="${spec.accent}"/><circle cx="94" cy="64" r="2.2" fill="${spec.waterColor}"/><circle cx="66" cy="72" r="2" fill="${spec.accent}"/><circle cx="104" cy="48" r="2.5" fill="${spec.accent}"/>
    </svg>`);
  }

  if (spec.type === 'desert') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${spec.skyTop}"/><stop offset="52%" stop-color="${spec.skyMid}"/><stop offset="100%" stop-color="${spec.skyBot}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/>${stars}
      <circle cx="${spec.celestialX}" cy="${spec.celestialY}" r="16" fill="${spec.celestial}" opacity="0.92"/>
      <path d="M0 78q36-18 72 0t56-6v56H0z" fill="${spec.farColor}"/>
      <path d="M0 92q44-16 84 6t44-10v40H0z" fill="${spec.midColor}"/>
      <path d="M0 108q50-16 100 4t28-4v20H0z" fill="${spec.nearColor}"/>
      <polygon points="82,78 96,52 110,78" fill="${spec.waterColor}" opacity="0.72"/>
      <polygon points="96,52 110,78 102,78" fill="${spec.nearColor}" opacity="0.85"/>
    </svg>`);
  }

  // inkPeak
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${spec.skyTop}"/><stop offset="55%" stop-color="${spec.skyMid}"/><stop offset="100%" stop-color="${spec.skyBot}"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#${g})"/>${stars}
    <circle cx="${spec.celestialX}" cy="${spec.celestialY}" r="13" fill="${spec.celestial}" opacity="0.86"/>
    <path d="M0 84L26 42l22 26 28-36 24 30 28-20v86H0z" fill="${spec.farColor}" opacity="0.72"/>
    <ellipse cx="44" cy="76" rx="38" ry="8" fill="${spec.waterColor}" opacity="0.65"/>
    <path d="M0 98l32-32 28 22 32-26 36 30v36H0z" fill="${spec.midColor}" opacity="0.85"/>
    <ellipse cx="86" cy="96" rx="34" ry="7" fill="${spec.waterColor}" opacity="0.58"/>
    <path d="M0 112q32-12 64-2t64-4v22H0z" fill="${spec.nearColor}"/>
    <path d="M46 108h24l-5 4H51z" fill="${spec.nearColor}"/><circle cx="56" cy="104" r="2.2" fill="${spec.nearColor}"/>
  </svg>`);
}

/* ============================================================================
 * 2. ANIME CHARACTER PORTRAITS (60 unique stylized anime avatars)
 * ============================================================================ */
type HairStyle = 'twintails' | 'longWavy' | 'spiky' | 'bob' | 'ponytail' | 'wolfCut';
type OutfitStyle = 'blazer' | 'kimono' | 'hoodie' | 'cloak' | 'scarf';
type AnimeAccessory = 'none' | 'catEars' | 'foxEars' | 'glasses' | 'ribbon' | 'headphones';

interface AnimePalette {
  bg1: string;
  bg2: string;
  hair: string;
  hairHi: string;
  eye: string;
  skin: string;
  outfit: string;
  accent: string;
  fx: 'petals' | 'stars' | 'bokeh' | 'moon';
}

const ANIME_PALETTES: AnimePalette[] = [
  { bg1: '#FFD4E5', bg2: '#B8C9FF', hair: '#2E2647', hairHi: '#53437D', eye: '#574BD4', skin: '#FFE7D8', outfit: '#2A3666', accent: '#FF6B9C', fx: 'petals' },
  { bg1: '#1A244A', bg2: '#4A3F7A', hair: '#DCE6F5', hairHi: '#FFFFFF', eye: '#3B9BE8', skin: '#FCE5D7', outfit: '#1E2A4A', accent: '#E8C268', fx: 'moon' },
  { bg1: '#FFE3C2', bg2: '#F59E84', hair: '#5E2720', hairHi: '#8C3F34', eye: '#D97B29', skin: '#FFE4CE', outfit: '#8A2830', accent: '#F7D272', fx: 'petals' },
  { bg1: '#152B38', bg2: '#2C6975', hair: '#1B2430', hairHi: '#3A4B61', eye: '#2CC9B4', skin: '#FBE2D0', outfit: '#1E3A47', accent: '#68F2D6', fx: 'stars' },
  { bg1: '#E2D4FF', bg2: '#9CB8FF', hair: '#6A4C9C', hairHi: '#9373C7', eye: '#9952D9', skin: '#FFF0E6', outfit: '#3E2F63', accent: '#FFD166', fx: 'stars' },
  { bg1: '#D8F5E3', bg2: '#89C9B8', hair: '#3B5441', hairHi: '#5B8063', eye: '#3AA368', skin: '#FFE6D4', outfit: '#2B4A38', accent: '#F2B84B', fx: 'bokeh' },
  { bg1: '#211938', bg2: '#6B2F63', hair: '#F5B8C8', hairHi: '#FFE0E8', eye: '#E64B7A', skin: '#FFF0E8', outfit: '#2B1F3B', accent: '#FF85A9', fx: 'moon' },
  { bg1: '#FFF0C2', bg2: '#F2B56B', hair: '#C47D33', hairHi: '#E8A858', eye: '#428A6B', skin: '#FFE5CF', outfit: '#4A3628', accent: '#E85D4A', fx: 'bokeh' },
  { bg1: '#121E36', bg2: '#2E5485', hair: '#3B5C8A', hairHi: '#628BC2', eye: '#59C7F5', skin: '#FCE6D9', outfit: '#1B2D47', accent: '#82E3FF', fx: 'stars' },
  { bg1: '#FADCD9', bg2: '#D4A5C7', hair: '#8F3E52', hairHi: '#BF6278', eye: '#C94462', skin: '#FFEAE0', outfit: '#472231', accent: '#F7C873', fx: 'petals' },
  { bg1: '#1F2933', bg2: '#486075', hair: '#242930', hairHi: '#48525E', eye: '#E09F3E', skin: '#F7D9C1', outfit: '#2A343E', accent: '#E09F3E', fx: 'bokeh' },
  { bg1: '#CDEEFF', bg2: '#85B8F2', hair: '#F2D379', hairHi: '#FFF0B8', eye: '#3B7DD8', skin: '#FFF0E3', outfit: '#274978', accent: '#FF758F', fx: 'stars' },
];

const HAIR_STYLES: HairStyle[] = ['twintails', 'longWavy', 'spiky', 'bob', 'ponytail', 'wolfCut'];
const OUTFIT_STYLES: OutfitStyle[] = ['blazer', 'kimono', 'hoodie', 'cloak', 'scarf'];
const ACCESSORIES: AnimeAccessory[] = ['none', 'catEars', 'foxEars', 'glasses', 'ribbon', 'headphones'];

function buildAnimeAvatar(idx: number): string {
  const g = `an${idx}`;
  const pal = ANIME_PALETTES[idx % ANIME_PALETTES.length];
  const hairStyle = HAIR_STYLES[Math.floor(idx / 10) % HAIR_STYLES.length];
  const outfit = OUTFIT_STYLES[(idx * 2 + Math.floor(idx / 6)) % OUTFIT_STYLES.length];
  const acc = ACCESSORIES[(idx + Math.floor(idx / 12) * 2) % ACCESSORIES.length];

  const fxSvg =
    pal.fx === 'moon'
      ? `<circle cx="98" cy="26" r="14" fill="#FFF3C4" opacity="0.88"/><circle cx="24" cy="22" r="1.6" fill="#FFF"/><circle cx="38" cy="14" r="1.2" fill="#FFF"/>`
      : pal.fx === 'petals'
      ? `<ellipse cx="22" cy="26" rx="5" ry="3" transform="rotate(-25 22 26)" fill="#FFF" opacity="0.65"/><ellipse cx="104" cy="34" rx="5" ry="3" transform="rotate(30 104 34)" fill="${pal.accent}" opacity="0.65"/><ellipse cx="96" cy="84" rx="4" ry="2.5" transform="rotate(-15 96 84)" fill="#FFF" opacity="0.55"/>`
      : pal.fx === 'stars'
      ? `<path d="M22 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM104 24l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#FFF" opacity="0.8"/>`
      : `<circle cx="22" cy="24" r="12" fill="#FFF" opacity="0.22"/><circle cx="104" cy="30" r="16" fill="${pal.accent}" opacity="0.2"/><circle cx="18" cy="88" r="10" fill="#FFF" opacity="0.18"/>`;

  const backHair =
    hairStyle === 'twintails'
      ? `<path d="M22 60c0-26 17-42 42-42s42 16 42 42c0 22-8 44-16 56H38c-8-12-16-34-16-56z" fill="${pal.hair}"/><path d="M16 66c-6 18-3 38 11 47 6-10 8-24 6-38zM112 66c6 18 3 38-11 47-6-10-8-24-6-38z" fill="${pal.hairHi}"/>`
      : hairStyle === 'longWavy'
      ? `<path d="M24 58c0-26 16-40 40-40s40 14 40 40c2 24-2 50-12 66H36c-10-16-14-42-12-66z" fill="${pal.hair}"/>`
      : hairStyle === 'ponytail'
      ? `<path d="M84 36c16 2 26 20 22 48-6-6-12-16-14-28z" fill="${pal.hairHi}"/><path d="M30 56c0-23 15-37 34-37s34 14 34 37l-6 36H36z" fill="${pal.hair}"/>`
      : hairStyle === 'bob'
      ? `<path d="M28 58c0-24 15-38 36-38s36 14 36 38c0 16-6 28-14 35H42c-8-7-14-19-14-35z" fill="${pal.hair}"/>`
      : hairStyle === 'spiky'
      ? `<path d="M26 56l-6-10 10-6-2-14 14-2 10-10 12 6 12-6 10 10 14 2-2 14 10 6-6 10-6 32H32z" fill="${pal.hair}"/>`
      : `<path d="M26 56c0-24 15-38 38-38s38 14 38 38c0 18-4 34-10 44H36c-6-10-10-26-10-44z" fill="${pal.hair}"/>`;

  const accBack =
    acc === 'catEars'
      ? `<polygon points="34,42 28,16 50,28" fill="${pal.hair}"/><polygon points="94,42 100,16 78,28" fill="${pal.hair}"/><polygon points="36,38 33,23 45,30" fill="#FFA8BA"/><polygon points="92,38 95,23 83,30" fill="#FFA8BA"/>`
      : acc === 'foxEars'
      ? `<polygon points="32,44 22,12 52,28" fill="${pal.hair}"/><polygon points="96,44 106,12 76,28" fill="${pal.hair}"/><polygon points="35,38 29,20 46,30" fill="#FFF3E0"/><polygon points="93,38 99,20 82,30" fill="#FFF3E0"/>`
      : '';

  const accFront =
    acc === 'glasses'
      ? `<rect x="44" y="60" width="15" height="10" rx="3" fill="none" stroke="${pal.accent}" stroke-width="1.8"/><rect x="69" y="60" width="15" height="10" rx="3" fill="none" stroke="${pal.accent}" stroke-width="1.8"/><line x1="59" y1="65" x2="69" y2="65" stroke="${pal.accent}" stroke-width="1.6"/>`
      : acc === 'ribbon'
      ? `<polygon points="86,34 98,28 96,42" fill="${pal.accent}"/><polygon points="86,34 76,28 78,40" fill="${pal.accent}"/><circle cx="86" cy="35" r="3.2" fill="#FFF"/>`
      : acc === 'headphones'
      ? `<path d="M32 62c0-22 14-36 32-36s32 14 32 36" fill="none" stroke="#222A38" stroke-width="4"/><rect x="27" y="54" width="9" height="20" rx="4" fill="${pal.accent}"/><rect x="92" y="54" width="9" height="20" rx="4" fill="${pal.accent}"/>`
      : '';

  const outfitSvg =
    outfit === 'kimono'
      ? `<path d="M26 128c5-20 17-31 38-31s33 11 38 31z" fill="${pal.outfit}"/><path d="M48 97l22 31M80 97l-14 19" stroke="${pal.accent}" stroke-width="4" stroke-linecap="round"/><path d="M52 97l12 16 12-16z" fill="#FFF8F5"/>`
      : outfit === 'hoodie'
      ? `<path d="M24 128c5-20 16-32 40-32s35 12 40 32z" fill="${pal.outfit}"/><path d="M44 98q20 12 40 0" fill="none" stroke="${pal.accent}" stroke-width="4"/><line x1="56" y1="104" x2="56" y2="122" stroke="#FFF" stroke-width="2"/><line x1="72" y1="104" x2="72" y2="122" stroke="#FFF" stroke-width="2"/>`
      : outfit === 'cloak'
      ? `<path d="M22 128c6-22 18-33 42-33s36 11 42 33z" fill="${pal.outfit}"/><path d="M44 96q20 14 40 0" fill="none" stroke="${pal.accent}" stroke-width="3"/><circle cx="64" cy="106" r="4.5" fill="${pal.accent}"/>`
      : outfit === 'scarf'
      ? `<path d="M26 128c5-20 17-31 38-31s33 11 38 31z" fill="${pal.outfit}"/><rect x="38" y="92" width="52" height="15" rx="7" fill="${pal.accent}"/><rect x="70" y="102" width="12" height="24" rx="4" fill="${pal.accent}"/>`
      : `<path d="M26 128c5-20 17-31 38-31s33 11 38 31z" fill="${pal.outfit}"/><path d="M52 97l12 18 12-18z" fill="#FFF"/><polygon points="64,104 60,118 64,125 68,118" fill="${pal.accent}"/>`;

  const smile = idx % 3 === 0 ? `<path d="M59 78q5 4 10 0" fill="none" stroke="#C46B66" stroke-width="2" stroke-linecap="round"/>` : idx % 3 === 1 ? `<path d="M60 79h8" stroke="#B56D65" stroke-width="1.8" stroke-linecap="round"/>` : `<path d="M59 77q5 5.5 10 0z" fill="#D9737A"/>`;

  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${pal.bg1}"/><stop offset="100%" stop-color="${pal.bg2}"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#${g})"/>${fxSvg}${accBack}${backHair}
    <rect x="57" y="84" width="14" height="16" rx="5" fill="${pal.skin}"/>
    ${outfitSvg}
    <ellipse cx="64" cy="64" rx="24" ry="27" fill="${pal.skin}"/>
    <ellipse cx="53" cy="65" rx="4.8" ry="5.8" fill="${pal.eye}"/><ellipse cx="75" cy="65" rx="4.8" ry="5.8" fill="${pal.eye}"/>
    <circle cx="53" cy="66" r="2.3" fill="#1A1624"/><circle cx="75" cy="66" r="2.3" fill="#1A1624"/>
    <circle cx="51.2" cy="63" r="1.9" fill="#FFF"/><circle cx="73.2" cy="63" r="1.9" fill="#FFF"/>
    <ellipse cx="45" cy="73" rx="4.2" ry="2.2" fill="#FF9BB0" opacity="0.58"/><ellipse cx="83" cy="73" rx="4.2" ry="2.2" fill="#FF9BB0" opacity="0.58"/>
    ${smile}
    <path d="M38 55c4-20 16-28 26-28 12 0 23 9 26 28-7-8-13-11-18-11-3 6-6 10-11 12-2-5-4-8-7-10-6 3-11 6-16 9z" fill="${pal.hair}"/>
    <path d="M46 43q18-9 36 0" fill="none" stroke="${pal.hairHi}" stroke-width="2.6" stroke-linecap="round" opacity="0.65"/>
    ${accFront}
  </svg>`);
}

/* ============================================================================
 * 3. CUTE PETS & ANIMALS (44 unique pet/animal avatars)
 * ============================================================================ */
type PetSpecies = 'cat' | 'shiba' | 'bunny' | 'panda' | 'fox' | 'owl' | 'bear' | 'penguin';

interface PetSpec {
  species: PetSpecies;
  bg: string;
  halo: string;
  fur: string;
  fur2: string;
  inner: string;
  acc: 'scarf' | 'glasses' | 'bowtie' | 'flower' | 'beret' | 'none';
  accColor: string;
}

const PET_SPECS: PetSpec[] = [
  { species: 'cat', bg: '#FFEED6', halo: '#FFD9A3', fur: '#F29B4B', fur2: '#FFF6EA', inner: '#FFB8BE', acc: 'scarf', accColor: '#C93838' },
  { species: 'cat', bg: '#E3ECFF', halo: '#C4D7FF', fur: '#333642', fur2: '#555A6B', inner: '#F0A8B8', acc: 'bowtie', accColor: '#E5B24C' },
  { species: 'cat', bg: '#FBE8F0', halo: '#F5CCE0', fur: '#FAF7F5', fur2: '#E3DDD8', inner: '#FFAEC4', acc: 'flower', accColor: '#FF7096' },
  { species: 'cat', bg: '#E4F2EC', halo: '#C2E3D5', fur: '#8C96A6', fur2: '#DCE3ED', inner: '#F5B5C2', acc: 'glasses', accColor: '#C9963B' },
  { species: 'cat', bg: '#F7EEDB', halo: '#EAD9B7', fur: '#F5EFE6', fur2: '#5E4538', inner: '#F2B1B8', acc: 'beret', accColor: '#8A3038' },
  { species: 'cat', bg: '#E8E3FA', halo: '#D2C7F2', fur: '#C78A5B', fur2: '#FFF5E8', inner: '#FFB0BC', acc: 'scarf', accColor: '#3A7D7C' },
  { species: 'shiba', bg: '#FFF3D9', halo: '#FFE1A6', fur: '#DE8F43', fur2: '#FFF7EB', inner: '#F2B2A2', acc: 'scarf', accColor: '#2E7D5B' },
  { species: 'shiba', bg: '#E3EDF7', halo: '#C5DCF0', fur: '#333136', fur2: '#EBC396', inner: '#D9A091', acc: 'bowtie', accColor: '#D64545' },
  { species: 'shiba', bg: '#F2F5E1', halo: '#DCE6BA', fur: '#F5E6CC', fur2: '#FFFDF8', inner: '#F2B6B0', acc: 'flower', accColor: '#F5A623' },
  { species: 'shiba', bg: '#FCEAE6', halo: '#F7D0C8', fur: '#CC783B', fur2: '#FFF5E8', inner: '#F0AE9E', acc: 'glasses', accColor: '#3B4D6B' },
  { species: 'shiba', bg: '#E6F0EC', halo: '#C7DFD6', fur: '#9E6B47', fur2: '#F7EAD7', inner: '#E8A89A', acc: 'beret', accColor: '#3C5978' },
  { species: 'shiba', bg: '#F0E6FA', halo: '#DBC8F2', fur: '#E8A558', fur2: '#FFF9F0', inner: '#F5B8B0', acc: 'none', accColor: '#C94B4B' },
  { species: 'bunny', bg: '#FFE8F0', halo: '#FFCCE0', fur: '#FFFFFF', fur2: '#F2EDF0', inner: '#FFAEC8', acc: 'flower', accColor: '#FF75A0' },
  { species: 'bunny', bg: '#E6F2E8', halo: '#C7E3CC', fur: '#E8D5C0', fur2: '#FFF8F0', inner: '#F5B5B5', acc: 'scarf', accColor: '#D95B5B' },
  { species: 'bunny', bg: '#E6EEFA', halo: '#C7D9F5', fur: '#B5BCC9', fur2: '#EEF2F7', inner: '#F5B5C8', acc: 'bowtie', accColor: '#4A7AC2' },
  { species: 'bunny', bg: '#FFF5D9', halo: '#FFE5A6', fur: '#D9A773', fur2: '#FFF5E6', inner: '#F2B2AE', acc: 'beret', accColor: '#5B8C68' },
  { species: 'bunny', bg: '#EFE6FA', halo: '#DAC7F2', fur: '#4D4652', fur2: '#E8E3ED', inner: '#F0A8BE', acc: 'glasses', accColor: '#E5B852' },
  { species: 'panda', bg: '#DFF2DF', halo: '#BFE3BF', fur: '#FFFFFF', fur2: '#23262B', inner: '#FFA8B6', acc: 'scarf', accColor: '#D14141' },
  { species: 'panda', bg: '#FCEAD9', halo: '#F7D3B2', fur: '#D96D36', fur2: '#592B1B', inner: '#FFF0E0', acc: 'glasses', accColor: '#2E5B47' },
  { species: 'panda', bg: '#E3EEF7', halo: '#C4DCF0', fur: '#FFFDF8', fur2: '#2B313B', inner: '#FFB2C0', acc: 'bowtie', accColor: '#3A7D7B' },
  { species: 'panda', bg: '#F5E8F5', halo: '#E3CCE3', fur: '#FFF9F2', fur2: '#3B2F3D', inner: '#FFAEC4', acc: 'flower', accColor: '#E86F98' },
  { species: 'panda', bg: '#EDF5DC', halo: '#D4E6B3', fur: '#C45B2C', fur2: '#4A2417', inner: '#FFF3E6', acc: 'beret', accColor: '#4E7A4B' },
  { species: 'fox', bg: '#DCF0ED', halo: '#B6DFD9', fur: '#E66B32', fur2: '#FFF8F0', inner: '#332620', acc: 'scarf', accColor: '#B82C2C' },
  { species: 'fox', bg: '#E3ECFA', halo: '#C2D7F5', fur: '#F5F7FA', fur2: '#FFFFFF', inner: '#A8B8CF', acc: 'scarf', accColor: '#3A6FA8' },
  { species: 'fox', bg: '#FFF0D6', halo: '#FFDCA6', fur: '#E0A458', fur2: '#FFF8EB', inner: '#8C5B32', acc: 'glasses', accColor: '#2E4C66' },
  { species: 'fox', bg: '#F2E6FA', halo: '#DEC7F2', fur: '#D95D43', fur2: '#FFF5EC', inner: '#2E2226', acc: 'flower', accColor: '#F5B841' },
  { species: 'fox', bg: '#E6F2E4', halo: '#C6E3C2', fur: '#B55B3B', fur2: '#FAF3EB', inner: '#2E201C', acc: 'beret', accColor: '#2C614D' },
  { species: 'fox', bg: '#FCEAE6', halo: '#F5CEC6', fur: '#4D5566', fur2: '#F0F3F7', inner: '#262A33', acc: 'bowtie', accColor: '#D4A03E' },
  { species: 'owl', bg: '#1F2C4A', halo: '#314570', fur: '#8C6244', fur2: '#E8D5BC', inner: '#F5B841', acc: 'glasses', accColor: '#E8C568' },
  { species: 'owl', bg: '#DCECF7', halo: '#BBD8ED', fur: '#F2F6FA', fur2: '#DCE4ED', inner: '#F2A83B', acc: 'scarf', accColor: '#C43B4B' },
  { species: 'owl', bg: '#263830', halo: '#3A574B', fur: '#6E5544', fur2: '#DFCBB2', inner: '#F2B84B', acc: 'bowtie', accColor: '#C94B3B' },
  { species: 'owl', bg: '#302347', halo: '#4C3970', fur: '#5C667D', fur2: '#E3E7F0', inner: '#FFD166', acc: 'beret', accColor: '#A8385B' },
  { species: 'owl', bg: '#F7EEDB', halo: '#E8D6B3', fur: '#A6734B', fur2: '#F5E8D3', inner: '#E69B38', acc: 'none', accColor: '#4A6E58' },
  { species: 'bear', bg: '#FFF0D9', halo: '#FFDCAB', fur: '#A66D42', fur2: '#E6C29E', inner: '#7A4A28', acc: 'scarf', accColor: '#C94242' },
  { species: 'bear', bg: '#DCEEF7', halo: '#BBDDF0', fur: '#F7FAFC', fur2: '#E6EFF5', inner: '#B8C9D6', acc: 'scarf', accColor: '#3675A8' },
  { species: 'bear', bg: '#E8F2E4', halo: '#CBE3C3', fur: '#6E4C36', fur2: '#CFA988', inner: '#4A3122', acc: 'glasses', accColor: '#D4A03E' },
  { species: 'bear', bg: '#FCEAF0', halo: '#F7CFE0', fur: '#D49A6A', fur2: '#F5DEC4', inner: '#9E6942', acc: 'flower', accColor: '#FF78A0' },
  { species: 'bear', bg: '#EBE6FA', halo: '#D4C8F2', fur: '#423E4A', fur2: '#B8B0C2', inner: '#28252E', acc: 'bowtie', accColor: '#E0A83E' },
  { species: 'bear', bg: '#F7F0E2', halo: '#E8DBC0', fur: '#C48D58', fur2: '#F2DCC2', inner: '#8C5B32', acc: 'beret', accColor: '#4A7358' },
  { species: 'penguin', bg: '#D4ECFA', halo: '#B5DFF5', fur: '#2B3D52', fur2: '#FFFFFF', inner: '#F59E2D', acc: 'scarf', accColor: '#D94545' },
  { species: 'penguin', bg: '#E6E4FA', halo: '#CFCBF5', fur: '#3A4663', fur2: '#FFFFFF', inner: '#F2A83B', acc: 'bowtie', accColor: '#3AA385' },
  { species: 'penguin', bg: '#FCE8EE', halo: '#F5CCDA', fur: '#4C566A', fur2: '#FFFDF8', inner: '#F59B42', acc: 'beret', accColor: '#C94B6E' },
  { species: 'penguin', bg: '#DDF2EC', halo: '#BCE3D8', fur: '#243647', fur2: '#FFFFFF', inner: '#F7A83B', acc: 'glasses', accColor: '#E5B852' },
  { species: 'penguin', bg: '#FFF2D9', halo: '#FFE0AD', fur: '#364A5E', fur2: '#FFFFFF', inner: '#E88B2E', acc: 'flower', accColor: '#FF85A1' },
];

function buildCutePetAvatar(spec: PetSpec): string {
  const accSvg =
    spec.acc === 'scarf'
      ? `<path d="M32 94q32 10 64 0v13q-32 10-64 0z" fill="${spec.accColor}"/><rect x="74" y="102" width="13" height="22" rx="5" fill="${spec.accColor}"/>`
      : spec.acc === 'glasses'
      ? `<circle cx="51" cy="64" r="9" fill="none" stroke="${spec.accColor}" stroke-width="2.2"/><circle cx="77" cy="64" r="9" fill="none" stroke="${spec.accColor}" stroke-width="2.2"/><line x1="60" y1="64" x2="68" y2="64" stroke="${spec.accColor}" stroke-width="2"/>`
      : spec.acc === 'bowtie'
      ? `<polygon points="64,102 48,94 48,110" fill="${spec.accColor}"/><polygon points="64,102 80,94 80,110" fill="${spec.accColor}"/><circle cx="64" cy="102" r="4" fill="#FFF"/>`
      : spec.acc === 'flower'
      ? `<g transform="translate(88,36)"><circle cx="0" cy="-6" r="5" fill="${spec.accColor}"/><circle cx="6" cy="0" r="5" fill="${spec.accColor}"/><circle cx="0" cy="6" r="5" fill="${spec.accColor}"/><circle cx="-6" cy="0" r="5" fill="${spec.accColor}"/><circle r="3.5" fill="#FFE066"/></g>`
      : spec.acc === 'beret'
      ? `<ellipse cx="64" cy="34" rx="28" ry="11" fill="${spec.accColor}"/><circle cx="64" cy="22" r="3.5" fill="${spec.accColor}"/>`
      : '';

  if (spec.species === 'bunny') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="${spec.bg}"/><circle cx="64" cy="68" r="52" fill="${spec.halo}"/>
      <ellipse cx="46" cy="34" rx="10" ry="26" transform="rotate(-10 46 34)" fill="${spec.fur}" stroke="#4A3C36" stroke-width="2"/>
      <ellipse cx="82" cy="34" rx="10" ry="26" transform="rotate(10 82 34)" fill="${spec.fur}" stroke="#4A3C36" stroke-width="2"/>
      <ellipse cx="46" cy="35" rx="5" ry="17" transform="rotate(-10 46 35)" fill="${spec.inner}"/>
      <ellipse cx="82" cy="35" rx="5" ry="17" transform="rotate(10 82 35)" fill="${spec.inner}"/>
      <ellipse cx="64" cy="74" rx="34" ry="30" fill="${spec.fur}" stroke="#4A3C36" stroke-width="2"/>
      <circle cx="51" cy="70" r="4" fill="#2E2422"/><circle cx="77" cy="70" r="4" fill="#2E2422"/>
      <circle cx="49.8" cy="68.5" r="1.4" fill="#FFF"/><circle cx="75.8" cy="68.5" r="1.4" fill="#FFF"/>
      <polygon points="64,76 60,80 68,80" fill="#FF92A5"/>
      <path d="M58 84q3 3 6 0q3 3 6 0" fill="none" stroke="#4A3C36" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="42" cy="78" rx="5" ry="2.8" fill="#FFA6B8" opacity="0.65"/><ellipse cx="86" cy="78" rx="5" ry="2.8" fill="#FFA6B8" opacity="0.65"/>
      ${accSvg}
    </svg>`);
  }

  if (spec.species === 'owl') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="${spec.bg}"/><circle cx="64" cy="66" r="52" fill="${spec.halo}"/>
      <polygon points="34,42 28,24 48,34" fill="${spec.fur}"/><polygon points="94,42 100,24 80,34" fill="${spec.fur}"/>
      <ellipse cx="64" cy="74" rx="38" ry="42" fill="${spec.fur}"/>
      <ellipse cx="64" cy="86" rx="24" ry="26" fill="${spec.fur2}"/>
      <circle cx="50" cy="62" r="14" fill="${spec.fur2}"/><circle cx="78" cy="62" r="14" fill="${spec.fur2}"/>
      <circle cx="50" cy="62" r="8" fill="${spec.inner}"/><circle cx="78" cy="62" r="8" fill="${spec.inner}"/>
      <circle cx="50" cy="62" r="4.5" fill="#181818"/><circle cx="78" cy="62" r="4.5" fill="#181818"/>
      <circle cx="48.5" cy="60" r="1.8" fill="#FFF"/><circle cx="76.5" cy="60" r="1.8" fill="#FFF"/>
      <polygon points="60,68 68,68 64,77" fill="#E89A2C"/>
      ${accSvg}
    </svg>`);
  }

  if (spec.species === 'penguin') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="${spec.bg}"/><circle cx="64" cy="68" r="52" fill="${spec.halo}"/>
      <ellipse cx="64" cy="76" rx="38" ry="42" fill="${spec.fur}"/>
      <ellipse cx="64" cy="84" rx="26" ry="32" fill="${spec.fur2}"/>
      <circle cx="51" cy="62" r="4.2" fill="#18202B"/><circle cx="77" cy="62" r="4.2" fill="#18202B"/>
      <circle cx="50" cy="60.5" r="1.5" fill="#FFF"/><circle cx="76" cy="60.5" r="1.5" fill="#FFF"/>
      <polygon points="56,68 72,68 64,78" fill="${spec.inner}"/>
      <ellipse cx="42" cy="70" rx="5" ry="2.8" fill="#FFA8B6" opacity="0.65"/><ellipse cx="86" cy="70" rx="5" ry="2.8" fill="#FFA8B6" opacity="0.65"/>
      ${accSvg}
    </svg>`);
  }

  if (spec.species === 'bear' || spec.species === 'panda') {
    const patches =
      spec.species === 'panda'
        ? `<ellipse cx="49" cy="64" rx="10" ry="12" transform="rotate(-14 49 64)" fill="${spec.fur2}"/><ellipse cx="79" cy="64" rx="10" ry="12" transform="rotate(14 79 64)" fill="${spec.fur2}"/><circle cx="50" cy="63" r="3" fill="#FFF"/><circle cx="78" cy="63" r="3" fill="#FFF"/><circle cx="51" cy="63" r="1.4" fill="#141414"/><circle cx="77" cy="63" r="1.4" fill="#141414"/>`
        : `<ellipse cx="64" cy="76" rx="15" ry="11" fill="${spec.fur2}"/><circle cx="51" cy="63" r="4" fill="#261C18"/><circle cx="77" cy="63" r="4" fill="#261C18"/><circle cx="49.8" cy="61.5" r="1.4" fill="#FFF"/><circle cx="75.8" cy="61.5" r="1.4" fill="#FFF"/>`;
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="${spec.bg}"/><circle cx="64" cy="66" r="52" fill="${spec.halo}"/>
      <circle cx="36" cy="38" r="14" fill="${spec.species === 'panda' ? spec.fur2 : spec.fur}"/><circle cx="92" cy="38" r="14" fill="${spec.species === 'panda' ? spec.fur2 : spec.fur}"/>
      <circle cx="36" cy="38" r="7" fill="${spec.inner}" opacity="0.55"/><circle cx="92" cy="38" r="7" fill="${spec.inner}" opacity="0.55"/>
      <ellipse cx="64" cy="68" rx="36" ry="33" fill="${spec.fur}" stroke="#3A2D26" stroke-width="2"/>
      ${patches}
      <ellipse cx="64" cy="73" rx="5.5" ry="3.8" fill="#261C18"/>
      <path d="M57 81q7 5 14 0" fill="none" stroke="#261C18" stroke-width="2" stroke-linecap="round"/>
      ${accSvg}
    </svg>`);
  }

  // cat / shiba / fox
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <rect width="128" height="128" fill="${spec.bg}"/><circle cx="64" cy="68" r="52" fill="${spec.halo}"/>
    <polygon points="32,54 26,20 56,36" fill="${spec.fur}" stroke="#4A3628" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="96,54 102,20 72,36" fill="${spec.fur}" stroke="#4A3628" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="35,47 32,28 49,38" fill="${spec.inner}"/><polygon points="93,47 96,28 79,38" fill="${spec.inner}"/>
    <ellipse cx="64" cy="66" rx="35" ry="30" fill="${spec.fur}" stroke="#4A3628" stroke-width="2"/>
    <path d="M32 70q16-6 32 10q16-16 32-10c-4 15-16 25-32 26-16-1-28-11-32-26z" fill="${spec.fur2}"/>
    <circle cx="51" cy="63" r="4" fill="#2A1F1A"/><circle cx="77" cy="63" r="4" fill="#2A1F1A"/>
    <circle cx="49.8" cy="61.5" r="1.4" fill="#FFF"/><circle cx="75.8" cy="61.5" r="1.4" fill="#FFF"/>
    <ellipse cx="64" cy="73" rx="5" ry="3.5" fill="#2A1F1A"/>
    <path d="M57 80q3.5 3.5 7 0q3.5 3.5 7 0" fill="none" stroke="#4A3628" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="42" cy="72" rx="4.8" ry="2.6" fill="#FFA6B2" opacity="0.6"/><ellipse cx="86" cy="72" rx="4.8" ry="2.6" fill="#FFA6B2" opacity="0.6"/>
    ${accSvg}
  </svg>`);
}

/* ============================================================================
 * 4. ARCHITECTURE & CITY SKYLINES (36 unique avatars)
 * ============================================================================ */
type ArchType = 'torii' | 'pagoda' | 'castle' | 'tower' | 'santorini' | 'skyline';

const ARCH_PALETTES: [string, string, string, string, string][] = [
  ['#25356B', '#DF7561', '#FBD897', '#C93028', '#224563'],
  ['#121A3B', '#2C3F75', '#5C77B5', '#E8B858', '#152447'],
  ['#4C8AC9', '#99CCF0', '#F5E7C6', '#D44235', '#2E6A94'],
  ['#3B2654', '#A84E78', '#F7B48E', '#F7D272', '#2B1D42'],
  ['#1A4B5C', '#4D949E', '#D1EFEA', '#D95D48', '#1B5A6E'],
  ['#21253B', '#4B527A', '#A894B5', '#FFE08A', '#1B2038'],
];

const ARCH_TYPES: ArchType[] = ['torii', 'pagoda', 'castle', 'tower', 'santorini', 'skyline'];

function buildArchitectureAvatar(idx: number): string {
  const g = `ar${idx}`;
  const type = ARCH_TYPES[idx % ARCH_TYPES.length];
  const [s1, s2, s3, accent, base] = ARCH_PALETTES[Math.floor(idx / ARCH_TYPES.length) % ARCH_PALETTES.length];
  const moonX = idx % 2 === 0 ? 94 : 30;

  if (type === 'torii') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s1}"/><stop offset="55%" stop-color="${s2}"/><stop offset="100%" stop-color="${s3}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/><circle cx="${moonX}" cy="34" r="15" fill="#FFF3D1" opacity="0.85"/>
      <rect y="92" width="128" height="36" fill="${base}"/>
      <path d="M18 40q46 10 92 0l-3 8q-43 9-86 0z" fill="#1D1918"/>
      <path d="M22 46q42 8 84 0v6q-42 8-84 0z" fill="${accent}"/>
      <rect x="28" y="60" width="72" height="7" fill="${accent}"/>
      <rect x="38" y="48" width="9" height="60" fill="${accent}"/><rect x="81" y="48" width="9" height="60" fill="${accent}"/>
      <rect x="59" y="50" width="10" height="14" fill="#1D1918"/>
    </svg>`);
  }
  if (type === 'pagoda') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s1}"/><stop offset="55%" stop-color="${s2}"/><stop offset="100%" stop-color="${s3}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/><circle cx="${moonX}" cy="32" r="16" fill="#FFF2C6" opacity="0.85"/>
      <line x1="64" y1="14" x2="64" y2="30" stroke="#1E1B1A" stroke-width="2.5"/>
      <polygon points="44,44 64,28 84,44" fill="#232024"/><rect x="50" y="44" width="28" height="12" fill="${accent}"/>
      <polygon points="36,68 64,54 92,68" fill="#232024"/><rect x="46" y="68" width="36" height="14" fill="${accent}"/>
      <polygon points="28,94 64,78 100,94" fill="#232024"/><rect x="42" y="94" width="44" height="20" fill="${accent}"/>
      <rect y="108" width="128" height="20" fill="${base}"/>
    </svg>`);
  }
  if (type === 'castle') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s1}"/><stop offset="55%" stop-color="${s2}"/><stop offset="100%" stop-color="${s3}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/><circle cx="${moonX}" cy="30" r="14" fill="#FFF3CC" opacity="0.88"/>
      <rect x="26" y="62" width="18" height="54" fill="#D8D2C5"/><polygon points="22,62 35,38 48,62" fill="${base}"/>
      <rect x="84" y="62" width="18" height="54" fill="#D8D2C5"/><polygon points="80,62 93,38 106,62" fill="${base}"/>
      <rect x="44" y="48" width="40" height="68" fill="#EBE5D8"/><polygon points="40,48 64,20 88,48" fill="${base}"/>
      <rect x="58" y="88" width="12" height="24" rx="6" fill="#2B2624"/>
      <rect x="59" y="58" width="10" height="14" rx="5" fill="${accent}"/>
      <path d="M0 108q40-10 80 2t48-4v22H0z" fill="${base}"/>
    </svg>`);
  }
  if (type === 'tower') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s1}"/><stop offset="55%" stop-color="${s2}"/><stop offset="100%" stop-color="${s3}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/><circle cx="${moonX}" cy="30" r="14" fill="#FFF3C6" opacity="0.88"/>
      <path d="M62 18h4l8 58 20 38h-16l-8-18H58l-8 18H34l20-38z" fill="#2A2633"/>
      <rect x="46" y="68" width="36" height="5" fill="${accent}"/><rect x="52" y="46" width="24" height="4" fill="${accent}"/>
      <path d="M52 114c4-14 20-14 24 0z" fill="${s3}" opacity="0.7"/>
      <rect y="112" width="128" height="16" fill="${base}"/>
    </svg>`);
  }
  if (type === 'santorini') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s1}"/><stop offset="55%" stop-color="${s2}"/><stop offset="100%" stop-color="${s3}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/><circle cx="${moonX}" cy="28" r="13" fill="#FFF4CC"/>
      <rect y="84" width="128" height="44" fill="${base}"/>
      <path d="M36 68a28 24 0 0 1 56 0z" fill="#246EB9"/>
      <rect x="30" y="68" width="68" height="44" fill="#FAFCFF"/>
      <rect x="14" y="80" width="28" height="36" fill="#F2F6FA"/><rect x="86" y="76" width="28" height="40" fill="#EDF3FA"/>
      <rect x="57" y="84" width="14" height="22" rx="7" fill="#246EB9"/>
      <circle cx="26" cy="96" r="7" fill="#E03E8C"/><circle cx="102" cy="94" r="8" fill="#E03E8C"/>
    </svg>`);
  }
  // skyline
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s1}"/><stop offset="60%" stop-color="${s2}"/><stop offset="100%" stop-color="${s3}"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#${g})"/><circle cx="${moonX}" cy="26" r="12" fill="#FFF3C6" opacity="0.88"/>
    <rect x="8" y="62" width="22" height="66" fill="${base}"/><rect x="34" y="46" width="20" height="82" fill="#1E2B47"/>
    <rect x="58" y="28" width="22" height="100" fill="${base}"/><polygon points="58,28 69,14 80,28" fill="${base}"/>
    <rect x="84" y="54" width="18" height="74" fill="#1E2B47"/><rect x="104" y="70" width="20" height="58" fill="${base}"/>
    <g fill="${accent}" opacity="0.9"><rect x="13" y="70" width="5" height="5"/><rect x="21" y="82" width="5" height="5"/><rect x="40" y="56" width="8" height="4"/><rect x="40" y="68" width="8" height="4"/><rect x="64" y="38" width="10" height="4"/><rect x="64" y="52" width="10" height="4"/><rect x="64" y="66" width="10" height="4"/><rect x="90" y="64" width="6" height="5"/><rect x="110" y="80" width="6" height="5"/></g>
  </svg>`);
}

/* ============================================================================
 * 5. FLOWERS & BOTANICALS (32 unique avatars)
 * ============================================================================ */
type FlowerType = 'lotus' | 'rose' | 'sunflower' | 'sakuraBranch' | 'plumSnow' | 'hydrangea';

const FLOWER_SCHEMES: [FlowerType, string, string, string, string, string][] = [
  ['lotus', '#163B35', '#296357', '#F28AB2', '#FFD6E6', '#F7CB52'],
  ['lotus', '#1B2D47', '#2E547A', '#FFF6FA', '#FFE3F0', '#F5C443'],
  ['lotus', '#291D3D', '#523B73', '#E88AC9', '#FAD4EE', '#FFD86B'],
  ['lotus', '#1E3828', '#386B4C', '#F79F79', '#FFE0CC', '#FFE270'],
  ['lotus', '#142E38', '#265E6E', '#F0759C', '#FFC9DB', '#F7D259'],
  ['rose', '#1B2B22', '#2F593D', '#9E1A2D', '#DE3B52', '#FF8599'],
  ['rose', '#2B1F2E', '#4F3457', '#C94B7C', '#F285AE', '#FFC9DF'],
  ['rose', '#29221A', '#574632', '#D9822B', '#F5B056', '#FFE0A3'],
  ['rose', '#1A2438', '#2E456B', '#4278C9', '#7AB0F5', '#C7E2FF'],
  ['rose', '#2B1A20', '#592E3C', '#E8D8C8', '#FFF7F0', '#F5B8C6'],
  ['sunflower', '#4BA3E3', '#C9ECFF', '#F2A31B', '#FFD74F', '#593317'],
  ['sunflower', '#2B3A6E', '#E38866', '#E88B23', '#FFC84A', '#4A2612'],
  ['sunflower', '#3A7D75', '#C7F0E3', '#F5B22C', '#FFE066', '#543014'],
  ['sunflower', '#5A4A8A', '#F2B8C6', '#F09826', '#FFD25A', '#4D2B16'],
  ['sunflower', '#629E56', '#E4F5CC', '#F2A622', '#FFDA5C', '#5C3418'],
  ['sakuraBranch', '#5D8ED6', '#DCEEFF', '#FF9EC2', '#FFDCEB', '#54352C'],
  ['sakuraBranch', '#232B54', '#5A68A6', '#FFB3CF', '#FFE6F0', '#382524'],
  ['sakuraBranch', '#D97C8B', '#FDE3D2', '#FFACC9', '#FFF0F5', '#4D2F2A'],
  ['sakuraBranch', '#47788C', '#C9EAF0', '#FFA3C4', '#FFE0EC', '#4A3029'],
  ['sakuraBranch', '#6B5994', '#E6D6F5', '#FFB5D2', '#FFF0F7', '#422B2B'],
  ['sakuraBranch', '#F2EDE2', '#DFD4C0', '#EB84A6', '#FFD4E2', '#47332A'],
  ['plumSnow', '#24344D', '#4A678C', '#D93B4E', '#FF8A9A', '#FFFFFF'],
  ['plumSnow', '#F2EBE0', '#DBD0BE', '#C93446', '#F57A89', '#FFFDF8'],
  ['plumSnow', '#1C2636', '#3A4E6B', '#F5EFE6', '#FFFFFF', '#FFE082'],
  ['plumSnow', '#3B2836', '#78516B', '#E34B67', '#FF9EB2', '#FFF5F8'],
  ['plumSnow', '#223836', '#456E6A', '#D94352', '#FF94A1', '#F0FAF8'],
  ['hydrangea', '#D8EBFA', '#B8D6F5', '#5C8CE6', '#9CC0FF', '#3A7A58'],
  ['hydrangea', '#ECE0FA', '#D6C0F5', '#8C68D9', '#C0A6FF', '#447A5E'],
  ['hydrangea', '#FADEEB', '#F2C0D8', '#D9689C', '#FFA6CF', '#3E7A56'],
  ['hydrangea', '#DDF2EE', '#BBE3DC', '#45A8A8', '#8FE0E0', '#367554'],
  ['hydrangea', '#233152', '#3E578A', '#73A6FF', '#B8D4FF', '#3B7D60'],
  ['hydrangea', '#F5EFE2', '#E3D7C3', '#7A8AD9', '#B8C4FF', '#487A56'],
];

function buildBotanicalAvatar(idx: number): string {
  const g = `fl${idx}`;
  const [type, bg1, bg2, p1, p2, core] = FLOWER_SCHEMES[idx % FLOWER_SCHEMES.length];

  if (type === 'lotus') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><radialGradient id="${g}" cx="50%" cy="55%" r="68%"><stop offset="0%" stop-color="${bg2}"/><stop offset="100%" stop-color="${bg1}"/></radialGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/>
      <ellipse cx="64" cy="90" rx="48" ry="18" fill="#255943" stroke="#579675" stroke-width="1.5"/>
      <path d="M64 82C38 80 22 64 26 48c16 4 30 16 38 34zM64 82C90 80 106 64 102 48c-16 4-30 16-38 34z" fill="${p1}"/>
      <path d="M64 84C44 68 38 44 48 30c12 10 18 28 16 54zM64 84C84 68 90 44 80 30c-12 10-18 28-16 54z" fill="${p2}"/>
      <path d="M64 84C52 60 54 34 64 20c10 14 12 40 0 64z" fill="#FFF5F9"/>
      <ellipse cx="64" cy="78" rx="10" ry="4.5" fill="${core}"/>
    </svg>`);
  }
  if (type === 'rose') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><radialGradient id="${g}" cx="50%" cy="48%" r="68%"><stop offset="0%" stop-color="${bg2}"/><stop offset="100%" stop-color="${bg1}"/></radialGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/>
      <ellipse cx="36" cy="88" rx="22" ry="11" transform="rotate(-28 36 88)" fill="#2F6B46"/><ellipse cx="92" cy="88" rx="22" ry="11" transform="rotate(28 92 88)" fill="#2F6B46"/>
      <circle cx="64" cy="60" r="34" fill="${p1}"/><circle cx="54" cy="54" r="24" fill="${p2}"/><circle cx="74" cy="56" r="23" fill="${p1}"/><circle cx="64" cy="68" r="21" fill="${p2}"/><circle cx="64" cy="56" r="16" fill="${core}"/>
      <path d="M54 56c0-7 6-11 12-10 6 1 9 6 8 11-1 5-6 8-11 7-4-1-6-4-5-8 1-3 4-4 7-3" fill="none" stroke="${p1}" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`);
  }
  if (type === 'sunflower') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/>
      <g transform="translate(64,64)">
        <g fill="${p1}"><ellipse rx="10" ry="44" transform="rotate(0)"/><ellipse rx="10" ry="44" transform="rotate(30)"/><ellipse rx="10" ry="44" transform="rotate(60)"/><ellipse rx="10" ry="44" transform="rotate(90)"/><ellipse rx="10" ry="44" transform="rotate(120)"/><ellipse rx="10" ry="44" transform="rotate(150)"/></g>
        <g fill="${p2}"><ellipse rx="8" ry="40" transform="rotate(15)"/><ellipse rx="8" ry="40" transform="rotate(45)"/><ellipse rx="8" ry="40" transform="rotate(75)"/><ellipse rx="8" ry="40" transform="rotate(105)"/><ellipse rx="8" ry="40" transform="rotate(135)"/><ellipse rx="8" ry="40" transform="rotate(165)"/></g>
        <circle r="20" fill="${core}"/><circle r="13" fill="none" stroke="#C98A42" stroke-width="2" stroke-dasharray="3 3"/>
      </g>
    </svg>`);
  }
  if (type === 'sakuraBranch' || type === 'plumSnow') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/>
      <path d="M-4 92Q48 76 118 26" fill="none" stroke="${type === 'sakuraBranch' ? core : '#3B2A26'}" stroke-width="6" stroke-linecap="round"/>
      <path d="M46 74Q64 52 72 34" fill="none" stroke="${type === 'sakuraBranch' ? core : '#3B2A26'}" stroke-width="4" stroke-linecap="round"/>
      <g transform="translate(44,72)"><circle cy="-8" r="7" fill="${p1}"/><circle cx="8" cy="-2" r="7" fill="${p2}"/><circle cx="5" cy="7" r="7" fill="${p1}"/><circle cx="-5" cy="7" r="7" fill="${p2}"/><circle cx="-8" cy="-2" r="7" fill="${p1}"/><circle r="4" fill="#FFE073"/></g>
      <g transform="translate(86,48)"><circle cy="-9" r="8" fill="${p2}"/><circle cx="9" cy="-2" r="8" fill="${p1}"/><circle cx="6" cy="8" r="8" fill="${p2}"/><circle cx="-6" cy="8" r="8" fill="${p1}"/><circle cx="-9" cy="-2" r="8" fill="${p2}"/><circle r="4.5" fill="#FFE073"/></g>
      <g transform="translate(70,32) scale(0.75)"><circle cy="-8" r="7" fill="${p1}"/><circle cx="8" cy="-2" r="7" fill="${p2}"/><circle cx="5" cy="7" r="7" fill="${p1}"/><circle cx="-5" cy="7" r="7" fill="${p2}"/><circle cx="-8" cy="-2" r="7" fill="${p1}"/><circle r="4" fill="#FFE073"/></g>
      ${type === 'plumSnow' ? `<circle cx="24" cy="24" r="2.8" fill="${core}"/><circle cx="104" cy="84" r="3" fill="${core}"/><circle cx="32" cy="108" r="2.4" fill="${core}"/>` : ''}
    </svg>`);
  }
  // hydrangea
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#${g})"/>
    <ellipse cx="32" cy="90" rx="22" ry="13" transform="rotate(-30 32 90)" fill="${core}"/><ellipse cx="96" cy="90" rx="22" ry="13" transform="rotate(30 96 90)" fill="${core}"/>
    <circle cx="64" cy="60" r="34" fill="${p1}" opacity="0.55"/>
    <g><circle cx="48" cy="48" r="12" fill="${p1}"/><circle cx="76" cy="46" r="12" fill="${p2}"/><circle cx="64" cy="36" r="11" fill="${p2}"/><circle cx="42" cy="68" r="12" fill="${p2}"/><circle cx="84" cy="66" r="12" fill="${p1}"/><circle cx="64" cy="62" r="13" fill="${p1}"/><circle cx="56" cy="80" r="11" fill="${p1}"/><circle cx="74" cy="78" r="11" fill="${p2}"/></g>
    <g fill="#FFF7D6"><circle cx="48" cy="48" r="2.5"/><circle cx="76" cy="46" r="2.5"/><circle cx="64" cy="36" r="2.2"/><circle cx="42" cy="68" r="2.5"/><circle cx="84" cy="66" r="2.5"/><circle cx="64" cy="62" r="2.8"/><circle cx="56" cy="80" r="2.2"/><circle cx="74" cy="78" r="2.2"/></g>
  </svg>`);
}

/* ============================================================================
 * 6. COSMIC SPACE & FANTASY SKIES (32 unique avatars)
 * ============================================================================ */
type CosmicType = 'ringedPlanet' | 'crescentNebula' | 'meteorRain' | 'eclipse' | 'floatingIsle';

const COSMIC_PALETTES: [string, string, string, string, string][] = [
  ['#090D24', '#1E2C5E', '#F2B866', '#69C9FF', '#E57CFF'],
  ['#140A26', '#3A1C5E', '#FF8A9E', '#FFD166', '#66F0D4'],
  ['#071A26', '#15455C', '#5CF2D6', '#F7C868', '#809EFF'],
  ['#1F0D1E', '#572245', '#FF9F68', '#FFE494', '#D96BFF'],
  ['#0C142B', '#283F73', '#A8C7FF', '#FFE69E', '#FF80B5'],
  ['#101F1F', '#224D4A', '#7BFFB5', '#FFE28A', '#5CC8FF'],
  ['#1A122E', '#472E70', '#E09EFF', '#80E8FF', '#FFD478'],
];

const COSMIC_TYPES: CosmicType[] = ['ringedPlanet', 'crescentNebula', 'meteorRain', 'eclipse', 'floatingIsle'];

function buildCosmicAvatar(idx: number): string {
  const g = `cs${idx}`;
  const type = COSMIC_TYPES[idx % COSMIC_TYPES.length];
  const [b1, b2, c1, c2, c3] = COSMIC_PALETTES[Math.floor(idx / COSMIC_TYPES.length) % COSMIC_PALETTES.length];
  const tilt = (idx % 3 - 1) * 16 - 18;
  const starField = `<circle cx="18" cy="20" r="1.4" fill="#FFF"/><circle cx="42" cy="14" r="1.2" fill="#FFF"/><circle cx="96" cy="18" r="1.6" fill="#FFEAA7"/><circle cx="110" cy="46" r="1.2" fill="#FFF"/><circle cx="22" cy="96" r="1.5" fill="#FFF"/><circle cx="104" cy="102" r="1.3" fill="#FFF"/>`;

  if (type === 'ringedPlanet') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${b1}"/><stop offset="100%" stop-color="${b2}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/>${starField}
      <circle cx="64" cy="64" r="46" fill="${c3}" opacity="0.14"/>
      <circle cx="64" cy="64" r="24" fill="${c1}"/>
      <path d="M44 54q20 10 40 0M41 66q23 12 46 0" fill="none" stroke="${c2}" stroke-width="3.5" opacity="0.5"/>
      <ellipse cx="64" cy="64" rx="46" ry="11" transform="rotate(${tilt} 64 64)" fill="none" stroke="${c2}" stroke-width="5" opacity="0.88"/>
      <ellipse cx="64" cy="64" rx="38" ry="8" transform="rotate(${tilt} 64 64)" fill="none" stroke="#FFF" stroke-width="1.5" opacity="0.6"/>
    </svg>`);
  }
  if (type === 'crescentNebula') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><radialGradient id="${g}" cx="55%" cy="45%" r="65%"><stop offset="0%" stop-color="${b2}"/><stop offset="100%" stop-color="${b1}"/></radialGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/>${starField}
      <ellipse cx="52" cy="76" rx="44" ry="22" transform="rotate(-24 52 76)" fill="${c3}" opacity="0.32"/>
      <ellipse cx="78" cy="56" rx="34" ry="16" transform="rotate(18 78 56)" fill="${c2}" opacity="0.28"/>
      <circle cx="64" cy="60" r="24" fill="${c1}"/><circle cx="74" cy="52" r="21" fill="${b2}"/>
      <path d="M84 36l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FFF"/>
    </svg>`);
  }
  if (type === 'meteorRain') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${b1}"/><stop offset="100%" stop-color="${b2}"/></linearGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/>${starField}
      <line x1="22" y1="18" x2="64" y2="52" stroke="${c1}" stroke-width="3" stroke-linecap="round"/><circle cx="64" cy="52" r="3" fill="#FFF"/>
      <line x1="56" y1="14" x2="104" y2="54" stroke="${c2}" stroke-width="2.5" stroke-linecap="round"/><circle cx="104" cy="54" r="2.6" fill="#FFF"/>
      <line x1="16" y1="54" x2="54" y2="84" stroke="${c3}" stroke-width="2.2" stroke-linecap="round"/><circle cx="54" cy="84" r="2.2" fill="#FFF"/>
      <path d="M0 104L32 82l28 18 32-24 36 26v26H0z" fill="${b1}"/>
    </svg>`);
  }
  if (type === 'eclipse') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><radialGradient id="${g}" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="${c1}"/><stop offset="48%" stop-color="${b2}"/><stop offset="100%" stop-color="${b1}"/></radialGradient></defs>
      <rect width="128" height="128" fill="url(#${g})"/>${starField}
      <circle cx="64" cy="64" r="32" fill="${c1}" opacity="0.45"/><circle cx="64" cy="64" r="26" fill="${c2}" opacity="0.65"/>
      <circle cx="64" cy="64" r="22" fill="#0A0B14"/>
      <circle cx="82" cy="50" r="4" fill="#FFF" opacity="0.95"/>
    </svg>`);
  }
  // floatingIsle
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${b1}"/><stop offset="100%" stop-color="${b2}"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#${g})"/>${starField}
    <circle cx="96" cy="28" r="14" fill="${c1}" opacity="0.88"/>
    <polygon points="34,76 94,76 76,108 64,116 50,104" fill="#4A3E59"/>
    <path d="M30 76q34-12 68 0z" fill="#4BA87A"/>
    <rect x="61" y="54" width="5" height="20" fill="#4D3428"/>
    <circle cx="64" cy="46" r="14" fill="${c3}"/><circle cx="53" cy="52" r="9" fill="${c2}"/><circle cx="75" cy="52" r="9" fill="${c1}"/>
  </svg>`);
}

/* ============================================================================
 * 7. COZY LIFESTYLE, TEA, COFFEE & HOBBIES (28 unique avatars)
 * ============================================================================ */
type LifestyleType = 'latte' | 'teapot' | 'vinyl' | 'camera' | 'lantern';

const LIFESTYLE_PALETTES: [string, string, string, string][] = [
  ['#F7EBD9', '#7B4F32', '#D99B58', '#C94B38'],
  ['#E6F0EA', '#2E5B47', '#82B596', '#E5B24C'],
  ['#22263D', '#3D4873', '#E8B858', '#FF7896'],
  ['#F7E6EC', '#6B364C', '#E88AA8', '#F2C14E'],
  ['#241C18', '#523C30', '#E5A852', '#C43B32'],
  ['#E3EDF7', '#2E4C6E', '#6DA3D6', '#F29F4B'],
  ['#EDE4FA', '#4C3670', '#A388D9', '#FF85A2'],
  ['#FFF4DC', '#8C5E2A', '#E6B566', '#3A8C78'],
];

const LIFESTYLE_TYPES: LifestyleType[] = ['latte', 'teapot', 'vinyl', 'camera', 'lantern'];

function buildLifestyleAvatar(idx: number): string {
  const g = `lf${idx}`;
  const type = LIFESTYLE_TYPES[idx % LIFESTYLE_TYPES.length];
  const [bg, main, accent, pop] = LIFESTYLE_PALETTES[Math.floor(idx / LIFESTYLE_TYPES.length) % LIFESTYLE_PALETTES.length];

  if (type === 'latte') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="${bg}"/>
      <circle cx="64" cy="68" r="42" fill="#FFF" stroke="${main}" stroke-width="2.5"/>
      <circle cx="64" cy="68" r="32" fill="${main}"/>
      <path d="M64 82C48 70 46 56 55 52c5-2 8 2 9 6 1-4 4-8 9-6 9 4 7 18-9 30z" fill="#FFF5E6"/>
      <path d="M52 24q-4-8 2-14M66 22q-4-8 2-14M80 24q-4-8 2-14" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>
    </svg>`);
  }
  if (type === 'teapot') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="${bg}"/>
      <ellipse cx="64" cy="100" rx="44" ry="8" fill="${accent}" opacity="0.45"/>
      <path d="M36 74c-12-4-16-14-12-20 4 4 9 6 14 6" fill="none" stroke="${main}" stroke-width="6" stroke-linecap="round"/>
      <path d="M90 58c12 0 14 22 0 24" fill="none" stroke="${main}" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="64" cy="74" rx="28" ry="22" fill="${main}"/>
      <ellipse cx="64" cy="54" rx="18" ry="5" fill="${accent}"/><circle cx="64" cy="48" r="4.5" fill="${pop}"/>
      <path d="M56 36q4-8 0-16M70 36q4-8 0-16" fill="none" stroke="${accent}" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`);
  }
  if (type === 'vinyl') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="${bg}"/>
      <circle cx="64" cy="64" r="46" fill="#1C1E24"/>
      <circle cx="64" cy="64" r="38" fill="none" stroke="#363A45" stroke-width="1.5"/>
      <circle cx="64" cy="64" r="30" fill="none" stroke="#363A45" stroke-width="1.5"/>
      <circle cx="64" cy="64" r="18" fill="${pop}"/>
      <circle cx="64" cy="64" r="4.5" fill="${bg}"/>
      <line x1="104" y1="24" x2="84" y2="70" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="104" cy="24" r="6" fill="${main}"/>
    </svg>`);
  }
  if (type === 'camera') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="${bg}"/>
      <rect x="44" y="34" width="28" height="12" rx="4" fill="${main}"/>
      <rect x="20" y="42" width="88" height="56" rx="12" fill="${main}"/>
      <rect x="20" y="42" width="88" height="18" rx="8" fill="${accent}"/>
      <circle cx="64" cy="70" r="21" fill="#1D222B" stroke="#E8EDF5" stroke-width="3"/>
      <circle cx="64" cy="70" r="13" fill="#2F4A73"/><circle cx="59" cy="65" r="4" fill="#8CC5FF" opacity="0.8"/>
      <circle cx="92" cy="51" r="4.5" fill="${pop}"/>
    </svg>`);
  }
  // lantern
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><radialGradient id="${g}" cx="50%" cy="52%" r="60%"><stop offset="0%" stop-color="${accent}"/><stop offset="100%" stop-color="${bg}"/></radialGradient></defs>
    <rect width="128" height="128" fill="url(#${g})"/>
    <line x1="64" y1="8" x2="64" y2="28" stroke="#E5B852" stroke-width="3"/>
    <ellipse cx="64" cy="60" rx="28" ry="32" fill="${pop}" stroke="#8C1D1D" stroke-width="2"/>
    <ellipse cx="64" cy="60" rx="14" ry="32" fill="none" stroke="#F5C963" stroke-width="1.8" opacity="0.7"/>
    <rect x="48" y="26" width="32" height="7" rx="2" fill="#261D1A"/><rect x="48" y="88" width="32" height="7" rx="2" fill="#261D1A"/>
    <line x1="64" y1="95" x2="64" y2="116" stroke="#E5B852" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`);
}

/* ============================================================================
 * 8. CLASSICAL EAST ASIAN ART & CHESS MOTIFS (26 unique avatars)
 * ============================================================================ */
type ClassicArtType = 'wave' | 'koi' | 'bambooMoon' | 'fan' | 'craneSun';

const CLASSIC_PALETTES: [string, string, string, string][] = [
  ['#F5EDE0', '#1E466E', '#C93B2E', '#E5B858'],
  ['#1B2B38', '#3B6E8C', '#F2C96B', '#F5EDE0'],
  ['#EDF2EA', '#2D5E45', '#C94238', '#D9A74A'],
  ['#291C22', '#7D2E3F', '#F5D37A', '#F7ECE1'],
  ['#F2EBE2', '#3B4254', '#B83333', '#6E8C7D'],
  ['#16262E', '#2E6B6B', '#F29F58', '#FAF3E3'],
  ['#F2EBF5', '#4D3B6E', '#C94868', '#E8B85A'],
  ['#24211A', '#5E4B2E', '#E0623B', '#F2D685'],
];

const CLASSIC_TYPES: ClassicArtType[] = ['wave', 'koi', 'bambooMoon', 'fan', 'craneSun'];

function buildClassicalArtAvatar(idx: number): string {
  const g = `cl${idx}`;
  const type = CLASSIC_TYPES[idx % CLASSIC_TYPES.length];
  const [bg, p1, p2, p3] = CLASSIC_PALETTES[Math.floor(idx / CLASSIC_TYPES.length) % CLASSIC_PALETTES.length];

  if (type === 'wave') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="${bg}"/>
      <circle cx="92" cy="34" r="16" fill="${p2}" opacity="0.88"/>
      <path d="M0 96C18 46 58 28 76 56c-14-4-24 6-20 18 14-12 38-8 72 16v38H0z" fill="${p1}"/>
      <path d="M22 66q14-20 34-18t20 14" fill="none" stroke="#FFF" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M0 104q32-16 64 0t64-4v28H0z" fill="${p3}" opacity="0.55"/>
    </svg>`);
  }
  if (type === 'koi') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="${p1}"/>
      <circle cx="64" cy="64" r="46" fill="none" stroke="#FFF" stroke-width="1.2" opacity="0.28"/>
      <circle cx="64" cy="64" r="32" fill="none" stroke="#FFF" stroke-width="1.2" opacity="0.22"/>
      <path d="M36 58c10-20 32-24 46-12-8 14-18 22-34 22-6 0-10-4-12-10z" fill="${p2}"/>
      <polygon points="36,58 22,50 26,68" fill="${p3}"/>
      <path d="M92 72c-10 20-32 24-46 12 8-14 18-22 34-22 6 0 10 4 12 10z" fill="#FFF7EB"/>
      <polygon points="92,72 106,80 102,62" fill="${p2}"/>
    </svg>`);
  }
  if (type === 'bambooMoon') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="${bg}"/>
      <circle cx="72" cy="54" r="30" fill="${p3}" opacity="0.88"/>
      <line x1="34" y1="128" x2="40" y2="10" stroke="${p1}" stroke-width="6"/>
      <line x1="56" y1="128" x2="52" y2="24" stroke="${p1}" stroke-width="4.5"/>
      <ellipse cx="52" cy="48" rx="16" ry="4" transform="rotate(-22 52 48)" fill="${p1}"/>
      <ellipse cx="26" cy="64" rx="15" ry="4" transform="rotate(20 26 64)" fill="${p1}"/>
      <ellipse cx="68" cy="72" rx="14" ry="3.8" transform="rotate(-18 68 72)" fill="${p1}"/>
      <rect x="92" y="88" width="14" height="14" rx="2" fill="${p2}"/>
    </svg>`);
  }
  if (type === 'fan') {
    return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <rect width="128" height="128" fill="${bg}"/>
      <path d="M16 54A54 54 0 0 1 112 54L64 104z" fill="${p1}"/>
      <path d="M26 56A42 42 0 0 1 102 56L64 96z" fill="${p3}"/>
      <circle cx="64" cy="52" r="12" fill="${p2}"/>
      <line x1="64" y1="104" x2="30" y2="52" stroke="${p1}" stroke-width="1.5" opacity="0.5"/>
      <line x1="64" y1="104" x2="64" y2="40" stroke="${p1}" stroke-width="1.5" opacity="0.5"/>
      <line x1="64" y1="104" x2="98" y2="52" stroke="${p1}" stroke-width="1.5" opacity="0.5"/>
    </svg>`);
  }
  // craneSun
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${bg}"/><stop offset="100%" stop-color="${p3}"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#${g})"/>
    <circle cx="64" cy="58" r="28" fill="${p2}"/>
    <path d="M24 62c18-16 32-12 42-2 10-12 24-14 38-2-14 4-24 12-34 22-8-10-20-14-46-18z" fill="#FFFDF8"/>
    <path d="M24 98q24-10 48 0t56-4v34H0V98z" fill="${p1}"/>
  </svg>`);
}

/**
 * Generates 310 completely distinct, zero-repeat SVG art avatars across 8 styles,
 * interleaved evenly across styles so consecutive bots always look completely different.
 */
export function buildProceduralAvatarGallery(): string[] {
  const landscapes = LANDSCAPE_SPECS.map((s, i) => buildLandscapeAvatar(s, i)); // 52
  const anime = Array.from({ length: 60 }, (_, i) => buildAnimeAvatar(i)); // 60
  const pets = PET_SPECS.map((s) => buildCutePetAvatar(s)); // 44
  const arch = Array.from({ length: 36 }, (_, i) => buildArchitectureAvatar(i)); // 36
  const botanical = Array.from({ length: 32 }, (_, i) => buildBotanicalAvatar(i)); // 32
  const cosmic = Array.from({ length: 32 }, (_, i) => buildCosmicAvatar(i)); // 32
  const lifestyle = Array.from({ length: 28 }, (_, i) => buildLifestyleAvatar(i)); // 28
  const classical = Array.from({ length: 26 }, (_, i) => buildClassicalArtAvatar(i)); // 26

  const buckets = [anime, landscapes, pets, arch, botanical, cosmic, lifestyle, classical];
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
