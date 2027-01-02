import { useCallback, useEffect, useRef, useState } from 'react';
import { getTimeControlPreset } from '../data/timeControls';
import type { ReviewMove, TimeControlId } from '../types';
import {
  OPENING_MOVE_LIMIT_SEC,
  OPENING_MOVE_WARN_REMAINING_SEC,
  TURN_TIME_LIMIT_SEC,
  clearPersistedActiveMatch,
  computeLiveClockFromSnapshot,
  notifyOpeningAutoAbort,
  updatePersistedMatchClock,
  type PersistedClockSnapshot,
} from '../utils/activeMatchPersistence';
import { formatExactDuration } from '../utils/timeFormat';

export const TURN_TIME_LIMIT_SECONDS = TURN_TIME_LIMIT_SEC; // 2 minutes max per single move
export const OPENING_MOVE_LIMIT_SECONDS = OPENING_MOVE_LIMIT_SEC; // 1 minute max for each side's first move
export const OPENING_MOVE_WARN_REMAINING_SECONDS = OPENING_MOVE_WARN_REMAINING_SEC; // Warn after 50s elapsed (<= 10s left)

interface UseMatchClockOptions {
  timeControl?: TimeControlId;
  isPlayerTurn: boolean;
  active: boolean;
  moves: ReviewMove[];
  sessionId?: string;
  initialClock?: PersistedClockSnapshot | null;
}

