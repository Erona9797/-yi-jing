import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ActivityItem,
  GameProfileStats,
  GameType,
  MatchRecord,
  RankBadge,
  UserProfile,
  UserSettings,
} from '../types';
import type { CloudBotLearningSnapshot } from '../utils/botSelfLearning';
import { MAX_RECORDS_PER_GAME, pruneRecordsPerGame } from '../utils/recordRetention';
import { sanitizeProfileTags } from '../data/profileTags';
import { normalizeNickname, normalizeNicknameLower } from './usernameService';

export interface CloudUserPayload {
  uid: string;
  profile: UserProfile;
  gameStats: Record<GameType, GameProfileStats>;
  settings: UserSettings;
  badges: RankBadge[];
  activities: ActivityItem[];
  completedLessons: string[];
  updatedAt: string;
}

export interface LoadedCloudState {
  account: Partial<CloudUserPayload> | null;
  records: MatchRecord[];
}

const MAX_CLOUD_AVATAR_CHARS = 48_000;
const MAX_CLOUD_ACTIVITIES = 10;

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

/**
 * Keeps ONLY the latest user identity (name, avatar) and latest summary score/totals.
 * Strips historical score deltas (`weeklyEloDelta`, `weeklyGamesDelta`) so Firestore
 * stores strictly the latest state per user.
 */
function sanitizeProfileForCloud(profile: UserProfile) {
  const validGenders = ['male', 'female', 'other', 'prefer_not_to_say'];
  const rawAvatar = typeof profile.avatarUrl === 'string' ? profile.avatarUrl.trim() : '';
  return stripUndefined({
    name: normalizeNickname(profile.name || '新進棋手') || '新進棋手',
    rankTitle: (profile.rankTitle || '布網一段').trim().slice(0, 40),
    preferredGame: (profile.preferredGame || '').trim().slice(0, 40),
    avatarUrl: rawAvatar && rawAvatar.length <= MAX_CLOUD_AVATAR_CHARS ? rawAvatar : '',
    registeredDate: profile.registeredDate ? profile.registeredDate.trim().slice(0, 20) : undefined,
    birthday: profile.birthday ? profile.birthday.trim().slice(0, 20) : undefined,
    gender:
      profile.gender && validGenders.includes(profile.gender) ? profile.gender : undefined,
    nationality: profile.nationality ? profile.nationality.trim().slice(0, 40) : undefined,
    bio: profile.bio ? profile.bio.trim().slice(0, 160) : undefined,
    tags: sanitizeProfileTags(profile.tags),
    elo: Math.max(0, Math.min(4000, Number(profile.elo) || 0)),
    winRate: Math.max(0, Math.min(100, Number(profile.winRate) || 0)),
    totalGames: Math.max(0, Number(profile.totalGames) || 0),
    wins: Math.max(0, Number(profile.wins) || 0),
  });
}

/**
 * Keeps ONLY latest numeric stats per gameType.
 * Omits static UI metadata (`name`, `shortName`, `subtitle`, `imageUrl`) and historical
 * score fields (`peakElo`, `weeklyEloDelta`, `weeklyGamesDelta`).
 */
function sanitizeGameStatsForCloud(gameStats: Record<GameType, GameProfileStats>) {
  const out: Record<string, Record<string, unknown>> = {};
  for (const [gKey, st] of Object.entries(gameStats || {})) {
    if (!st) continue;
    const numericElo = Number(st.elo);
    out[gKey] = stripUndefined({
      gameType: st.gameType || gKey,
      elo: Number.isFinite(numericElo) ? Math.max(0, Math.min(4000, numericElo)) : 600,
      rankTitle: (st.rankTitle || '布網一段').trim().slice(0, 40),
      totalGames: Math.max(0, Number(st.totalGames) || 0),
      wins: Math.max(0, Number(st.wins) || 0),
      losses: Math.max(0, Number(st.losses) || 0),
      draws: Math.max(0, Number(st.draws) || 0),
      winRate: Math.max(0, Math.min(100, Number(st.winRate) || 0)),
      currentStreak: Math.max(0, Number(st.currentStreak) || 0),
      bestStreak: Math.max(0, Number(st.bestStreak) || 0),
      cultivationUnlocked: Boolean(st.cultivationUnlocked),
    });
  }
  return out;
}

