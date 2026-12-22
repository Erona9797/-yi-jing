import type {
  ActivityItem,
  GameProfileStats,
  GameType,
  MatchRecord,
  NotificationItem,
  RankBadge,
  RankTier,
  UserProfile,
  UserSettings,
} from '../types';
import { UNIFIED_RANK_LADDER, resolveRankByElo } from '../utils/eloRanking';
import { createInitialBadges } from '../utils/badgeSystem';
import { GENERATED_BOT_AVATARS } from '../utils/botAvatars';
import gameXiangqiImg from '../assets/images/game_xiangqi_board_1796991653838.jpg';
import gameDarkChessImg from '../assets/images/game_dark_chess_board_1796991654851.jpg';
import gameGoImg from '../assets/images/game_go_board_1796991654630.jpg';
import gameChessImg from '../assets/images/game_chess_board_1796991655682.jpg';
import gameShogiImg from '../assets/images/game_shogi_board_1796806723089.jpg';
import gameCheckersImg from '../assets/images/game_checkers_board_1796806722219.jpg';
import gameOthelloImg from '../assets/images/game_othello_board_1796806723139.jpg';
import gameGomokuImg from '../assets/images/game_gomoku_board_1796806724663.jpg';
import avatarZhimingImg from '../assets/images/avatar_zhiming_1796991653888.jpg';
import avatarLinImg from '../assets/images/avatar_lin_master_1796991656508.jpg';

export const IMAGES = {
  game_xiangqi: gameXiangqiImg,
  game_dark_chess: gameDarkChessImg,
  game_go: gameGoImg,
  game_chess: gameChessImg,
  game_shogi: gameShogiImg,
  game_checkers: gameCheckersImg,
  game_othello: gameOthelloImg,
  game_gomoku: gameGomokuImg,
  avatar_zhiming: avatarZhimingImg,
  avatar_lin: avatarLinImg,
  avatar_wang: GENERATED_BOT_AVATARS.animeHero,
  avatar_zhang: GENERATED_BOT_AVATARS.scenicLake,
  avatar_david: GENERATED_BOT_AVATARS.starPortrait,
  avatar_shiba: GENERATED_BOT_AVATARS.cartoonShiba,
  avatar_pagoda: GENERATED_BOT_AVATARS.archPagoda,
  avatar_sakura: GENERATED_BOT_AVATARS.flowerSakura,
};

export const GAME_ORDER: GameType[] = [
  'xiangqi',
  'dark-chess',
  'go',
  'chess',
  'shogi',
  'checkers',
  'othello',
  'gomoku',
];

export const GAME_META: Record<
  GameType,
  {
    name: string;
    shortName: string;
    subtitle: string;
    eraTag: string;
    imageUrl: string;
    matchRoute:
      | 'match-xiangqi'
      | 'match-dark-chess'
      | 'match-go'
      | 'match-chess'
      | 'match-shogi'
      | 'match-checkers'
      | 'match-othello'
      | 'match-gomoku';
    rulesSummary: string;
  }
> = {
  xiangqi: {
    name: '中國象棋',
    shortName: '象棋',
    subtitle: '九路楚河 · 經典對弈',
    eraTag: '楚漢爭雄 · 帥府印璽',
    imageUrl: IMAGES.game_xiangqi,
    matchRoute: 'match-xiangqi',
    rulesSummary: '九路十線楚河漢界，車馬炮兵協同攻殺，將死對方帥將即定乾坤。',
  },
  'dark-chess': {
    name: '暗棋',
    shortName: '暗棋',
    subtitle: '四乘八格 · 暗子博弈',
    eraTag: '宮廷暗局 · 奇襲謀略',
    imageUrl: IMAGES.game_dark_chess,
    matchRoute: 'match-dark-chess',
    rulesSummary: '首翻定陣營，兵卒可弒將帥、炮可隔山轟擊，運籌虛實全殲敵軍。',
  },
  go: {
    name: '圍棋',
    shortName: '圍棋',
    subtitle: '十三路盤 · 圍地數子',
    eraTag: '手談雅集 · 黑白乾坤',
    imageUrl: IMAGES.game_go,
    matchRoute: 'match-go',
    rulesSummary: '十三路榧木棋盤，黑先白後貼 6.5 目，兼顧厚勢圍空與打劫對殺。',
  },
  chess: {
    name: '西洋棋',
    shortName: '西洋棋',
    subtitle: '八乘八格 · 立體棋組',
    eraTag: '王室宮廷 · 權杖榮耀',
    imageUrl: IMAGES.game_chess,
    matchRoute: 'match-chess',
    rulesSummary: '八乘八黑白格，支援王車易位與底線皇后升變，將殺敵王加冕稱霸。',
  },
  shogi: {
    name: '日本將棋',
    shortName: '將棋',
    subtitle: '九乘九格 · 成駒打入',
    eraTag: '江戶御城 · 玉將龍馬',
    imageUrl: IMAGES.game_shogi,
    matchRoute: 'match-shogi',
    rulesSummary: '九乘九榧木棋盤，吃子可收入駒台再打入戰場，入敵陣升變成駒將殺敵王。',
  },
  checkers: {
    name: '國際跳棋',
    shortName: '跳棋',
    subtitle: '八乘八格 · 連跳加冕',
    eraTag: '歐陸沙龍 · 王冠連躍',
    imageUrl: IMAGES.game_checkers,
    matchRoute: 'match-checkers',
    rulesSummary: '斜線行進有吃必跳，連續飛躍清掃敵陣，直抵底線加冕成王縱橫全盤。',
  },
  othello: {
    name: '黑白棋',
    shortName: '黑白棋',
    subtitle: '八乘八格 · 夾擊翻轉',
    eraTag: '翡翠絨桌 · 逆轉乾坤',
    imageUrl: IMAGES.game_othello,
    matchRoute: 'match-othello',
    rulesSummary: '以首尾夾擊翻轉敵色棋子，搶佔四角穩固邊線，終局子數多者獲勝。',
  },
  gomoku: {
    name: '五子棋',
    shortName: '五子棋',
    subtitle: '十五路盤 · 五子連珠',
    eraTag: '清風茶寮 · 連珠妙手',
    imageUrl: IMAGES.game_gomoku,
    matchRoute: 'match-gomoku',
    rulesSummary: '十五路榧木棋盤，黑白交替落子於交叉點，率先連成五子一線即奪勝。',
  },
};