export function useMatchClock({
  timeControl,
  isPlayerTurn,
  active,
  moves,
  sessionId,
  initialClock,
}: UseMatchClockOptions) {
  const preset = getTimeControlPreset(timeControl ?? initialClock?.timeControl);

  const hydratedRef = useRef<ReturnType<typeof computeLiveClockFromSnapshot> | null>(null);
  if (hydratedRef.current === null && initialClock) {
    hydratedRef.current = computeLiveClockFromSnapshot(initialClock);
  }
  const hydrated = hydratedRef.current;

  const hasPlayerMoved = moves.some((m) => m.actor === 'player');
  const hasOpponentMoved = moves.some((m) => m.actor === 'opponent');

  // Once both sides have played at least one move (or restored from a non-opening snapshot),
  // never re-enter the opening first-move abort countdown even if moves are undone later.
  const bothSidesMovedRef = useRef(
    (hasPlayerMoved && hasOpponentMoved) || initialClock?.openingMovePending === false
  );
  if (hasPlayerMoved && hasOpponentMoved) {
    bothSidesMovedRef.current = true;
  }

  const isOpeningFirstMove =
    !bothSidesMovedRef.current && (isPlayerTurn ? !hasPlayerMoved : !hasOpponentMoved);

  const [playerClock, setPlayerClock] = useState(
    () => hydrated?.playerClock ?? preset.baseSeconds
  );
  const [opponentClock, setOpponentClock] = useState(
    () => hydrated?.opponentClock ?? preset.baseSeconds
  );
  const [turnClock, setTurnClock] = useState(
    () =>
      hydrated?.turnClock ??
      (isOpeningFirstMove ? OPENING_MOVE_LIMIT_SECONDS : TURN_TIME_LIMIT_SECONDS)
  );
  const [timedOutSide, setTimedOutSide] = useState<'player' | 'opponent' | null>(
    () => hydrated?.timedOutSide ?? null
  );
  const [timeoutReason, setTimeoutReason] = useState<'match' | 'move' | 'opening-abort' | null>(
    () => hydrated?.timeoutReason ?? null
  );

  const prevMovesLenRef = useRef(moves.length);
  const matchStartRef = useRef(hydrated?.matchStartedAt ?? Date.now());
  const playerElapsedRef = useRef(hydrated?.playerElapsedSec ?? 0);
  const skipFirstTurnResetRef = useRef(Boolean(hydrated));
  const lastSavedWallRef = useRef(Date.now());
  const notifiedOpeningAbortRef = useRef(false);

  const liveClockRef = useRef({
    playerClock,
    opponentClock,
    turnClock,
    isPlayerTurn,
    isOpeningFirstMove,
  });
  liveClockRef.current = {
    playerClock,
    opponentClock,
    turnClock,
    isPlayerTurn,
    isOpeningFirstMove,
  };

  const getClockSnapshot = useCallback((): PersistedClockSnapshot => {
    const c = liveClockRef.current;
    return {
      timeControl: timeControl ?? initialClock?.timeControl,
      playerClock: c.playerClock,
      opponentClock: c.opponentClock,
      turnClock: c.turnClock,
      isPlayerTurn: c.isPlayerTurn,
      openingMovePending: c.isOpeningFirstMove,
      matchStartedAt: matchStartRef.current,
      playerElapsedSec: playerElapsedRef.current,
      savedAt: Date.now(),
    };
  }, [timeControl, initialClock?.timeControl]);

  // Reset per-move timer whenever the active turn changes or a move is played:
  // 60 seconds during either side's opening first move, 120 seconds thereafter.
  // (Skip once on initial mount when hydrated from a saved match so remaining turn time is preserved.)
  useEffect(() => {
    if (!active || timedOutSide) return;
    if (skipFirstTurnResetRef.current) {
      skipFirstTurnResetRef.current = false;
      return;
    }
    setTurnClock(isOpeningFirstMove ? OPENING_MOVE_LIMIT_SECONDS : TURN_TIME_LIMIT_SECONDS);
  }, [isPlayerTurn, moves.length, active, timedOutSide, isOpeningFirstMove]);

  // Apply Fischer per-move increment (+5s / +10s) when a move is added (never on undo or reset)
  useEffect(() => {
    const prevLen = prevMovesLenRef.current;
    const curLen = moves.length;
    prevMovesLenRef.current = curLen;

    if (curLen > prevLen && preset.incrementSeconds > 0 && active) {
      const added = moves.slice(prevLen);
      let playerAdd = 0;
      let oppAdd = 0;
      for (const m of added) {
        if (m.actor === 'player') playerAdd += preset.incrementSeconds;
        else oppAdd += preset.incrementSeconds;
      }
      if (playerAdd > 0) setPlayerClock((c) => c + playerAdd);
      if (oppAdd > 0) setOpponentClock((c) => c + oppAdd);
    }
  }, [moves, preset.incrementSeconds, active]);

  // 1-second active side countdown (wall-clock aware so background tabs / sleep cannot freeze time)
  useEffect(() => {
    if (!active || timedOutSide) return;
    let lastTickAt = Date.now();

    const id = window.setInterval(() => {
      const now = Date.now();
      const deltaSec = Math.max(1, Math.floor((now - lastTickAt) / 1000));
      lastTickAt += deltaSec * 1000;

      if (isOpeningFirstMove) {
        // Opening first-move countdown (60s): pause main match clocks and only count down opening limit.
        setTurnClock((tc) => {
          const next = tc - deltaSec;
          if (next <= 0) {
            setTimeoutReason((prev) => prev ?? 'opening-abort');
            setTimedOutSide((prev) => prev ?? (isPlayerTurn ? 'player' : 'opponent'));
            return 0;
          }
          return next;
        });
        return;
      }

      if (isPlayerTurn) {
        playerElapsedRef.current += deltaSec;
        setPlayerClock((c) => {
          const next = c - deltaSec;
          if (next <= 0) {
            setTimeoutReason((prev) => prev ?? 'match');
            setTimedOutSide((prev) => prev ?? 'player');
            return 0;
          }
          return next;
        });
      } else {
        setOpponentClock((c) => {
          const next = c - deltaSec;
          if (next <= 0) {
            setTimeoutReason((prev) => prev ?? 'match');
            setTimedOutSide((prev) => prev ?? 'opponent');
            return 0;
          }
          return next;
        });
      }

      setTurnClock((tc) => {
        const next = tc - deltaSec;
        if (next <= 0) {
          setTimeoutReason((prev) => prev ?? 'move');
          setTimedOutSide((prev) => prev ?? (isPlayerTurn ? 'player' : 'opponent'));
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [active, isPlayerTurn, timedOutSide, isOpeningFirstMove]);

  // Immediately clear persisted match & notify App shell once an opening auto-abort fires
  useEffect(() => {
    if (timeoutReason !== 'opening-abort' || !timedOutSide) return;
    if (notifiedOpeningAbortRef.current) return;
    notifiedOpeningAbortRef.current = true;
    if (sessionId) {
      notifyOpeningAutoAbort(sessionId);
    } else {
      clearPersistedActiveMatch();
    }
  }, [timeoutReason, timedOutSide, sessionId]);

  // Broadcast live clock updates to the Resume Match UI & persist to localStorage
  useEffect(() => {
    if (!sessionId || !active || timedOutSide) return;
    const now = Date.now();
    const shouldWriteStorage = now - lastSavedWallRef.current >= 1900;
    if (shouldWriteStorage) {
      lastSavedWallRef.current = now;
    }
    updatePersistedMatchClock(
      sessionId,
      {
        timeControl: timeControl ?? initialClock?.timeControl,
        playerClock,
        opponentClock,
        turnClock,
        isPlayerTurn,
        openingMovePending: isOpeningFirstMove,
        matchStartedAt: matchStartRef.current,
        playerElapsedSec: playerElapsedRef.current,
        savedAt: now,
      },
      shouldWriteStorage
    );
  }, [
    sessionId,
    active,
    timedOutSide,
    playerClock,
    opponentClock,
    turnClock,
    isPlayerTurn,
    isOpeningFirstMove,
    timeControl,
    initialClock?.timeControl,
  ]);

  const resetClocks = useCallback(() => {
    bothSidesMovedRef.current = false;
    notifiedOpeningAbortRef.current = false;
    setPlayerClock(preset.baseSeconds);
    setOpponentClock(preset.baseSeconds);
    setTurnClock(OPENING_MOVE_LIMIT_SECONDS);
    setTimedOutSide(null);
    setTimeoutReason(null);
    prevMovesLenRef.current = 0;
    matchStartRef.current = Date.now();
    playerElapsedRef.current = 0;
    skipFirstTurnResetRef.current = false;
  }, [preset.baseSeconds]);

  const getElapsedMetrics = useCallback(() => {
    const totalSeconds = Math.max(1, Math.round((Date.now() - matchStartRef.current) / 1000));
    return {
      totalSeconds,
      playerSeconds: playerElapsedRef.current,
      durationText: formatExactDuration(totalSeconds),
    };
  }, []);

  const openingWarningActive =
    active &&
    !timedOutSide &&
    isOpeningFirstMove &&
    turnClock > 0 &&
    turnClock <= OPENING_MOVE_WARN_REMAINING_SECONDS;

  const openingAbortedSide = timeoutReason === 'opening-abort' ? timedOutSide : null;

  return {
    playerClock,
    opponentClock,
    turnClock,
    timedOutSide,
    timeoutReason,
    isOpeningFirstMove,
    openingWarningActive,
    openingAbortedSide,
    preset,
    resetClocks,
    getElapsedMetrics,
    getClockSnapshot,
  };
}