/**
 * Omits `customLogoUrl` from per-user cloud storage (global branding lives in `/siteConfig/global`,
 * while user-uploaded preview overrides stay local-only to avoid duplicating 200+ KB per user).
 */
function sanitizeSettingsForCloud(settings: UserSettings) {
  const { customLogoUrl: _omitLocalLogo, ...rest } = settings;
  return stripUndefined({
    ...rest,
    cloudSynced: true,
  });
}

/**
 * Never stores base64 `data:` avatars or historical Elo snapshots inside match records:
 * bots resolve portraits locally from the bot pool and human opponents resolve their latest
 * avatar & name from `/publicProfiles/{opponentUid}`.
 */
function sanitizeRecord(uid: string, record: MatchRecord) {
  const rawOppAvatar = typeof record.opponentAvatar === 'string' ? record.opponentAvatar.trim() : '';
  const compactOppAvatar =
    rawOppAvatar && !rawOppAvatar.startsWith('data:') && rawOppAvatar.length <= 256
      ? rawOppAvatar
      : '';

  const compactMoves = Array.isArray(record.moves)
    ? record.moves.slice(0, 400).map((m, idx) => ({
        ply: Number.isFinite(Number(m.ply)) ? Number(m.ply) : idx + 1,
        notation: String(m.notation || '').slice(0, 40),
        actor: m.actor === 'opponent' ? 'opponent' : 'player',
      }))
    : [];

  return stripUndefined({
    id: record.id.slice(0, 128),
    uid,
    gameType: record.gameType,
    title: (record.title || '').slice(0, 120),
    matchTitle: (record.matchTitle || '').slice(0, 120),
    opponentUid: record.opponentUid ? record.opponentUid.slice(0, 128) : undefined,
    opponentName: (record.opponentName || '對手').slice(0, 64),
    opponentRank: (record.opponentRank || '').slice(0, 64),
    opponentAvatar: compactOppAvatar,
    date: (record.date || '').slice(0, 32),
    duration: (record.duration || '').slice(0, 32),
    result: record.result,
    eloDelta: Number(record.eloDelta) || 0,
    totalMoves: Math.max(0, Math.min(1000, Number(record.totalMoves) || 0)),
    playerSideLabel: (record.playerSideLabel || '').slice(0, 80),
    bookmarked: Boolean(record.bookmarked),
    moves: compactMoves,
    createdAt: record.createdAt || new Date().toISOString(),
  });
}

/**
 * Batch-deletes older evicted match records from `/users/{uid}/records` so Firestore
 * strictly retains at most 20 records per gameType per user.
 */
export async function deleteMatchRecordsFromCloud(
  uid: string,
  recordIds: readonly string[]
): Promise<void> {
  if (!uid || recordIds.length === 0) return;
  const uniqueIds = Array.from(new Set(recordIds.filter((id) => Boolean(id && id.trim()))));
  if (uniqueIds.length === 0) return;

  try {
    let batch = writeBatch(db);
    let count = 0;
    for (const recordId of uniqueIds) {
      batch.delete(doc(db, 'users', uid, 'records', recordId));
      count++;
      if (count >= 400) {
        await batch.commit();
        batch = writeBatch(db);
        count = 0;
      }
    }
    if (count > 0) {
      await batch.commit();
    }
  } catch (error) {
    // Non-fatal cleanup error (will be retried on next save/load)
    console.warn('deleteMatchRecordsFromCloud skipped:', error);
  }
}

