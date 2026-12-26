import {
  computeMatchmakingEloBounds,
  MIN_ELO_FLOOR,
  resolveRankByElo,
  type MatchmakingStreakInfo,
} from '../utils/eloRanking';
import { resolveBotAvatar } from '../utils/botAvatars';
import {
  addIdentityToOccupiedSet,
  createEmptyOccupiedSet,
  getOccupiedIdentitySnapshot,
  isIdentityInOccupiedSet,
  type OccupiedIdentitySet,
} from '../utils/activeMatchOccupancy';
import { RECENT_OPPONENTS_LIMIT } from '../utils/recentOpponents';
import { GAME_ORDER } from './initialData';
import { EXTRA_BOT_SEEDS } from './extraBotSeeds';
import { WORLD_BOT_SEEDS } from './worldBotSeeds';
import type { BadgeTier, GameType, PublicGameRankSummary, PublicPlayerProfile } from '../types';

export interface BotEquippedBadge {
  badgeId: string;
  name: string;
  tier: Exclude<BadgeTier, 'locked'>;
}

export interface BotPoolProfile {
  id: string;
  nickname: string;
  countryCode: string;
  flag: string;
  elo: number;
  rankTitle: string;
  badges: BotEquippedBadge[];
  avatarUrl: string;
  bio: string;
  winRate: number;
  totalGames: number;
  preferredGames: GameType[];
}

interface RawBotSeed {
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
  palette: [string, string, string, string]; // retained for seed metadata
  skin: string;
}

