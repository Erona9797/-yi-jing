import type { RankTier } from '../types';

export interface RankMajorGroup {
  id: string;
  name: string;
  crest: string;
  minElo: number;
  maxElo: number | null;
  levels: RankTier[];
}

const MAJOR_TIER_DEFS: { id: string; name: string; crest: string; baseElo: number }[] = [
  { id: 'chukui', name: '初窺', crest: '窺', baseElo: 300 },
  { id: 'buwang', name: '布網', crest: '網', baseElo: 600 },
  { id: 'suoju', name: '鎖局', crest: '鎖', baseElo: 900 },
  { id: 'pozhen', name: '破陣', crest: '陣', baseElo: 1200 },
  { id: 'duoshuai', name: '奪帥', crest: '帥', baseElo: 1500 },
  { id: 'guicai', name: '鬼才', crest: '鬼', baseElo: 1800 },
  { id: 'zhonghu', name: '塚虎', crest: '虎', baseElo: 2100 },
  { id: 'zhiqizhe', name: '執棋者', crest: '執', baseElo: 2400 },
];

const SUB_LEVEL_LABELS: readonly ['一段', '二段', '三段'] = ['一段', '二段', '三段'];
export const ELO_STEP_PER_LEVEL = 100;
/** Minimum Elo is 0 (the legacy 100-point floor has been removed; players recover below 100 via 潛修閣 up to 600). */
export const MIN_ELO_FLOOR = 0;
export const STARTING_ELO = 600;
/** Cultivation Pavilion opens only when a game's Elo drops strictly below 100. */
export const CULTIVATION_UNLOCK_ELO = 100;
/** Once opened, Cultivation Pavilion stays open until Elo reaches 600, then closes again. */
export const CULTIVATION_CEILING_ELO = 600;
export const CULTIVATION_REWARD_ELO = 15;

export const RANK_MAJOR_GROUPS: RankMajorGroup[] = MAJOR_TIER_DEFS.map((group, groupIdx) => {
  const levels: RankTier[] = SUB_LEVEL_LABELS.map((levelLabel, subIdx) => {
    const minElo =
      groupIdx === 0 && subIdx === 0 ? 0 : group.baseElo + subIdx * ELO_STEP_PER_LEVEL;
    return {
      title: `${group.name}${levelLabel}`,
      groupName: group.name,
      level: (subIdx + 1) as 1 | 2 | 3,
      levelLabel,
      minElo,
      crest: group.crest,
    };
  });

  const nextGroup = MAJOR_TIER_DEFS[groupIdx + 1];
  return {
    id: group.id,
    name: group.name,
    crest: group.crest,
    minElo: groupIdx === 0 ? 0 : group.baseElo,
    maxElo: nextGroup ? nextGroup.baseElo - 1 : null,
    levels,
  };
});

export const UNIFIED_RANK_LADDER: RankTier[] = RANK_MAJOR_GROUPS.flatMap((g) => g.levels);

export function resolveRankByElo(elo: number): RankTier {
  let matched = UNIFIED_RANK_LADDER[0];
  for (const tier of UNIFIED_RANK_LADDER) {
    if (elo >= tier.minElo) {
      matched = tier;
    }
  }
  return matched;
}

export const STARTING_RANK_TITLE = resolveRankByElo(STARTING_ELO).title;

export function getNextRankByElo(elo: number): RankTier | null {
  return UNIFIED_RANK_LADDER.find((tier) => tier.minElo > elo) ?? null;
}

/**
 * Hysteresis state transition for Cultivation Pavilion (潛修閣):
 * - Drops strictly below 100 Elo -> opens (true)
 * - Reaches 600 Elo or above -> closes (false)
 * - Between 100 and 599 Elo -> stays open only if already opened by dropping below 100
 */
export function resolveCultivationUnlocked(elo: number, prevUnlocked?: boolean): boolean {
  if (elo < CULTIVATION_UNLOCK_ELO) return true;
  if (elo >= CULTIVATION_CEILING_ELO) return false;
  return Boolean(prevUnlocked);
}

/**
 * Returns whether the Cultivation Pavilion is accessible for a game.
 * Admin accounts always have unrestricted access for testing.
 */
export function isCultivationAccessible(
  stats: { elo: number; cultivationUnlocked?: boolean },
  isAdmin?: boolean
): boolean {
  if (isAdmin) return true;
  return resolveCultivationUnlocked(stats.elo, stats.cultivationUnlocked);
}

/**
 * Computes the strict Cultivation Pavilion (潛修閣) score recovery:
 * - Uniform +15 per completed formation
 * - Strictly capped at 600 (Math.min(600, currentElo + 15))
 */
