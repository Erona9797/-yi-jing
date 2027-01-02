export type GameType =
  | 'xiangqi'
  | 'dark-chess'
  | 'go'
  | 'chess'
  | 'shogi'
  | 'checkers'
  | 'othello'
  | 'gomoku';

export type ActiveRoute =
  | 'lobby'
  | 'academy'
  | 'social'
  | 'profile'
  | 'settings'
  | 'admin'
  | 'game-review'
  | 'game-replay'
  | 'player-profile'
  | 'profile-tags'
  | 'game-hub'
  | 'game-profile'
  | 'cultivation'
  | 'spectate'
  | 'poll'
  | 'match-xiangqi'
  | 'match-dark-chess'
  | 'match-go'
  | 'match-chess'
  | 'match-shogi'
  | 'match-checkers'
  | 'match-othello'
  | 'match-gomoku';

export type SoundStyle = 'wood' | 'jade' | 'bamboo' | 'bronze' | 'guzheng' | 'arcade' | 'mute';
export type BoardTheme = 'rosewood' | 'kaya' | 'walnut';
export type AppLanguage =
  | 'zh-TW'
  | 'zh-CN'
  | 'en'
  | 'es'
  | 'ru'
  | 'de'
  | 'fr'
  | 'ja'
  | 'ko'
  | 'vi';

export interface SiteConfig {
  siteName: string;
  siteSubtitle: string;
  sidebarTagline: string;
  logoUrl?: string;
  announcementEnabled: boolean;
  announcementText: string;
  seasonRules: string[];
  enabledGames: GameType[];
  defaultBoardTheme: BoardTheme;
  updatedAt?: string;
}

export interface RankTier {
  title: string;
  groupName: string;
  level: 1 | 2 | 3;
  levelLabel: '一段' | '二段' | '三段';
  minElo: number;
  crest: string;
}

export interface GameProfileStats {
  gameType: GameType;
  name: string;
  shortName: string;
  subtitle: string;
  imageUrl: string;
  rankTitle: string;
  elo: number;
  peakElo: number;
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  weeklyEloDelta: number;
  weeklyGamesDelta: number;
  currentStreak: number;
  bestStreak: number;
  /** True once this game's Elo has dropped strictly below 100; remains true until Elo reaches 600. */
  cultivationUnlocked?: boolean;
}

export type GenderOption = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export interface RegistrationProfileInput {
  name: string;
  birthday: string;
  gender: GenderOption;
  nationality: string;
  bio: string;
}

export interface UserProfile {
  name: string;
  rankTitle: string;
  elo: number;
  winRate: number;
  totalGames: number;
  wins: number;
  weeklyEloDelta: number;
  weeklyGamesDelta: number;
  monthlyWinRateDelta: number;
  preferredGame: string;
  supportedGames: string;
  registeredDate: string;
  avatarUrl: string;
  birthday?: string;
  gender?: GenderOption;
  nationality?: string;
  bio?: string;
  tags?: string[];
}

export type MessagePrivacy = 'everyone' | 'friends' | 'none';
export type TimeControlId = '5+0' | '10+0' | '15+5' | '20+10';

export interface UserSettings {
  language: AppLanguage;
  soundEnabled: boolean;
  soundStyle: SoundStyle;
  boardTheme: BoardTheme;
  alertSound: boolean;
  autoDrawOffer: boolean;
  volume: number;
  autoSaveNotation: boolean;
  cloudSynced: boolean;
  customLogoUrl?: string;
  allowFriendRequests: boolean;
  allowMessagesFrom: MessagePrivacy;
  chatSoundEnabled: boolean;
  showOnlineStatus: boolean;
  showReadReceipts: boolean;
  timeControl?: TimeControlId;
}

export type BadgeTier = 'locked' | 'bronze' | 'silver' | 'gold';
export type MedalVisualTier = BadgeTier | 'lost';
export type BadgeCategory = 'combat' | 'milestone' | 'habit';

export interface RankBadge {
  id: string;
  gameType: GameType | 'all';
  category: BadgeCategory;
  icon: string;
  title: string;
  description: string;
  bronzeReq: string;
  silverReq: string;
  goldReq: string;
  bronzeTarget: number;
  silverTarget: number;
  goldTarget: number;
  progressValue: number;
  progressUnit: string;
  tier: BadgeTier;
  unlocked: boolean;
  unlockedDate?: string;
  /** True once the player has ever unlocked this badge; remains true even if later lost via regression. */
  everUnlocked?: boolean;
  /** Highest tier ever achieved for this badge, used to distinguish lost/demoted badges from never-unlocked ones. */
  highestTier?: BadgeTier;
  /** True when current tier is lower than highestTier (either regressed or completely lost). */
  demoted?: boolean;
  /** Date (YYYY-MM-DD) when the badge was last regressed or lost. */
  lostDate?: string;
  progressText: string;
}

