import type {
  BadgeCategory,
  BadgeTier,
  GameProfileStats,
  GameType,
  MedalVisualTier,
  RankBadge,
} from '../types';
import { RANK_MAJOR_GROUPS, resolveRankByElo } from './eloRanking';

export const ALL_BADGE_GAME_TYPES: GameType[] = [
  'xiangqi',
  'dark-chess',
  'go',
  'chess',
  'shogi',
  'checkers',
  'othello',
  'gomoku',
];

export const BADGE_CATEGORY_LABELS: Record<BadgeCategory, string> = {
  combat: '實戰競技',
  milestone: '里程碑與專精',
  habit: '習慣與風格',
};

export const BADGE_TIER_ORDER: Record<BadgeTier, number> = {
  locked: 0,
  bronze: 1,
  silver: 2,
  gold: 3,
};

export type BadgeDecayKind =
  | 'lossStreak'
  | 'slowMatchStreak'
  | 'lowerTierLossStreak'
  | 'quickCollapseStreak'
  | 'earlyDefeatStreak'
  | 'flawlessCollapseStreak'
  | 'singleGameStreak'
  | 'highRankLoss'
  | 'darkChessDryStreak'
  | 'streakBreak'
  | 'blitzMatchStreak'
  | 'daytimeStreak'
  | 'soloMatchStreak'
  | 'permanent';

export interface BadgeDecayRule {
  kind: BadgeDecayKind;
  /** Number of consecutive opposite-condition matches (or missed days) required to demote one tier. */
  threshold: number;
}

/**
 * Strips any per-game suffix (`badge-fast-blade::go` -> `badge-fast-blade`)
 * so artwork, templates, decay rules, and i18n keys stay unified.
 */
export function getBaseBadgeId(badgeId: string): string {
  const sepIdx = badgeId.indexOf('::');
  return sepIdx === -1 ? badgeId : badgeId.slice(0, sepIdx);
}

/**
 * Produces the canonical ID for a badge instance.
 * - Cross-game badges (`badge-all-rounder`) keep their bare ID (`gameType: 'all'`).
 * - Single-game exclusive badges (`badge-dark-chess-god`) keep their bare ID (`gameType: 'dark-chess'`).
 * - Per-game badges use `${templateId}::${gameType}` so each of the 8 games tracks them independently.
 */
export function makeGameBadgeId(templateId: string, gameType: GameType | 'all'): string {
  const baseId = getBaseBadgeId(templateId);
  if (gameType === 'all' || baseId === 'badge-all-rounder') return 'badge-all-rounder';
  if (baseId === 'badge-dark-chess-god') return 'badge-dark-chess-god';
  return `${baseId}::${gameType}`;
}

export function isCrossGameBadge(badgeId: string): boolean {
  return getBaseBadgeId(badgeId) === 'badge-all-rounder';
}

export function getBadgeTemplate(badgeId: string): BadgeTemplate | undefined {
  const baseId = getBaseBadgeId(badgeId);
  return BADGE_CATALOG.find((c) => c.id === baseId);
}

/**
 * Condition-aligned decay / retention rules for every badge.
 * Each badge only regresses when the player repeatedly violates the exact skill/habit
 * that earned it — badges unrelated to winning never decay from losing matches.
 */
export function getBadgeDecayRule(badgeId: string): BadgeDecayRule {
  const baseId = getBaseBadgeId(badgeId);
  switch (baseId) {
    case 'badge-fast-blade':
      return { kind: 'slowMatchStreak', threshold: 3 };
    case 'badge-giant-slayer':
      return { kind: 'lowerTierLossStreak', threshold: 2 };
    case 'badge-unyielding':
      return { kind: 'quickCollapseStreak', threshold: 2 };
    case 'badge-comeback':
      return { kind: 'earlyDefeatStreak', threshold: 3 };
    case 'badge-win-streak':
      return { kind: 'lossStreak', threshold: 2 };
    case 'badge-flawless':
      return { kind: 'flawlessCollapseStreak', threshold: 3 };
    case 'badge-all-rounder':
      return { kind: 'singleGameStreak', threshold: 12 };
    case 'badge-ever-victorious':
      return { kind: 'lossStreak', threshold: 5 };
    case 'badge-endgame-master':
      return { kind: 'highRankLoss', threshold: 2 };
    case 'badge-dark-chess-god':
      return { kind: 'darkChessDryStreak', threshold: 10 };
    case 'badge-perseverance':
      return { kind: 'streakBreak', threshold: 1 };
    case 'badge-indomitable':
      return { kind: 'permanent', threshold: 0 };
    case 'badge-deep-thinker':
      return { kind: 'blitzMatchStreak', threshold: 5 };
    case 'badge-night-owl':
      return { kind: 'daytimeStreak', threshold: 10 };
    case 'badge-worthy-rival':
      return { kind: 'soloMatchStreak', threshold: 10 };
    default:
      return { kind: 'permanent', threshold: 0 };
  }
}