const RAW_BOT_SEEDS: RawBotSeed[] = [
  // === Low Elo Tier (540 – 1150: 初窺 / 布網) ===
  {
    id: 'vp-tw-01',
    nickname: '夜風殘局',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 620,
    badges: [{ badgeId: 'badge-indomitable', name: '百折不撓', tier: 'bronze' }],
    bio: '下班放鬆殺兩盤，請各位棋友多多指教！',
    winRate: 46,
    totalGames: 28,
    preferredGames: ['xiangqi', 'dark-chess', 'gomoku'],
    palette: ['#6D4530', '#2B180F', '#8A3028', '#1F1815'],
    skin: '#E9C5A2',
  },
  {
    id: 'vp-vn-01',
    nickname: 'RồngViệt88',
    countryCode: 'VN',
    flag: '🇻🇳',
    elo: 710,
    badges: [
      { badgeId: 'badge-fast-blade', name: '快刀手', tier: 'bronze' },
      { badgeId: 'badge-perseverance', name: '持之以恆', tier: 'bronze' },
    ],
    bio: 'Đam mê cờ tướng và cờ caro sau giờ làm.',
    winRate: 48,
    totalGames: 34,
    preferredGames: ['xiangqi', 'gomoku', 'checkers'],
    palette: ['#395645', '#17261E', '#254233', '#191614'],
    skin: '#E1B994',
  },
  {
    id: 'vp-jp-01',
    nickname: '蒼月',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 780,
    badges: [{ badgeId: 'badge-night-owl', name: '夜貓棋士', tier: 'bronze' }],
    bio: '楽しく一局指しましょう！',
    winRate: 49,
    totalGames: 41,
    preferredGames: ['shogi', 'othello', 'gomoku'],
    palette: ['#4D4264', '#1E182B', '#392E52', '#201924'],
    skin: '#F0D0B4',
  },
  {
    id: 'vp-tw-02',
    nickname: '霜月十三',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 840,
    badges: [
      { badgeId: 'badge-perseverance', name: '持之以恆', tier: 'bronze' },
      { badgeId: 'badge-unyielding', name: '不屈不撓', tier: 'bronze' },
    ],
    bio: '暗棋跟五子棋常駐玩家，慢慢爬分中～',
    winRate: 50,
    totalGames: 45,
    preferredGames: ['dark-chess', 'gomoku', 'othello'],
    palette: ['#7A4954', '#31191F', '#612B39', '#251B19'],
    skin: '#F1CFB2',
  },
  {
    id: 'vp-kr-01',
    nickname: '설화',
    countryCode: 'KR',
    flag: '🇰🇷',
    elo: 920,
    badges: [
      { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'bronze' },
      { badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'bronze' },
    ],
    bio: '오목과 바둑 좋아해요. 즐거운 대국 해요!',
    winRate: 51,
    totalGames: 53,
    preferredGames: ['go', 'gomoku', 'othello'],
    palette: ['#3C556A', '#17222D', '#2A4054', '#1C1A20'],
    skin: '#F2D3B8',
  },
  {
    id: 'vp-us-01',
    nickname: 'NightRook',
    countryCode: 'US',
    flag: '🇺🇸',
    elo: 980,
    badges: [{ badgeId: 'badge-fast-blade', name: '快刀手', tier: 'bronze' }],
    bio: 'Weekend chess & checkers player from Seattle.',
    winRate: 50,
    totalGames: 58,
    preferredGames: ['chess', 'checkers', 'othello'],
    palette: ['#4E586B', '#1D222C', '#343D4F', '#66482E'],
    skin: '#EFCFB4',
  },
  {
    id: 'vp-tw-03',
    nickname: '孤星落子',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 1050,
    badges: [
      { badgeId: 'badge-dark-chess-god', name: '暗棋賭神', tier: 'bronze' },
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'bronze' },
    ],
    bio: '暗棋翻牌看手感，象棋看算路！',
    winRate: 52,
    totalGames: 69,
    preferredGames: ['dark-chess', 'xiangqi'],
    palette: ['#725132', '#2E1E10', '#5C3B1E', '#1E1713'],
    skin: '#E4BC96',
  },
  {
    id: 'vp-vn-02',
    nickname: 'PhongVân',
    countryCode: 'VN',
    flag: '🇻🇳',
    elo: 1120,
    badges: [
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'bronze' },
      { badgeId: 'badge-indomitable', name: '百折不撓', tier: 'bronze' },
    ],
    bio: 'Cờ tướng & Cờ caro mỗi tối.',
    winRate: 53,
    totalGames: 74,
    preferredGames: ['xiangqi', 'gomoku', 'dark-chess'],
    palette: ['#5D4735', '#241911', '#7A3529', '#191412'],
    skin: '#E6BF9B',
  },

  // === Mid-Low Elo Tier (1200 – 1580: 鎖局 / 破陣) ===
  {
    id: 'vp-jp-02',
    nickname: '黒騎士99',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 1215,
    badges: [
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'bronze' },
      { badgeId: 'badge-fast-blade', name: '快刀手', tier: 'silver' },
    ],
    bio: '将棋とオセロを中心に遊んでいます。よろしくお願いします。',
    winRate: 54,
    totalGames: 92,
    preferredGames: ['shogi', 'othello', 'go'],
    palette: ['#2F4D5A', '#112027', '#203843', '#18181A'],
    skin: '#ECC8A6',
  },
  {
    id: 'vp-us-02',
    nickname: 'FrostGambit',
    countryCode: 'US',
    flag: '🇺🇸',
    elo: 1280,
    badges: [
      { badgeId: 'badge-giant-slayer', name: '越級斬將', tier: 'bronze' },
      { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'bronze' },
    ],
    bio: '1.e4 player. Always down for a sharp tactical game.',
    winRate: 55,
    totalGames: 108,
    preferredGames: ['chess', 'checkers'],
    palette: ['#3A4660', '#161B28', '#293349', '#5A3E27'],
    skin: '#EECDB2',
  },
  {
    id: 'vp-tw-04',
    nickname: '赤焰砲手',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 1340,
    badges: [
      { badgeId: 'badge-dark-chess-god', name: '暗棋賭神', tier: 'silver' },
      { badgeId: 'badge-comeback', name: '絕地翻盤', tier: 'bronze' },
    ],
    bio: '砲打隔山，小兵立大功，來切磋一盤！',
    winRate: 56,
    totalGames: 136,
    preferredGames: ['dark-chess', 'xiangqi'],
    palette: ['#693F2C', '#29150E', '#7D2C24', '#2F2A28'],
    skin: '#E5BE9A',
  },
  {
    id: 'vp-kr-02',
    nickname: '그림자진07',
    countryCode: 'KR',
    flag: '🇰🇷',
    elo: 1390,
    badges: [
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'silver' },
      { badgeId: 'badge-perseverance', name: '持之以恆', tier: 'silver' },
    ],
    bio: '천천히 수읽기하는 스타일입니다.',
    winRate: 55,
    totalGames: 124,
    preferredGames: ['go', 'gomoku', 'chess'],
    palette: ['#324D47', '#13211E', '#213934', '#171719'],
    skin: '#EFCDB0',
  },
  {
    id: 'vp-fr-01',
    nickname: 'Zéphyr_94',
    countryCode: 'FR',
    flag: '🇫🇷',
    elo: 1440,
    badges: [
      { badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'silver' },
      { badgeId: 'badge-fast-blade', name: '快刀手', tier: 'bronze' },
    ],
    bio: 'Bonne partie ! Échecs, Dames et Othello.',
    winRate: 56,
    totalGames: 142,
    preferredGames: ['chess', 'checkers', 'othello'],
    palette: ['#46516E', '#1B2030', '#313B55', '#4C3625'],
    skin: '#F1D2B8',
  },
  {
    id: 'vp-sg-01',
    nickname: 'DragonPawn_SG',
    countryCode: 'SG',
    flag: '🇸🇬',
    elo: 1495,
    badges: [
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'silver' },
      { badgeId: 'badge-worthy-rival', name: '棋逢對手', tier: 'bronze' },
    ],
    bio: 'Xiangqi & Othello enthusiast from Singapore.',
    winRate: 57,
    totalGames: 159,
    preferredGames: ['xiangqi', 'othello', 'gomoku'],
    palette: ['#5A4834', '#221A11', '#3E3323', '#1A1816'],
    skin: '#E6C09D',
  },
  {
    id: 'vp-gb-01',
    nickname: 'VelvetQueen',
    countryCode: 'GB',
    flag: '🇬🇧',
    elo: 1540,
    badges: [
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'bronze' },
      { badgeId: 'badge-indomitable', name: '百折不撓', tier: 'silver' },
    ],
    bio: 'Good luck, have fun! Big fan of Checkers & Chess.',
    winRate: 58,
    totalGames: 171,
    preferredGames: ['checkers', 'chess', 'othello'],
    palette: ['#5D435B', '#231722', '#472E45', '#6B472B'],
    skin: '#F3D5BC',
  },
  {
    id: 'vp-tw-05',
    nickname: '墨染青衫',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 1585,
    badges: [
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'silver' },
      { badgeId: 'badge-comeback', name: '絕地翻盤', tier: 'silver' },
    ],
    bio: '以棋會友，勝敗乃兵家常事。',
    winRate: 58,
    totalGames: 188,
    preferredGames: ['xiangqi', 'go', 'gomoku'],
    palette: ['#2D4C45', '#10201C', '#1D3731', '#1B1A19'],
    skin: '#E8C2A0',
  },

  // === Mid-High Elo Tier (1620 – 2050: 破陣 / 奪帥) ===
  {
    id: 'vp-jp-03',
    nickname: '影将棋',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 1640,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'silver' },
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'silver' },
    ],
    bio: '居飛車党です。終盤の寄せを磨いています。',
    winRate: 60,
    totalGames: 214,
    preferredGames: ['shogi', 'go'],
    palette: ['#39495E', '#141C27', '#263447', '#18191C'],
    skin: '#ECC9AA',
  },
  {
    id: 'vp-vn-03',
    nickname: 'LinhBão',
    countryCode: 'VN',
    flag: '🇻🇳',
    elo: 1690,
    badges: [
      { badgeId: 'badge-giant-slayer', name: '越級斬將', tier: 'silver' },
      { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'silver' },
    ],
    bio: 'Cờ tướng đỉnh cao, giao lưu học hỏi!',
    winRate: 61,
    totalGames: 229,
    preferredGames: ['xiangqi', 'dark-chess'],
    palette: ['#6F3D2B', '#2A140C', '#822D22', '#1B1513'],
    skin: '#E2BA95',
  },
  {
    id: 'vp-tw-06',
    nickname: '零度絕殺',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 1735,
    badges: [
      { badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'silver' },
      { badgeId: 'badge-fast-blade', name: '快刀手', tier: 'silver' },
      { badgeId: 'badge-night-owl', name: '夜貓棋士', tier: 'bronze' },
    ],
    bio: '八藝皆有涉獵，尤其喜歡快節奏攻殺！',
    winRate: 62,
    totalGames: 260,
    preferredGames: ['xiangqi', 'dark-chess', 'gomoku', 'othello'],
    palette: ['#5D4728', '#23190C', '#463318', '#1A1613'],
    skin: '#E9C4A2',
  },
  {
    id: 'vp-de-01',
    nickname: 'EisenLäufer',
    countryCode: 'DE',
    flag: '🇩🇪',
    elo: 1785,
    badges: [
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'silver' },
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'silver' },
    ],
    bio: 'Positionsspiel & Endspiele. Viel Erfolg!',
    winRate: 62,
    totalGames: 245,
    preferredGames: ['chess', 'checkers'],
    palette: ['#3F4A59', '#171C24', '#2A3340', '#634A31'],
    skin: '#F2D4BA',
  },
  {
    id: 'vp-tw-07',
    nickname: '白鶴踏雪',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 1835,
    badges: [
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'silver' },
      { badgeId: 'badge-unyielding', name: '不屈不撓', tier: 'silver' },
    ],
    bio: '靜心落子，每局皆為修行。',
    winRate: 63,
    totalGames: 295,
    preferredGames: ['xiangqi', 'go', 'shogi'],
    palette: ['#32504A', '#12221F', '#213B36', '#18181A'],
    skin: '#ECC8A8',
  },
  {
    id: 'vp-kr-03',
    nickname: '소용돌이',
    countryCode: 'KR',
    flag: '🇰🇷',
    elo: 1880,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'silver' },
      { badgeId: 'badge-comeback', name: '絕地翻盤', tier: 'silver' },
      { badgeId: 'badge-perseverance', name: '持之以恆', tier: 'silver' },
    ],
    bio: '13줄 바둑 전투 좋아합니다. 한 수 배우겠습니다.',
    winRate: 64,
    totalGames: 312,
    preferredGames: ['go', 'gomoku'],
    palette: ['#3A4B63', '#141C29', '#253348', '#17181B'],
    skin: '#EFCDB0',
  },
  {
    id: 'vp-es-01',
    nickname: 'CaballoRojo',
    countryCode: 'ES',
    flag: '🇪🇸',
    elo: 1925,
    badges: [
      { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'silver' },
      { badgeId: 'badge-fast-blade', name: '快刀手', tier: 'silver' },
    ],
    bio: '¡Buena partida! Ajedrez y Reversi.',
    winRate: 65,
    totalGames: 328,
    preferredGames: ['chess', 'othello', 'checkers'],
    palette: ['#6F3B42', '#2B1418', '#55252D', '#2A1B16'],
    skin: '#EAC3A2',
  },
  {
    id: 'vp-hk-01',
    nickname: '幻影飛車',
    countryCode: 'HK',
    flag: '🇭🇰',
    elo: 1975,
    badges: [
      { badgeId: 'badge-giant-slayer', name: '越級斬將', tier: 'silver' },
      { badgeId: 'badge-dark-chess-god', name: '暗棋賭神', tier: 'silver' },
    ],
    bio: '中炮屏風馬最拿手，歡迎來戰！',
    winRate: 65,
    totalGames: 344,
    preferredGames: ['xiangqi', 'dark-chess', 'othello'],
    palette: ['#68432C', '#27170D', '#782C25', '#1B1715'],
    skin: '#E6BF9C',
  },
  {
    id: 'vp-jp-04',
    nickname: '隼_77',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 2020,
    badges: [
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'silver' },
      { badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'silver' },
    ],
    bio: '丁寧な指し回しを心がけています。',
    winRate: 66,
    totalGames: 365,
    preferredGames: ['shogi', 'othello', 'go'],
    palette: ['#4E4266', '#1D172B', '#3A2E52', '#1C1720'],
    skin: '#F2D2B6',
  },

  // === High / Master Elo Tier (2100 – 2820: 鬼才 / 塚虎 / 執棋者) ===
  {
    id: 'vp-ca-01',
    nickname: 'Valkyrie_X',
    countryCode: 'CA',
    flag: '🇨🇦',
    elo: 2110,
    badges: [
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'silver' },
    ],
    bio: 'Competitive Chess & Checkers. Respect the endgame.',
    winRate: 68,
    totalGames: 412,
    preferredGames: ['chess', 'checkers'],
    palette: ['#3F5368', '#16202B', '#293A4D', '#543824'],
    skin: '#F1D2B8',
  },
  {
    id: 'vp-tw-08',
    nickname: '赤霄弈客',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 2180,
    badges: [
      { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'gold' },
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'silver' },
      { badgeId: 'badge-giant-slayer', name: '越級斬將', tier: 'silver' },
    ],
    bio: '殘局一子定勝負，專攻象棋與五子棋。',
    winRate: 69,
    totalGames: 448,
    preferredGames: ['xiangqi', 'gomoku'],
    palette: ['#6E4A29', '#291A0C', '#523419', '#1A1614'],
    skin: '#E6C09D',
  },
  {
    id: 'vp-my-01',
    nickname: 'BilahLangit',
    countryCode: 'MY',
    flag: '🇲🇾',
    elo: 2240,
    badges: [
      { badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'gold' },
      { badgeId: 'badge-comeback', name: '絕地翻盤', tier: 'silver' },
    ],
    bio: '馬來西亞象棋俱樂部成員，喜歡快棋切磋。',
    winRate: 70,
    totalGames: 472,
    preferredGames: ['xiangqi', 'dark-chess', 'othello'],
    palette: ['#335548', '#12241D', '#223E33', '#181614'],
    skin: '#E2BA96',
  },
  {
    id: 'vp-ru-01',
    nickname: 'Обсидиан',
    countryCode: 'RU',
    flag: '🇷🇺',
    elo: 2310,
    badges: [
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'gold' },
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'gold' },
    ],
    bio: 'Тактика рождается из превосходной позиции.',
    winRate: 71,
    totalGames: 518,
    preferredGames: ['chess', 'checkers'],
    palette: ['#384359', '#131823', '#252E40', '#503B2A'],
    skin: '#F1D4BC',
  },
  {
    id: 'vp-jp-05',
    nickname: '白銀の盤',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 2380,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'gold' },
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
    ],
    bio: '囲碁と将棋の高段戦を求めています。',
    winRate: 72,
    totalGames: 540,
    preferredGames: ['go', 'shogi'],
    palette: ['#2B464F', '#0F1D22', '#1C3239', '#17181B'],
    skin: '#ECC8A7',
  },
  {
    id: 'vp-kr-04',
    nickname: '하늘제로',
    countryCode: 'KR',
    flag: '🇰🇷',
    elo: 2450,
    badges: [
      { badgeId: 'badge-giant-slayer', name: '越級斬將', tier: 'gold' },
      { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'gold' },
      { badgeId: 'badge-indomitable', name: '百折不撓', tier: 'gold' },
    ],
    bio: '강한 상대와 두는 것을 즐깁니다.',
    winRate: 74,
    totalGames: 589,
    preferredGames: ['go', 'gomoku', 'othello'],
    palette: ['#424468', '#17182B', '#2E3050', '#19191E'],
    skin: '#EFCDB1',
  },
  {
    id: 'vp-au-01',
    nickname: 'NovaCheck',
    countryCode: 'AU',
    flag: '🇦🇺',
    elo: 2520,
    badges: [
      { badgeId: 'badge-fast-blade', name: '快刀手', tier: 'gold' },
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'gold' },
    ],
    bio: 'Sharp openings, clean endgames. GGs!',
    winRate: 75,
    totalGames: 622,
    preferredGames: ['chess', 'checkers', 'othello'],
    palette: ['#5D473A', '#241913', '#433026', '#72502E'],
    skin: '#F3D4B9',
  },
  {
    id: 'vp-vn-04',
    nickname: 'KhảiCờ',
    countryCode: 'VN',
    flag: '🇻🇳',
    elo: 2595,
    badges: [
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
      { badgeId: 'badge-comeback', name: '絕地翻盤', tier: 'gold' },
    ],
    bio: 'Kỳ thủ cờ tướng kỳ cựu. Rất vui được giao đấu!',
    winRate: 76,
    totalGames: 675,
    preferredGames: ['xiangqi', 'dark-chess', 'gomoku'],
    palette: ['#6A3B28', '#28130B', '#7C2B22', '#1A1513'],
    skin: '#E1B994',
  },
  {
    id: 'vp-tw-09',
    nickname: '劍指楚河',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 2675,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'gold' },
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'gold' },
      { badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'gold' },
    ],
    bio: '車馬炮齊驅，專研象棋與圍棋高段實戰。',
    winRate: 78,
    totalGames: 734,
    preferredGames: ['xiangqi', 'go', 'shogi'],
    palette: ['#4D3B22', '#1B1308', '#392913', '#181513'],
    skin: '#E8C29E',
  },
  {
    id: 'vp-jp-06',
    nickname: '零幻',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 2745,
    badges: [
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'gold' },
      { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'gold' },
    ],
    bio: '極限の一手を追い求めて。',
    winRate: 79,
    totalGames: 810,
    preferredGames: ['shogi', 'go', 'chess'],
    palette: ['#2E3B52', '#101622', '#1E283B', '#16171A'],
    skin: '#EDD0B4',
  },
  {
    id: 'vp-us-03',
    nickname: 'BlitzPhantom',
    countryCode: 'US',
    flag: '🇺🇸',
    elo: 2810,
    badges: [
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
      { badgeId: 'badge-giant-slayer', name: '越級斬將', tier: 'gold' },
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'gold' },
    ],
    bio: 'Top-ladder strategist across classic board games.',
    winRate: 81,
    totalGames: 892,
    preferredGames: ['checkers', 'chess', 'othello', 'gomoku'],
    palette: ['#454E63', '#181C26', '#2D3546', '#4E3724'],
    skin: '#EFCFB4',
  },

  // === Expanded Multi-Country Pool (32 additional bots -> 68 total, balanced across all Elo tiers) ===

  // --- Low Elo Expansion (550 – 1170) ---
  {
    id: 'vp-de-02',
    nickname: 'Turmfalke',
    countryCode: 'DE',
    flag: '🇩🇪',
    elo: 580,
    badges: [{ badgeId: 'badge-first-win', name: '初試啼聲', tier: 'bronze' }],
    bio: 'Lerne klassische Strategie Eröffnung für Eröffnung.',
    winRate: 45,
    totalGames: 14,
    preferredGames: ['chess', 'checkers', 'gomoku'],
    palette: ['#3A4A5B', '#18202B', '#283645', '#5C432A'],
    skin: '#F0D3B8',
  },
  {
    id: 'vp-ru-02',
    nickname: 'СнежныйВолк',
    countryCode: 'RU',
    flag: '🇷🇺',
    elo: 660,
    badges: [{ badgeId: 'badge-first-win', name: '初試啼聲', tier: 'bronze' }],
    bio: 'Спокойная игра в дебюте и поиск тактики.',
    winRate: 47,
    totalGames: 22,
    preferredGames: ['chess', 'checkers', 'othello'],
    palette: ['#374759', '#161E29', '#273444', '#4B3624'],
    skin: '#F2D6BD',
  },
  {
    id: 'vp-hk-02',
    nickname: '星夜殘棋',
    countryCode: 'HK',
    flag: '🇭🇰',
    elo: 745,
    badges: [{ badgeId: 'badge-first-win', name: '初試啼聲', tier: 'bronze' }],
    bio: '夜間休閒切磋，暗棋與五子棋常客。',
    winRate: 48,
    totalGames: 29,
    preferredGames: ['dark-chess', 'gomoku', 'xiangqi'],
    palette: ['#4D3B2C', '#20160E', '#392B1E', '#1F1B18'],
    skin: '#ECC8A6',
  },
  {
    id: 'vp-fr-02',
    nickname: 'LuneClaire',
    countryCode: 'FR',
    flag: '🇫🇷',
    elo: 810,
    badges: [{ badgeId: 'badge-first-win', name: '初試啼聲', tier: 'bronze' }],
    bio: 'Joueuse curieuse de Go et de dames.',
    winRate: 49,
    totalGames: 34,
    preferredGames: ['othello', 'checkers', 'chess'],
    palette: ['#473B59', '#1D1729', '#342A45', '#422C1E'],
    skin: '#F1D4BA',
  },
  {
    id: 'vp-my-02',
    nickname: 'NagaKecil',
    countryCode: 'MY',
    flag: '🇲🇾',
    elo: 885,
    badges: [{ badgeId: 'badge-ten-wins', name: '十戰功成', tier: 'bronze' }],
    bio: 'Casual blitz player from Kuala Lumpur.',
    winRate: 50,
    totalGames: 41,
    preferredGames: ['xiangqi', 'dark-chess', 'gomoku'],
    palette: ['#2F4F44', '#13241E', '#213B32', '#1C1917'],
    skin: '#DFB690',
  },
  {
    id: 'vp-it-01',
    nickname: 'VentoNero',
    countryCode: 'IT',
    flag: '🇮🇹',
    elo: 955,
    badges: [{ badgeId: 'badge-ten-wins', name: '十戰功成', tier: 'bronze' }],
    bio: 'Amo gli attacchi rapidi e le posizioni aperte.',
    winRate: 51,
    totalGames: 48,
    preferredGames: ['chess', 'othello', 'checkers'],
    palette: ['#5A3832', '#261412', '#442823', '#2B1D14'],
    skin: '#EAC5A3',
  },
  {
    id: 'vp-th-01',
    nickname: 'บัวสยาม',
    countryCode: 'TH',
    flag: '🇹🇭',
    elo: 1020,
    badges: [{ badgeId: 'badge-ten-wins', name: '十戰功成', tier: 'bronze' }],
    bio: 'ชื่นชอบหมากกระดานยามค่ำคืน ยินดีที่ได้เล่นด้วยกันครับ!',
    winRate: 52,
    totalGames: 56,
    preferredGames: ['gomoku', 'go', 'xiangqi'],
    palette: ['#57462B', '#241B0E', '#41331D', '#1E1A17'],
    skin: '#E0B892',
  },
  {
    id: 'vp-br-01',
    nickname: 'SolDourado',
    countryCode: 'BR',
    flag: '🇧🇷',
    elo: 1160,
    badges: [{ badgeId: 'badge-ten-wins', name: '十戰功成', tier: 'silver' }],
    bio: 'Sempre pronto para sacrifícios táticos ousados!',
    winRate: 53,
    totalGames: 68,
    preferredGames: ['chess', 'checkers', 'gomoku'],
    palette: ['#2D5242', '#12261E', '#203E31', '#2B1F16'],
    skin: '#DAA980',
  },

  // --- Mid Elo Expansion (1200 – 1615) ---
  {
    id: 'vp-tw-10',
    nickname: '青鋒破陣',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 1245,
    badges: [{ badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'bronze' }],
    bio: '偏好中盤快攻，善用雙車連動。',
    winRate: 54,
    totalGames: 94,
    preferredGames: ['xiangqi', 'dark-chess', 'gomoku'],
    palette: ['#324D4B', '#142423', '#243B39', '#1D1A18'],
    skin: '#EBC8A6',
  },
  {
    id: 'vp-de-03',
    nickname: 'SilberTurm',
    countryCode: 'DE',
    flag: '🇩🇪',
    elo: 1310,
    badges: [{ badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'bronze' }],
    bio: 'Strukturierte Endspiele sind meine Stärke.',
    winRate: 55,
    totalGames: 108,
    preferredGames: ['chess', 'othello', 'checkers'],
    palette: ['#3E485C', '#181E2B', '#2C3546', '#5A442C'],
    skin: '#F1D4BA',
  },
  {
    id: 'vp-jp-07',
    nickname: '風早04',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 1365,
    badges: [{ badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'silver' }],
    bio: '居飛車も振り飛車も気分次第で指します。',
    winRate: 56,
    totalGames: 126,
    preferredGames: ['shogi', 'go', 'gomoku'],
    palette: ['#33435E', '#141B29', '#243147', '#1B1C20'],
    skin: '#EED0B4',
  },
  {
    id: 'vp-ru-03',
    nickname: 'Буря_РУ',
    countryCode: 'RU',
    flag: '🇷🇺',
    elo: 1415,
    badges: [{ badgeId: 'badge-tactician', name: '謀定後動', tier: 'silver' }],
    bio: 'Люблю острые контратаки в миттельшпиле.',
    winRate: 57,
    totalGames: 138,
    preferredGames: ['chess', 'checkers', 'gomoku'],
    palette: ['#4D3744', '#21141C', '#3B2833', '#3E2B1E'],
    skin: '#F2D7BF',
  },
  {
    id: 'vp-nl-01',
    nickname: 'OranjeToren',
    countryCode: 'NL',
    flag: '🇳🇱',
    elo: 1465,
    badges: [{ badgeId: 'badge-tactician', name: '謀定後動', tier: 'silver' }],
    bio: 'Positiespel en strakke eindspeltechniek.',
    winRate: 57,
    totalGames: 151,
    preferredGames: ['chess', 'othello', 'checkers'],
    palette: ['#5E442B', '#281A0E', '#48331E', '#6C4B28'],
    skin: '#F1D4B8',
  },
  {
    id: 'vp-kr-05',
    nickname: '바다돌',
    countryCode: 'KR',
    flag: '🇰🇷',
    elo: 1515,
    badges: [{ badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'silver' }],
    bio: '바둑과 오목에서 균형 감각을 중시합니다.',
    winRate: 58,
    totalGames: 166,
    preferredGames: ['go', 'gomoku', 'othello'],
    palette: ['#2D4A5E', '#11202B', '#203747', '#1B1C1F'],
    skin: '#EED0B5',
  },
  {
    id: 'vp-se-01',
    nickname: 'NordPuls',
    countryCode: 'SE',
    flag: '🇸🇪',
    elo: 1560,
    badges: [{ badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'silver' }],
    bio: 'Lugn under tidspress, skarp i taktik.',
    winRate: 59,
    totalGames: 179,
    preferredGames: ['chess', 'othello', 'go'],
    palette: ['#324A61', '#141F2B', '#24374A', '#7A5E37'],
    skin: '#F3D8C0',
  },
  {
    id: 'vp-sg-02',
    nickname: 'MerlionGambit',
    countryCode: 'SG',
    flag: '🇸🇬',
    elo: 1610,
    badges: [{ badgeId: 'badge-tactician', name: '謀定後動', tier: 'silver' }],
    bio: 'Mixing Eastern and Western board openings daily.',
    winRate: 60,
    totalGames: 196,
    preferredGames: ['xiangqi', 'chess', 'dark-chess'],
    palette: ['#57382F', '#251510', '#412821', '#1E1A18'],
    skin: '#E6C19D',
  },

  // --- High Elo Expansion (1660 – 2060) ---
  {
    id: 'vp-us-04',
    nickname: 'ApexKnight',
    countryCode: 'US',
    flag: '🇺🇸',
    elo: 1665,
    badges: [{ badgeId: 'badge-tactician', name: '謀定後動', tier: 'silver' }],
    bio: 'Fast calculation and relentless center control.',
    winRate: 61,
    totalGames: 224,
    preferredGames: ['chess', 'checkers', 'othello'],
    palette: ['#35455C', '#141C29', '#253245', '#4B3423'],
    skin: '#ECC9A8',
  },
  {
    id: 'vp-tw-11',
    nickname: '玄墨飛將',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 1715,
    badges: [
      { badgeId: 'badge-tactician', name: '謀定後動', tier: 'silver' },
      { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'silver' },
    ],
    bio: '沉著佈局，中後盤擅長轉守為攻。',
    winRate: 62,
    totalGames: 248,
    preferredGames: ['xiangqi', 'go', 'dark-chess'],
    palette: ['#403A2E', '#191611', '#2E2920', '#1A1816'],
    skin: '#EAC7A4',
  },
  {
    id: 'vp-pl-01',
    nickname: 'OrzełBiały',
    countryCode: 'PL',
    flag: '🇵🇱',
    elo: 1760,
    badges: [{ badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'silver' }],
    bio: 'Taktyczna precyzja od debiutu po końcówkę.',
    winRate: 63,
    totalGames: 268,
    preferredGames: ['chess', 'checkers', 'gomoku'],
    palette: ['#59343A', '#261316', '#43252A', '#4E3824'],
    skin: '#F1D4BB',
  },
  {
    id: 'vp-gb-02',
    nickname: 'CrownSentinel',
    countryCode: 'GB',
    flag: '🇬🇧',
    elo: 1810,
    badges: [
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'silver' },
      { badgeId: 'badge-tactician', name: '謀定後動', tier: 'silver' },
    ],
    bio: 'Solid structure first, decisive breakthrough second.',
    winRate: 64,
    totalGames: 295,
    preferredGames: ['chess', 'othello', 'checkers'],
    palette: ['#323E54', '#131824', '#232C3D', '#4A3625'],
    skin: '#F0D3B9',
  },
  {
    id: 'vp-vn-05',
    nickname: 'HuyềnVũ',
    countryCode: 'VN',
    flag: '🇻🇳',
    elo: 1860,
    badges: [{ badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'gold' }],
    bio: 'Cờ tướng và cờ vây — thích những ván đấu kịch tính.',
    winRate: 65,
    totalGames: 318,
    preferredGames: ['xiangqi', 'dark-chess', 'go'],
    palette: ['#2F4C46', '#12211E', '#213834', '#1B1917'],
    skin: '#E3BC97',
  },
  {
    id: 'vp-fr-03',
    nickname: 'Chevalier',
    countryCode: 'FR',
    flag: '🇫🇷',
    elo: 1905,
    badges: [
      { badgeId: 'badge-tactician', name: '謀定後動', tier: 'gold' },
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'silver' },
    ],
    bio: 'Élégance tactique et maîtrise du temps.',
    winRate: 66,
    totalGames: 342,
    preferredGames: ['chess', 'go', 'othello'],
    palette: ['#384361', '#161B2B', '#28314A', '#3B291C'],
    skin: '#F0D3B8',
  },
  {
    id: 'vp-jp-08',
    nickname: '竜巻88',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 1955,
    badges: [{ badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'gold' }],
    bio: '鋭い攻めで一気に流れを掴みます。',
    winRate: 67,
    totalGames: 376,
    preferredGames: ['shogi', 'othello', 'go'],
    palette: ['#4E3740', '#21151A', '#3B2830', '#191A1D'],
    skin: '#EED0B4',
  },
  {
    id: 'vp-ca-02',
    nickname: 'MapleStrat',
    countryCode: 'CA',
    flag: '🇨🇦',
    elo: 2050,
    badges: [
      { badgeId: 'badge-giant-slayer', name: '越級斬將', tier: 'silver' },
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'gold' },
    ],
    bio: 'Patient calculation and clean conversion.',
    winRate: 68,
    totalGames: 412,
    preferredGames: ['chess', 'gomoku', 'checkers'],
    palette: ['#57362E', '#251510', '#412720', '#513B27'],
    skin: '#EFD1B7',
  },

  // --- Master & Legend Elo Expansion (2090 – 2860) ---
  {
    id: 'vp-de-04',
    nickname: 'StahlMeister',
    countryCode: 'DE',
    flag: '🇩🇪',
    elo: 2145,
    badges: [
      { badgeId: 'badge-tactician', name: '謀定後動', tier: 'gold' },
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'gold' },
    ],
    bio: 'Präzision im Endspiel entscheidet jede Partie.',
    winRate: 70,
    totalGames: 468,
    preferredGames: ['chess', 'othello', 'go'],
    palette: ['#394452', '#151A22', '#28313D', '#4A3928'],
    skin: '#F1D4BA',
  },
  {
    id: 'vp-ru-04',
    nickname: 'ЦарьГамбит',
    countryCode: 'RU',
    flag: '🇷🇺',
    elo: 2215,
    badges: [
      { badgeId: 'badge-giant-slayer', name: '越級斬將', tier: 'gold' },
      { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'gold' },
    ],
    bio: 'Глубокий расчёт и давление по всей доске.',
    winRate: 71,
    totalGames: 504,
    preferredGames: ['chess', 'checkers', 'xiangqi'],
    palette: ['#4D353C', '#1F1317', '#3B262C', '#3A2A1E'],
    skin: '#F2D7BF',
  },
  {
    id: 'vp-tw-12',
    nickname: '蒼穹弈聖',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 2285,
    badges: [
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'silver' },
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'gold' },
    ],
    bio: '縱橫象棋與圍棋，講究大局觀與先手效率。',
    winRate: 72,
    totalGames: 546,
    preferredGames: ['xiangqi', 'go', 'dark-chess'],
    palette: ['#4D3D24', '#1E160B', '#3A2D19', '#191715'],
    skin: '#EAC7A4',
  },
  {
    id: 'vp-kr-06',
    nickname: '태풍',
    countryCode: 'KR',
    flag: '🇰🇷',
    elo: 2350,
    badges: [
      { badgeId: 'badge-giant-slayer', name: '越級斬將', tier: 'gold' },
      { badgeId: 'badge-tactician', name: '謀定後動', tier: 'gold' },
    ],
    bio: '초반 포석부터 끝내기까지 흔들림 없는 수읽기.',
    winRate: 73,
    totalGames: 589,
    preferredGames: ['go', 'gomoku', 'shogi'],
    palette: ['#2D4059', '#111926', '#202F44', '#191A1D'],
    skin: '#EED0B5',
  },
  {
    id: 'vp-es-02',
    nickname: 'HalcónRey',
    countryCode: 'ES',
    flag: '🇪🇸',
    elo: 2420,
    badges: [
      { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'gold' },
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'silver' },
    ],
    bio: 'Control posicional y remates tácticos precisos.',
    winRate: 74,
    totalGames: 622,
    preferredGames: ['chess', 'checkers', 'othello'],
    palette: ['#5E342D', '#261310', '#46241F', '#291D15'],
    skin: '#E6BF9A',
  },
  {
    id: 'vp-au-02',
    nickname: 'SouthernStar',
    countryCode: 'AU',
    flag: '🇦🇺',
    elo: 2490,
    badges: [
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'gold' },
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
    ],
    bio: 'High-tempo board control across multiple disciplines.',
    winRate: 75,
    totalGames: 664,
    preferredGames: ['chess', 'othello', 'gomoku'],
    palette: ['#2B4C52', '#101F24', '#1E383D', '#5B442A'],
    skin: '#EFCFB4',
  },
  {
    id: 'vp-hk-03',
    nickname: '紫禁殘陽',
    countryCode: 'HK',
    flag: '🇭🇰',
    elo: 2635,
    badges: [
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'gold' },
    ],
    bio: '高段殘局研習者，寸土必爭。',
    winRate: 77,
    totalGames: 748,
    preferredGames: ['xiangqi', 'dark-chess', 'go'],
    palette: ['#4D2D3B', '#1E0F16', '#3A202C', '#181615'],
    skin: '#EAC8A5',
  },
  {
    id: 'vp-us-05',
    nickname: 'SovereignArc',
    countryCode: 'US',
    flag: '🇺🇸',
    elo: 2855,
    badges: [
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
      { badgeId: 'badge-giant-slayer', name: '越級斬將', tier: 'gold' },
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'gold' },
    ],
    bio: 'Grandmaster-tier calculation across classic strategy arenas.',
    winRate: 82,
    totalGames: 938,
    preferredGames: ['chess', 'go', 'othello', 'checkers'],
    palette: ['#3A334D', '#161321', '#2A243A', '#443222'],
    skin: '#EED0B5',
  },

  // === Full 8-Game × 8-Rank-Tier Expansion (+54 bots -> 122 total) ===

  // --- 初窺 Tier (240 – 575: 初窺一段 / 二段 / 三段) ---
  {
    id: 'vp-tw-13',
    nickname: '青竹學弈',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 260,
    badges: [{ badgeId: 'badge-first-win', name: '初試啼聲', tier: 'bronze' }],
    bio: '剛入門不久，以棋會友、虛心請教！',
    winRate: 41,
    totalGames: 11,
    preferredGames: ['xiangqi', 'dark-chess', 'go', 'gomoku'],
    palette: ['#3B5947', '#17261E', '#294032', '#1C1815'],
    skin: '#ECC8A6',
  },
  {
    id: 'vp-jp-09',
    nickname: '春駒',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 315,
    badges: [{ badgeId: 'badge-first-win', name: '初試啼聲', tier: 'bronze' }],
    bio: '将棋と囲碁を始めたばかりです。よろしくお願いします！',
    winRate: 42,
    totalGames: 13,
    preferredGames: ['shogi', 'go', 'othello'],
    palette: ['#4D4668', '#1F1B2E', '#393252', '#1D1924'],
    skin: '#F0D0B4',
  },
  {
    id: 'vp-us-06',
    nickname: 'OakPawn',
    countryCode: 'US',
    flag: '🇺🇸',
    elo: 355,
    badges: [{ badgeId: 'badge-first-win', name: '初試啼聲', tier: 'bronze' }],
    bio: 'New to classic board games. Good game to everyone!',
    winRate: 42,
    totalGames: 12,
    preferredGames: ['chess', 'checkers', 'othello'],
    palette: ['#534636', '#211B13', '#3D3225', '#5C4028'],
    skin: '#EFCFB4',
  },
  {
    id: 'vp-tw-14',
    nickname: '聽雨初學',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 405,
    badges: [{ badgeId: 'badge-indomitable', name: '百折不撓', tier: 'bronze' }],
    bio: '每天下一兩局靜心，落子無悔。',
    winRate: 43,
    totalGames: 16,
    preferredGames: ['xiangqi', 'dark-chess', 'go', 'shogi'],
    palette: ['#335059', '#132126', '#243C44', '#1A1816'],
    skin: '#E9C5A2',
  },
  {
    id: 'vp-kr-07',
    nickname: '미소바둑',
    countryCode: 'KR',
    flag: '🇰🇷',
    elo: 445,
    badges: [{ badgeId: 'badge-first-win', name: '初試啼聲', tier: 'bronze' }],
    bio: '차분하게 한 수씩 배우고 있어요.',
    winRate: 44,
    totalGames: 18,
    preferredGames: ['go', 'gomoku', 'othello', 'shogi'],
    palette: ['#395368', '#16222D', '#283E50', '#1B1A1F'],
    skin: '#F1D2B6',
  },
  {
    id: 'vp-vn-06',
    nickname: 'MinhÂn',
    countryCode: 'VN',
    flag: '🇻🇳',
    elo: 485,
    badges: [{ badgeId: 'badge-perseverance', name: '持之以恆', tier: 'bronze' }],
    bio: 'Mới tập chơi cờ tướng và cờ úp, rất mong được chỉ giáo.',
    winRate: 44,
    totalGames: 19,
    preferredGames: ['xiangqi', 'dark-chess', 'checkers', 'gomoku'],
    palette: ['#4D5338', '#1E2114', '#393E27', '#1B1815'],
    skin: '#E3BC97',
  },
  {
    id: 'vp-fr-04',
    nickname: 'Camille_Pion',
    countryCode: 'FR',
    flag: '🇫🇷',
    elo: 515,
    badges: [{ badgeId: 'badge-first-win', name: '初試啼聲', tier: 'bronze' }],
    bio: 'Partie amicale, toujours avec fair-play !',
    winRate: 45,
    totalGames: 20,
    preferredGames: ['chess', 'checkers', 'othello', 'go'],
    palette: ['#4D405C', '#1E1826', '#3A2F47', '#4B3523'],
    skin: '#F1D3B9',
  },
  {
    id: 'vp-jp-10',
    nickname: 'そら歩',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 540,
    badges: [{ badgeId: 'badge-perseverance', name: '持之以恆', tier: 'bronze' }],
    bio: '礼に始まり礼に終わる一局を大切にしています。',
    winRate: 45,
    totalGames: 22,
    preferredGames: ['shogi', 'othello', 'gomoku', 'checkers'],
    palette: ['#374D61', '#15202B', '#273A4A', '#1B1C20'],
    skin: '#EED0B4',
  },
  {
    id: 'vp-hk-04',
    nickname: '淡茶一局',
    countryCode: 'HK',
    flag: '🇭🇰',
    elo: 565,
    badges: [{ badgeId: 'badge-indomitable', name: '百折不撓', tier: 'bronze' }],
    bio: '品茗下棋，輸贏都開心。',
    winRate: 46,
    totalGames: 24,
    preferredGames: ['xiangqi', 'dark-chess', 'chess', 'go'],
    palette: ['#5D4933', '#241B11', '#473624', '#1C1916'],
    skin: '#EAC6A3',
  },

  // --- 布網 Tier Expansion (600 – 899) ---
  {
    id: 'vp-jp-11',
    nickname: '若葉囲碁',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 640,
    badges: [{ badgeId: 'badge-perseverance', name: '持之以恆', tier: 'bronze' }],
    bio: '十三路囲碁と将棋を毎日少しずつ練習中です。',
    winRate: 47,
    totalGames: 31,
    preferredGames: ['go', 'shogi', 'othello'],
    palette: ['#325444', '#13241C', '#243F32', '#1B1A19'],
    skin: '#EED0B5',
  },
  {
    id: 'vp-kr-08',
    nickname: '도윤바둑',
    countryCode: 'KR',
    flag: '🇰🇷',
    elo: 695,
    badges: [{ badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'bronze' }],
    bio: '예의를 지키며 즐겁게 바둑 두고 싶습니다.',
    winRate: 48,
    totalGames: 36,
    preferredGames: ['go', 'gomoku', 'chess'],
    palette: ['#3B4E64', '#16202B', '#2A3A4D', '#191A1E'],
    skin: '#F0D0B4',
  },
  {
    id: 'vp-tw-15',
    nickname: '松影對弈',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 735,
    badges: [{ badgeId: 'badge-indomitable', name: '百折不撓', tier: 'bronze' }],
    bio: '圍棋與將棋剛起步，請前輩多指點！',
    winRate: 49,
    totalGames: 39,
    preferredGames: ['go', 'shogi', 'xiangqi'],
    palette: ['#304C43', '#11211C', '#213931', '#191817'],
    skin: '#EAC6A4',
  },
  {
    id: 'vp-gb-03',
    nickname: 'ThamesKnight',
    countryCode: 'GB',
    flag: '🇬🇧',
    elo: 790,
    badges: [{ badgeId: 'badge-perseverance', name: '持之以恆', tier: 'bronze' }],
    bio: 'Clean, respectful chess & checkers after tea.',
    winRate: 49,
    totalGames: 44,
    preferredGames: ['chess', 'checkers', 'go'],
    palette: ['#404B61', '#181E2B', '#2E384A', '#563D28'],
    skin: '#F2D4BA',
  },
  {
    id: 'vp-jp-12',
    nickname: '蓮の歩',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 855,
    badges: [{ badgeId: 'badge-ten-wins', name: '十戰功成', tier: 'bronze' }],
    bio: '一手一手、誠実に指します。よろしくお願いします。',
    winRate: 50,
    totalGames: 49,
    preferredGames: ['shogi', 'go', 'checkers'],
    palette: ['#473E5E', '#1B1629', '#342C47', '#1C1921'],
    skin: '#EED0B4',
  },
  {
    id: 'vp-tw-16',
    nickname: '清風明月',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 875,
    badges: [{ badgeId: 'badge-ten-wins', name: '十戰功成', tier: 'bronze' }],
    bio: '勝不驕敗不餒，與諸君切磋共進。',
    winRate: 51,
    totalGames: 52,
    preferredGames: ['xiangqi', 'dark-chess', 'go', 'chess'],
    palette: ['#3D524A', '#17231E', '#2C3D36', '#1B1A18'],
    skin: '#EBC8A6',
  },

  // --- 鎖局 Tier Expansion (900 – 1199) ---
  {
    id: 'vp-jp-13',
    nickname: '秋角',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 940,
    badges: [{ badgeId: 'badge-ten-wins', name: '十戰功成', tier: 'bronze' }],
    bio: '振り飛車が好きです。良い将棋を指しましょう。',
    winRate: 51,
    totalGames: 59,
    preferredGames: ['shogi', 'go', 'othello'],
    palette: ['#344B5E', '#141F29', '#253747', '#1A1C20'],
    skin: '#EED0B4',
  },
  {
    id: 'vp-tw-17',
    nickname: '竹林隱士',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 1005,
    badges: [{ badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'bronze' }],
    bio: '靜觀棋勢，暗棋與圍棋皆重氣度。',
    winRate: 52,
    totalGames: 66,
    preferredGames: ['dark-chess', 'go', 'xiangqi'],
    palette: ['#2F4F42', '#12221B', '#223B30', '#1A1816'],
    skin: '#EAC7A4',
  },
  {
    id: 'vp-jp-14',
    nickname: '匠金',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 1075,
    badges: [{ badgeId: 'badge-perseverance', name: '持之以恆', tier: 'bronze' }],
    bio: '堅実な囲いで粘り強く指すのが信条です。',
    winRate: 52,
    totalGames: 73,
    preferredGames: ['shogi', 'chess', 'checkers'],
    palette: ['#4D4033', '#201912', '#3A3025', '#1C1917'],
    skin: '#EDD0B5',
  },
  {
    id: 'vp-kr-09',
    nickname: '지원99',
    countryCode: 'KR',
    flag: '🇰🇷',
    elo: 1135,
    badges: [{ badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'bronze' }],
    bio: '정정당당한 승부를 좋아합니다.',
    winRate: 53,
    totalGames: 81,
    preferredGames: ['go', 'shogi', 'dark-chess', 'othello'],
    palette: ['#384C63', '#151F2B', '#28384B', '#1A1B1F'],
    skin: '#F0D1B6',
  },
  {
    id: 'vp-sg-03',
    nickname: 'JadeCompass',
    countryCode: 'SG',
    flag: '🇸🇬',
    elo: 1180,
    badges: [{ badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'bronze' }],
    bio: 'Good sportsmanship above all. Enjoy the match!',
    winRate: 53,
    totalGames: 87,
    preferredGames: ['xiangqi', 'dark-chess', 'shogi', 'checkers'],
    palette: ['#2E5249', '#11241F', '#203C35', '#1B1917'],
    skin: '#E6C09D',
  },

  // --- 破陣 Tier Expansion (1200 – 1499: True 破陣 Strength Specialists) ---
  {
    id: 'vp-tw-18',
    nickname: '破軍墨客',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 1230,
    badges: [
      { badgeId: 'badge-tactician', name: '謀定後動', tier: 'bronze' },
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'bronze' },
    ],
    bio: '謀定後動，專研中盤破陣與暗棋收官。',
    winRate: 55,
    totalGames: 102,
    preferredGames: ['xiangqi', 'dark-chess', 'go'],
    palette: ['#4D3B2C', '#1F160E', '#3A2C20', '#1A1715'],
    skin: '#EAC7A4',
  },
  {
    id: 'vp-jp-15',
    nickname: '新桂馬',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 1270,
    badges: [{ badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'silver' }],
    bio: '中盤の読み合いを大切にしています。好局を！',
    winRate: 55,
    totalGames: 112,
    preferredGames: ['shogi', 'go', 'othello'],
    palette: ['#32475C', '#131C26', '#243445', '#191B1F'],
    skin: '#EED0B4',
  },
  {
    id: 'vp-hk-05',
    nickname: '棋道清流',
    countryCode: 'HK',
    flag: '🇭🇰',
    elo: 1325,
    badges: [
      { badgeId: 'badge-perseverance', name: '持之以恆', tier: 'silver' },
      { badgeId: 'badge-comeback', name: '絕地翻盤', tier: 'bronze' },
    ],
    bio: '落子無悔，君子之爭，最愛暗棋與象棋殘局。',
    winRate: 56,
    totalGames: 125,
    preferredGames: ['dark-chess', 'xiangqi', 'gomoku'],
    palette: ['#3A4F48', '#16211E', '#2B3B35', '#1B1918'],
    skin: '#E8C3A0',
  },
  {
    id: 'vp-jp-16',
    nickname: '翠銀',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 1380,
    badges: [{ badgeId: 'badge-tactician', name: '謀定後動', tier: 'silver' }],
    bio: '銀の活用と丁寧な受けが得意です。',
    winRate: 56,
    totalGames: 134,
    preferredGames: ['shogi', 'dark-chess', 'checkers'],
    palette: ['#2F5243', '#11241C', '#223D31', '#1A1A1C'],
    skin: '#EED0B5',
  },
  {
    id: 'vp-tw-19',
    nickname: '雲深弈道',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 1430,
    badges: [
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'silver' },
      { badgeId: 'badge-worthy-rival', name: '棋逢對手', tier: 'bronze' },
    ],
    bio: '守中帶攻，以禮待友，請賜教！',
    winRate: 57,
    totalGames: 148,
    preferredGames: ['go', 'xiangqi', 'shogi', 'dark-chess'],
    palette: ['#39485C', '#151C26', '#293545', '#1B1A19'],
    skin: '#EBC8A6',
  },
  {
    id: 'vp-au-03',
    nickname: 'HarborRook',
    countryCode: 'AU',
    flag: '🇦🇺',
    elo: 1475,
    badges: [{ badgeId: 'badge-flawless', name: '無懈可擊', tier: 'bronze' }],
    bio: 'Respectful games, sharp midgame tactics. GLHF!',
    winRate: 57,
    totalGames: 156,
    preferredGames: ['chess', 'checkers', 'othello', 'gomoku'],
    palette: ['#2F4C57', '#122026', '#213842', '#523C27'],
    skin: '#F1D4BA',
  },

  // --- 奪帥 Tier Expansion (1500 – 1799) ---
  {
    id: 'vp-jp-17',
    nickname: '謙信飛車',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 1530,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'bronze' },
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'silver' },
    ],
    bio: '飛車先の歩から丁寧に組み立てます。',
    winRate: 59,
    totalGames: 184,
    preferredGames: ['shogi', 'go', 'othello'],
    palette: ['#3A4660', '#161B29', '#2A344A', '#1A1B1F'],
    skin: '#EED0B4',
  },
  {
    id: 'vp-tw-20',
    nickname: '蘭亭執子',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 1605,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'silver' },
      { badgeId: 'badge-perseverance', name: '持之以恆', tier: 'silver' },
    ],
    bio: '棋如其人，淡泊明志，切磋棋藝不負雅興。',
    winRate: 60,
    totalGames: 204,
    preferredGames: ['xiangqi', 'dark-chess', 'go', 'gomoku'],
    palette: ['#32504A', '#13221F', '#233B36', '#1B1A18'],
    skin: '#EAC7A4',
  },
  {
    id: 'vp-jp-18',
    nickname: '皐月竜王',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 1680,
    badges: [
      { badgeId: 'badge-tactician', name: '謀定後動', tier: 'silver' },
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'silver' },
    ],
    bio: '終盤の詰み筋を読むのが好きです。よろしくお願いします。',
    winRate: 61,
    totalGames: 226,
    preferredGames: ['shogi', 'chess', 'checkers'],
    palette: ['#4D3B56', '#1E1624', '#392A40', '#1B1920'],
    skin: '#F0D2B8',
  },
  {
    id: 'vp-kr-10',
    nickname: '청명고수',
    countryCode: 'KR',
    flag: '🇰🇷',
    elo: 1745,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'silver' },
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'silver' },
    ],
    bio: '신사적인 대국, 치열한 수읽기를 추구합니다.',
    winRate: 62,
    totalGames: 254,
    preferredGames: ['shogi', 'go', 'gomoku', 'othello'],
    palette: ['#2E4A5E', '#111F2B', '#213647', '#1A1C1F'],
    skin: '#EED0B5',
  },
  {
    id: 'vp-nl-02',
    nickname: 'Valkenburg',
    countryCode: 'NL',
    flag: '🇳🇱',
    elo: 1775,
    badges: [{ badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'silver' }],
    bio: 'Eerlijk spel en strakke eindspelen in dammen en schaken.',
    winRate: 62,
    totalGames: 262,
    preferredGames: ['checkers', 'chess', 'dark-chess'],
    palette: ['#52412E', '#211910', '#3D3021', '#5D4428'],
    skin: '#F1D4BA',
  },

  // --- 鬼才 Tier Expansion (1800 – 2099) ---
  {
    id: 'vp-tw-21',
    nickname: '明鏡止水',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 1825,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'silver' },
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'gold' },
    ],
    bio: '心靜則局明，暗棋與象棋最忌浮躁。',
    winRate: 64,
    totalGames: 304,
    preferredGames: ['dark-chess', 'xiangqi', 'gomoku'],
    palette: ['#2D4A4C', '#101F20', '#1F3638', '#1A1816'],
    skin: '#E9C6A4',
  },
  {
    id: 'vp-jp-19',
    nickname: '北斗棋士',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 1890,
    badges: [
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'silver' },
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'silver' },
    ],
    bio: '正々堂々とした戦いを心がけています。',
    winRate: 65,
    totalGames: 332,
    preferredGames: ['shogi', 'gomoku', 'go'],
    palette: ['#36435E', '#141A29', '#263147', '#191A1E'],
    skin: '#EED0B4',
  },
  {
    id: 'vp-vn-07',
    nickname: 'ThànhLong',
    countryCode: 'VN',
    flag: '🇻🇳',
    elo: 1945,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'silver' },
      { badgeId: 'badge-tactician', name: '謀定後動', tier: 'gold' },
    ],
    bio: 'Kỳ đạo trọng lễ, thắng không kiêu bại không nản.',
    winRate: 66,
    totalGames: 358,
    preferredGames: ['xiangqi', 'dark-chess', 'gomoku'],
    palette: ['#325243', '#13241C', '#223D31', '#1A1816'],
    skin: '#E3BC97',
  },
  {
    id: 'vp-de-05',
    nickname: 'RitterKlang',
    countryCode: 'DE',
    flag: '🇩🇪',
    elo: 2005,
    badges: [
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'silver' },
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'gold' },
    ],
    bio: 'Saubere Technik, ruhige Nerven, faires Spiel.',
    winRate: 67,
    totalGames: 382,
    preferredGames: ['chess', 'checkers', 'othello'],
    palette: ['#3C4757', '#161B24', '#2B3442', '#523D2A'],
    skin: '#F1D4BA',
  },
  {
    id: 'vp-kr-11',
    nickname: '은하오목',
    countryCode: 'KR',
    flag: '🇰🇷',
    elo: 2065,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'gold' },
      { badgeId: 'badge-win-streak', name: '連戰連捷', tier: 'gold' },
    ],
    bio: '오목과 바둑의 정수를 함께 탐구해요.',
    winRate: 68,
    totalGames: 410,
    preferredGames: ['gomoku', 'go', 'shogi', 'dark-chess'],
    palette: ['#3D4164', '#16182B', '#2C2F4C', '#1A1B20'],
    skin: '#F0D1B6',
  },

  // --- 塚虎 Tier Expansion (2100 – 2399) ---
  {
    id: 'vp-tw-22',
    nickname: '玄機居士',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 2135,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'gold' },
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
    ],
    bio: '暗棋講究記憶與局勢推演，願與高手切磋。',
    winRate: 69,
    totalGames: 452,
    preferredGames: ['dark-chess', 'xiangqi', 'gomoku'],
    palette: ['#4B3D2A', '#1D160E', '#382D1F', '#1A1715'],
    skin: '#E9C6A3',
  },
  {
    id: 'vp-jp-20',
    nickname: '銀河名人',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 2195,
    badges: [
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'gold' },
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'gold' },
    ],
    bio: '美しく筋の良い将棋とオセロを目指しています。',
    winRate: 70,
    totalGames: 486,
    preferredGames: ['shogi', 'othello', 'go'],
    palette: ['#2D4359', '#101A26', '#203144', '#181A1F'],
    skin: '#EED0B4',
  },
  {
    id: 'vp-sg-04',
    nickname: 'StraitsCrown',
    countryCode: 'SG',
    flag: '🇸🇬',
    elo: 2265,
    badges: [
      { badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'gold' },
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'gold' },
    ],
    bio: 'High-rank Othello, Checkers & Dark Chess enthusiast.',
    winRate: 71,
    totalGames: 528,
    preferredGames: ['othello', 'checkers', 'dark-chess', 'gomoku'],
    palette: ['#32504A', '#12221F', '#223B36', '#1A1816'],
    skin: '#E5BF9C',
  },
  {
    id: 'vp-jp-21',
    nickname: '霧王将',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 2335,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'gold' },
      { badgeId: 'badge-tactician', name: '謀定後動', tier: 'gold' },
    ],
    bio: '静謐なる盤上に最善手を探る。',
    winRate: 72,
    totalGames: 562,
    preferredGames: ['shogi', 'othello', 'gomoku'],
    palette: ['#3E3859', '#171426', '#2E2945', '#1A1920'],
    skin: '#EED0B5',
  },
  {
    id: 'vp-fr-05',
    nickname: 'BastionOr',
    countryCode: 'FR',
    flag: '🇫🇷',
    elo: 2390,
    badges: [
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'gold' },
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
    ],
    bio: 'Respect, calme et précision jusqu’au dernier coup.',
    winRate: 73,
    totalGames: 598,
    preferredGames: ['chess', 'checkers', 'othello'],
    palette: ['#3A4561', '#151A29', '#2A334A', '#473423'],
    skin: '#F1D4BA',
  },

  // --- 執棋者 Tier Expansion (2400 – 2895) ---
  {
    id: 'vp-tw-23',
    nickname: '觀星執秤',
    countryCode: 'TW',
    flag: '🇹🇼',
    elo: 2460,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'gold' },
      { badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'gold' },
    ],
    bio: '弈者修心，每手皆思前想後，與君共赴高峰。',
    winRate: 75,
    totalGames: 642,
    preferredGames: ['xiangqi', 'dark-chess', 'go', 'gomoku'],
    palette: ['#4D3C24', '#1E160B', '#3A2C19', '#191715'],
    skin: '#E9C6A3',
  },
  {
    id: 'vp-jp-22',
    nickname: '天馬棋聖',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 2555,
    badges: [
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
      { badgeId: 'badge-deep-thinker', name: '深思熟慮', tier: 'gold' },
    ],
    bio: '盤上の礼節と極致の読みを尊びます。',
    winRate: 76,
    totalGames: 698,
    preferredGames: ['shogi', 'go', 'othello'],
    palette: ['#2B4157', '#0F1924', '#1E2F42', '#17191D'],
    skin: '#EED0B4',
  },
  {
    id: 'vp-hk-06',
    nickname: '雲海國手',
    countryCode: 'HK',
    flag: '🇭🇰',
    elo: 2660,
    badges: [
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'gold' },
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'gold' },
    ],
    bio: '勝固欣然，敗亦可喜，唯求無愧於盤面。',
    winRate: 78,
    totalGames: 764,
    preferredGames: ['xiangqi', 'dark-chess', 'shogi', 'gomoku'],
    palette: ['#3A4A48', '#151E1D', '#2A3735', '#191817'],
    skin: '#EAC7A4',
  },
  {
    id: 'vp-se-02',
    nickname: 'SköldMästare',
    countryCode: 'SE',
    flag: '🇸🇪',
    elo: 2775,
    badges: [
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
      { badgeId: 'badge-flawless', name: '無懈可擊', tier: 'gold' },
    ],
    bio: 'Värdigt spel och knivskarp slutspelsberäkning.',
    winRate: 80,
    totalGames: 845,
    preferredGames: ['chess', 'checkers', 'othello', 'dark-chess'],
    palette: ['#2F445C', '#111B26', '#213245', '#685230'],
    skin: '#F3D8C0',
  },
  {
    id: 'vp-jp-23',
    nickname: '朱雀の極',
    countryCode: 'JP',
    flag: '🇯🇵',
    elo: 2885,
    badges: [
      { badgeId: 'badge-endgame-master', name: '破局大師', tier: 'gold' },
      { badgeId: 'badge-ever-victorious', name: '常勝將軍', tier: 'gold' },
      { badgeId: 'badge-all-rounder', name: '全能棋手', tier: 'gold' },
    ],
    bio: '一局入魂、棋道精進。',
    winRate: 82,
    totalGames: 964,
    preferredGames: ['shogi', 'go', 'xiangqi', 'gomoku'],
    palette: ['#4D2D34', '#1E0F13', '#3A2026', '#181617'],
    skin: '#EED0B5',
  },
];

