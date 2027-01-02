import { useEffect, useRef } from 'react';
import type { BotPoolProfile } from '../data/botPool';
import { getTimeControlPreset } from '../data/timeControls';
import type { GameType, TimeControlId } from '../types';

export const TURN_TIME_LIMIT_SEC = 120;
export const OPENING_MOVE_LIMIT_SEC = 60;
export const OPENING_MOVE_WARN_REMAINING_SEC = 10;
const STORAGE_KEY_PREFIX = 'yijing_active_match_v1';
const BOT_OFFLINE_MOVE_ALLOWANCE_SEC = 3;

export interface PersistedClockSnapshot {
  timeControl?: TimeControlId;
  playerClock: number;
  opponentClock: number;
  turnClock: number;
  isPlayerTurn: boolean;
  openingMovePending?: boolean;
  matchStartedAt: number;
  playerElapsedSec: number;
  savedAt: number;
}

export interface PersistedActiveMatch {
  version: 1;
  uid: string;
  sessionId: string;
  gameType: GameType;
  opponent: BotPoolProfile;
  playerGoesFirst: boolean;
  startedAt: number;
  clock: PersistedClockSnapshot;
  gamePayload?: Record<string, unknown>;
}

export interface LiveClockMetrics {
  playerClock: number;
  opponentClock: number;
  turnClock: number;
  isPlayerTurn: boolean;
  openingMovePending: boolean;
  timedOutSide: 'player' | 'opponent' | null;
  timeoutReason: 'match' | 'move' | 'opening-abort' | null;
  playerElapsedSec: number;
  matchStartedAt: number;
}

let activeStorageUid = 'guest';
const clockListeners = new Set<(sessionId: string, snapshot: PersistedClockSnapshot) => void>();
const openingAbortListeners = new Set<(sessionId: string) => void>();

export function setActiveMatchStorageUid(uid?: string | null): void {
  activeStorageUid = uid && uid.trim() ? uid.trim() : 'guest';
}

function getStorageKey(uid?: string | null): string {
  const resolved = uid && uid.trim() ? uid.trim() : activeStorageUid;
  return `${STORAGE_KEY_PREFIX}_${resolved}`;
}

export function createInitialClockSnapshot(
  timeControl: TimeControlId | undefined,
  playerGoesFirst: boolean,
  now = Date.now()
): PersistedClockSnapshot {
  const preset = getTimeControlPreset(timeControl);
  return {
    timeControl,
    playerClock: preset.baseSeconds,
    opponentClock: preset.baseSeconds,
    turnClock: OPENING_MOVE_LIMIT_SEC,
    isPlayerTurn: playerGoesFirst,
    openingMovePending: true,
    matchStartedAt: now,
    playerElapsedSec: 0,
    savedAt: now,
  };
}

/**
 * Computes exact wall-clock-adjusted remaining times from a saved snapshot.
 * Even across page reloads or closed tabs, the match clock continues counting down.
 */
export function computeLiveClockFromSnapshot(
  snapshot: PersistedClockSnapshot,
  now = Date.now()
): LiveClockMetrics {
  const elapsedSec = Math.max(0, Math.floor((now - snapshot.savedAt) / 1000));
  let playerClock = Math.max(0, Math.floor(snapshot.playerClock));
  let opponentClock = Math.max(0, Math.floor(snapshot.opponentClock));
  let turnClock = Math.max(0, Math.floor(snapshot.turnClock));
  let playerElapsedSec = Math.max(0, Math.floor(snapshot.playerElapsedSec));
  const openingMovePending = snapshot.openingMovePending === true;
  let timedOutSide: 'player' | 'opponent' | null = null;
  let timeoutReason: 'match' | 'move' | 'opening-abort' | null = null;

  if (openingMovePending) {
    // Opening first-move countdown (60s): main match clocks stay paused.
    // Failing to make the first move within 60s automatically aborts the match with 0 Elo penalty.
    if (snapshot.isPlayerTurn) {
      const rawTurn = turnClock - elapsedSec;
      turnClock = Math.max(0, rawTurn);
      if (rawTurn <= 0) {
        timedOutSide = 'player';
        timeoutReason = 'opening-abort';
      }
    } else if (elapsedSec <= 8) {
      turnClock = Math.max(1, turnClock - elapsedSec);
    } else {
      const awayOnPlayerSec = Math.max(0, elapsedSec - BOT_OFFLINE_MOVE_ALLOWANCE_SEC);
      const rawTurn = OPENING_MOVE_LIMIT_SEC - awayOnPlayerSec;
      turnClock = Math.max(0, rawTurn);
      if (rawTurn <= 0) {
        timedOutSide = 'player';
        timeoutReason = 'opening-abort';
      }
    }
  } else if (snapshot.isPlayerTurn) {
    playerElapsedSec += elapsedSec;
    const rawPlayer = playerClock - elapsedSec;
    const rawTurn = turnClock - elapsedSec;
    playerClock = Math.max(0, rawPlayer);
    turnClock = Math.max(0, rawTurn);

    if (rawPlayer <= 0 && rawPlayer <= rawTurn) {
      timedOutSide = 'player';
      timeoutReason = 'match';
    } else if (rawTurn <= 0) {
      timedOutSide = 'player';
      timeoutReason = 'move';
    } else if (rawPlayer <= 0) {
      timedOutSide = 'player';
      timeoutReason = 'match';
    }
  } else {
    // If reload/disconnect happened during the bot's brief thinking turn:
    // - Short disconnect (<= 8s): deduct directly from opponent's turn; bot moves immediately on mount.
    // - Longer disconnect (> 8s): bot would have played within ~3s, and the remaining away time
    //   counts against the absent player's clock so closing the tab cannot freeze or exploit the clock.
    if (elapsedSec <= 8) {
      opponentClock = Math.max(1, opponentClock - elapsedSec);
      turnClock = Math.max(1, turnClock - elapsedSec);
    } else {
      const awayOnPlayerSec = Math.max(0, elapsedSec - BOT_OFFLINE_MOVE_ALLOWANCE_SEC);
      opponentClock = Math.max(1, opponentClock - BOT_OFFLINE_MOVE_ALLOWANCE_SEC);
      playerElapsedSec += awayOnPlayerSec;
      const rawPlayer = playerClock - awayOnPlayerSec;
      const rawTurn = TURN_TIME_LIMIT_SEC - awayOnPlayerSec;
      playerClock = Math.max(0, rawPlayer);
      turnClock = Math.max(0, rawTurn);

      if (rawPlayer <= 0 && rawPlayer <= rawTurn) {
        timedOutSide = 'player';
        timeoutReason = 'match';
      } else if (rawTurn <= 0) {
        timedOutSide = 'player';
        timeoutReason = 'move';
      } else if (rawPlayer <= 0) {
        timedOutSide = 'player';
        timeoutReason = 'match';
      }
    }
  }

  return {
    playerClock,
    opponentClock,
    turnClock,
    isPlayerTurn: snapshot.isPlayerTurn,
    openingMovePending,
    timedOutSide,
    timeoutReason,
    playerElapsedSec,
    matchStartedAt: snapshot.matchStartedAt,
  };
}

