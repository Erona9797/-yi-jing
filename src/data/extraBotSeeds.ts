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
      'Veel plezier! Love Othello, Checkers and Chess.',
      'Sharp tactics and clean play from Amsterdam.',
    ],
  },
  SE: {
    flag: '🇸🇪',
    bios: [
      'Nordic calm on the board. Good luck!',
      'Strategic classics under the northern sky.',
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
      'Powodzenia! Always down for solid positional battles.',
      'Classic tactics fan from Warsaw.',
    ],
  },
  MY: {
    flag: '🇲🇾',
    bios: [
      '馬來西亞棋友報到，象棋暗棋都很愛玩！',
      'Teh tarik and a sharp game of Xiangqi or Go.',
    ],
  },
  TH: {
    flag: '🇹🇭',
    bios: [
      'Enjoying Go, Chess and Othello from Bangkok!',
      'Friendly matches every evening, good luck!',
    ],
  },
  BR: {
    flag: '🇧🇷',
    bios: [
      'Bom jogo! Creative attacks and bold sacrifices.',
      'Chess and Checkers enthusiast from São Paulo.',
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
  ['Neko_Step', 'JP', 240],
  ['PinePawn', 'US', 255],
  ['茶香小卒', 'HK', 270],
  ['Bori_KR', 'KR', 285],
  ['MinhKhoi_01', 'VN', 300],
  ['小鹿尋局', 'TW', 315],
  ['MapleKitten', 'CA', 330],
  ['Yuzu_Koma', 'JP', 345],
  ['SunnyTile', 'AU', 360],
  ['晨露落子', 'TW', 375],
  ['LucasPion', 'FR', 390],
  ['Hana_Mori', 'JP', 405],
  ['DuskCheck', 'GB', 420],
  ['青石新手', 'HK', 435],
  ['Sora_Cloud', 'KR', 450],
  ['AmberDice', 'US', 465],
  ['南風慢行', 'TW', 480],
  ['TuanAnh_89', 'VN', 495],
  ['KoiPond_SG', 'SG', 510],
  ['Mika_Chan', 'JP', 525],
  ['Linden_DE', 'DE', 540],
  ['暮雨初學', 'TW', 555],
  ['TulipMove', 'NL', 575],

  // === 600 – 799 (初窺上 / 布網初) : 16 bots ===
  ['雲間小將', 'TW', 608],
  ['Kaito_Wave', 'JP', 622],
  ['CloverRook', 'GB', 636],
  ['星河漫步', 'HK', 648],
  ['Jimin_Play', 'KR', 660],
  ['QuangHuy_VN', 'VN', 674],
  ['BreezeKing', 'US', 688],
  ['秋水微瀾', 'TW', 702],
  ['Renji_07', 'JP', 715],
  ['FjordMist', 'SE', 728],
  ['竹影聽風', 'TW', 742],
  ['Mateo_ES', 'ES', 755],
  ['Kopi_MY', 'MY', 768],
  ['Haruka_Go', 'JP', 782],
  ['CedarLine', 'CA', 792],
  ['清茶淡弈', 'TW', 798],

  // === 800 – 999 (布網) : 16 bots ===
  ['月華初上', 'TW', 806],
  ['Satoshi_92', 'JP', 818],
  ['SilverLeaf', 'US', 830],
  ['西湖泛舟', 'HK', 844],
  ['Yuna_Star', 'KR', 856],
  ['DucManh_VN', 'VN', 868],
  ['VentoBlu', 'IT', 880],
  ['松濤落葉', 'TW', 892],
  ['Riku_Shogi', 'JP', 905],
  ['AmberFox', 'DE', 918],
  ['寒梅映雪', 'TW', 930],
  ['Celine_FR', 'FR', 944],
  ['HarborWind', 'AU', 956],
  ['Minseok_04', 'KR', 968],
  ['SiamBreeze', 'TH', 982],
  ['煙雨江南', 'TW', 994],

  // === 1000 – 1199 (布網高 / 破陣初) : 18 bots ===
  ['白鷺驚波', 'TW', 1005],
  ['Daiki_Kaku', 'JP', 1018],
  ['CopperKnight', 'US', 1029],
  ['香江夜雨', 'HK', 1040],
  ['Hyeon_Go', 'KR', 1052],
  ['BaoLong_VN', 'VN', 1064],
  ['OrchardSG', 'SG', 1076],
  ['楓橋夜泊', 'TW', 1088],
  ['Nozomi_88', 'JP', 1100],
  ['BergStein', 'DE', 1112],
  ['紫竹清韻', 'TW', 1124],
  ['BristolBay', 'GB', 1136],
  ['Marek_PL', 'PL', 1148],
  ['Jieun_KR', 'KR', 1158],
  ['SolitudeBR', 'BR', 1170],
  ['滄浪客', 'TW', 1182],
  ['Yuki_Fubuki', 'JP', 1190],
  ['DuneWalker', 'CA', 1198],

  // === 1200 – 1399 (破陣) : 16 bots ===
  ['長河落日', 'TW', 1208],
  ['Tsubasa_JP', 'JP', 1220],
  ['CobaltRook', 'US', 1232],
  ['獅子山下', 'HK', 1245],
  ['Taewoo_KR', 'KR', 1258],
  ['NamPhuong', 'VN', 1270],
  ['Mistral_FR', 'FR', 1282],
  ['青嵐劍氣', 'TW', 1295],
  ['Kojiro_Kin', 'JP', 1308],
  ['NordicPine', 'SE', 1320],
  ['墨香書院', 'TW', 1334],
  ['Lorenzo_IT', 'IT', 1346],
  ['PenangStar', 'MY', 1358],
  ['Suyeon_Go', 'KR', 1372],
  ['VelvetDawn', 'NL', 1384],
  ['碧波千頃', 'TW', 1396],

  // === 1400 – 1599 (破陣高 / 鎖局初) : 16 bots ===
  ['驚鴻照影', 'TW', 1408],
  ['Masaru_Go', 'JP', 1420],
  ['GraniteKing', 'US', 1434],
  ['維港燈火', 'HK', 1446],
  ['Donghyun_K', 'KR', 1458],
  ['GiaHuy_VN', 'VN', 1472],
  ['AlbaSol_ES', 'ES', 1484],
  ['飛雪連天', 'TW', 1496],
  ['Chiharu_JP', 'JP', 1508],
  ['RheinTurm', 'DE', 1522],
  ['古道西風', 'TW', 1534],
  ['OxfordLine', 'GB', 1546],
  ['ChaoPhraya', 'TH', 1560],
  ['Hanae_Shogi', 'JP', 1572],
  ['CoralReef', 'AU', 1584],
  ['雲捲雲舒', 'TW', 1596],

  // === 1600 – 1799 (鎖局) : 16 bots ===
  ['霜刃未試', 'TW', 1608],
  ['Ryoma_Kei', 'JP', 1622],
  ['ObsidianArc', 'US', 1635],
  ['太平山霧', 'HK', 1648],
  ['Kyungmin_K', 'KR', 1660],
  ['HoangNam_V', 'VN', 1674],
  ['Riviere_FR', 'FR', 1686],
  ['千山獨行', 'TW', 1698],
  ['Akane_Hisha', 'JP', 1712],
  ['AuroraWolf', 'SE', 1724],
  ['玄鐵重劍', 'TW', 1738],
  ['Vistula_PL', 'PL', 1750],
  ['MarinaBay', 'SG', 1762],
  ['Seojun_KR', 'KR', 1775],
  ['RioGambit', 'BR', 1786],
  ['孤帆遠影', 'TW', 1796],

  // === 1800 – 1999 (鎖局高 / 悟道初) : 16 bots ===
  ['太白清風', 'TW', 1808],
  ['Shingo_Osho', 'JP', 1822],
  ['TitaniumQ', 'US', 1836],
  ['九龍棋社', 'HK', 1848],
  ['Jiwook_Go', 'KR', 1862],
  ['TruongSon', 'VN', 1875],
  ['AlpenKraft', 'DE', 1888],
  ['鶴鳴九皋', 'TW', 1902],
  ['Fumiko_JP', 'JP', 1915],
  ['ThamesFog', 'GB', 1928],
  ['錦瑟年華', 'TW', 1942],
  ['Firenze_IT', 'IT', 1954],
  ['WindmillNL', 'NL', 1966],
  ['Chaewon_KR', 'KR', 1978],
  ['KualaCrown', 'MY', 1988],
  ['落霞孤鶩', 'TW', 1996],

  // === 2000 – 2199 (悟道) : 16 bots ===
  ['青冥劍客', 'TW', 2008],
  ['Kenzo_Ryuo', 'JP', 2022],
  ['ApexBishop', 'US', 2036],
  ['赤柱聽濤', 'HK', 2050],
  ['Hyunwoo_99', 'KR', 2064],
  ['BachDang_V', 'VN', 2078],
  ['Lumiere_FR', 'FR', 2092],
  ['玉衡星君', 'TW', 2106],
  ['Mayumi_Go', 'JP', 2120],
  ['ValhallaSE', 'SE', 2134],
  ['冰心玉壺', 'TW', 2148],
  ['Toledo_ES', 'ES', 2160],
  ['MapleCrown', 'CA', 2172],
  ['Sanghoon_K', 'KR', 2184],
  ['SiamSage', 'TH', 2194],
  ['幽篁獨坐', 'TW', 2198],

  // === 2200 – 2399 (悟道高 / 破局初) : 16 bots ===
  ['紫電清霜', 'TW', 2210],
  ['Kazuma_Kisei', 'JP', 2224],
  ['Vanguard_US', 'US', 2238],
  ['香江棋聖', 'HK', 2252],
  ['Jaehyun_KR', 'KR', 2266],
  ['DaiViet_VN', 'VN', 2280],
  ['EisenStern', 'DE', 2294],
  ['星垂平野', 'TW', 2308],
  ['Reina_Meijin', 'JP', 2322],
  ['AlbionAce', 'GB', 2336],
  ['醉月流觴', 'TW', 2348],
  ['Krakow_PL', 'PL', 2360],
  ['LionCitySG', 'SG', 2372],
  ['Minho_9Dan', 'KR', 2384],
  ['SouthernArc', 'AU', 2394],
  ['萬象歸心', 'TW', 2398],

  // === 2400 – 2599 (破局) : 16 bots ===
  ['九天玄策', 'TW', 2412],
  ['Tatsuya_9D', 'JP', 2426],
  ['GrandCitadel', 'US', 2440],
  ['墨韻宗師', 'HK', 2454],
  ['Woosung_KR', 'KR', 2468],
  ['ThangLongV', 'VN', 2482],
  ['VersaillesF', 'FR', 2496],
  ['天樞執弈', 'TW', 2510],
  ['Sora_Meijin', 'JP', 2524],
  ['MilanoRe', 'IT', 2538],
  ['太虛劍意', 'TW', 2550],
  ['OranjeKing', 'NL', 2562],
  ['CariocaGM', 'BR', 2574],
  ['Seungmin_K', 'KR', 2584],
  ['MalayaSage', 'MY', 2592],
  ['蓬萊棋仙', 'TW', 2598],

  // === 2600 – 2940 (天弈 / 無境) : 20 bots ===
  ['玄穹國手', 'TW', 2612],
  ['Kuroda_Ten', 'JP', 2628],
  ['HyperionGM', 'US', 2644],
  ['無涯弈道', 'HK', 2660],
  ['Chungha_9D', 'KR', 2676],
  ['Kaiser_DE', 'DE', 2692],
  ['星淵宗主', 'TW', 2708],
  ['Aetherion', 'GB', 2724],
  ['Takahara_K', 'JP', 2740],
  ['NordicApex', 'SE', 2756],
  ['鴻蒙初開', 'TW', 2772],
  ['Valois_FR', 'FR', 2788],
  ['Baekho_KR', 'KR', 2804],
  ['SovereignQ', 'CA', 2820],
  ['太初玄機', 'TW', 2838],
  ['AmaterasuJ', 'JP', 2856],
  ['CastillaGM', 'ES', 2874],
  ['穹蒼無極', 'TW', 2892],
  ['ValkyrApex', 'PL', 2914],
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