export function getHigherTier(a?: BadgeTier, b?: BadgeTier): BadgeTier {
  const ta = a ?? 'locked';
  const tb = b ?? 'locked';
  return BADGE_TIER_ORDER[ta] >= BADGE_TIER_ORDER[tb] ? ta : tb;
}

export function isBadgeLost(badge: RankBadge): boolean {
  return !badge.unlocked && Boolean(badge.everUnlocked);
}

export function isBadgeDemoted(badge: RankBadge): boolean {
  if (!badge.everUnlocked || !badge.highestTier) return false;
  return BADGE_TIER_ORDER[badge.tier] < BADGE_TIER_ORDER[badge.highestTier];
}

export function getBadgeVisualTier(badge: RankBadge): MedalVisualTier {
  return isBadgeLost(badge) ? 'lost' : badge.tier;
}

const STEP_DOWN_TIER: Record<BadgeTier, BadgeTier> = {
  gold: 'silver',
  silver: 'bronze',
  bronze: 'locked',
  locked: 'locked',
};

export interface BadgeTemplate {
  id: string;
  gameType: GameType | 'all';
  /** True only for cross-game aggregate medals (e.g. 全能棋手). All other medals are tracked per game. */
  crossGame?: boolean;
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
  progressUnit: string;
  initialProgress: number;
  initialUnlockedDate?: string;
}

