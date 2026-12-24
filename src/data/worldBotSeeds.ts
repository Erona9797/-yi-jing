import type { GameType } from '../types';
import type { BotEquippedBadge } from './botPool';
import type { ExtraBotSeed } from './extraBotSeeds';

type WorldCountryKey =
  | 'CN'
  | 'US'
  | 'CA'
  | 'MX'
  | 'BR'
  | 'AR'
  | 'CL'
  | 'CO'
  | 'PE'
  | 'GB'
  | 'IE'
  | 'DE'
  | 'FR'
  | 'ES'
  | 'PT'
  | 'IT'
  | 'NL'
  | 'BE'
  | 'CH'
  | 'AT'
  | 'SE'
  | 'NO'
  | 'DK'
  | 'FI'
  | 'IS'
  | 'PL'
  | 'CZ'
  | 'HU'
  | 'GR'
  | 'RO'
  | 'UA'
  | 'RU'
  | 'TR'
  | 'MO'
  | 'IN'
  | 'ID'
  | 'PH'
  | 'AU'
  | 'NZ'
  | 'AE'
  | 'SA'
  | 'IL'
  | 'EG'
  | 'ZA'
  | 'MA'
  | 'NG'
  | 'KE';

const WORLD_COUNTRY_META: Record<WorldCountryKey, { flag: string; bios: string[]; games: GameType[][] }> = {
  CN: {
    flag: '🇨🇳',
    bios: [
      '以棋会友，落子无悔，请多指教！',
      '闲来泡壶龙井下两盘，输赢皆开心。',
      '从小爱看公园大爷下象棋，现在线上继续练！',
      '围棋象棋五子棋都玩，欢迎切磋交流。',
      '残局最见功夫，每一步都要算清楚。',
      '夜深人静来一局，享受思考的乐趣。',
      '不急不躁，稳扎稳打，享受博弈！',
      '热爱传统棋类，逢局必拼到底。',
    ],
    games: [
      ['xiangqi', 'go', 'gomoku'],
      ['xiangqi', 'dark-chess', 'gomoku'],
      ['go', 'xiangqi', 'othello'],
      ['xiangqi', 'chess', 'go'],
    ],
  },
  US: {
    flag: '🇺🇸',
    bios: [
      'Coffee brewed, board set — let’s play a sharp one!',
      'Chess & Checkers regular learning Xiangqi and Go.',
      'Never resigning early, always looking for tactics.',
      'Weekend blitz player from the States. GLHF!',
      'Clean endgames and creative sacrifices.',
      'Playing from coast to coast — good luck, have fun!',
    ],
    games: [
      ['chess', 'checkers', 'othello'],
      ['chess', 'go', 'gomoku'],
      ['checkers', 'chess', 'xiangqi'],
    ],
  },
  CA: {
    flag: '🇨🇦',
    bios: [
      'Cozy board games on a chilly Canadian evening.',
      'Bonjour & GLHF! Always ready for a fair match.',
      'Hot cocoa, snowfall outside, and classic strategy.',
      'Chess, Go and Othello enthusiast from Canada.',
      'Friendly competition, fighting till the final move!',
    ],
    games: [
      ['chess', 'go', 'checkers'],
      ['chess', 'othello', 'gomoku'],
      ['go', 'xiangqi', 'chess'],
    ],
  },
  MX: {
    flag: '🇲🇽',
    bios: [
      '¡Buena partida! Disfrutando el ajedrez desde México.',
      'Café de olla y una buena partida estratégica.',
      'Siempre luchando hasta el último movimiento.',
    ],
    games: [['chess', 'checkers', 'gomoku'], ['chess', 'othello', 'go']],
  },
  BR: {
    flag: '🇧🇷',
    bios: [
      'Boa partida! Ataques criativos e jogos intensos.',
      'Fã de xadrez, damas e reversi direto do Brasil.',
      'Nunca desista antes do xeque-mate!',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  AR: {
    flag: '🇦🇷',
    bios: [
      'Mate caliente y ajedrez clásico. ¡Buena suerte!',
      'Pasión por la táctica y los finales precisos.',
      'Desde Buenos Aires, listo para un gran duelo.',
    ],
    games: [['chess', 'checkers', 'go']],
  },
  CL: {
    flag: '🇨🇱',
    bios: [
      'Jugando desde Chile, ¡que gane la mejor estrategia!',
      'Amante de los juegos de tablero clásicos.',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  CO: {
    flag: '🇨🇴',
    bios: [
      'Café colombiano y buenas jugadas. ¡Éxitos!',
      'Estrategia limpia y partidas emocionantes.',
    ],
    games: [['chess', 'checkers', 'gomoku']],
  },
  PE: {
    flag: '🇵🇪',
    bios: [
      'Saludos desde Lima, ¡a disfrutar la partida!',
      'Táctica aguda y juego paciente.',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  GB: {
    flag: '🇬🇧',
    bios: [
      'Cup of Earl Grey and a classic board duel.',
      'Positional grit from London — good luck!',
      'Always up for a proper endgame battle.',
    ],
    games: [['chess', 'checkers', 'othello'], ['chess', 'go', 'shogi']],
  },
  IE: {
    flag: '🇮🇪',
    bios: [
      'Rainy Dublin afternoon — perfect for strategy games.',
      'Good game and fair play from Ireland!',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  DE: {
    flag: '🇩🇪',
    bios: [
      'Klare Strategie und präzise Berechnung. Viel Spaß!',
      'Schach und Go am Feierabend — auf ein gutes Spiel.',
      'Niemals aufgeben, solange noch Chancen bestehen.',
    ],
    games: [['chess', 'go', 'othello'], ['chess', 'shogi', 'checkers']],
  },
  FR: {
    flag: '🇫🇷',
    bios: [
      'Échecs, go et élégance tactique. Bonne partie !',
      'Un bon café et une partie serrée jusqu’au bout.',
      'Toujours prêt pour un défi stratégique.',
    ],
    games: [['chess', 'go', 'othello'], ['chess', 'checkers', 'shogi']],
  },
  ES: {
    flag: '🇪🇸',
    bios: [
      '¡Mucha suerte! A jugar cada movimiento con cabeza.',
      'Desde Madrid disfrutando ajedrez y go.',
    ],
    games: [['chess', 'checkers', 'go']],
  },
  PT: {
    flag: '🇵🇹',
    bios: [
      'Bom jogo desde Lisboa! Estratégia e calma.',
      'Clássicos de tabuleiro ao som do Atlântico.',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  IT: {
    flag: '🇮🇹',
    bios: [
      'Scacchi e tattica creativa dall’Italia. Buona partita!',
      'Ogni mossa conta — giochiamo fino in fondo!',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  NL: {
    flag: '🇳🇱',
    bios: [
      'Scherpe tactiek en klassieke bordspellen. Succes!',
      'Playing Chess, Checkers & Othello from the Netherlands.',
    ],
    games: [['checkers', 'chess', 'othello']],
  },
  BE: {
    flag: '🇧🇪',
    bios: [
      'Bonne partie / Veel succes from Brussels!',
      'Classic tactics and solid endgames.',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  CH: {
    flag: '🇨🇭',
    bios: [
      'Alpine focus and Swiss precision on the board.',
      'Grüezi! Ready for a calm, sharp game.',
    ],
    games: [['chess', 'go', 'othello']],
  },
  AT: {
    flag: '🇦🇹',
    bios: [
      'Wiener Kaffeehaus-Schach trifft Klassiker. Viel Erfolg!',
      'Enjoying strategic battles from Vienna.',
    ],
    games: [['chess', 'go', 'checkers']],
  },
  SE: {
    flag: '🇸🇪',
    bios: [
      'Lycka till! Calm defense, sharp counterattack.',
      'Board game nights under the northern lights.',
    ],
    games: [['chess', 'gomoku', 'othello']],
  },
  NO: {
    flag: '🇳🇴',
    bios: [
      'Lykke til! Fjord calm and deep calculation.',
      'Chess & Go fan from Oslo — let’s play!',
    ],
    games: [['chess', 'go', 'gomoku']],
  },
  DK: {
    flag: '🇩🇰',
    bios: [
      'God kamp! Hygge and sharp tactics from Copenhagen.',
      'Classic strategy lover, always fighting to the end.',
    ],
    games: [['chess', 'othello', 'checkers']],
  },
  FI: {
    flag: '🇫🇮',
    bios: [
      'Onnea peliin! Sisu and patience on every move.',
      'Quiet Finnish evenings with Go, Gomoku & Chess.',
    ],
    games: [['go', 'gomoku', 'chess']],
  },
  IS: {
    flag: '🇮🇸',
    bios: [
      'Chess & classics from Reykjavik. Good luck!',
    ],
    games: [['chess', 'go', 'othello']],
  },
  PL: {
    flag: '🇵🇱',
    bios: [
      'Dobrej gry! Fighting spirit from the opening move.',
      'Chess, Gomoku and Checkers fan from Poland.',
    ],
    games: [['chess', 'gomoku', 'checkers']],
  },
  CZ: {
    flag: '🇨🇿',
    bios: [
      'Hodně štěstí! Love Gomoku, Chess and Go from Prague.',
      'Sharp middle-game combinations every time.',
    ],
    games: [['gomoku', 'chess', 'go']],
  },
  HU: {
    flag: '🇭🇺',
    bios: [
      'Jó játékot! Classic tactical flair from Budapest.',
      'Chess and Gomoku strategist, GLHF!',
    ],
    games: [['chess', 'gomoku', 'checkers']],
  },
  GR: {
    flag: '🇬🇷',
    bios: [
      'Καλή επιτυχία! Aegean sunshine and sharp mind games.',
      'Strategy enthusiast playing from Athens.',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  RO: {
    flag: '🇷🇴',
    bios: [
      'Baftă! Solid openings and fearless endgames.',
      'Playing Go and Chess from Bucharest.',
    ],
    games: [['go', 'chess', 'gomoku']],
  },
  UA: {
    flag: '🇺🇦',
    bios: [
      'Гарної гри! Tactical precision and resilience.',
      'Chess, Checkers and Go enthusiast from Kyiv.',
    ],
    games: [['chess', 'checkers', 'go']],
  },
  RU: {
    flag: '🇷🇺',
    bios: [
      'Удачной партии! Классическая школа и точный расчёт.',
      'Шахматы, шашки и го — играем до последнего хода.',
      'Уважение сопернику и борьба за каждую клетку.',
    ],
    games: [['chess', 'checkers', 'gomoku'], ['chess', 'go', 'shogi']],
  },
  TR: {
    flag: '🇹🇷',
    bios: [
      'İyi oyunlar! Tea, tactics and lively games from Istanbul.',
      'Always up for an exciting tactical showdown!',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  MO: {
    flag: '🇲🇴',
    bios: [
      '澳門棋友報到，象棋暗棋隨時歡迎切磋！',
      '悠閒午後一壺茶，靜心對弈最愜意。',
    ],
    games: [['xiangqi', 'dark-chess', 'go']],
  },
  IN: {
    flag: '🇮🇳',
    bios: [
      'Namaste! Lifelong Chess fan exploring global board classics.',
      'Sharp calculation and fearless tactics from India!',
      'Chai and a thrilling match — best of luck!',
    ],
    games: [['chess', 'checkers', 'gomoku'], ['chess', 'othello', 'go']],
  },
  ID: {
    flag: '🇮🇩',
    bios: [
      'Selamat bermain! Chess, Othello and Xiangqi from Jakarta.',
      'Friendly matches, fierce focus on every move.',
    ],
    games: [['chess', 'xiangqi', 'othello']],
  },
  PH: {
    flag: '🇵🇭',
    bios: [
      'Good game from Manila! Always ready for a comeback.',
      'Chess, Checkers and Gomoku player — let’s play!',
    ],
    games: [['chess', 'checkers', 'gomoku']],
  },
  AU: {
    flag: '🇦🇺',
    bios: [
      'G’day! Keen for a sharp match from Melbourne.',
      'Coastal breeze and classic strategy. Good luck!',
    ],
    games: [['chess', 'go', 'othello']],
  },
  NZ: {
    flag: '🇳🇿',
    bios: [
      'Kia ora! Enjoying quiet strategic games from Auckland.',
      'Calm calculation and friendly rematches anytime.',
    ],
    games: [['chess', 'go', 'checkers']],
  },
  AE: {
    flag: '🇦🇪',
    bios: [
      'Playing from Dubai — always ready for a serious match!',
      'Strategy, focus and respect on the board.',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  SA: {
    flag: '🇸🇦',
    bios: [
      'Coffee and classic chess strategy from Riyadh. GLHF!',
      'Focused openings and patient endgames.',
    ],
    games: [['chess', 'checkers', 'gomoku']],
  },
  IL: {
    flag: '🇮🇱',
    bios: [
      'Sharp tactics and endgame studies from Tel Aviv.',
      'Always looking for creative counterplay!',
    ],
    games: [['chess', 'go', 'othello']],
  },
  EG: {
    flag: '🇪🇬',
    bios: [
      'Timeless strategy from Cairo — have a great match!',
      'Chess and Checkers fan, fighting every move.',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  ZA: {
    flag: '🇿🇦',
    bios: [
      'Greetings from Cape Town! Let’s enjoy a great game.',
      'Bold attacks and resilient defense.',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  MA: {
    flag: '🇲🇦',
    bios: [
      'Mint tea and sharp chess tactics from Casablanca!',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  NG: {
    flag: '🇳🇬',
    bios: [
      'Playing from Lagos — bold moves and big heart!',
    ],
    games: [['chess', 'checkers', 'othello']],
  },
  KE: {
    flag: '🇰🇪',
    bios: [
      'Karibu! Enjoying Chess and Checkers from Nairobi.',
    ],
    games: [['chess', 'checkers', 'gomoku']],
  },
};

const WORLD_BADGES_LOW: BotEquippedBadge[][] = [
  [{ badgeId: 'badge-perseverance', name: '持之以恆', tier: 'bronze' }],
  [{ badgeId: 'badge-indomitable', name: '百折不撓', tier: 'bronze' }],
  [{ badgeId: 'badge-fast-blade', name: '快刀手', tier: 'bronze' }],
  [{ badgeId: 'badge-night-owl', name: '夜貓棋士', tier: 'bronze' }],
  [{ badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'bronze' }],
];

const WORLD_BADGES_MID: BotEquippedBadge[][] = [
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
    { badgeId: 'badge-comeback-king', name: '逆風翻盤', tier: 'silver' },
  ],
  [
    { badgeId: 'badge-night-owl', name: '夜貓棋士', tier: 'silver' },
    { badgeId: 'badge-indomitable', name: '百折不撓', tier: 'bronze' },
  ],
];

const WORLD_BADGES_HIGH: BotEquippedBadge[][] = [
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
];

// 260 strictly unique worldwide personas across 47 countries (heavily featuring CN, US, CA,
// and rich global diversity across Americas, Europe, Asia, Oceania, Middle East & Africa),
// evenly distributed across every Elo tier from 225 to 2928.
const WORLD_COMPACT_SEEDS: [string, WorldCountryKey, number][] = [
  // === 225 – 599 (初窺) : 26 bots ===
  ['胡同小卒', 'CN', 230],
  ['BrooklynPawn', 'US', 238],
  ['MapleSprout', 'CA', 246],
  ['西湖新手', 'CN', 258],
  ['TacoKnight', 'MX', 268],
  ['Aarav_IN', 'IN', 278],
  ['SeattleDrizzle', 'US', 290],
  ['羊城早茶', 'CN', 302],
  ['OttawaRobin', 'CA', 312],
  ['SambaMove', 'BR', 324],
  ['DublinMist', 'IE', 336],
  ['天府小熊猫', 'CN', 348],
  ['AustinTrail', 'US', 362],
  ['ManilaSun', 'PH', 374],
  ['KiwiPebble', 'NZ', 386],
  ['VancouverFog', 'CA', 398],
  ['钱塘微浪', 'CN', 412],
  ['NairobiStep', 'KE', 426],
  ['LisboaBreeze', 'PT', 440],
  ['DenverSpark', 'US', 454],
  ['OsloFjord01', 'NO', 468],
  ['金陵小书生', 'CN', 482],
  ['JakartaKopi', 'ID', 496],
  ['MontrealSnow', 'CA', 512],
  ['CairoSand', 'EG', 534],
  ['魔都小棋迷', 'CN', 562],

  // === 600 – 799 (初窺上 / 布網初) : 22 bots ===
  ['姑苏听雨', 'CN', 604],
  ['BostonHarbor', 'US', 612],
  ['CalgaryFrost', 'CA', 620],
  ['BosphorusTR', 'TR', 628],
  ['齐鲁清泉', 'CN', 638],
  ['PampaMate', 'AR', 646],
  ['PortlandPine', 'US', 656],
  ['HelsinkiOwl', 'FI', 664],
  ['川渝茶馆', 'CN', 674],
  ['QuebecFleur', 'CA', 684],
  ['ZurichClock', 'CH', 694],
  ['PriyaMoves', 'IN', 704],
  ['MiamiWave99', 'US', 714],
  ['长安夜色', 'CN', 724],
  ['AthensOlive', 'GR', 734],
  ['HalifaxBay', 'CA', 744],
  ['BogotaCafe', 'CO', 754],
  ['鹏城晚风', 'CN', 764],
  ['PragueRook', 'CZ', 774],
  ['ChicagoWind', 'US', 784],
  ['濠江清风', 'MO', 792],
  ['CapeTownBay', 'ZA', 798],

  // === 800 – 999 (布網) : 24 bots ===
  ['秦淮月色', 'CN', 804],
  ['HudsonRook', 'US', 812],
  ['BanffPeak', 'CA', 820],
  ['DanubeStar', 'HU', 828],
  ['京城老茶客', 'CN', 836],
  ['GuadalajaraX', 'MX', 844],
  ['BayAreaGo', 'US', 852],
  ['CopenhagenK', 'DK', 860],
  ['冰城雪客', 'CN', 868],
  ['WinnipegIce', 'CA', 876],
  ['ViennaWaltz', 'AT', 884],
  ['AndesCondor', 'CL', 892],
  ['PhoenixRise', 'US', 900],
  ['星城阿乐', 'CN', 908],
  ['BaliBreeze', 'ID', 916],
  ['TorontoLeaf', 'CA', 924],
  ['DubaiDune', 'AE', 932],
  ['鹭岛海风', 'CN', 940],
  ['KyivDawn', 'UA', 948],
  ['Nashville88', 'US', 956],
  ['BrusselsWaf', 'BE', 964],
  ['江城鹤影', 'CN', 972],
  ['CebuTide', 'PH', 982],
  ['Rohan_Chess', 'IN', 992],

  // === 1000 – 1199 (布網高 / 破陣初) : 24 bots ===
  ['江南烟雨客', 'CN', 1004],
  ['DetroitSteel', 'US', 1012],
  ['WhistlerRun', 'CA', 1020],
  ['LimaHorizon', 'PE', 1028],
  ['燕赵清风', 'CN', 1036],
  ['BergenMist', 'NO', 1044],
  ['SanDiegoBay', 'US', 1052],
  ['CarpathiaRO', 'RO', 1060],
  ['滇南云客', 'CN', 1068],
  ['NiagaraMist', 'CA', 1076],
  ['TelAvivLine', 'IL', 1084],
  ['RiyadhNight', 'SA', 1092],
  ['TexasGambit', 'US', 1100],
  ['巴蜀棋友', 'CN', 1108],
  ['AtlasMint', 'MA', 1116],
  ['VictoriaTea', 'CA', 1124],
  ['LagosKnight', 'NG', 1132],
  ['苏杭慢弈', 'CN', 1140],
  ['AucklandBay', 'NZ', 1148],
  ['VegasTactic', 'US', 1156],
  ['ReykjavikIS', 'IS', 1164],
  ['闽南功夫茶', 'CN', 1174],
  ['AnatoliaTR', 'TR', 1184],
  ['MonterreyMX', 'MX', 1194],

  // === 1200 – 1399 (破陣) : 24 bots ===
  ['魔都快棋手', 'CN', 1204],
  ['SiliconKing', 'US', 1212],
  ['EdmontonStar', 'CA', 1220],
  ['TangoAttack', 'AR', 1228],
  ['黄山松影', 'CN', 1236],
  ['GenevaLake', 'CH', 1244],
  ['PhillyRook', 'US', 1252],
  ['EmeraldIsle', 'IE', 1260],
  ['漓江泛舟', 'CN', 1268],
  ['YukonAurora', 'CA', 1276],
  ['Vikram_BLR', 'IN', 1284],
  ['PortoWinePT', 'PT', 1292],
  ['AtlantaAce', 'US', 1300],
  ['泰山观云', 'CN', 1308],
  ['TampereIce', 'FI', 1316],
  ['LaurentianC', 'CA', 1324],
  ['NilePharaoh', 'EG', 1332],
  ['津门棋话', 'CN', 1340],
  ['AegeanBlue', 'GR', 1348],
  ['ColoradoRed', 'US', 1356],
  ['大三巴棋客', 'MO', 1366],
  ['KrakowMist', 'PL', 1376],
  ['MedellinCO', 'CO', 1386],
  ['钱塘观潮', 'CN', 1394],

  // === 1400 – 1599 (破陣高 / 鎖局初) : 24 bots ===
  ['长安棋客', 'CN', 1404],
  ['ManhattanX', 'US', 1412],
  ['StLawrence', 'CA', 1420],
  ['BohemiaCZ', 'CZ', 1428],
  ['楚汉争锋', 'CN', 1436],
  ['VikingsNO', 'NO', 1444],
  ['GoldenGateX', 'US', 1452],
  ['MagyarKing', 'HU', 1460],
  ['西子湖畔', 'CN', 1468],
  ['JasperTrail', 'CA', 1476],
  ['AmazoniaBR', 'BR', 1484],
  ['SurabayaID', 'ID', 1492],
  ['DallasBlitz', 'US', 1500],
  ['岭南弈者', 'CN', 1508],
  ['AarhusWind', 'DK', 1516],
  ['KelownaSun', 'CA', 1524],
  ['DnieperUA', 'UA', 1532],
  ['太湖烟波', 'CN', 1540],
  ['TagaytayPH', 'PH', 1548],
  ['OhioGambit', 'US', 1556],
  ['MelbourneAU', 'AU', 1564],
  ['松花江畔', 'CN', 1574],
  ['IzmirCoast', 'TR', 1584],
  ['PatagoniaAR', 'AR', 1594],

  // === 1600 – 1799 (鎖局) : 24 bots ===
  ['京城老炮', 'CN', 1604],
  ['PacificHawk', 'US', 1612],
  ['CanuckRook', 'CA', 1620],
  ['ValparaisoC', 'CL', 1628],
  ['姑苏棋韵', 'CN', 1636],
  ['BerneseBear', 'CH', 1644],
  ['LibertyBell', 'US', 1652],
  ['Ananya_DEL', 'IN', 1660],
  ['锦官城下', 'CN', 1668],
  ['SaskatoonSky', 'CA', 1676],
  ['NevaFrost', 'RU', 1684],
  ['AntwerpBE', 'BE', 1692],
  ['CascadiaUS', 'US', 1700],
  ['岳麓书生', 'CN', 1708],
  ['OuluNorth', 'FI', 1716],
  ['HuronWave', 'CA', 1724],
  ['WellingtonN', 'NZ', 1732],
  ['齐鲁剑客', 'CN', 1740],
  ['HighlandGB', 'GB', 1748],
  ['RedwoodKing', 'US', 1756],
  ['SalzburgAT', 'AT', 1764],
  ['汉水听风', 'CN', 1774],
  ['JoburgGold', 'ZA', 1784],
  ['AztecBishop', 'MX', 1794],

  // === 1800 – 1999 (鎖局高 / 悟道初) : 22 bots ===
  ['金陵夜弈', 'CN', 1804],
  ['Appalachian', 'US', 1814],
  ['RockyMountC', 'CA', 1824],
  ['BavariaRook', 'DE', 1834],
  ['天涯棋客', 'CN', 1844],
  ['LyonTactic', 'FR', 1854],
  ['YankeeBlitz', 'US', 1864],
  ['SpartaGR', 'GR', 1874],
  ['沧海孤舟', 'CN', 1884],
  ['BorealCA', 'CA', 1894],
  ['VolgaKnight', 'RU', 1904],
  ['AbuDhabiAE', 'AE', 1914],
  ['SonoraSun', 'US', 1924],
  ['云贵山水', 'CN', 1934],
  ['CopacabanaB', 'BR', 1944],
  ['AlgarvePT', 'PT', 1954],
  ['OdenseDK', 'DK', 1964],
  ['峨眉月影', 'CN', 1974],
  ['CorkHarbor', 'IE', 1984],
  ['BlueRidgeUS', 'US', 1990],
  ['氹仔棋魂', 'MO', 1994],
  ['IncaStrateg', 'PE', 1998],

  // === 2000 – 2199 (悟道) : 20 bots ===
  ['燕赵孤星', 'CN', 2006],
  ['EmpireState', 'US', 2016],
  ['FundyTide', 'CA', 2026],
  ['VeniceMask', 'IT', 2036],
  ['昆仑雪剑', 'CN', 2046],
  ['SevillaES', 'ES', 2056],
  ['EvergladesX', 'US', 2066],
  ['KarpatyUA', 'UA', 2076],
  ['紫禁清风', 'CN', 2086],
  ['MuskokaCA', 'CA', 2096],
  ['ChennaiGM', 'IN', 2106],
  ['RotterdamNL', 'NL', 2116],
  ['GreatLakes', 'US', 2126],
  ['白鹿洞主', 'CN', 2136],
  ['TromsoLight', 'NO', 2146],
  ['TransylvRO', 'RO', 2156],
  ['SydneyHarb', 'AU', 2166],
  ['雁荡云客', 'CN', 2176],
  ['GalileeIL', 'IL', 2186],
  ['CartagenaCO', 'CO', 2196],

  // === 2200 – 2399 (悟道高 / 破局初) : 18 bots ===
  ['中原逐鹿', 'CN', 2206],
  ['Chesapeake', 'US', 2218],
  ['ChamplainCA', 'CA', 2230],
  ['GothenburgS', 'SE', 2242],
  ['武夷茶仙', 'CN', 2254],
  ['MoraviaCZ', 'CZ', 2266],
  ['SierraNevUS', 'US', 2278],
  ['AlexandriaE', 'EG', 2290],
  ['洞庭烟波', 'CN', 2302],
  ['MatterhornC', 'CH', 2314],
  ['SiberianIce', 'RU', 2326],
  ['BordeauxFR', 'FR', 2338],
  ['ColumbiaRiv', 'US', 2350],
  ['蓬莱剑仙', 'CN', 2362],
  ['QueenstownN', 'NZ', 2374],
  ['OttomanTR', 'TR', 2386],
  ['PampasKing', 'AR', 2394],
  ['CaledoniaGB', 'GB', 2398],

  // === 2400 – 2599 (破局) : 16 bots ===
  ['大漠孤烟', 'CN', 2408],
  ['KeystoneGM', 'US', 2420],
  ['AlgonquinCA', 'CA', 2432],
  ['Schwarzwald', 'DE', 2444],
  ['长白棋圣', 'CN', 2456],
  ['BudapestGM', 'HU', 2468],
  ['MojaveStar', 'US', 2480],
  ['KareliaFI', 'FI', 2492],
  ['沧澜国手', 'CN', 2504],
  ['BrasiliaGM', 'BR', 2516],
  ['HejazCrown', 'SA', 2528],
  ['SvalbardNO', 'NO', 2540],
  ['OlympicPeak', 'US', 2552],
  ['九华禅弈', 'CN', 2564],
  ['OaxacaKing', 'MX', 2576],
  ['TableMountZ', 'ZA', 2590],

  // === 2600 – 2928 (天弈 / 無境) : 18 bots ===
  ['昆仑弈尊', 'CN', 2606],
  ['LibertyGM', 'US', 2622],
  ['NorthStarCA', 'CA', 2638],
  ['UralTitan', 'RU', 2654],
  ['太行宗师', 'CN', 2670],
  ['VaranasiGM', 'IN', 2686],
  ['SequoiaAce', 'US', 2704],
  ['HelvetiaGM', 'CH', 2722],
  ['九州棋帝', 'CN', 2740],
  ['KlondikeGM', 'CA', 2758],
  ['AndalusGM', 'ES', 2776],
  ['ByzantiumTR', 'TR', 2794],
  ['DenaliApex', 'US', 2812],
  ['华山论弈', 'CN', 2832],
  ['KievGrand', 'UA', 2852],
  ['FjordKingNO', 'NO', 2874],
  ['HudsonApex', 'CA', 2898],
  ['天元国手', 'CN', 2924],
];

export const WORLD_BOT_SEEDS: ExtraBotSeed[] = WORLD_COMPACT_SEEDS.map(([nickname, countryCode, elo], i) => {
  const meta = WORLD_COUNTRY_META[countryCode];
  const bio = meta.bios[i % meta.bios.length];
  const preferredGames = meta.games[i % meta.games.length];
  const badges =
    elo < 1100
      ? WORLD_BADGES_LOW[i % WORLD_BADGES_LOW.length]
      : elo < 2000
      ? WORLD_BADGES_MID[i % WORLD_BADGES_MID.length]
      : WORLD_BADGES_HIGH[i % WORLD_BADGES_HIGH.length];
  const winRate = Math.max(41, Math.min(84, Math.round(43 + ((elo - 200) / 2750) * 39 + ((i % 5) - 2))));
  const totalGames = Math.max(14, Math.round(18 + ((elo - 200) / 2750) * 880 + (i % 17) * 8));

  return {
    id: `vp-wd-${String(i + 1).padStart(3, '0')}`,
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