export interface BotPersistentRatingState {
  elo: number;
  totalGames: number;
  wins: number;
  gameElos?: Partial<Record<GameType, number>>;
  gameTotalGames?: Partial<Record<GameType, number>>;
}

const BOT_ELO_OVERRIDES_KEY = 'yijing_bot_elo_overrides_v1';
const memoryBotOverrides = new Map<string, BotPersistentRatingState>();

function loadBotRatingOverrides(): Record<string, BotPersistentRatingState> {
  const result: Record<string, BotPersistentRatingState> = {};
  memoryBotOverrides.forEach((val, key) => {
    result[key] = val;
  });
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(BOT_ELO_OVERRIDES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
            if (v && typeof v === 'object') {
              const rec = v as Partial<BotPersistentRatingState>;
              if (typeof rec.elo === 'number' && Number.isFinite(rec.elo)) {
                const entry: BotPersistentRatingState = {
                  elo: Math.max(MIN_ELO_FLOOR, Math.round(rec.elo)),
                  totalGames: typeof rec.totalGames === 'number' && rec.totalGames >= 0 ? Math.round(rec.totalGames) : 0,
                  wins: typeof rec.wins === 'number' && rec.wins >= 0 ? Math.round(rec.wins) : 0,
                  gameElos: rec.gameElos && typeof rec.gameElos === 'object' ? { ...rec.gameElos } : undefined,
                  gameTotalGames:
                    rec.gameTotalGames && typeof rec.gameTotalGames === 'object'
                      ? { ...rec.gameTotalGames }
                      : undefined,
                };
                result[k] = entry;
                memoryBotOverrides.set(k, entry);
              }
            }
          }
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return result;
}