export const BADGE_CATALOG: BadgeTemplate[] = [
  // === 實戰競技類 (6) ===
  {
    id: 'badge-fast-blade',
    gameType: 'all',
    category: 'combat',
    icon: 'bolt',
    title: '快刀手',
    description: '思考極快、速戰速決獲勝',
    bronzeReq: '單局平均每步思考低於 4 秒且獲勝（累計 8 次）',
    silverReq: '累計 30 次',
    goldReq: '累計 100 次',
    bronzeTarget: 8,
    silverTarget: 30,
    goldTarget: 100,
    progressUnit: '次',
    initialProgress: 0,
  },
  {
    id: 'badge-giant-slayer',
    gameType: 'all',
    category: 'combat',
    icon: 'swords',
    title: '越級斬將',
    description: '擊敗段位或積分比自己高的對手',
    bronzeReq: '擊敗高於自己 1 個大段位的對手累計 3 次（高 2 段計 2 次、最高段計 3 次）',
    silverReq: '累計 12 次',
    goldReq: '累計 35 次',
    bronzeTarget: 3,
    silverTarget: 12,
    goldTarget: 35,
    progressUnit: '次',
    initialProgress: 0,
  },
  {
    id: 'badge-unyielding',
    gameType: 'all',
    category: 'combat',
    icon: 'shield',
    title: '不屈不撓',
    description: '處於大劣勢或連敗後依然死戰到底／逆轉',
    bronzeReq: '連敗 3 場後下一場成功獲勝（累計 3 次）',
    silverReq: '累計 12 次',
    goldReq: '累計 30 次',
    bronzeTarget: 3,
    silverTarget: 12,
    goldTarget: 30,
    progressUnit: '次',
    initialProgress: 0,
  },
  {
    id: 'badge-comeback',
    gameType: 'all',
    category: 'combat',
    icon: 'trending_up',
    title: '絕地翻盤',
    description: '己方子力大幅落後的情況下逆轉勝',
    bronzeReq: '在明顯劣勢下反敗為勝累計 3 次',
    silverReq: '累計 12 次',
    goldReq: '累計 30 次',
    bronzeTarget: 3,
    silverTarget: 12,
    goldTarget: 30,
    progressUnit: '次',
    initialProgress: 0,
  },
  {
    id: 'badge-win-streak',
    gameType: 'all',
    category: 'combat',
    icon: 'local_fire_department',
    title: '連戰連捷',
    description: '勢如破竹的連勝紀錄',
    bronzeReq: '達成 5 連勝',
    silverReq: '達成 10 連勝',
    goldReq: '達成 18 連勝',
    bronzeTarget: 5,
    silverTarget: 10,
    goldTarget: 18,
    progressUnit: '連勝',
    initialProgress: 0,
  },
  {
    id: 'badge-flawless',
    gameType: 'all',
    category: 'combat',
    icon: 'verified',
    title: '無懈可擊',
    description: '整場幾乎沒有重大失誤、完全壓制對手',
    bronzeReq: '獲勝且己方關鍵大子（如車、后、主將）零損失累計 3 次',
    silverReq: '累計 12 次',
    goldReq: '累計 35 次',
    bronzeTarget: 3,
    silverTarget: 12,
    goldTarget: 35,
    progressUnit: '次',
    initialProgress: 0,
  },

  // === 里程碑與專精類 (4) ===
  {
    id: 'badge-all-rounder',
    gameType: 'all',
    crossGame: true,
    category: 'milestone',
    icon: 'public',
    title: '全能棋手',
    description: '跨足多種棋類並取得勝利',
    bronzeReq: '在 3 種不同棋類各贏得 8 場',
    silverReq: '在 5 種不同棋類各贏得 18 場',
    goldReq: '在全部 8 種棋類各贏得 35 場',
    bronzeTarget: 3,
    silverTarget: 5,
    goldTarget: 8,
    progressUnit: '種棋類',
    initialProgress: 0,
  },
  {
    id: 'badge-ever-victorious',
    gameType: 'all',
    category: 'milestone',
    icon: 'military_tech',
    title: '常勝將軍',
    description: '累計總勝場數',
    bronzeReq: '累計獲得 25 勝',
    silverReq: '累計獲得 120 勝',
    goldReq: '累計獲得 400 勝',
    bronzeTarget: 25,
    silverTarget: 120,
    goldTarget: 400,
    progressUnit: '勝',
    initialProgress: 0,
  },
  {
    id: 'badge-endgame-master',
    gameType: 'all',
    category: 'milestone',
    icon: 'psychology',
    title: '破局大師',
    description: '在高階棋手對決與殘局較量中破局取勝',
    bronzeReq: '擊敗高階棋手（1500+ 分）累計 3 次（1800+ 計 2 次、2100+ 計 3 次）',
    silverReq: '累計 12 次',
    goldReq: '累計 30 次',
    bronzeTarget: 3,
    silverTarget: 12,
    goldTarget: 30,
    progressUnit: '次',
    initialProgress: 0,
  },
  {
    id: 'badge-dark-chess-god',
    gameType: 'dark-chess',
    category: 'milestone',
    icon: 'casino',
    title: '暗棋賭神',
    description: '暗棋限定趣味運氣成就',
    bronzeReq: '開局連續翻出 3 顆己方大子（帥/將/仕/士/相/象）累計 3 次',
    silverReq: '累計達成 10 次',
    goldReq: '累計達成 25 次',
    bronzeTarget: 3,
    silverTarget: 10,
    goldTarget: 25,
    progressUnit: '次',
    initialProgress: 0,
  },

  // === 習慣與風格類 (5) ===
  {
    id: 'badge-perseverance',
    gameType: 'all',
    category: 'habit',
    icon: 'calendar_month',
    title: '持之以恆',
    description: '連續登入並完成對局',
    bronzeReq: '連續 7 天完成至少 1 局',
    silverReq: '連續 21 天完成至少 1 局',
    goldReq: '連續 60 天完成至少 1 局',
    bronzeTarget: 7,
    silverTarget: 21,
    goldTarget: 60,
    progressUnit: '天',
    initialProgress: 0,
  },
  {
    id: 'badge-indomitable',
    gameType: 'all',
    category: 'habit',
    icon: 'workspace_premium',
    title: '百折不撓',
    description: '就算輸棋也不放棄、累計總對局數',
    bronzeReq: '累計完成 50 場對局（不論勝負）',
    silverReq: '累計完成 250 場對局',
    goldReq: '累計完成 1000 場對局',
    bronzeTarget: 50,
    silverTarget: 250,
    goldTarget: 1000,
    progressUnit: '局',
    initialProgress: 0,
  },
  {
    id: 'badge-deep-thinker',
    gameType: 'all',
    category: 'habit',
    icon: 'hourglass_top',
    title: '深思熟慮',
    description: '喜歡慢慢推演、步步為營的長考玩家',
    bronzeReq: '單局總步數超過 70 步並獲勝（累計 8 次）',
    silverReq: '累計 30 次',
    goldReq: '累計 80 次',
    bronzeTarget: 8,
    silverTarget: 30,
    goldTarget: 80,
    progressUnit: '次',
    initialProgress: 0,
  },
  {
    id: 'badge-night-owl',
    gameType: 'all',
    category: 'habit',
    icon: 'dark_mode',
    title: '夜貓棋士',
    description: '深夜時段還在線上下棋',
    bronzeReq: '晚上 11 點至凌晨 3 點間完賽 8 局',
    silverReq: '累計 35 局',
    goldReq: '累計 100 局',
    bronzeTarget: 8,
    silverTarget: 35,
    goldTarget: 100,
    progressUnit: '局',
    initialProgress: 0,
  },
  {
    id: 'badge-worthy-rival',
    gameType: 'all',
    category: 'habit',
    icon: 'groups',
    title: '棋逢對手',
    description: '透過雙人同機或好友房與真人切磋',
    bronzeReq: '與好友／雙人模式對戰 8 局',
    silverReq: '累計 30 局',
    goldReq: '累計 100 局',
    bronzeTarget: 8,
    silverTarget: 30,
    goldTarget: 100,
    progressUnit: '局',
    initialProgress: 0,
  },
];