export const GAME_RANK_LADDERS: Record<GameType, RankTier[]> = {
  xiangqi: UNIFIED_RANK_LADDER,
  'dark-chess': UNIFIED_RANK_LADDER,
  go: UNIFIED_RANK_LADDER,
  chess: UNIFIED_RANK_LADDER,
  shogi: UNIFIED_RANK_LADDER,
  checkers: UNIFIED_RANK_LADDER,
  othello: UNIFIED_RANK_LADDER,
  gomoku: UNIFIED_RANK_LADDER,
};

export function resolveRankForGame(_gameType: GameType, elo: number): RankTier {
  return resolveRankByElo(elo);
}

export const NOVICE_STARTING_ELO = 600;
const NOVICE_RANK_TITLE = resolveRankByElo(NOVICE_STARTING_ELO).title;

function createNoviceGameStats(gameType: GameType): GameProfileStats {
  const meta = GAME_META[gameType];
  return {
    gameType,
    name: meta.name,
    shortName: meta.shortName,
    subtitle: meta.subtitle,
    imageUrl: meta.imageUrl,
    rankTitle: NOVICE_RANK_TITLE,
    elo: NOVICE_STARTING_ELO,
    peakElo: NOVICE_STARTING_ELO,
    totalGames: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    winRate: 0,
    weeklyEloDelta: 0,
    weeklyGamesDelta: 0,
    currentStreak: 0,
    bestStreak: 0,
  };
}

export const INITIAL_GAME_STATS: Record<GameType, GameProfileStats> = {
  xiangqi: createNoviceGameStats('xiangqi'),
  'dark-chess': createNoviceGameStats('dark-chess'),
  go: createNoviceGameStats('go'),
  chess: createNoviceGameStats('chess'),
  shogi: createNoviceGameStats('shogi'),
  checkers: createNoviceGameStats('checkers'),
  othello: createNoviceGameStats('othello'),
  gomoku: createNoviceGameStats('gomoku'),
};

export const INITIAL_PROFILE: UserProfile = {
  name: '新進棋手',
  rankTitle: NOVICE_RANK_TITLE,
  elo: NOVICE_STARTING_ELO,
  winRate: 0,
  totalGames: 0,
  wins: 0,
  weeklyEloDelta: 0,
  weeklyGamesDelta: 0,
  monthlyWinRateDelta: 0,
  preferredGame: '',
  supportedGames: '象棋、暗棋、圍棋、西洋棋、將棋、跳棋、黑白棋、五子棋',
  registeredDate: new Date().toISOString().slice(0, 10),
  avatarUrl: IMAGES.avatar_zhiming,
};

export const INITIAL_SETTINGS: UserSettings = {
  language: 'zh-TW',
  soundEnabled: true,
  soundStyle: 'wood',
  boardTheme: 'rosewood',
  alertSound: true,
  autoDrawOffer: false,
  volume: 120,
  autoSaveNotation: true,
  cloudSynced: true,
  allowFriendRequests: true,
  allowMessagesFrom: 'friends',
  chatSoundEnabled: true,
  showOnlineStatus: true,
  showReadReceipts: true,
  timeControl: '15+5',
};

export const INITIAL_BADGES: RankBadge[] = createInitialBadges(INITIAL_GAME_STATS);

export const INITIAL_MATCH_RECORDS: MatchRecord[] = [];

export const INITIAL_ACTIVITIES: ActivityItem[] = [];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];