function saveBotRatingOverrides(overrides: Record<string, BotPersistentRatingState>): void {
  Object.entries(overrides).forEach(([k, v]) => {
    memoryBotOverrides.set(k, v);
  });
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(BOT_ELO_OVERRIDES_KEY, JSON.stringify(overrides));
    }
  } catch {
    // ignore storage quota errors
  }
}

const INITIAL_BOT_OVERRIDES = loadBotRatingOverrides();

const ALL_BOT_SEEDS: RawBotSeed[] = [...RAW_BOT_SEEDS, ...EXTRA_BOT_SEEDS, ...WORLD_BOT_SEEDS];

export const BOT_POOL: BotPoolProfile[] = ALL_BOT_SEEDS.map((seed, idx) => {
  const saved = INITIAL_BOT_OVERRIDES[seed.id];
  const effectiveElo = saved ? Math.max(MIN_ELO_FLOOR, saved.elo) : seed.elo;
  const effectiveTotalGames = saved ? Math.max(seed.totalGames, saved.totalGames) : seed.totalGames;
  const effectiveWinRate =
    saved && effectiveTotalGames > 0
      ? Math.max(1, Math.min(99, Math.round((saved.wins / effectiveTotalGames) * 100)))
      : seed.winRate;
  const rank = resolveRankByElo(effectiveElo);
  return {
    id: seed.id,
    nickname: seed.nickname,
    countryCode: seed.countryCode,
    flag: seed.flag,
    elo: effectiveElo,
    rankTitle: rank.title,
    badges: seed.badges,
    avatarUrl: resolveBotAvatar(seed.id, idx),
    bio: seed.bio,
    winRate: effectiveWinRate,
    totalGames: effectiveTotalGames,
    preferredGames: seed.preferredGames,
  };
});