/**
 * Expanded badge instances:
 * - 1 global cross-game badge (`badge-all-rounder`)
 * - 1 dark-chess exclusive badge (`badge-dark-chess-god`)
 * - 13 per-game badges × 8 games = 104 isolated per-game badges
 * Total = 106 tracked badge instances.
 */
export const BADGE_INSTANCE_TEMPLATES: BadgeTemplate[] = (() => {
  const list: BadgeTemplate[] = [];
  for (const tpl of BADGE_CATALOG) {
    if (tpl.crossGame) {
      list.push({ ...tpl, id: tpl.id, gameType: 'all' });
    } else if (tpl.gameType !== 'all') {
      list.push({ ...tpl });
    } else {
      for (const g of ALL_BADGE_GAME_TYPES) {
        list.push({
          ...tpl,
          id: makeGameBadgeId(tpl.id, g),
          gameType: g,
        });
      }
    }
  }
  return list;
})();

export function resolveBadgeTier(
  value: number,
  bronzeTarget: number,
  silverTarget: number,
  goldTarget: number,
  minTier: BadgeTier = 'locked'
): BadgeTier {
  let computed: BadgeTier = 'locked';
  if (value >= goldTarget) computed = 'gold';
  else if (value >= silverTarget) computed = 'silver';
  else if (value >= bronzeTarget) computed = 'bronze';

  return BADGE_TIER_ORDER[minTier] > BADGE_TIER_ORDER[computed] ? minTier : computed;
}

export function formatBadgeProgressText(
  value: number,
  tier: BadgeTier,
  bronzeTarget: number,
  silverTarget: number,
  goldTarget: number,
  unit: string
): string {
  if (tier === 'gold') return `金階達成 (${value} ${unit})`;
  const nextTarget =
    tier === 'locked' ? bronzeTarget : tier === 'bronze' ? silverTarget : goldTarget;
  return `${value} / ${nextTarget} ${unit}`;
}

export interface BadgeHistoryMeta {
  everUnlocked?: boolean;
  highestTier?: BadgeTier;
  lostDate?: string;
}

export function buildBadgeFromTemplate(
  tpl: BadgeTemplate,
  progressValue: number,
  minTier: BadgeTier = 'locked',
  unlockedDate?: string,
  history?: BadgeHistoryMeta,
  overrideId?: string,
  overrideGameType?: GameType | 'all'
): RankBadge {
  const tier = resolveBadgeTier(
    progressValue,
    tpl.bronzeTarget,
    tpl.silverTarget,
    tpl.goldTarget,
    minTier
  );
  const unlocked = tier !== 'locked';
  const highestTier = getHigherTier(history?.highestTier, tier);
  const everUnlocked = Boolean(history?.everUnlocked || unlocked || highestTier !== 'locked');
  const demoted = everUnlocked && BADGE_TIER_ORDER[tier] < BADGE_TIER_ORDER[highestTier];

  return {
    id: overrideId ?? tpl.id,
    gameType: overrideGameType ?? tpl.gameType,
    category: tpl.category,
    icon: tpl.icon,
    title: tpl.title,
    description: tpl.description,
    bronzeReq: tpl.bronzeReq,
    silverReq: tpl.silverReq,
    goldReq: tpl.goldReq,
    bronzeTarget: tpl.bronzeTarget,
    silverTarget: tpl.silverTarget,
    goldTarget: tpl.goldTarget,
    progressValue,
    progressUnit: tpl.progressUnit,
    tier,
    unlocked,
    unlockedDate: unlocked ? unlockedDate ?? tpl.initialUnlockedDate : undefined,
    everUnlocked: everUnlocked || undefined,
    highestTier: highestTier !== 'locked' ? highestTier : undefined,
    demoted: demoted || undefined,
    lostDate: demoted ? history?.lostDate : undefined,
    progressText: formatBadgeProgressText(
      progressValue,
      tier,
      tpl.bronzeTarget,
      tpl.silverTarget,
      tpl.goldTarget,
      tpl.progressUnit
    ),
  };
}

