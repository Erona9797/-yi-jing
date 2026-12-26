import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import type { GameType } from '../types';

export type OccupancyScope =
  | 'player-match'
  | 'spectate-lobby'
  | 'spectate-watch'
  | 'remote-live';

export interface OccupiedIdentity {
  id?: string | null;
  nickname?: string | null;
  avatarUrl?: string | null;
}

export interface OccupiedMatchEntry {
  matchKey: string;
  gameType: GameType;
  players: OccupiedIdentity[];
}

export interface OccupiedIdentitySet {
  ids: Set<string>;
  nicknames: Set<string>;
  avatars: Set<string>;
}

export function normalizeIdentityId(id?: string | null): string {
  return typeof id === 'string' ? id.trim() : '';
}

export function normalizeIdentityName(name?: string | null): string {
  return typeof name === 'string' ? name.trim().toLowerCase() : '';
}

export function normalizeIdentityAvatar(avatarUrl?: string | null): string {
  return typeof avatarUrl === 'string' ? avatarUrl.trim() : '';
}

export function createEmptyOccupiedSet(): OccupiedIdentitySet {
  return {
    ids: new Set<string>(),
    nicknames: new Set<string>(),
    avatars: new Set<string>(),
  };
}

export function addIdentityToOccupiedSet(
  target: OccupiedIdentitySet,
  identity: OccupiedIdentity
): void {
  const id = normalizeIdentityId(identity.id);
  const nick = normalizeIdentityName(identity.nickname);
  const avatar = normalizeIdentityAvatar(identity.avatarUrl);
  if (id) target.ids.add(id);
  if (nick) target.nicknames.add(nick);
  if (avatar) target.avatars.add(avatar);
}

/**
 * Returns true if ANY of the identity's id, normalized nickname, or avatarUrl
 * is already occupied in another concurrent match.
 * Enforces the strict rule: one person (name + avatar + id) can never participate
 * in two concurrent matches across any game types.
 */
export function isIdentityInOccupiedSet(
  occupied: OccupiedIdentitySet,
  identity: OccupiedIdentity
): boolean {
  const id = normalizeIdentityId(identity.id);
  if (id && occupied.ids.has(id)) return true;

  const nick = normalizeIdentityName(identity.nickname);
  if (nick && occupied.nicknames.has(nick)) return true;

  const avatar = normalizeIdentityAvatar(identity.avatarUrl);
  if (avatar && occupied.avatars.has(avatar)) return true;

  return false;
}

const SCOPE_ENTRIES = new Map<OccupancyScope, OccupiedMatchEntry[]>();

export function setOccupancyForScope(
  scope: OccupancyScope,
  entries: OccupiedMatchEntry[]
): void {
  if (entries.length === 0) {
    SCOPE_ENTRIES.delete(scope);
    return;
  }
  SCOPE_ENTRIES.set(scope, entries);
}

export function clearOccupancyForScope(scope: OccupancyScope): void {
  SCOPE_ENTRIES.delete(scope);
}

/**
 * Builds an aggregated snapshot of every player (id, nickname, avatarUrl)
 * currently playing an active match across ALL 8 game types.
 */
export function getOccupiedIdentitySnapshot(options?: {
  excludeScope?: OccupancyScope;
  excludeScopes?: readonly OccupancyScope[];
  extraIdentities?: readonly OccupiedIdentity[];
}): OccupiedIdentitySet {
  const result = createEmptyOccupiedSet();
  const excluded = new Set<OccupancyScope>();
  if (options?.excludeScope) excluded.add(options.excludeScope);
  if (options?.excludeScopes) {
    for (const s of options.excludeScopes) excluded.add(s);
  }
  for (const [scope, entries] of SCOPE_ENTRIES.entries()) {
    if (excluded.has(scope)) continue;
    for (const entry of entries) {
      for (const player of entry.players) {
        addIdentityToOccupiedSet(result, player);
      }
    }
  }
  if (options?.extraIdentities) {
    for (const extra of options.extraIdentities) {
      addIdentityToOccupiedSet(result, extra);
    }
  }
  return result;
}

let lastRemoteFetchAt = 0;
let lastRemoteIdentities: OccupiedIdentity[] = [];
const REMOTE_CACHE_TTL_MS = 12_000;

/**
 * Queries currently playing Firestore `liveMatches` across all game types so that
 * real players or shared bots currently seated in remote active matches are never
 * double-booked into a second simultaneous match.
 */
export async function fetchRemoteLiveOccupiedIdentities(): Promise<OccupiedIdentity[]> {
  const now = Date.now();
  if (now - lastRemoteFetchAt < REMOTE_CACHE_TTL_MS) {
    return lastRemoteIdentities;
  }
  try {
    const q = query(
      collection(db, 'liveMatches'),
      where('status', '==', 'playing'),
      limit(40)
    );
    const snap = await getDocs(q);
    const entries: OccupiedMatchEntry[] = [];
    const flatIdentities: OccupiedIdentity[] = [];

    snap.docs.forEach((docSnap) => {
      const raw = docSnap.data() as Record<string, unknown>;
      const gameType = (typeof raw.gameType === 'string' ? raw.gameType : 'xiangqi') as GameType;
      const bp = (raw.bottomPlayer ?? null) as Record<string, unknown> | null;
      const tp = (raw.topPlayer ?? null) as Record<string, unknown> | null;
      const players: OccupiedIdentity[] = [];

      for (const seat of [bp, tp]) {
        if (!seat) continue;
        const identity: OccupiedIdentity = {
          id: typeof seat.uid === 'string' ? seat.uid : undefined,
          nickname: typeof seat.name === 'string' ? seat.name : undefined,
          avatarUrl: typeof seat.avatarUrl === 'string' ? seat.avatarUrl : undefined,
        };
        if (identity.id || identity.nickname || identity.avatarUrl) {
          players.push(identity);
          flatIdentities.push(identity);
        }
      }

      if (players.length > 0) {
        entries.push({
          matchKey: `remote-${docSnap.id}`,
          gameType,
          players,
        });
      }
    });

    lastRemoteFetchAt = now;
    lastRemoteIdentities = flatIdentities;
    setOccupancyForScope('remote-live', entries);
    return flatIdentities;
  } catch {
    return lastRemoteIdentities;
  }
}