/**
 * Returns a bot's per-game ranked match count (consistent between matchmaking settlement and profile display).
 */
export function getBotGameTotalGames(bot: BotPoolProfile, gameType: GameType): number {
  const persisted = memoryBotOverrides.get(bot.id) ?? loadBotRatingOverrides()[bot.id];
  const savedCount = persisted?.gameTotalGames?.[gameType];
  if (typeof savedCount === 'number' && Number.isFinite(savedCount) && savedCount >= 0) {
    return Math.round(savedCount);
  }
  const isPref = bot.preferredGames.includes(gameType);
  return Math.max(6, Math.round(bot.totalGames / (isPref ? 2.5 : 8)));
}

/**
 * Applies the settled opponent Elo change after a ranked match settles (including 10-game novice caps)
 * and persists both the per-game Elo and per-game match count across sessions.
 */
export function applyBotMatchEloDelta(
  botId: string,
  gameType: GameType,
  opponentEloDelta: number,
  opponentResult: 'win' | 'loss' | 'draw',
  preMatchElo?: number
): {
  preMatchElo: number;
  postMatchElo: number;
  appliedDelta: number;
  rankTitle: string;
} | null {
  const bot = BOT_POOL.find((b) => b.id === botId);
  if (!bot) return null;

  const overrides = loadBotRatingOverrides();
  const existing = overrides[bot.id];
  const baseline = Math.max(
    MIN_ELO_FLOOR,
    Math.round(
      typeof preMatchElo === 'number' && Number.isFinite(preMatchElo)
        ? preMatchElo
        : existing?.gameElos?.[gameType] ?? bot.elo
    )
  );
  const nextElo = Math.max(MIN_ELO_FLOOR, Math.round(baseline + opponentEloDelta));
  const appliedDelta = nextElo - baseline;
  const nextRank = resolveRankByElo(nextElo).title;

  const prevGames = existing ? Math.max(bot.totalGames, existing.totalGames) : bot.totalGames;
  const prevWins = existing
    ? existing.wins
    : Math.round((bot.totalGames * bot.winRate) / 100);
  const nextGames = prevGames + 1;
  const nextWins = prevWins + (opponentResult === 'win' ? 1 : 0);
  const nextWinRate =
    nextGames > 0 ? Math.max(1, Math.min(99, Math.round((nextWins / nextGames) * 100))) : bot.winRate;
  const prevGameTotal = getBotGameTotalGames(bot, gameType);

  bot.elo = nextElo;
  bot.rankTitle = nextRank;
  bot.totalGames = nextGames;
  bot.winRate = nextWinRate;

  overrides[bot.id] = {
    elo: nextElo,
    totalGames: nextGames,
    wins: nextWins,
    gameElos: {
      ...(existing?.gameElos ?? {}),
      [gameType]: nextElo,
    },
    gameTotalGames: {
      ...(existing?.gameTotalGames ?? {}),
      [gameType]: prevGameTotal + 1,
    },
  };
  saveBotRatingOverrides(overrides);

  return {
    preMatchElo: baseline,
    postMatchElo: nextElo,
    appliedDelta,
    rankTitle: nextRank,
  };
}