export function computeCultivationRecovery(currentElo: number): {
  prevElo: number;
  nextElo: number;
  gained: number;
  reachedTarget: boolean;
} {
  if (currentElo >= CULTIVATION_CEILING_ELO) {
    return {
      prevElo: currentElo,
      nextElo: currentElo,
      gained: 0,
      reachedTarget: true,
    };
  }
  const nextElo = Math.min(CULTIVATION_CEILING_ELO, currentElo + CULTIVATION_REWARD_ELO);
  return {
    prevElo: currentElo,
    nextElo,
    gained: Math.max(0, nextElo - currentElo),
    reachedTarget: nextElo >= CULTIVATION_CEILING_ELO,
  };
}

/** Number of ranked games per chess type during which novice placement protection applies. */
export const NOVICE_PROTECTION_GAMES = 10;
/** Maximum Elo gain/loss cap (±10) for a novice's opponent, and maximum loss cap (-10) for the novice. */
export const NOVICE_PROTECTION_MAX_DELTA = 10;

export interface EloCalculationResult {
  delta: number;
  expectedScore: number;
  kFactor: number;
  floorProtected: boolean;
  /** True when the player's pre-match ranked games in this chess type are strictly below 10. */
  isPlayerNovice: boolean;
  /** True when the opponent's pre-match ranked games in this chess type are strictly below 10. */
  isOpponentNovice: boolean;
  /** True when the player's own loss was softened to -10 by novice protection. */
  noviceSelfProtected: boolean;
  /** True when the player's gain or loss was capped to ±10 because the opponent is in their 10-game novice window. */
  noviceOpponentCapped: boolean;
}

/**
 * Standard ELO rating calculation (unified across all chess types, computed per game).
 * Legacy 100-Elo floor has been removed (clamped only at 0 to avoid negative scores).
 *
 * - Expected score: E = 1 / (1 + 10^((opponentElo - playerElo) / 400))
 * - K-factor (high-stakes competitive scale): 52 (provisional < 30 games & < 2400),
 *   40 (established < 2400), 28 (2400+)
 * - Per-game 10-match Novice Protection (each chess type tracked independently):
 *   1. Opponent protection: when facing an opponent with < 10 ranked games in this chess type,
 *      both gain and loss are strictly capped at ±10 Elo.
 *   2. Novice self protection: when the player has < 10 ranked games in this chess type,
 *      losses are softened to at most -10 Elo, while wins against established players still earn
 *      full provisional K=52 gains so hidden masters climb out of 布網一段 rapidly.
 *   3. After 10 ranked games in that chess type, both sides settle purely by standard ELO.
 */
export function calculateEloDelta(params: {
  playerElo: number;
  opponentElo: number;
  result: 'win' | 'loss' | 'draw';
  totalGames: number;
  opponentTotalGames?: number;
}): EloCalculationResult {
  const { playerElo, opponentElo, result, totalGames, opponentTotalGames } = params;
  const expectedScore = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  const actualScore = result === 'win' ? 1 : result === 'draw' ? 0.5 : 0;
  const kFactor = playerElo >= 2400 ? 28 : totalGames < 30 ? 52 : 40;

  let delta = Math.round(kFactor * (actualScore - expectedScore));
  if (result === 'win' && delta < 2) delta = 2;
  if (result === 'loss' && delta > -2) delta = -2;

  const isPlayerNovice = totalGames < NOVICE_PROTECTION_GAMES;
  const isOpponentNovice =
    typeof opponentTotalGames === 'number' &&
    Number.isFinite(opponentTotalGames) &&
    opponentTotalGames < NOVICE_PROTECTION_GAMES;

  let noviceOpponentCapped = false;
  let noviceSelfProtected = false;

  if (isOpponentNovice) {
    if (delta > NOVICE_PROTECTION_MAX_DELTA) {
      delta = NOVICE_PROTECTION_MAX_DELTA;
      noviceOpponentCapped = true;
    } else if (delta < -NOVICE_PROTECTION_MAX_DELTA) {
      delta = -NOVICE_PROTECTION_MAX_DELTA;
      noviceOpponentCapped = true;
    }
  }

  if (isPlayerNovice && delta < -NOVICE_PROTECTION_MAX_DELTA) {
    delta = -NOVICE_PROTECTION_MAX_DELTA;
    noviceSelfProtected = true;
  }

  // Non-negative safeguard only (no 100-point floor)
  if (delta < 0 && playerElo + delta < 0) {
    delta = -playerElo;
  }

  return {
    delta,
    expectedScore,
    kFactor,
    floorProtected: false,
    isPlayerNovice,
    isOpponentNovice,
    noviceSelfProtected,
    noviceOpponentCapped,
  };
}