/**
 * Demotes an unlocked badge by exactly 1 tier (Gold -> Silver -> Bronze -> Lost)
 * and lowers its progress to the new tier floor so the player must earn it back.
 */
export function demoteBadgeOneTier(
  badge: RankBadge,
  today: string
): { badge: RankBadge; fromTier: BadgeTier; toTier: BadgeTier } | null {
  if (!badge.unlocked || badge.tier === 'locked') return null;
  const tpl = getBadgeTemplate(badge.id);
  if (!tpl) return null;

  const fromTier = badge.tier;
  const toTier = STEP_DOWN_TIER[fromTier];
  const highestTier = getHigherTier(badge.highestTier, fromTier);

  let nextProgress = 0;
  if (toTier === 'silver') {
    nextProgress = tpl.silverTarget;
  } else if (toTier === 'bronze') {
    nextProgress = tpl.bronzeTarget;
  } else {
    nextProgress = 0;
  }

  const nextUnlocked = toTier !== 'locked';
  let progressText = formatBadgeProgressText(
    nextProgress,
    toTier,
    tpl.bronzeTarget,
    tpl.silverTarget,
    tpl.goldTarget,
    tpl.progressUnit
  );

  if (getBaseBadgeId(badge.id) === 'badge-all-rounder') {
    progressText =
      toTier === 'silver'
        ? `${nextProgress} / 8 種達 35 勝`
        : toTier === 'bronze'
        ? `${nextProgress} / 5 種達 18 勝`
        : `0 / 3 種達 8 勝`;
  }

  return {
    fromTier,
    toTier,
    badge: {
      ...badge,
      tier: toTier,
      unlocked: nextUnlocked,
      unlockedDate: nextUnlocked ? badge.unlockedDate : undefined,
      progressValue: nextProgress,
      progressText,
      everUnlocked: true,
      highestTier,
      demoted: true,
      lostDate: today,
    },
  };
}