export async function loadUserCloudState(uid: string): Promise<LoadedCloudState> {
  const userPath = `users/${uid}`;
  const recordsPath = `users/${uid}/records`;

  let account: Partial<CloudUserPayload> | null = null;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      account = snap.data() as Partial<CloudUserPayload>;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  let records: MatchRecord[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'records'),
      orderBy('createdAt', 'desc'),
      limit(320)
    );
    const snap = await getDocs(q);
    const rawRecords: MatchRecord[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: String(data.id || d.id),
        gameType: data.gameType as GameType,
        title: String(data.title || ''),
        matchTitle: String(data.matchTitle || ''),
        opponentUid: data.opponentUid ? String(data.opponentUid) : undefined,
        opponentName: String(data.opponentName || ''),
        opponentRank: String(data.opponentRank || ''),
        opponentAvatar: String(data.opponentAvatar || ''),
        date: String(data.date || ''),
        duration: String(data.duration || ''),
        result: (data.result as 'win' | 'loss' | 'draw') || 'draw',
        eloDelta: Number(data.eloDelta) || 0,
        totalMoves: Number(data.totalMoves) || 0,
        playerSideLabel: String(data.playerSideLabel || ''),
        bookmarked: Boolean(data.bookmarked),
        moves: Array.isArray(data.moves) ? (data.moves as MatchRecord['moves']) : [],
        createdAt: typeof data.createdAt === 'string' ? data.createdAt : undefined,
      };
    });

    // Strictly enforce at most 20 records per gameType and automatically purge overflow from Firestore
    const { kept, evictedIds } = pruneRecordsPerGame(rawRecords, MAX_RECORDS_PER_GAME);
    records = kept;
    if (evictedIds.length > 0) {
      void deleteMatchRecordsFromCloud(uid, evictedIds);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, recordsPath);
  }

  return { account, records };
}

/**
 * Serializes ONLY compact progress fields for active/progressed badges so Firestore
 * `users/{uid}.badges` stays tiny and strictly within the live rules cap (`<= 64`).
 * Static badge titles/subtitles/thresholds are rebuilt locally from `BADGE_INSTANCE_TEMPLATES`.
 */
function serializeBadgesForCloud(badges: RankBadge[]): unknown[] {
  const active = badges
    .filter((b) => b.unlocked || b.everUnlocked || b.progressValue > 0 || b.tier !== 'locked')
    .map((b) =>
      stripUndefined({
        id: b.id,
        gameType: b.gameType,
        tier: b.tier,
        progressValue: b.progressValue,
        unlocked: Boolean(b.unlocked),
        unlockedDate: b.unlockedDate,
        everUnlocked: Boolean(b.everUnlocked),
        highestTier: b.highestTier,
        lostDate: b.lostDate,
      })
    );
  if (active.length <= 64) {
    return active;
  }
  const head = active.slice(0, 63);
  const overflow = active.slice(63);
  return [...head, { id: '__overflow_badges_v1__', items: overflow }];
}