/**
 * Returns a shared bot's effective Elo for a given gameType (persisted per-game Elo if played,
 * otherwise its roster Elo), so the same bot can participate across all 8 game types with
 * consistent identity while keeping per-game ratings distinct.
 */
export function getBotGameElo(bot: BotPoolProfile, gameType: GameType): number {
  const persisted = memoryBotOverrides.get(bot.id) ?? loadBotRatingOverrides()[bot.id];
  const savedGameElo = persisted?.gameElos?.[gameType];
  if (typeof savedGameElo === 'number' && Number.isFinite(savedGameElo)) {
    return Math.max(MIN_ELO_FLOOR, Math.round(savedGameElo));
  }
  return Math.max(MIN_ELO_FLOOR, Math.round(bot.elo));
}

export interface UnifiedMatchmakingOptions {
  playerElo: number;
  gameType: GameType;
  excludeIds?: readonly string[];
  streaks?: MatchmakingStreakInfo;
  /**
   * Waiting real-human candidates in this game's Elo bracket.
   * Placed into the EXACT SAME candidate pool as bots with ZERO privilege or priority boost:
   * all candidates (humans and bots alike) are matched purely by Elo tier and availability.
   */
  humanCandidates?: readonly BotPoolProfile[];
  /**
   * All identities currently occupied in active matches across ALL 8 game types
   * (plus the local player's own id, nickname, and avatarUrl).
   * Enforces the hard rule: one person (id / nickname / avatarUrl) can NEVER be in two matches simultaneously.
   */
  occupied?: OccupiedIdentitySet;
}

