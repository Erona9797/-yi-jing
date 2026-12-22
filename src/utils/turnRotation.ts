import type { GameType } from '../types';

const STORAGE_KEY_PREFIX = 'yijing_turn_rotation_v1_';

type TurnHistoryMap = Partial<Record<GameType, boolean[]>>;
const memoryFallback = new Map<string, TurnHistoryMap>();

function getStorageKey(uid?: string | null): string {
  return `${STORAGE_KEY_PREFIX}${uid || 'guest'}`;
}

function readTurnHistory(uid?: string | null): TurnHistoryMap {
  const key = getStorageKey(uid);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return parsed as TurnHistoryMap;
        }
      }
    }
  } catch {
    // fall through to memory fallback
  }
  const mem = memoryFallback.get(key);
  return mem ? { ...mem } : {};
}

function writeTurnHistory(uid: string | null | undefined, map: TurnHistoryMap): void {
  const key = getStorageKey(uid);
  memoryFallback.set(key, { ...map });
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, JSON.stringify(map));
    }
  } catch {
    // ignore quota / private-mode errors
  }
}

export function clearTurnRotationHistory(uid?: string | null): void {
  const key = getStorageKey(uid);
  memoryFallback.delete(key);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
}

/**
 * Picks whether the human player plays first (執先手 — e.g., Black in Go/Gomoku/Othello,
 * Red in Xiangqi, White in Chess/Checkers, Sente in Shogi, First Flip in Dark Chess)
 * with balanced random rotation:
 * - Rematch against the same opponent strictly alternates first/second (先後手輪轉).
 * - Fresh matches rotate randomly while preventing streaks of 3 identical sides in a row:
 *   - First game: 50% / 50%
 *   - After 1 game: 65% opposite side, 35% same side
 *   - After 2 identical sides in a row: 100% opposite side
 */
export function pickBalancedPlayerGoesFirst(
  gameType: GameType,
  uid?: string | null,
  options?: { rematchFrom?: boolean }
): boolean {
  const map = readTurnHistory(uid);
  const recent = Array.isArray(map[gameType]) ? map[gameType]! : [];

  let nextFirst: boolean;

  if (typeof options?.rematchFrom === 'boolean') {
    nextFirst = !options.rematchFrom;
  } else if (recent.length >= 2 && recent[recent.length - 1] === recent[recent.length - 2]) {
    nextFirst = !recent[recent.length - 1];
  } else if (recent.length >= 1) {
    const last = recent[recent.length - 1];
    nextFirst = Math.random() < 0.65 ? !last : last;
  } else {
    nextFirst = Math.random() < 0.5;
  }

  const updated = [...recent.slice(-5), nextFirst];
  map[gameType] = updated;
  writeTurnHistory(uid, map);

  return nextFirst;
}