export async function saveUserAccountToCloud(
  uid: string,
  payload: {
    profile: UserProfile;
    gameStats: Record<GameType, GameProfileStats>;
    settings: UserSettings;
    badges: RankBadge[];
    activities: ActivityItem[];
    completedLessons: string[];
  }
): Promise<string> {
  const now = new Date().toISOString();
  const safeProfile = sanitizeProfileForCloud(payload.profile);
  const safeGameStats = sanitizeGameStatsForCloud(payload.gameStats);
  const safeSettings = sanitizeSettingsForCloud(payload.settings);

  const userDoc = stripUndefined({
    uid,
    profile: safeProfile,
    gameStats: safeGameStats,
    settings: safeSettings,
    badges: serializeBadgesForCloud(payload.badges),
    activities: payload.activities.slice(0, MAX_CLOUD_ACTIVITIES),
    completedLessons: payload.completedLessons.slice(0, 200),
    updatedAt: now,
  });

  // Full overwrite (no merge) cleanly removes any legacy historical fields or old avatars
  const userPath = `users/${uid}`;
  try {
    await setDoc(doc(db, 'users', uid), userDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  const leaderboardPath = `leaderboard/${uid}`;
  const leaderboardDoc = stripUndefined({
    uid,
    name: safeProfile.name,
    avatarUrl: safeProfile.avatarUrl,
    rankTitle: safeProfile.rankTitle,
    elo: safeProfile.elo,
    winRate: safeProfile.winRate,
    totalGames: safeProfile.totalGames,
    preferredGame: safeProfile.preferredGame,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'leaderboard', uid), leaderboardDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, leaderboardPath);
  }

  // Sync PII-free public player directory (latest score, latest name, latest avatar only)
  const badgesList = Array.isArray(payload.badges) ? payload.badges : [];
  const unlockedBadges = Math.min(64, badgesList.filter((b) => b.unlocked).length);
  const goldBadges = Math.min(64, badgesList.filter((b) => b.tier === 'gold').length);
  const silverBadges = Math.min(64, badgesList.filter((b) => b.tier === 'silver').length);
  const bronzeBadges = Math.min(64, badgesList.filter((b) => b.tier === 'bronze').length);

  const gameRanks: Record<string, { elo: number; rankTitle: string; totalGames: number; winRate: number }> = {};
  for (const [gKey, st] of Object.entries(payload.gameStats || {})) {
    if (st) {
      const numericElo = Number(st.elo);
      gameRanks[gKey] = {
        elo: Number.isFinite(numericElo) ? Math.max(0, Math.min(4000, numericElo)) : 600,
        rankTitle: (st.rankTitle || '布網一段').slice(0, 40),
        totalGames: Math.max(0, Number(st.totalGames) || 0),
        winRate: Math.max(0, Math.min(100, Number(st.winRate) || 0)),
      };
    }
  }

  const validMsgPrivacy =
    safeSettings.allowMessagesFrom === 'everyone' ||
    safeSettings.allowMessagesFrom === 'friends' ||
    safeSettings.allowMessagesFrom === 'none'
      ? safeSettings.allowMessagesFrom
      : 'friends';

  const publicProfileDoc = stripUndefined({
    uid,
    name: safeProfile.name,
    nameLower: normalizeNicknameLower(safeProfile.name) || safeProfile.name.toLowerCase().slice(0, 40),
    avatarUrl: safeProfile.avatarUrl,
    rankTitle: safeProfile.rankTitle,
    elo: safeProfile.elo,
    winRate: safeProfile.winRate,
    totalGames: safeProfile.totalGames,
    wins: safeProfile.wins,
    unlockedBadges,
    goldBadges,
    silverBadges,
    bronzeBadges,
    preferredGame: safeProfile.preferredGame || undefined,
    nationality: safeProfile.nationality || undefined,
    bio: safeProfile.bio || undefined,
    tags: safeProfile.tags && safeProfile.tags.length > 0 ? safeProfile.tags : undefined,
    gameRanks,
    allowFriendRequests: safeSettings.allowFriendRequests !== false,
    allowMessagesFrom: validMsgPrivacy,
    showOnlineStatus: safeSettings.showOnlineStatus !== false,
    lastActiveAt: safeSettings.showOnlineStatus !== false ? now : undefined,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, 'publicProfiles', uid), publicProfileDoc);
  } catch (error) {
    if ('tags' in publicProfileDoc) {
      try {
        const { tags: _omitTags, ...fallbackDoc } = publicProfileDoc;
        await setDoc(doc(db, 'publicProfiles', uid), fallbackDoc);
        return now;
      } catch (fallbackError) {
        console.warn('publicProfiles sync skipped:', fallbackError);
        return now;
      }
    }
    // Do not fail core account save if user has not yet published updated publicProfiles rules
    console.warn('publicProfiles sync skipped:', error);
  }

  return now;
}

export async function saveMatchRecordToCloud(
  uid: string,
  record: MatchRecord,
  evictedRecordIds?: readonly string[]
): Promise<void> {
  const path = `users/${uid}/records/${record.id}`;
  const docData = sanitizeRecord(uid, record);
  try {
    await setDoc(doc(db, 'users', uid, 'records', record.id), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  if (evictedRecordIds && evictedRecordIds.length > 0) {
    await deleteMatchRecordsFromCloud(uid, evictedRecordIds);
  }
}

export async function updateRecordBookmarkInCloud(
  uid: string,
  recordId: string,
  bookmarked: boolean
): Promise<void> {
  const path = `users/${uid}/records/${recordId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'records', recordId), { bookmarked });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadBotLearningFromCloud(
  uid: string
): Promise<CloudBotLearningSnapshot | null> {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'botMemory', 'state'));
    if (!snap.exists()) return null;
    return snap.data() as CloudBotLearningSnapshot;
  } catch (error) {
    // Graceful silent fallback if user has not published updated firestore.rules yet
    console.warn('botMemory cloud load skipped:', error);
    return null;
  }
}

export async function saveBotLearningToCloud(
  uid: string,
  snapshot: CloudBotLearningSnapshot
): Promise<boolean> {
  if (!uid) return false;
  try {
    await setDoc(doc(db, 'users', uid, 'botMemory', 'state'), stripUndefined(snapshot));
    return true;
  } catch (error) {
    // Graceful silent fallback so match saving & Elo sync never fail before rules are published
    console.warn('botMemory cloud save skipped:', error);
    return false;
  }
}
