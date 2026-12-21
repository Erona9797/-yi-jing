import { useCallback, useEffect, useRef, useState } from 'react';
import { getTimeControlPreset } from '../data/timeControls';
import type { ReviewMove, TimeControlId } from '../types';
import {
  computeLiveClockFromSnapshot,
  updatePersistedMatchClock,
  type PersistedClockSnapshot,
} from '../utils/activeMatchPersistence';
import { formatExactDuration } from '../utils/timeFormat';

export const TURN_TIME_LIMIT_SECONDS = 120; // 2 minutes max per single move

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

  const [playerClock, setPlayerClock] = useState(
    () => hydrated?.playerClock ?? preset.baseSeconds
  );
  const [opponentClock, setOpponentClock] = useState(
    () => hydrated?.opponentClock ?? preset.baseSeconds
  );
  const [turnClock, setTurnClock] = useState(
    () => hydrated?.turnClock ?? TURN_TIME_LIMIT_SECONDS
  );
  const [timedOutSide, setTimedOutSide] = useState<'player' | 'opponent' | null>(
    () => hydrated?.timedOutSide ?? null
  );
  const [timeoutReason, setTimeoutReason] = useState<'match' | 'move' | null>(
    () => hydrated?.timeoutReason ?? null
  );

  const prevMovesLenRef = useRef(moves.length);
  const matchStartRef = useRef(hydrated?.matchStartedAt ?? Date.now());
  const playerElapsedRef = useRef(hydrated?.playerElapsedSec ?? 0);
  const skipFirstTurnResetRef = useRef(Boolean(hydrated));
  const lastSavedWallRef = useRef(Date.now());

  const liveClockRef = useRef({
    playerClock,
    opponentClock,
    turnClock,
    isPlayerTurn,
  });
  liveClockRef.current = {
    playerClock,
    opponentClock,
    turnClock,
    isPlayerTurn,
  };

  const getClockSnapshot = useCallback((): PersistedClockSnapshot => {
    const c = liveClockRef.current;
    return {
      timeControl: timeControl ?? initialClock?.timeControl,
      playerClock: c.playerClock,
      opponentClock: c.opponentClock,
      turnClock: c.turnClock,
      isPlayerTurn: c.isPlayerTurn,
      matchStartedAt: matchStartRef.current,
      playerElapsedSec: playerElapsedRef.current,
      savedAt: Date.now(),
    };
  }, [timeControl, initialClock?.timeControl]);

  // Reset per-move 2-minute timer whenever the active turn changes or a move is played
  // (Skip once on initial mount when hydrated from a saved match so remaining turn time is preserved.)
  useEffect(() => {
    if (!active || timedOutSide) return;
    if (skipFirstTurnResetRef.current) {
      skipFirstTurnResetRef.current = false;
      return;
    }
    setTurnClock(TURN_TIME_LIMIT_SECONDS);
  }, [isPlayerTurn, moves.length, active, timedOutSide]);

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
  }, [active, isPlayerTurn, timedOutSide]);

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
    timeControl,
    initialClock?.timeControl,
  ]);

  const resetClocks = useCallback(() => {
    setPlayerClock(preset.baseSeconds);
    setOpponentClock(preset.baseSeconds);
    setTurnClock(TURN_TIME_LIMIT_SECONDS);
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

  return {
    playerClock,
    opponentClock,
    turnClock,
    timedOutSide,
    timeoutReason,
    preset,
    resetClocks,
    getElapsedMetrics,
    getClockSnapshot,
  };
}
