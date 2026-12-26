import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import type { BotPoolProfile } from '../data/botPool';
import { IMAGES } from '../data/initialData';
import { db } from '../firebase';
import type { GameType, MatchRecord } from '../types';
import { computeMatchmakingEloBounds, resolveRankByElo } from './eloRanking';
import {
  isIdentityInOccupiedSet,
  type OccupiedIdentitySet,
} from './activeMatchOccupancy';
import { isPracticeBotIdentity } from './practiceBot';

export const RECENT_OPPONENTS_LIMIT = 200;

const RECENT_OPPONENTS_STORAGE_PREFIX = 'yijing_recent_opponents_v1';

function getStorageKey(userUid?: string | null): string {
  const cleanUid = userUid?.trim();
  return cleanUid
    ? `${RECENT_OPPONENTS_STORAGE_PREFIX}_${cleanUid}`
    : RECENT_OPPONENTS_STORAGE_PREFIX;
}

function normalizeRecentList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    deduped.push(trimmed);
    if (deduped.length >= RECENT_OPPONENTS_LIMIT) break;
  }
  return deduped;
}

/**
 * Loads the persisted list of up to 20 most recent opponent IDs (both human and bot)
 * from localStorage so the 20-match anti-repeat rule survives reloads and restarts.
 */
export function loadRecentOpponents(userUid?: string | null): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(userUid));
    if (!raw) return [];
    return normalizeRecentList(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveRecentOpponents(ids: readonly string[], userUid?: string | null): string[] {
  const normalized = normalizeRecentList(ids);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(getStorageKey(userUid), JSON.stringify(normalized));
    } catch {
      // Ignore storage quota errors
    }
  }
  return normalized;
}

/**
 * Appends `opponentId` (human userId or bot ID) to the front of `recentOpponents`,
 * keeps at most 20 unique entries (dropping the oldest beyond 20), and persists to localStorage.
 */
export function recordRecentOpponent(opponentId: string, userUid?: string | null): string[] {
  const cleanId = opponentId.trim();
  if (!cleanId) return loadRecentOpponents(userUid);
  const current = loadRecentOpponents(userUid);
  const updated = [cleanId, ...current.filter((id) => id !== cleanId)].slice(
    0,
    RECENT_OPPONENTS_LIMIT
  );
  return saveRecentOpponents(updated, userUid);
}

/**
 * Returns true if `opponentId` appears within the player's last 20 matches.
 */
export function isOpponentInRecentCooldown(
  opponentId: string | null | undefined,
  recentOpponents: readonly string[]
): boolean {
  if (!opponentId) return false;
  const cleanId = opponentId.trim();
  if (!cleanId) return false;
  return recentOpponents.slice(0, RECENT_OPPONENTS_LIMIT).includes(cleanId);
}

export interface HumanQueueCandidate {
  userId: string;
  nickname: string;
  gameType: GameType;
  elo: number;
  rankTitle?: string;
  countryCode?: string;
  flag?: string;
  avatarUrl?: string;
  winRate?: number;
  totalGames?: number;
}

/**
 * Computes the current consecutive ranked win streak, loss streak, and recent 5-match net form
 * (`wins - losses`) for a given gameType from newest-first match records (excluding practice matches).
 */
export function computeRankedStreaksForGame(
  records: readonly MatchRecord[],
  gameType: GameType,
  fallbackWinStreak = 0
): { winStreak: number; lossStreak: number; recentNetScore: number } {
  let winStreak = 0;
  let lossStreak = 0;
  let started: 'win' | 'loss' | null = null;
  let streakClosed = false;
  let foundAnyRanked = false;
  let recentCount = 0;
  let recentNetScore = 0;

  for (const r of records) {
    if (r.gameType !== gameType) continue;
    if (isPracticeBotIdentity(r.opponentUid, r.opponentName)) continue;
    foundAnyRanked = true;

    if (recentCount < 5) {
      recentCount += 1;
      if (r.result === 'win') recentNetScore += 1;
      else if (r.result === 'loss') recentNetScore -= 1;
    }

    if (!streakClosed) {
      if (r.result === 'draw') {
        streakClosed = true;
      } else if (started === null) {
        started = r.result;
        if (started === 'win') winStreak += 1;
        else lossStreak += 1;
      } else if (r.result !== started) {
        streakClosed = true;
      } else {
        if (started === 'win') winStreak += 1;
        else lossStreak += 1;
      }
    }

    if (streakClosed && recentCount >= 5) break;
  }

  if (!foundAnyRanked && fallbackWinStreak > 0) {
    return {
      winStreak: fallbackWinStreak,
      lossStreak: 0,
      recentNetScore: Math.min(5, fallbackWinStreak),
    };
  }
  if (started === 'win') {
    const effectiveWinStreak = Math.max(winStreak, fallbackWinStreak);
    return {
      winStreak: effectiveWinStreak,
      lossStreak: 0,
      recentNetScore: recentCount === 0 ? Math.min(5, effectiveWinStreak) : recentNetScore,
    };
  }
  return { winStreak, lossStreak, recentNetScore };
}