export function loadPersistedActiveMatch(uid?: string | null): PersistedActiveMatch | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getStorageKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedActiveMatch>;
    if (
      !parsed ||
      parsed.version !== 1 ||
      typeof parsed.sessionId !== 'string' ||
      typeof parsed.gameType !== 'string' ||
      !parsed.opponent ||
      typeof parsed.opponent.id !== 'string' ||
      !parsed.clock ||
      typeof parsed.clock.savedAt !== 'number'
    ) {
      return null;
    }
    return parsed as PersistedActiveMatch;
  } catch {
    return null;
  }
}

export function savePersistedActiveMatch(
  match: PersistedActiveMatch,
  uid?: string | null
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(uid ?? match.uid), JSON.stringify(match));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export function clearPersistedActiveMatch(uid?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getStorageKey(uid));
  } catch {
    // Ignore storage errors
  }
}

export function updatePersistedMatchClock(
  sessionId: string,
  clock: PersistedClockSnapshot,
  persistToStorage = true
): void {
  for (const listener of clockListeners) {
    try {
      listener(sessionId, clock);
    } catch {
      // Ignore listener errors
    }
  }
  if (!persistToStorage) return;
  const existing = loadPersistedActiveMatch();
  if (!existing || existing.sessionId !== sessionId) return;
  savePersistedActiveMatch({
    ...existing,
    clock,
  });
}

export function updatePersistedMatchPayload(
  sessionId: string,
  gamePayload: Record<string, unknown>,
  clock?: PersistedClockSnapshot
): void {
  const existing = loadPersistedActiveMatch();
  if (!existing || existing.sessionId !== sessionId) return;
  savePersistedActiveMatch({
    ...existing,
    gamePayload,
    ...(clock ? { clock } : {}),
  });
}

export function subscribeActiveMatchClock(
  listener: (sessionId: string, snapshot: PersistedClockSnapshot) => void
): () => void {
  clockListeners.add(listener);
  return () => {
    clockListeners.delete(listener);
  };
}

export function notifyOpeningAutoAbort(sessionId: string): void {
  clearPersistedActiveMatch();
  for (const listener of openingAbortListeners) {
    try {
      listener(sessionId);
    } catch {
      // Ignore listener errors
    }
  }
}

export function subscribeOpeningAutoAbort(listener: (sessionId: string) => void): () => void {
  openingAbortListeners.add(listener);
  return () => {
    openingAbortListeners.delete(listener);
  };
}

/**
 * Shared hook used by all 8 game match screens to persist board/move state & clocks
 * immediately on every state change and before tab hide/unload.
 */
export function useActiveMatchPersistence(params: {
  sessionId?: string;
  isPractice: boolean;
  finished: boolean;
  payload: Record<string, unknown>;
  getClockSnapshot: () => PersistedClockSnapshot;
}) {
  const { sessionId, isPractice, finished, payload, getClockSnapshot } = params;
  const latestRef = useRef({ sessionId, isPractice, finished, payload, getClockSnapshot });
  latestRef.current = { sessionId, isPractice, finished, payload, getClockSnapshot };

  // Persist whenever game state (board / turn / moves) changes
  useEffect(() => {
    if (!sessionId || isPractice || finished) return;
    updatePersistedMatchPayload(sessionId, payload, getClockSnapshot());
  }, [sessionId, isPractice, finished, payload, getClockSnapshot]);

  // Also flush latest snapshot right before browser unload, pagehide, or backgrounding
  useEffect(() => {
    if (!sessionId || isPractice) return;
    const flush = () => {
      const cur = latestRef.current;
      if (!cur.sessionId || cur.isPractice || cur.finished) return;
      updatePersistedMatchPayload(cur.sessionId, cur.payload, cur.getClockSnapshot());
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [sessionId, isPractice]);
}