/**
 * Selects an opponent from a SINGLE UNIFIED equal-priority pool containing BOTH waiting human
 * players and cross-game shared bots:
 * 1. Strict 1-match-at-a-time occupancy exclusion on id, normalized nickname, AND avatarUrl
 *    across all 8 game types (also ensures opponent never shares the player's own name or avatar).
 * 2. Strict Elo bounds driven by recent form (±200 neutral, up to -500/+500 on streaks).
 * 3. Strict anti-repeat cooldown against `excludeIds` (recent opponents).
 * 4. ZERO human-vs-human privilege: humans and bots share identical Elo scoring and uniform
 *    random selection from the close-Elo peer window so two real players are never force-paired.
 */
export function selectUnifiedMatchmakingOpponent(
  options: UnifiedMatchmakingOptions
): BotPoolProfile {
  const {
    playerElo,
    gameType,
    excludeIds = [],
    streaks,
    humanCandidates = [],
  } = options;
  const occupied = options.occupied ?? getOccupiedIdentitySnapshot();

  const { minElo, maxElo, formDirection, recommendedTargetOffset } = computeMatchmakingEloBounds(
    playerElo,
    streaks
  );
  const recentOrder = excludeIds.slice(0, RECENT_OPPONENTS_LIMIT);
  const blocked = new Set(recentOrder);

  type UnifiedEntry = {
    profile: BotPoolProfile;
    effectiveElo: number;
    isHuman: boolean;
  };

  // Build one unified, identity-deduplicated candidate pool (bots + humans on 100% equal terms)
  const seenInPool = createEmptyOccupiedSet();
  const availableEntries: UnifiedEntry[] = [];

  for (const human of humanCandidates) {
    if (isIdentityInOccupiedSet(occupied, human)) continue;
    if (isIdentityInOccupiedSet(seenInPool, human)) continue;
    addIdentityToOccupiedSet(seenInPool, human);
    availableEntries.push({
      profile: human,
      effectiveElo: Math.max(MIN_ELO_FLOOR, Math.round(human.elo)),
      isHuman: true,
    });
  }

  for (const bot of BOT_POOL) {
    if (isIdentityInOccupiedSet(occupied, bot)) continue;
    if (isIdentityInOccupiedSet(seenInPool, bot)) continue;
    addIdentityToOccupiedSet(seenInPool, bot);
    availableEntries.push({
      profile: bot,
      effectiveElo: getBotGameElo(bot, gameType),
      isHuman: false,
    });
  }

  // Defensive safety net if an extreme caller marked every single bot occupied
  const safetyEntries: UnifiedEntry[] =
    availableEntries.length > 0
      ? availableEntries
      : BOT_POOL.map((bot) => ({
          profile: bot,
          effectiveElo: getBotGameElo(bot, gameType),
          isHuman: false,
        }));

  const notRecentlyPlayed = safetyEntries.filter((entry) => !blocked.has(entry.profile.id));
  const basePool = notRecentlyPlayed.length > 0 ? notRecentlyPlayed : safetyEntries;

  // Strictly filter unseen available peers inside [minElo, maxElo]
  const inRangePool = basePool.filter(
    (entry) => entry.effectiveElo >= minElo && entry.effectiveElo <= maxElo
  );

  // Target Elo inside [minElo, maxElo] driven purely by rank & recent form
  const targetSpread = Math.floor(Math.random() * 111) - 55;
  const targetElo = Math.max(
    minElo,
    Math.min(maxElo, Math.round(playerElo + recommendedTargetOffset + targetSpread))
  );

  if (inRangePool.length > 0) {
    const directionalPool =
      formDirection === 'down'
        ? inRangePool.filter((e) => e.effectiveElo <= playerElo)
        : formDirection === 'up'
        ? inRangePool.filter((e) => e.effectiveElo >= playerElo)
        : inRangePool;
    const activePool = directionalPool.length > 0 ? directionalPool : inRangePool;

    // Equal-standing Elo scoring: humans and bots are scored identically (NO human priority,
    // NO human bonus, NO avatar bonus) so everyone in the same rank tier competes fairly.
    const scored = activePool.map((entry) => {
      const eloDiff = Math.abs(entry.effectiveElo - targetElo);
      const varietyJitter = Math.random() * 55;
      return { entry, score: eloDiff + varietyJitter };
    });
    scored.sort((a, b) => a.score - b.score);

    const windowSize = Math.min(18, scored.length);
    const topCandidates = scored.slice(0, windowSize);
    const chosen = topCandidates[Math.floor(Math.random() * topCandidates.length)].entry;

    if (chosen.isHuman) {
      const resolvedRank = resolveRankByElo(chosen.effectiveElo);
      return {
        ...chosen.profile,
        elo: chosen.effectiveElo,
        rankTitle: chosen.profile.rankTitle || resolvedRank.title,
      };
    }

    const hasPersisted = memoryBotOverrides.has(chosen.profile.id);
    const jitter = hasPersisted ? 0 : Math.floor(Math.random() * 37) - 18;
    const effectiveElo = Math.max(
      minElo,
      Math.min(maxElo, Math.max(MIN_ELO_FLOOR, chosen.effectiveElo + jitter))
    );
    const resolvedRank = resolveRankByElo(effectiveElo);

    return {
      ...chosen.profile,
      elo: effectiveElo,
      rankTitle: resolvedRank.title,
    };
  }

  // Fallback if every peer in the exact [minElo, maxElo] slice was played recently:
  // pick an unoccupied, unseen peer closest to targetElo (humans & bots still on equal footing).
  const fallbackScored = basePool.map((entry) => {
    const eloDiff = Math.abs(entry.effectiveElo - targetElo);
    const recencyIndex = recentOrder.indexOf(entry.profile.id);
    const recencyPenalty = recencyIndex >= 0 ? (RECENT_OPPONENTS_LIMIT - recencyIndex) * 40 : 0;
    return { entry, score: eloDiff + recencyPenalty + Math.random() * 55 };
  });
  fallbackScored.sort((a, b) => a.score - b.score);
  const topFallback = fallbackScored.slice(0, Math.min(14, fallbackScored.length));
  const chosen = topFallback[Math.floor(Math.random() * topFallback.length)].entry;

  if (chosen.isHuman) {
    const resolvedRank = resolveRankByElo(chosen.effectiveElo);
    return {
      ...chosen.profile,
      elo: chosen.effectiveElo,
      rankTitle: chosen.profile.rankTitle || resolvedRank.title,
    };
  }

  const effectiveElo = Math.max(
    minElo,
    Math.min(maxElo, Math.max(MIN_ELO_FLOOR, targetElo))
  );
  const resolvedRank = resolveRankByElo(effectiveElo);

  return {
    ...chosen.profile,
    elo: effectiveElo,
    rankTitle: resolvedRank.title,
  };
}