export function formatSignedElo(delta: number): string {
  if (delta > 0) return `+${delta}`;
  return `${delta}`;
}

export const MATCHMAKING_BASE_ELO_RANGE = 200;
export const MATCHMAKING_WIDENED_ELO_RANGE = 500;
export const MATCHMAKING_STREAK_THRESHOLD = 3;
export const MATCHMAKING_MAX_ELO_CEILING = 2950;

export interface MatchmakingStreakInfo {
  winStreak?: number;
  lossStreak?: number;
  /** Net wins minus losses across the last 5 ranked matches in this game (-5..+5). */
  recentNetScore?: number;
}

export interface MatchmakingEloBounds {
  minElo: number;
  maxElo: number;
  maxMinus: number;
  maxPlus: number;
  widenedDirection: 'none' | 'down' | 'up';
  /** Directional lean based on recent match outcomes even within the normal ±200 band. */
  formDirection: 'neutral' | 'down' | 'up';
  /** Target Elo offset relative to playerElo (positive = stronger, negative = softer, 0 = even). */
  recommendedTargetOffset: number;
}

/**
 * Computes the strict allowed opponent Elo range for matchmaking based on recent form:
 * - Balanced / neutral recent form: [playerElo - 200, playerElo + 200]
 * - Recent wins (or 2-3 win streak): leans upward [playerElo, playerElo + 200]
 * - Recent losses (or 2-3 loss streak): leans downward [playerElo - 200, playerElo]
 * - Consecutive losses > 3 (4+): widens downward to -500 -> [playerElo - 500, playerElo]
 * - Consecutive wins > 3 (4+): widens upward to +500 -> [playerElo, playerElo + 500]
 */
export function computeMatchmakingEloBounds(
  playerElo: number,
  streaks?: MatchmakingStreakInfo
): MatchmakingEloBounds {
  const safeElo = Number.isFinite(playerElo) ? Math.round(playerElo) : STARTING_ELO;
  const winStreak = Math.max(0, Math.floor(streaks?.winStreak ?? 0));
  const lossStreak = Math.max(0, Math.floor(streaks?.lossStreak ?? 0));
  const recentNetScore = Number.isFinite(streaks?.recentNetScore)
    ? Math.trunc(streaks!.recentNetScore!)
    : 0;

  const widenDown = lossStreak > MATCHMAKING_STREAK_THRESHOLD;
  const widenUp = !widenDown && winStreak > MATCHMAKING_STREAK_THRESHOLD;

  let formDirection: 'neutral' | 'down' | 'up' = 'neutral';
  if (widenDown || lossStreak >= 2) {
    formDirection = 'down';
  } else if (widenUp || winStreak >= 2) {
    formDirection = 'up';
  } else if (recentNetScore < 0) {
    formDirection = 'down';
  } else if (recentNetScore > 0) {
    formDirection = 'up';
  }

  let maxMinus = MATCHMAKING_BASE_ELO_RANGE;
  let maxPlus = MATCHMAKING_BASE_ELO_RANGE;
  let recommendedTargetOffset = 0;

  if (widenDown) {
    maxMinus = MATCHMAKING_WIDENED_ELO_RANGE;
    maxPlus = 0;
    recommendedTargetOffset = -(220 + Math.min(200, (lossStreak - MATCHMAKING_STREAK_THRESHOLD) * 60));
  } else if (widenUp) {
    maxMinus = 0;
    maxPlus = MATCHMAKING_WIDENED_ELO_RANGE;
    recommendedTargetOffset = 220 + Math.min(200, (winStreak - MATCHMAKING_STREAK_THRESHOLD) * 60);
  } else if (formDirection === 'down') {
    maxMinus = MATCHMAKING_BASE_ELO_RANGE;
    maxPlus = 0;
    const intensity = Math.max(lossStreak, Math.abs(recentNetScore), 1);
    recommendedTargetOffset = -(intensity === 1 ? 75 : intensity === 2 ? 125 : 170);
  } else if (formDirection === 'up') {
    maxMinus = 0;
    maxPlus = MATCHMAKING_BASE_ELO_RANGE;
    const intensity = Math.max(winStreak, Math.abs(recentNetScore), 1);
    recommendedTargetOffset = intensity === 1 ? 75 : intensity === 2 ? 125 : 170;
  }

  const minElo = Math.max(MIN_ELO_FLOOR, safeElo - maxMinus);
  const maxElo = Math.min(MATCHMAKING_MAX_ELO_CEILING, Math.max(minElo, safeElo + maxPlus));

  return {
    minElo,
    maxElo,
    maxMinus,
    maxPlus,
    widenedDirection: widenDown ? 'down' : widenUp ? 'up' : 'none',
    formDirection,
    recommendedTargetOffset,
  };
}