export interface ReviewMove {
  ply: number;
  notation: string;
  actor: 'player' | 'opponent';
  note?: string;
  boardSnapshot?: string;
}

export interface NoviceProtectionInfo {
  /** 1-based match index within this chess type when the player is in their first 10 ranked games. */
  playerGameNumber?: number;
  /** True when the player is within their first 10 ranked games of this chess type. */
  isPlayerNovice: boolean;
  /** True when the opponent is within their first 10 ranked games of this chess type. */
  isOpponentNovice: boolean;
  /** True when the player's own loss was softened to -10. */
  noviceSelfProtected: boolean;
  /** True when the player's gain or loss was capped at ±10 due to facing a novice. */
  noviceOpponentCapped: boolean;
}

export interface MatchRecord {
  id: string;
  gameType: GameType;
  title: string;
  matchTitle: string;
  opponentUid?: string;
  opponentName: string;
  opponentRank: string;
  opponentAvatar: string;
  date: string;
  duration: string;
  result: 'win' | 'loss' | 'draw';
  eloDelta: number;
  totalMoves: number;
  playerSideLabel: string;
  bookmarked: boolean;
  moves: ReviewMove[];
  createdAt?: string;
  /** Client-only snapshot of the player's Elo right after this match settled (not written to Firestore). */
  postMatchElo?: number;
  /** Client-only opponent Elo delta settled under the same ELO & 10-game novice protection rules (0 in practice). */
  opponentEloDelta?: number;
  /** Client-only snapshot of opponent's Elo before this match settled. */
  opponentPreMatchElo?: number;
  /** Client-only snapshot of opponent's Elo right after this match settled. */
  opponentPostMatchElo?: number;
  /** Client-only metadata indicating whether 10-game per-chess-type novice protection was active. */
  noviceProtection?: NoviceProtectionInfo;
}

export interface ActivityItem {
  id: string;
  gameType?: GameType;
  text: string;
  timeAgo: string;
  createdAt?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
}

export interface PublicGameRankSummary {
  elo: number;
  rankTitle: string;
  totalGames: number;
  winRate: number;
}

export interface PublicPlayerProfile {
  uid: string;
  name: string;
  nameLower: string;
  avatarUrl: string;
  rankTitle: string;
  elo: number;
  winRate: number;
  totalGames: number;
  wins: number;
  unlockedBadges: number;
  goldBadges: number;
  silverBadges: number;
  bronzeBadges: number;
  preferredGame?: string;
  nationality?: string;
  bio?: string;
  tags?: string[];
  gameRanks?: Partial<Record<GameType, PublicGameRankSummary>>;
  allowFriendRequests: boolean;
  allowMessagesFrom: MessagePrivacy;
  showOnlineStatus: boolean;
  lastActiveAt?: string;
  updatedAt: string;
}

export type FriendRequestSource = 'search' | 'history' | 'profile';
export type FriendRequestStatus = 'pending' | 'accepted' | 'declined';

export interface FriendRequestItem {
  id: string;
  fromUid: string;
  toUid: string;
  fromName: string;
  fromAvatar: string;
  fromRank: string;
  toName: string;
  toAvatar: string;
  toRank: string;
  source: FriendRequestSource;
  status: FriendRequestStatus;
  participants: [string, string];
  createdAt: string;
  updatedAt: string;
}

export interface ProfileSnippet {
  name: string;
  avatarUrl: string;
  rankTitle: string;
}

export interface FriendshipItem {
  id: string;
  participants: [string, string];
  profiles?: Record<string, ProfileSnippet>;
  createdAt: string;
  updatedAt: string;
}

export interface ChatThreadItem {
  id: string;
  participants: [string, string];
  profiles?: Record<string, ProfileSnippet>;
  lastMessage?: string;
  lastMessageAt?: string;
  lastSenderId?: string;
  lastReadAt?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessageItem {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  text: string;
  type: 'text' | 'invite';
  gameType?: GameType;
  createdAt: string;
}

export type FeedbackCategory = 'feature' | 'bug' | 'ui' | 'other';
export type FeedbackStatus = 'open' | 'in_progress' | 'resolved';

export interface FeedbackItem {
  id: string;
  uid: string;
  userName: string;
  userEmail?: string;
  category: FeedbackCategory;
  title?: string;
  content: string;
  status: FeedbackStatus;
  adminReply?: string;
  repliedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type PollStatus = 'active' | 'closed';

export interface SitePoll {
  id: string;
  title: string;
  description?: string;
  imageUrls?: string[];
  options: string[];
  allowMultiple: boolean;
  status: PollStatus;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
}

export interface PollVote {
  uid: string;
  pollId: string;
  voterName: string;
  optionIndices: number[];
  createdAt: string;
}