/**
 * Convenience wrapper selecting from the unified Elo pool (respecting active match occupancy).
 */
export function selectClosestBotOpponent(
  playerElo: number,
  gameType: GameType,
  excludeIds: string[] = [],
  streaks?: MatchmakingStreakInfo,
  occupied?: OccupiedIdentitySet
): BotPoolProfile {
  return selectUnifiedMatchmakingOpponent({
    playerElo,
    gameType,
    excludeIds,
    streaks,
    occupied,
  });
}

export function findBotProfileByIdOrName(
  uid?: string,
  name?: string
): BotPoolProfile | null {
  if (uid) {
    const byId = BOT_POOL.find((b) => b.id === uid);
    if (byId) return byId;
  }
  if (name) {
    const normalized = name.trim().toLowerCase();
    const byName = BOT_POOL.find((b) => b.nickname.trim().toLowerCase() === normalized);
    if (byName) return byName;
  }
  return null;
}

export function isBotProfileUid(uid?: string | null): boolean {
  if (!uid) return false;
  return BOT_POOL.some((b) => b.id === uid);
}

/**
 * Converts a BotPoolProfile into a seamless PublicPlayerProfile for profile inspection
 * from Match History or Post-Match screens without ever revealing virtual status.
 */
export function botToPublicPlayerProfile(bot: BotPoolProfile): PublicPlayerProfile {
  const goldBadges = bot.badges.filter((b) => b.tier === 'gold').length;
  const silverBadges = bot.badges.filter((b) => b.tier === 'silver').length;
  const bronzeBadges = bot.badges.filter((b) => b.tier === 'bronze').length;
  const persisted = memoryBotOverrides.get(bot.id) ?? loadBotRatingOverrides()[bot.id];

  const gameRanks: Partial<Record<GameType, PublicGameRankSummary>> = {};
  GAME_ORDER.forEach((gType, idx) => {
    const isPref = bot.preferredGames.includes(gType);
    const offset = isPref ? 0 : -((idx % 3) * 45 + 30);
    const overrideGameElo = persisted?.gameElos?.[gType];
    const gElo =
      typeof overrideGameElo === 'number' && Number.isFinite(overrideGameElo)
        ? Math.max(MIN_ELO_FLOOR, Math.round(overrideGameElo))
        : Math.max(MIN_ELO_FLOOR, bot.elo + offset);
    gameRanks[gType] = {
      elo: gElo,
      rankTitle: resolveRankByElo(gElo).title,
      totalGames: getBotGameTotalGames(bot, gType),
      winRate: Math.max(42, Math.min(84, bot.winRate + (isPref ? 2 : -3))),
    };
  });

  const nowIso = new Date(Date.now() - 12_000).toISOString();

  return {
    uid: bot.id,
    name: bot.nickname,
    nameLower: bot.nickname.toLowerCase(),
    avatarUrl: bot.avatarUrl,
    rankTitle: bot.rankTitle,
    elo: bot.elo,
    bio: bot.bio,
    nationality: bot.countryCode,
    totalGames: bot.totalGames,
    wins: Math.round((bot.totalGames * bot.winRate) / 100),
    winRate: bot.winRate,
    unlockedBadges: bot.badges.length,
    goldBadges,
    silverBadges,
    bronzeBadges,
    gameRanks,
    allowFriendRequests: true,
    allowMessagesFrom: 'friends',
    showOnlineStatus: true,
    lastActiveAt: nowIso,
    updatedAt: nowIso,
  };
}

// === Local persistence for bot friend-request guard ("好友邀請已送出" -> "已申請") ===
const BOT_FRIEND_REQUESTS_KEY = 'yijing_bot_friend_requests_v1';

export function getSentBotFriendRequests(): string[] {
  try {
    const raw = localStorage.getItem(BOT_FRIEND_REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function hasSentBotFriendRequest(botId: string): boolean {
  return getSentBotFriendRequests().includes(botId);
}

export function markBotFriendRequestSent(botId: string): void {
  try {
    const current = new Set(getSentBotFriendRequests());
    current.add(botId);
    localStorage.setItem(BOT_FRIEND_REQUESTS_KEY, JSON.stringify([...current]));
  } catch {
    // ignore storage quota errors
  }
}

export function clearBotFriendRequest(botId: string): void {
  try {
    const next = getSentBotFriendRequests().filter((id) => id !== botId);
    localStorage.setItem(BOT_FRIEND_REQUESTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
