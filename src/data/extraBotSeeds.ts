import type { GameType } from '../types';
import type { BotEquippedBadge } from './botPool';

export interface ExtraBotSeed {
  id: string;
  nickname: string;
  countryCode: string;
  flag: string;
  elo: number;
  badges: BotEquippedBadge[];
  bio: string;
  winRate: number;
  totalGames: number;
  preferredGames: GameType[];
  palette: [string, string, string, string];
  skin: string;
}

type CountryKey = 'TW' | 'HK' | 'JP' | 'KR' | 'VN' | 'US' | 'GB' | 'DE' | 'FR' | 'SG' | 'CA' | 'AU' | 'NL' | 'SE' | 'ES' | 'IT' | 'PL' | 'MY' | 'TH' | 'BR';

const COUNTRY_META: Record<CountryKey, { flag: string; bios: string[] }> = {
  TW: {
    flag: '🇹🇼',
    bios: [
      '午休偷閒下一盤，輸贏隨緣！',
      '熱愛古譜殘局，請多指教。',
      '棋逢對手最過癮，落子無悔！',
      '每天練兩盤，慢慢衝段位～',
      '以棋會友，歡迎切磋交流。',
      '喜歡穩紮穩打的佈局節奏。',
    ],
  },
  HK: {
    flag: '🇭🇰',
    bios: [
      '放工嘆杯茶捉返盤棋，輕鬆切磋。',
      '象棋圍棋都鍾意玩，請指教！',
      '落子如飛，最愛中局對攻！',
      '以棋結緣，輸贏都係樂趣。',
    ],
  },
  JP: {
    flag: '🇯🇵',
    bios: [
      'よろしくお願いします！一局楽しみましょう。',
      '将棋と囲碁が好きです。いい対局を！',
      '静かな夜に一局指すのが日課です。',
      '勝敗よりも美しい棋譜を目指します。',
      'オセロと五目並べもよく遊びます。',
    ],
  },
  KR: {
    flag: '🇰🇷',
    bios: [
      '즐거운 대국 부탁드립니다!',
      '바둑과 오목을 사랑하는 유저입니다.',
      '한 수 한 수 신중하게 두겠습니다.',
      '퇴근 후 가볍게 한 판 두고 가요.',
    ],
  },
  VN: {
    flag: '🇻🇳',
    bios: [
      'Giao lưu cờ vui vẻ, chúc bạn ván đấu hay!',
      'Đam mê cờ tướng và cờ vây mỗi tối.',
      'Đánh chậm nhưng chắc, mời các cao thủ chỉ giáo.',
    ],
  },
  US: {
    flag: '🇺🇸',
    bios: [
      'Coffee and classic board games every morning.',
      'Always up for a sharp tactical battle!',
      'Chess & Checkers fan exploring Asian classics.',
      'Good game, have fun — let the board speak.',
    ],
  },
  GB: {
    flag: '🇬🇧',
    bios: [
      'Tea in hand, ready for a quiet strategic match.',
      'Love endgames and clean positional play.',
      'Cheers for the game, best of luck!',
    ],
  },
  DE: {
    flag: '🇩🇪',
    bios: [
      'Saubere Taktik und ruhiges Endspiel. Viel Erfolg!',
      'Brettspiele am Abend sind die beste Entspannung.',
      'Gutes Spiel! Auf eine faire Partie.',
    ],
  },
  FR: {
    flag: '🇫🇷',
    bios: [
      'Bonne partie ! Le plaisir de la stratégie avant tout.',
      'Amateur d’échecs et de go, ravi de vous rencontrer.',
      'Un café, un échiquier, le bonheur simple.',
    ],
  },
  SG: {
    flag: '🇸🇬',
    bios: [
      'Playing from Singapore — Xiangqi, Chess & Go!',
      'Casual evening games, friendly rematch anytime.',
    ],
  },
  CA: {
    flag: '🇨🇦',
    bios: [
      'Snowy nights are made for board games.',
      'Learning new openings every week, GLHF!',
    ],
  },
  AU: {
    flag: '🇦🇺',
    bios: [
      'Down under strategist, keen for a good match!',
      'Relaxed games by the coast, good luck mate.',
    ],
  },
  NL: {
    flag: '🇳🇱',
    bios: [
      'Veel plezier! Gek op Othello, dammen en schaken.',
      'Scherpe tactiek en zuiver spel uit Amsterdam.',
    ],
  },
  SE: {
    flag: '🇸🇪',
    bios: [
      'Nordiskt lugn på brädet. Lycka till!',
      'Klassisk strategi under norrskenet.',
    ],
  },
  ES: {
    flag: '🇪🇸',
    bios: [
      '¡Buena partida! Disfrutando cada jugada.',
      'Amante del ajedrez y las damas clásicas.',
    ],
  },
  IT: {
    flag: '🇮🇹',
    bios: [
      'Buona partita! Strategia ed eleganza sulla scacchiera.',
      'Espresso e scacchi prima di iniziare la giornata.',
    ],
  },
  PL: {
    flag: '🇵🇱',
    bios: [
      'Powodzenia! Zawsze gotowy na solidną walkę pozycyjną.',
      'Miłośnik klasycznej taktyki z Warszawy.',
    ],
  },
  MY: {
    flag: '🇲🇾',
    bios: [
      '馬來西亞棋友報到，象棋暗棋都很愛玩！',
      'Teh tarik dan perlawanan catur yang sengit.',
    ],
  },
  TH: {
    flag: '🇹🇭',
    bios: [
      'สนุกกับหมากล้อม หมากรุก และโอเทลโล่จากกรุงเทพฯ!',
      'เล่นชิลๆ ทุกเย็น ขอให้สนุกกับเกมครับ!',
    ],
  },
  BR: {
    flag: '🇧🇷',
    bios: [
      'Bom jogo! Ataques criativos e sacrifícios ousados.',
      'Apaixonado por xadrez e damas direto de São Paulo.',
    ],
  },
};

