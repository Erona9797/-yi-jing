import type { GameType, MatchRecord } from '../types';

/**
 * Maximum number of match history records retained per game type
 * (both in Firestore `/users/{uid}/records` and in local state).
 * Across 8 games, each user holds at most 160 compact match records.
 */
export const MAX_RECORDS_PER_GAME = 20;
export const MAX_TOTAL_RECORDS_ALL_GAMES = MAX_RECORDS_PER_GAME * 8;

export function getRecordSortTimestamp(
  record: Pick<MatchRecord, 'id' | 'createdAt' | 'date'>
): number {
  if (record.createdAt) {
    const parsed = Date.parse(record.createdAt);
    if (Number.isFinite(parsed)) return parsed;
  }
  const idMatch = record.id.match(/^rec-(\d{10,})$/);
  if (idMatch) return Number(idMatch[1]);
  if (record.date) {
    const parsed = Date.parse(record.date);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

export interface PrunedRecordsResult<T extends Pick<MatchRecord, 'id' | 'gameType' | 'createdAt' | 'date'>> {
  kept: T[];
  evicted: T[];
  evictedIds: string[];
}

/**
 * Deduplicates by `id`, sorts newest-first, and keeps at most `maxPerGame`
 * records for EACH `gameType` (20 per game), returning all evicted older records
 * so Firestore can delete them immediately and stay compact at scale.
 */
export function pruneRecordsPerGame<
  T extends Pick<MatchRecord, 'id' | 'gameType' | 'createdAt' | 'date'>,
>(records: readonly T[], maxPerGame = MAX_RECORDS_PER_GAME): PrunedRecordsResult<T> {
  const deduped = new Map<string, T>();
  for (const rec of records) {
    if (!rec || !rec.id) continue;
    const existing = deduped.get(rec.id);
    if (!existing) {
      deduped.set(rec.id, rec);
    } else if (!existing.createdAt && rec.createdAt) {
      deduped.set(rec.id, { ...existing, createdAt: rec.createdAt });
    }
  }

  const sorted = Array.from(deduped.values()).sort(
    (a, b) => getRecordSortTimestamp(b) - getRecordSortTimestamp(a)
  );

  const countByGame = new Map<GameType, number>();
  const kept: T[] = [];
  const evicted: T[] = [];

  for (const rec of sorted) {
    const count = countByGame.get(rec.gameType) ?? 0;
    if (count < maxPerGame) {
      countByGame.set(rec.gameType, count + 1);
      kept.push(rec);
    } else {
      evicted.push(rec);
    }
  }

  return {
    kept,
    evicted,
    evictedIds: evicted.map((r) => r.id),
  };
}