export function syncStatDrivenBadges(
  badges: RankBadge[],
  gameStats: Record<GameType, GameProfileStats>,
  today: string,
  options?: { allowBootstrap?: boolean; onWin?: boolean; activeGameType?: GameType }
): RankBadge[] {
  const allowBootstrap = options?.allowBootstrap ?? false;
  const onWin = options?.onWin ?? false;
  const activeGameType = options?.activeGameType;
  const allGames = ALL_BADGE_GAME_TYPES.map((g) => gameStats[g]).filter(Boolean);

  const gamesWith35Wins = allGames.filter((g) => g.wins >= 35).length;
  const gamesWith18Wins = allGames.filter((g) => g.wins >= 18).length;
  const gamesWith8Wins = allGames.filter((g) => g.wins >= 8).length;

  let allRounderTier: BadgeTier = 'locked';
  let allRounderProgress = gamesWith8Wins;
  if (gamesWith35Wins >= allGames.length) {
    allRounderTier = 'gold';
    allRounderProgress = gamesWith35Wins;
  } else if (gamesWith18Wins >= 5) {
    allRounderTier = 'silver';
    allRounderProgress = gamesWith18Wins;
  } else if (gamesWith8Wins >= 3) {
    allRounderTier = 'bronze';
    allRounderProgress = gamesWith8Wins;
  }

  return badges.map((badge) => {
    const baseId = getBaseBadgeId(badge.id);
    const tpl = getBadgeTemplate(baseId);
    if (!tpl) return badge;

    const history: BadgeHistoryMeta = {
      everUnlocked: badge.everUnlocked,
      highestTier: badge.highestTier,
      lostDate: badge.lostDate,
    };

    if (baseId === 'badge-all-rounder') {
      const canPromote =
        (allowBootstrap && !badge.everUnlocked && !badge.demoted) || onWin;
      if (!canPromote) return badge;

      const tier =
        BADGE_TIER_ORDER[allRounderTier] > BADGE_TIER_ORDER[badge.tier]
          ? allRounderTier
          : badge.tier;
      const unlocked = tier !== 'locked';
      const highestTier = getHigherTier(badge.highestTier, tier);
      const everUnlocked = Boolean(badge.everUnlocked || unlocked || highestTier !== 'locked');
      const demoted = everUnlocked && BADGE_TIER_ORDER[tier] < BADGE_TIER_ORDER[highestTier];
      const progressText =
        tier === 'gold'
          ? `金階達成 (${allGames.length} / ${allGames.length} 棋種)`
          : tier === 'silver'
          ? `${gamesWith35Wins} / ${allGames.length} 種達 35 勝`
          : tier === 'bronze'
          ? `${gamesWith18Wins} / 5 種達 18 勝`
          : `${gamesWith8Wins} / 3 種達 8 勝`;
      return {
        ...badge,
        progressValue: allRounderProgress,
        tier,
        unlocked,
        unlockedDate: unlocked ? badge.unlockedDate ?? today : undefined,
        everUnlocked: everUnlocked || undefined,
        highestTier: highestTier !== 'locked' ? highestTier : undefined,
        demoted: demoted || undefined,
        lostDate: demoted ? badge.lostDate : undefined,
        progressText,
      };
    }

    // All remaining stat-driven badges are strictly scoped to their own gameType
    if (badge.gameType === 'all') return badge;
    if (activeGameType && badge.gameType !== activeGameType) return badge;

    const st = gameStats[badge.gameType];
    if (!st) return badge;

    if (baseId === 'badge-win-streak') {
      const candidateVal =
        allowBootstrap && !badge.everUnlocked && !badge.demoted
          ? Math.max(badge.progressValue, st.bestStreak)
          : onWin
          ? Math.max(badge.progressValue, st.currentStreak)
          : badge.progressValue;
      const next = buildBadgeFromTemplate(
        tpl,
        candidateVal,
        badge.tier,
        badge.unlockedDate || today,
        history,
        badge.id,
        badge.gameType
      );
      return {
        ...next,
        unlockedDate: next.unlocked ? badge.unlockedDate ?? today : undefined,
      };
    }

    if (baseId === 'badge-ever-victorious') {
      const candidateVal =
        allowBootstrap && !badge.everUnlocked && !badge.demoted
          ? Math.max(badge.progressValue, st.wins)
          : onWin
          ? badge.progressValue + 1
          : badge.progressValue;
      const next = buildBadgeFromTemplate(
        tpl,
        candidateVal,
        badge.tier,
        badge.unlockedDate || today,
        history,
        badge.id,
        badge.gameType
      );
      return {
        ...next,
        unlockedDate: next.unlocked ? badge.unlockedDate ?? today : undefined,
      };
    }

    if (baseId === 'badge-indomitable') {
      // Permanent honor — always tracks total games played in THIS specific game
      const val = Math.max(badge.progressValue, st.totalGames);
      const next = buildBadgeFromTemplate(
        tpl,
        val,
        badge.tier,
        badge.unlockedDate || today,
        history,
        badge.id,
        badge.gameType
      );
      return {
        ...next,
        unlockedDate: next.unlocked ? badge.unlockedDate ?? today : undefined,
      };
    }

    return badge;
  });
}

export function getMajorGroupIndexByElo(elo: number): number {
  const rank = resolveRankByElo(elo);
  return Math.max(
    0,
    RANK_MAJOR_GROUPS.findIndex((g) => g.name === rank.groupName)
  );
}

export function createInitialBadges(
  gameStats: Record<GameType, GameProfileStats>
): RankBadge[] {
  const today = new Date().toISOString().slice(0, 10);
  const raw = BADGE_INSTANCE_TEMPLATES.map((tpl) =>
    buildBadgeFromTemplate(tpl, 0, 'locked', undefined)
  );
  return syncStatDrivenBadges(raw, gameStats, today, { allowBootstrap: true });
}

/**
 * Returns ONLY the badges that belong to the given game type (13 per-game badges,
 * plus Dark Chess's exclusive `badge-dark-chess-god` = 14 for dark-chess).
 * Cross-game badges (`badge-all-rounder`) are kept separate in global honors.
 */
export function filterBadgesForGame(badges: RankBadge[], gameType: GameType): RankBadge[] {
  return badges.filter((b) => b.gameType === gameType);
}

export function filterCrossGameBadges(badges: RankBadge[]): RankBadge[] {
  return badges.filter((b) => b.gameType === 'all' || isCrossGameBadge(b.id));
}