const GAME_GROUPS: GameType[][] = [
  ['xiangqi', 'dark-chess', 'gomoku'],
  ['chess', 'checkers', 'othello'],
  ['go', 'gomoku', 'shogi'],
  ['shogi', 'go', 'xiangqi'],
  ['dark-chess', 'xiangqi', 'othello'],
  ['checkers', 'othello', 'chess'],
  ['gomoku', 'go', 'othello'],
  ['chess', 'shogi', 'xiangqi'],
  ['go', 'chess', 'dark-chess'],
  ['xiangqi', 'checkers', 'gomoku'],
  ['shogi', 'othello', 'checkers'],
  ['dark-chess', 'gomoku', 'chess'],
];

const BADGE_POOL_LOW: BotEquippedBadge[][] = [
  [{ badgeId: 'badge-perseverance', name: '持之以恆', tier: 'bronze' }],
  [{ badgeId: 'badge-indomitable', name: '百折不撓', tier: 'bronze' }],
  [{ badgeId: 'badge-fast-blade', name: '快刀手', tier: 'bronze' }],
  [{ badgeId: 'badge-night-owl', name: '夜貓棋士', tier: 'bronze' }],
  [{ badgeId: 'badge-unyielding', name: '不屈不撓', tier: 'bronze' }],
  [{ badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'bronze' }],
];

const BADGE_POOL_MID: BotEquippedBadge[][] = [
  [
    { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'silver' },
    { badgeId: 'badge-perseverance', name: '持之以恆', tier: 'bronze' },
  ],
  [
    { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'silver' },
    { badgeId: 'badge-fast-blade', name: '快刀手', tier: 'silver' },
  ],
  [
    { badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'silver' },
    { badgeId: 'badge-night-owl', name: '夜貓棋士', tier: 'silver' },
  ],
  [
    { badgeId: 'badge-comeback-king', name: '逆風翻盤', tier: 'silver' },
    { badgeId: 'badge-indomitable', name: '百折不撓', tier: 'silver' },
  ],
  [
    { badgeId: 'badge-dark-chess-god', name: '暗棋賭神', tier: 'silver' },
    { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'bronze' },
  ],
];