/**
 * Strictly filters human matchmaking candidates using the exact same criteria applied to bots:
 * - Excludes self (`myUid`)
 * - Excludes anyone currently occupied in another active match (by id, nickname, or avatarUrl)
 * - Requires exact `gameType` match
 * - Enforces strict Elo bounds driven by recent form (±200 neutral, up to -500/+500 on streaks)
 * - Strictly skips ANY player whose `userId` is in `recentOpponents`
 */
export function filterEligibleHumanCandidates<T extends HumanQueueCandidate>(
  candidates: readonly T[],
  options: {
    myUid?: string | null;
    gameType: GameType;
    playerElo: number;
    recentOpponents: readonly string[];
    winStreak?: number;
    lossStreak?: number;
    recentNetScore?: number;
    occupied?: OccupiedIdentitySet;
  }
): T[] {
  const { minElo, maxElo, recommendedTargetOffset } = computeMatchmakingEloBounds(
    options.playerElo,
    {
      winStreak: options.winStreak,
      lossStreak: options.lossStreak,
      recentNetScore: options.recentNetScore,
    }
  );
  const blocked = new Set(options.recentOpponents.slice(0, RECENT_OPPONENTS_LIMIT));
  const preferredTarget = Math.max(
    minElo,
    Math.min(maxElo, options.playerElo + recommendedTargetOffset)
  );

  return candidates
    .filter((candidate) => {
      if (!candidate.userId) return false;
      if (options.myUid && candidate.userId === options.myUid) return false;
      if (candidate.gameType !== options.gameType) return false;
      if (candidate.elo < minElo || candidate.elo > maxElo) return false;
      if (blocked.has(candidate.userId)) return false;
      if (
        options.occupied &&
        isIdentityInOccupiedSet(options.occupied, {
          id: candidate.userId,
          nickname: candidate.nickname,
          avatarUrl: candidate.avatarUrl,
        })
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => Math.abs(a.elo - preferredTarget) - Math.abs(b.elo - preferredTarget));
}

function countryCodeToFlagEmoji(code?: string): string {
  if (!code) return '🌐';
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return '🌐';
  return String.fromCodePoint(
    0x1f1e6 + upper.charCodeAt(0) - 65,
    0x1f1e6 + upper.charCodeAt(1) - 65
  );
}

/**
 * Fetches ALL eligible waiting human players from the matchmaking queue for this game & Elo bracket.
 * Humans are NOT prioritized or short-circuited ahead of bots — they are merged directly into
 * the unified Elo matchmaking pool alongside bots on strictly equal terms.
 */
export async function findEligibleHumanCandidates(options: {
  myUid?: string | null;
  gameType: GameType;
  playerElo: number;
  recentOpponents: readonly string[];
  winStreak?: number;
  lossStreak?: number;
  recentNetScore?: number;
  occupied?: OccupiedIdentitySet;
}): Promise<BotPoolProfile[]> {
  try {
    const q = query(
      collection(db, 'matchmakingQueue'),
      where('gameType', '==', options.gameType),
      where('status', '==', 'waiting'),
      limit(30)
    );
    const snap = await getDocs(q);
    if (snap.empty) return [];

    const candidates: HumanQueueCandidate[] = [];
    snap.docs.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      const userId =
        typeof data.userId === 'string' && data.userId.trim().length > 0
          ? data.userId.trim()
          : docSnap.id;
      const nickname =
        typeof data.nickname === 'string' && data.nickname.trim().length > 0
          ? data.nickname.trim()
          : '';
      const elo = typeof data.elo === 'number' && Number.isFinite(data.elo) ? data.elo : 1200;
      if (!nickname) return;
      candidates.push({
        userId,
        nickname,
        gameType: options.gameType,
        elo,
        rankTitle: typeof data.rankTitle === 'string' ? data.rankTitle : undefined,
        countryCode: typeof data.countryCode === 'string' ? data.countryCode : 'TW',
        flag: typeof data.flag === 'string' ? data.flag : undefined,
        avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : undefined,
        winRate: typeof data.winRate === 'number' ? data.winRate : 52,
        totalGames: typeof data.totalGames === 'number' ? data.totalGames : 20,
      });
    });

    const eligible = filterEligibleHumanCandidates(candidates, options);
    return eligible.map((chosen) => {
      const resolvedRank = resolveRankByElo(chosen.elo);
      const countryCode = chosen.countryCode ?? 'TW';
      return {
        id: chosen.userId,
        nickname: chosen.nickname,
        countryCode,
        flag: chosen.flag ?? countryCodeToFlagEmoji(countryCode),
        elo: chosen.elo,
        rankTitle: chosen.rankTitle || resolvedRank.title,
        badges: [],
        avatarUrl: chosen.avatarUrl || IMAGES.avatar_lin,
        bio: '',
        winRate: chosen.winRate ?? 52,
        totalGames: chosen.totalGames ?? 20,
        preferredGames: [options.gameType],
      };
    });
  } catch {
    return [];
  }
}

/**
 * Legacy single-candidate helper kept for compatibility.
 */
export async function findEligibleHumanOpponent(options: {
  myUid?: string | null;
  gameType: GameType;
  playerElo: number;
  recentOpponents: readonly string[];
  winStreak?: number;
  lossStreak?: number;
  recentNetScore?: number;
  occupied?: OccupiedIdentitySet;
}): Promise<BotPoolProfile | null> {
  const all = await findEligibleHumanCandidates(options);
  return all[0] ?? null;
}