const BADGE_POOL_HIGH: BotEquippedBadge[][] = [
  [
    { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
    { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'gold' },
  ],
  [
    { badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'gold' },
    { badgeId: 'badge-comeback-king', name: '逆風翻盤', tier: 'gold' },
  ],
  [
    { badgeId: 'badge-fast-blade', name: '快刀手', tier: 'gold' },
    { badgeId: 'badge-perseverance', name: '持之以恆', tier: 'gold' },
  ],
  [
    { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
    { badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'gold' },
  ],
  [
    { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'gold' },
    { badgeId: 'badge-comeback-king', name: '逆風翻盤', tier: 'gold' },
  ],
];

// 206 strictly unique international & East Asian player personas spanning Elo 220..2940
// (Combined with the 114 core seeds = 320 unique bots, ~22-26 bots per 200-Elo band!)
const COMPACT_SEEDS: [string, CountryKey, number][] = [
  // === 220 – 599 (初窺) : 24 bots ===
  ['微風習棋', 'TW', 225],
  ['ねこ歩', 'JP', 240],
  ['PinePawn', 'US', 255],
  ['茶香小卒', 'HK', 270],
  ['보리', 'KR', 285],
  ['MinhKhôi01', 'VN', 300],
  ['小鹿尋局', 'TW', 315],
  ['MapleKitten', 'CA', 330],
  ['柚子駒', 'JP', 345],
  ['SunnyTile', 'AU', 360],
  ['晨露落子', 'TW', 375],
  ['LucasÉchec', 'FR', 390],
  ['花森', 'JP', 405],
  ['DuskCheck', 'GB', 420],
  ['青石新手', 'HK', 435],
  ['소라구름', 'KR', 450],
  ['AmberDice', 'US', 465],
  ['南風慢行', 'TW', 480],
  ['TuấnAnh89', 'VN', 495],
  ['KoiPond_SG', 'SG', 510],
  ['みかち', 'JP', 525],
  ['LindenBaum', 'DE', 540],
  ['暮雨初學', 'TW', 555],
  ['TulpZet', 'NL', 575],

  // === 600 – 799 (初窺上 / 布網初) : 16 bots ===
  ['雲間小將', 'TW', 608],
  ['海斗の波', 'JP', 622],
  ['CloverRook', 'GB', 636],
  ['星河漫步', 'HK', 648],
  ['지민바둑', 'KR', 660],
  ['QuangHuy', 'VN', 674],
  ['BreezeKing', 'US', 688],
  ['秋水微瀾', 'TW', 702],
  ['蓮司07', 'JP', 715],
  ['FjordDimma', 'SE', 728],
  ['竹影聽風', 'TW', 742],
  ['MateoRey', 'ES', 755],
  ['KopiTarik', 'MY', 768],
  ['遥か囲碁', 'JP', 782],
  ['CedarLine', 'CA', 792],
  ['清茶淡弈', 'TW', 798],

  // === 800 – 999 (布網) : 16 bots ===
  ['月華初上', 'TW', 806],
  ['さとし92', 'JP', 818],
  ['SilverLeaf', 'US', 830],
  ['西湖泛舟', 'HK', 844],
  ['유나별', 'KR', 856],
  ['ĐứcMạnh', 'VN', 868],
  ['VentoBlu', 'IT', 880],
  ['松濤落葉', 'TW', 892],
  ['陸将棋', 'JP', 905],
  ['FuchsGlanz', 'DE', 918],
  ['寒梅映雪', 'TW', 930],
  ['Céline_94', 'FR', 944],
  ['HarborWind', 'AU', 956],
  ['민석04', 'KR', 968],
  ['ลมสยาม', 'TH', 982],
  ['煙雨江南', 'TW', 994],

  // === 1000 – 1199 (布網高 / 破陣初) : 18 bots ===
  ['白鷺驚波', 'TW', 1005],
  ['大樹角', 'JP', 1018],
  ['CopperKnight', 'US', 1029],
  ['香江夜雨', 'HK', 1040],
  ['현바둑', 'KR', 1052],
  ['BảoLong', 'VN', 1064],
  ['OrchardSG', 'SG', 1076],
  ['楓橋夜泊', 'TW', 1088],
  ['のぞみ88', 'JP', 1100],
  ['BergStein', 'DE', 1112],
  ['紫竹清韻', 'TW', 1124],
  ['BristolBay', 'GB', 1136],
  ['MarekSzach', 'PL', 1148],
  ['지은', 'KR', 1158],
  ['SolidãoBR', 'BR', 1170],
  ['滄浪客', 'TW', 1182],
  ['雪吹雪', 'JP', 1190],
  ['DuneWalker', 'CA', 1198],

  // === 1200 – 1399 (破陣) : 16 bots ===
  ['長河落日', 'TW', 1208],
  ['翼将棋', 'JP', 1220],
  ['CobaltRook', 'US', 1232],
  ['獅子山下', 'HK', 1245],
  ['태우', 'KR', 1258],
  ['NamPhương', 'VN', 1270],
  ['MistralSud', 'FR', 1282],
  ['青嵐劍氣', 'TW', 1295],
  ['小次郎金', 'JP', 1308],
  ['NordTall', 'SE', 1320],
  ['墨香書院', 'TW', 1334],
  ['LorenzoRe', 'IT', 1346],
  ['BintangPinang', 'MY', 1358],
  ['수연바둑', 'KR', 1372],
  ['ZachtLicht', 'NL', 1384],
  ['碧波千頃', 'TW', 1396],

  // === 1400 – 1599 (破陣高 / 鎖局初) : 16 bots ===
  ['驚鴻照影', 'TW', 1408],
  ['勝囲碁', 'JP', 1420],
  ['GraniteKing', 'US', 1434],
  ['維港燈火', 'HK', 1446],
  ['동현', 'KR', 1458],
  ['GiaHuy', 'VN', 1472],
  ['AlbaSol', 'ES', 1484],
  ['飛雪連天', 'TW', 1496],
  ['千春', 'JP', 1508],
  ['RheinTurm', 'DE', 1522],
  ['古道西風', 'TW', 1534],
  ['OxfordLine', 'GB', 1546],
  ['เจ้าพระยา', 'TH', 1560],
  ['花絵将棋', 'JP', 1572],
  ['CoralReef', 'AU', 1584],
  ['雲捲雲舒', 'TW', 1596],

  // === 1600 – 1799 (鎖局) : 16 bots ===
  ['霜刃未試', 'TW', 1608],
  ['龍馬桂', 'JP', 1622],
  ['ObsidianArc', 'US', 1635],
  ['太平山霧', 'HK', 1648],
  ['경민', 'KR', 1660],
  ['HoàngNam', 'VN', 1674],
  ['RivièreOr', 'FR', 1686],
  ['千山獨行', 'TW', 1698],
  ['茜飛車', 'JP', 1712],
  ['Norrsken', 'SE', 1724],
  ['玄鐵重劍', 'TW', 1738],
  ['WisłaKról', 'PL', 1750],
  ['MarinaBay', 'SG', 1762],
  ['서준', 'KR', 1775],
  ['GambitoRio', 'BR', 1786],
  ['孤帆遠影', 'TW', 1796],

  // === 1800 – 1999 (鎖局高 / 悟道初) : 16 bots ===
  ['太白清風', 'TW', 1808],
  ['真悟王将', 'JP', 1822],
  ['TitaniumQ', 'US', 1836],
  ['九龍棋社', 'HK', 1848],
  ['지욱바둑', 'KR', 1862],
  ['TrườngSơn', 'VN', 1875],
  ['AlpenKraft', 'DE', 1888],
  ['鶴鳴九皋', 'TW', 1902],
  ['文子', 'JP', 1915],
  ['ThamesFog', 'GB', 1928],
  ['錦瑟年華', 'TW', 1942],
  ['FirenzeRe', 'IT', 1954],
  ['MolenZet', 'NL', 1966],
  ['채원', 'KR', 1978],
  ['MahkotaKL', 'MY', 1988],
  ['落霞孤鶩', 'TW', 1996],

  // === 2000 – 2199 (悟道) : 16 bots ===
  ['青冥劍客', 'TW', 2008],
  ['健三竜王', 'JP', 2022],
  ['ApexBishop', 'US', 2036],
  ['赤柱聽濤', 'HK', 2050],
  ['현우99', 'KR', 2064],
  ['BạchĐằng', 'VN', 2078],
  ['LumièreRoi', 'FR', 2092],
  ['玉衡星君', 'TW', 2106],
  ['真由美碁', 'JP', 2120],
  ['ValhallSE', 'SE', 2134],
  ['冰心玉壺', 'TW', 2148],
  ['ToledoRey', 'ES', 2160],
  ['MapleCrown', 'CA', 2172],
  ['상훈', 'KR', 2184],
  ['ปราชญ์สยาม', 'TH', 2194],
  ['幽篁獨坐', 'TW', 2198],

  // === 2200 – 2399 (悟道高 / 破局初) : 16 bots ===
  ['紫電清霜', 'TW', 2210],
  ['一馬棋聖', 'JP', 2224],
  ['Vanguard_US', 'US', 2238],
  ['香江棋聖', 'HK', 2252],
  ['재현', 'KR', 2266],
  ['ĐạiViệt', 'VN', 2280],
  ['EisenStern', 'DE', 2294],
  ['星垂平野', 'TW', 2308],
  ['玲奈名人', 'JP', 2322],
  ['AlbionAce', 'GB', 2336],
  ['醉月流觴', 'TW', 2348],
  ['KrakówWieża', 'PL', 2360],
  ['LionCitySG', 'SG', 2372],
  ['민호9단', 'KR', 2384],
  ['SouthernArc', 'AU', 2394],
  ['萬象歸心', 'TW', 2398],

  // === 2400 – 2599 (破局) : 16 bots ===
  ['九天玄策', 'TW', 2412],
  ['達也九段', 'JP', 2426],
  ['GrandCitadel', 'US', 2440],
  ['墨韻宗師', 'HK', 2454],
  ['우성', 'KR', 2468],
  ['ThăngLong', 'VN', 2482],
  ['Versailles', 'FR', 2496],
  ['天樞執弈', 'TW', 2510],
  ['そら名人', 'JP', 2524],
  ['MilanoRe', 'IT', 2538],
  ['太虛劍意', 'TW', 2550],
  ['OranjeKoning', 'NL', 2562],
  ['CariocaRei', 'BR', 2574],
  ['승민', 'KR', 2584],
  ['PendekarMY', 'MY', 2592],
  ['蓬萊棋仙', 'TW', 2598],

  // === 2600 – 2940 (天弈 / 無境) : 20 bots ===
  ['玄穹國手', 'TW', 2612],
  ['黒田天', 'JP', 2628],
  ['HyperionGM', 'US', 2644],
  ['無涯弈道', 'HK', 2660],
  ['청하9단', 'KR', 2676],
  ['KaiserZug', 'DE', 2692],
  ['星淵宗主', 'TW', 2708],
  ['Aetherion', 'GB', 2724],
  ['高原棋士', 'JP', 2740],
  ['NordStjärna', 'SE', 2756],
  ['鴻蒙初開', 'TW', 2772],
  ['ValoisTour', 'FR', 2788],
  ['백호', 'KR', 2804],
  ['SovereignQ', 'CA', 2820],
  ['太初玄機', 'TW', 2838],
  ['天照', 'JP', 2856],
  ['CastillaRey', 'ES', 2874],
  ['穹蒼無極', 'TW', 2892],
  ['WalkiriaPL', 'PL', 2914],
  ['天道弈尊', 'TW', 2936],
];

export const EXTRA_BOT_SEEDS: ExtraBotSeed[] = COMPACT_SEEDS.map(([nickname, countryCode, elo], i) => {
  const meta = COUNTRY_META[countryCode];
  const bio = meta.bios[i % meta.bios.length];
  const preferredGames = GAME_GROUPS[i % GAME_GROUPS.length];
  const badges =
    elo < 1100
      ? BADGE_POOL_LOW[i % BADGE_POOL_LOW.length]
      : elo < 2000
      ? BADGE_POOL_MID[i % BADGE_POOL_MID.length]
      : BADGE_POOL_HIGH[i % BADGE_POOL_HIGH.length];
  const winRate = Math.max(41, Math.min(84, Math.round(43 + ((elo - 200) / 2750) * 39 + ((i % 5) - 2))));
  const totalGames = Math.max(14, Math.round(16 + ((elo - 200) / 2750) * 860 + (i % 19) * 7));

  return {
    id: `vp-ex-${String(i + 1).padStart(3, '0')}`,
    nickname,
    countryCode,
    flag: meta.flag,
    elo,
    badges,
    bio,
    winRate,
    totalGames,
    preferredGames,
    palette: ['#3B4C66', '#182130', '#29374D', '#1B1A1F'],
    skin: '#EED0B5',
  };
});
