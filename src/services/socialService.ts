import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase';
import { sanitizeProfileTags } from '../data/profileTags';
import type {
  ChatMessageItem,
  ChatThreadItem,
  FriendRequestItem,
  FriendRequestSource,
  FriendshipItem,
  GameType,
  MessagePrivacy,
  ProfileSnippet,
  PublicPlayerProfile,
  UserProfile,
} from '../types';

export function getSortedPair(uidA: string, uidB: string): [string, string] {
  return uidA < uidB ? [uidA, uidB] : [uidB, uidA];
}

export function getPairId(uidA: string, uidB: string): string {
  const [a, b] = getSortedPair(uidA, uidB);
  return `${a}_${b}`;
}

export function getRequestId(fromUid: string, toUid: string): string {
  return `${fromUid}_${toUid}`;
}

export function isPlayerRecentlyOnline(profile?: Pick<PublicPlayerProfile, 'showOnlineStatus' | 'lastActiveAt'> | null): boolean {
  if (!profile || profile.showOnlineStatus === false || !profile.lastActiveAt) return false;
  const ts = Date.parse(profile.lastActiveAt);
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts <= 5 * 60 * 1000;
}

export function isPermissionDeniedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code?: string }).code) : '';
  const msg = error instanceof Error ? error.message : String(error);
  return code === 'permission-denied' || msg.includes('Missing or insufficient permissions');
}

function safeSnippet(profile: { name: string; avatarUrl?: string; rankTitle?: string }): ProfileSnippet {
  const rawAvatar = typeof profile.avatarUrl === 'string' ? profile.avatarUrl.trim() : '';
  // Never duplicate base64 data: avatars into social docs; UI resolves the latest avatar live from /publicProfiles/{uid}.
  const compactAvatar =
    rawAvatar && !rawAvatar.startsWith('data:') && rawAvatar.length <= 256 ? rawAvatar : '';
  return {
    name: (profile.name || '新進棋手').trim().slice(0, 40),
    avatarUrl: compactAvatar,
    rankTitle: (profile.rankTitle || '布網一段').trim().slice(0, 40),
  };
}

function normalizePublicProfile(uid: string, raw: Record<string, unknown>): PublicPlayerProfile {
  const name = String(raw.name || '新進棋手').slice(0, 40);
  const privacyRaw = String(raw.allowMessagesFrom || 'friends');
  const allowMessagesFrom: MessagePrivacy =
    privacyRaw === 'everyone' || privacyRaw === 'none' ? privacyRaw : 'friends';

  return {
    uid: String(raw.uid || uid),
    name,
    nameLower: String(raw.nameLower || name.toLowerCase()).slice(0, 40),
    avatarUrl: typeof raw.avatarUrl === 'string' ? raw.avatarUrl : '',
    rankTitle: String(raw.rankTitle || '布網一段').slice(0, 40),
    elo: Number.isFinite(Number(raw.elo)) ? Math.max(0, Math.min(4000, Number(raw.elo))) : 600,
    winRate: Math.max(0, Math.min(100, Number(raw.winRate) || 0)),
    totalGames: Math.max(0, Number(raw.totalGames) || 0),
    wins: Math.max(0, Number(raw.wins) || 0),
    unlockedBadges: Math.max(0, Number(raw.unlockedBadges) || 0),
    goldBadges: Math.max(0, Number(raw.goldBadges) || 0),
    silverBadges: Math.max(0, Number(raw.silverBadges) || 0),
    bronzeBadges: Math.max(0, Number(raw.bronzeBadges) || 0),
    preferredGame: typeof raw.preferredGame === 'string' ? raw.preferredGame : undefined,
    nationality: typeof raw.nationality === 'string' ? raw.nationality : undefined,
    bio: typeof raw.bio === 'string' ? raw.bio : undefined,
    tags: Array.isArray(raw.tags) ? sanitizeProfileTags(raw.tags) : undefined,
    gameRanks:
      raw.gameRanks && typeof raw.gameRanks === 'object'
        ? (raw.gameRanks as PublicPlayerProfile['gameRanks'])
        : undefined,
    allowFriendRequests: raw.allowFriendRequests !== false,
    allowMessagesFrom,
    showOnlineStatus: raw.showOnlineStatus !== false,
    lastActiveAt: typeof raw.lastActiveAt === 'string' ? raw.lastActiveAt : undefined,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

export async function fetchPublicProfile(uid: string): Promise<PublicPlayerProfile | null> {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, 'publicProfiles', uid));
    if (snap.exists()) {
      return normalizePublicProfile(snap.id, snap.data() as Record<string, unknown>);
    }
  } catch (err) {
    if (!isPermissionDeniedError(err)) {
      console.warn('fetchPublicProfile failed:', err);
    }
  }
  // Fallback to legacy leaderboard doc if player has not re-synced publicProfiles yet
  try {
    const lbSnap = await getDoc(doc(db, 'leaderboard', uid));
    if (lbSnap.exists()) {
      return normalizePublicProfile(lbSnap.id, lbSnap.data() as Record<string, unknown>);
    }
  } catch {
    // ignore fallback error
  }
  return null;
}

export async function listDiscoverablePlayers(
  excludeUid: string,
  maxCount = 60
): Promise<{ players: PublicPlayerProfile[]; permissionBlocked: boolean }> {
  let permissionBlocked = false;
  const merged = new Map<string, PublicPlayerProfile>();

  try {
    const q = query(
      collection(db, 'publicProfiles'),
      where('uid', '>=', ''),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      if (d.id === excludeUid) continue;
      merged.set(d.id, normalizePublicProfile(d.id, d.data() as Record<string, unknown>));
    }
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      permissionBlocked = true;
    } else {
      console.warn('listDiscoverablePlayers error:', err);
    }
  }

  // Merge any older registered accounts from /leaderboard that haven't logged in since publicProfiles rolled out
  try {
    const lbQ = query(collection(db, 'leaderboard'), limit(maxCount));
    const lbSnap = await getDocs(lbQ);
    for (const d of lbSnap.docs) {
      if (d.id === excludeUid || merged.has(d.id)) continue;
      merged.set(d.id, normalizePublicProfile(d.id, d.data() as Record<string, unknown>));
    }
  } catch {
    // ignore secondary fallback errors
  }

  const players = Array.from(merged.values()).sort((a, b) => {
    const aOnline = isPlayerRecentlyOnline(a) ? 1 : 0;
    const bOnline = isPlayerRecentlyOnline(b) ? 1 : 0;
    if (aOnline !== bOnline) return bOnline - aOnline;
    return b.elo - a.elo;
  });

  return { players, permissionBlocked };
}

export async function searchPlayersByNickname(
  rawQuery: string,
  excludeUid: string,
  maxCount = 25
): Promise<{ players: PublicPlayerProfile[]; permissionBlocked: boolean }> {
  const trimmed = rawQuery.trim();
  const qLower = trimmed.toLowerCase();
  if (!qLower) {
    return { players: [], permissionBlocked: false };
  }

  let permissionBlocked = false;
  const merged = new Map<string, PublicPlayerProfile>();
  const upperBound = `${qLower}\uf8ff`;

  // 1. Primary indexed prefix query on publicProfiles.nameLower (auto-indexed by Firestore for 100k+ users)
  try {
    const q = query(
      collection(db, 'publicProfiles'),
      where('nameLower', '>=', qLower),
      where('nameLower', '<=', upperBound),
      orderBy('nameLower'),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      if (d.id === excludeUid) continue;
      merged.set(d.id, normalizePublicProfile(d.id, d.data() as Record<string, unknown>));
    }
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      permissionBlocked = true;
    } else {
      console.warn('searchPlayersByNickname error:', err);
    }
  }

  // 2. Direct UID lookup when user pastes a full Firebase UID
  if (/^[a-zA-Z0-9_-]{20,128}$/.test(trimmed) && trimmed !== excludeUid && !merged.has(trimmed)) {
    const direct = await fetchPublicProfile(trimmed);
    if (direct && direct.uid !== excludeUid) {
      merged.set(direct.uid, direct);
    }
  }

  // 3. Lightweight legacy prefix fallback on /leaderboard for older accounts without publicProfiles yet
  if (merged.size < maxCount) {
    try {
      const lbQ = query(
        collection(db, 'leaderboard'),
        where('name', '>=', trimmed),
        where('name', '<=', `${trimmed}\uf8ff`),
        orderBy('name'),
        limit(Math.max(5, maxCount - merged.size))
      );
      const lbSnap = await getDocs(lbQ);
      for (const d of lbSnap.docs) {
        if (d.id === excludeUid || merged.has(d.id)) continue;
        merged.set(d.id, normalizePublicProfile(d.id, d.data() as Record<string, unknown>));
      }
    } catch {
      // ignore secondary fallback errors
    }
  }

  const players = Array.from(merged.values()).sort((a, b) => {
    const aExact = a.nameLower === qLower ? 1 : 0;
    const bExact = b.nameLower === qLower ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;
    const aOnline = isPlayerRecentlyOnline(a) ? 1 : 0;
    const bOnline = isPlayerRecentlyOnline(b) ? 1 : 0;
    if (aOnline !== bOnline) return bOnline - aOnline;
    return b.elo - a.elo;
  });

  return { players: players.slice(0, maxCount), permissionBlocked };
}

export async function findPlayerByNameOrUid(
  opponentName: string,
  opponentUid: string | undefined,
  excludeUid: string
): Promise<{ player: PublicPlayerProfile | null; permissionBlocked: boolean }> {
  if (opponentUid && opponentUid !== excludeUid) {
    const direct = await fetchPublicProfile(opponentUid);
    if (direct) return { player: direct, permissionBlocked: false };
  }

  const trimmed = opponentName.trim().toLowerCase();
  if (!trimmed) return { player: null, permissionBlocked: false };

  // First try scalable indexed prefix search across the full player directory
  const indexed = await searchPlayersByNickname(opponentName, excludeUid, 12);
  const exactIndexed = indexed.players.find(
    (p) => p.nameLower === trimmed || p.name.trim().toLowerCase() === trimmed
  );
  if (exactIndexed) {
    return { player: exactIndexed, permissionBlocked: indexed.permissionBlocked };
  }
  if (indexed.players.length > 0) {
    return { player: indexed.players[0], permissionBlocked: indexed.permissionBlocked };
  }

  // Fallback for legacy mid-string match if prefix query returned nothing
  const { players, permissionBlocked } = await listDiscoverablePlayers(excludeUid, 60);
  const partial = players.find(
    (p) => p.nameLower.includes(trimmed) || trimmed.includes(p.nameLower)
  );
  return { player: partial ?? null, permissionBlocked: permissionBlocked || indexed.permissionBlocked };
}

export async function touchUserPresence(uid: string, showOnlineStatus: boolean): Promise<void> {
  if (!uid) return;
  try {
    const now = new Date().toISOString();
    await updateDoc(doc(db, 'publicProfiles', uid), {
      showOnlineStatus,
      ...(showOnlineStatus ? { lastActiveAt: now } : {}),
      updatedAt: now,
    });
  } catch {
    // Doc might not exist yet before initial sync or rules not published; safe no-op
  }
}

export function subscribeFriendRequests(
  uid: string,
  onData: (items: FriendRequestItem[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'friendRequests'),
    where('participants', 'array-contains', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: FriendRequestItem[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: String(data.id || d.id),
            fromUid: String(data.fromUid || ''),
            toUid: String(data.toUid || ''),
            fromName: String(data.fromName || ''),
            fromAvatar: String(data.fromAvatar || ''),
            fromRank: String(data.fromRank || ''),
            toName: String(data.toName || ''),
            toAvatar: String(data.toAvatar || ''),
            toRank: String(data.toRank || ''),
            source: (data.source as FriendRequestSource) || 'search',
            status: (data.status as FriendRequestItem['status']) || 'pending',
            participants: (data.participants as [string, string]) || ['', ''],
            createdAt: String(data.createdAt || ''),
            updatedAt: String(data.updatedAt || ''),
          };
        })
        .sort((a, b) => (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt));
      onData(items);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export function subscribeFriendships(
  uid: string,
  onData: (items: FriendshipItem[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'friendships'),
    where('participants', 'array-contains', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: FriendshipItem[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: String(data.id || d.id),
            participants: (data.participants as [string, string]) || ['', ''],
            profiles: data.profiles as Record<string, ProfileSnippet> | undefined,
            createdAt: String(data.createdAt || ''),
            updatedAt: String(data.updatedAt || ''),
          };
        })
        .sort((a, b) => (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt));
      onData(items);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export function subscribeChatThreads(
  uid: string,
  onData: (items: ChatThreadItem[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'chats'),
    where('participants', 'array-contains', uid),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: ChatThreadItem[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: String(data.id || d.id),
            participants: (data.participants as [string, string]) || ['', ''],
            profiles: data.profiles as Record<string, ProfileSnippet> | undefined,
            lastMessage: typeof data.lastMessage === 'string' ? data.lastMessage : undefined,
            lastMessageAt: typeof data.lastMessageAt === 'string' ? data.lastMessageAt : undefined,
            lastSenderId: typeof data.lastSenderId === 'string' ? data.lastSenderId : undefined,
            lastReadAt: data.lastReadAt as Record<string, string> | undefined,
            createdAt: String(data.createdAt || ''),
            updatedAt: String(data.updatedAt || ''),
          };
        })
        .sort((a, b) =>
          (b.lastMessageAt || b.updatedAt || '').localeCompare(a.lastMessageAt || a.updatedAt || '')
        );
      onData(items);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export function subscribeChatMessages(
  chatId: string,
  onData: (items: ChatMessageItem[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(120)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: ChatMessageItem[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id || d.id),
          chatId: String(data.chatId || chatId),
          senderId: String(data.senderId || ''),
          senderName: String(data.senderName || ''),
          text: String(data.text || ''),
          type: data.type === 'invite' ? 'invite' : 'text',
          gameType: data.gameType as GameType | undefined,
          createdAt: String(data.createdAt || ''),
        };
      });
      onData(items);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export type FriendActionResult =
  | { ok: true; status: 'sent' | 'accepted' | 'already_friends' }
  | { ok: false; code: 'self' | 'disallowed' | 'permission_denied' | 'error'; message?: string };

export async function sendFriendRequestAction(params: {
  myUid: string;
  myProfile: UserProfile;
  target: PublicPlayerProfile;
  source: FriendRequestSource;
  existingFriendshipIds: Set<string>;
  incomingPendingFromTarget?: FriendRequestItem;
}): Promise<FriendActionResult> {
  const { myUid, myProfile, target, source, existingFriendshipIds, incomingPendingFromTarget } = params;
  if (!myUid || !target.uid || myUid === target.uid) {
    return { ok: false, code: 'self' };
  }

  const pairId = getPairId(myUid, target.uid);
  if (existingFriendshipIds.has(pairId)) {
    return { ok: true, status: 'already_friends' };
  }

  // If the other player already sent us a pending friend request, accept it immediately!
  if (incomingPendingFromTarget && incomingPendingFromTarget.status === 'pending') {
    const acceptRes = await acceptFriendRequestAction(incomingPendingFromTarget, myUid, myProfile);
    return acceptRes.ok ? { ok: true, status: 'accepted' } : acceptRes;
  }

  if (!target.allowFriendRequests) {
    return { ok: false, code: 'disallowed' };
  }

  const requestId = getRequestId(myUid, target.uid);
  const reqRef = doc(db, 'friendRequests', requestId);
  const now = new Date().toISOString();

  try {
    const existingSnap = await getDoc(reqRef);
    const mySnap = safeSnippet(myProfile);
    const targetSnap = safeSnippet(target);

    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as Partial<FriendRequestItem>;
      if (existingData.status === 'pending') {
        return { ok: true, status: 'sent' };
      }
      if (existingData.status === 'declined') {
        await updateDoc(reqRef, {
          status: 'pending',
          source,
          fromName: mySnap.name,
          fromAvatar: mySnap.avatarUrl,
          fromRank: mySnap.rankTitle,
          updatedAt: now,
        });
        return { ok: true, status: 'sent' };
      }
    }

    const payload: FriendRequestItem = {
      id: requestId,
      fromUid: myUid,
      toUid: target.uid,
      fromName: mySnap.name,
      fromAvatar: mySnap.avatarUrl,
      fromRank: mySnap.rankTitle,
      toName: targetSnap.name,
      toAvatar: targetSnap.avatarUrl,
      toRank: targetSnap.rankTitle,
      source,
      status: 'pending',
      participants: [myUid, target.uid],
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(reqRef, payload);
    return { ok: true, status: 'sent' };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      return { ok: false, code: 'permission_denied' };
    }
    return {
      ok: false,
      code: 'error',
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function acceptFriendRequestAction(
  request: FriendRequestItem,
  myUid: string,
  myProfile: UserProfile
): Promise<FriendActionResult> {
  const now = new Date().toISOString();
  const participants = getSortedPair(request.fromUid, request.toUid);
  const pairId = `${participants[0]}_${participants[1]}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'friendRequests', request.id), {
      status: 'accepted',
      updatedAt: now,
    });

    const mySnap = safeSnippet(myProfile);
    const otherUid = request.fromUid === myUid ? request.toUid : request.fromUid;
    const otherSnap: ProfileSnippet =
      request.fromUid === myUid
        ? safeSnippet({
            name: request.toName,
            avatarUrl: request.toAvatar,
            rankTitle: request.toRank,
          })
        : safeSnippet({
            name: request.fromName,
            avatarUrl: request.fromAvatar,
            rankTitle: request.fromRank,
          });

    const friendshipPayload: FriendshipItem = {
      id: pairId,
      participants,
      profiles: {
        [myUid]: mySnap,
        [otherUid]: otherSnap,
      },
      createdAt: now,
      updatedAt: now,
    };

    batch.set(doc(db, 'friendships', pairId), friendshipPayload);
    await batch.commit();
    return { ok: true, status: 'accepted' };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      return { ok: false, code: 'permission_denied' };
    }
    return {
      ok: false,
      code: 'error',
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function declineFriendRequestAction(requestId: string): Promise<boolean> {
  try {
    await updateDoc(doc(db, 'friendRequests', requestId), {
      status: 'declined',
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.warn('declineFriendRequest failed:', err);
    return false;
  }
}

export async function cancelFriendRequestAction(requestId: string): Promise<boolean> {
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
    return true;
  } catch (err) {
    console.warn('cancelFriendRequest failed:', err);
    return false;
  }
}

export async function removeFriendshipAction(friendshipId: string): Promise<boolean> {
  try {
    await deleteDoc(doc(db, 'friendships', friendshipId));
    return true;
  } catch (err) {
    console.warn('removeFriendship failed:', err);
    return false;
  }
}

export function canUserMessageTarget(
  target: Pick<PublicPlayerProfile, 'allowMessagesFrom'> | null | undefined,
  isFriend: boolean
): { allowed: boolean; reason?: 'friends_only' | 'disabled' } {
  if (!target) return { allowed: isFriend, reason: isFriend ? undefined : 'friends_only' };
  if (target.allowMessagesFrom === 'none') {
    return { allowed: false, reason: 'disabled' };
  }
  if (target.allowMessagesFrom === 'friends' && !isFriend) {
    return { allowed: false, reason: 'friends_only' };
  }
  return { allowed: true };
}

export async function sendDirectMessageAction(params: {
  myUid: string;
  myProfile: UserProfile;
  target: PublicPlayerProfile;
  text: string;
  type?: 'text' | 'invite';
  gameType?: GameType;
  existingChat?: ChatThreadItem | null;
  isFriend: boolean;
}): Promise<{ ok: true; chatId: string } | { ok: false; code: 'empty' | 'disallowed' | 'permission_denied' | 'error' }> {
  const { myUid, myProfile, target, type = 'text', gameType, existingChat, isFriend } = params;
  const trimmed = params.text.trim().slice(0, 500);
  if (!trimmed) return { ok: false, code: 'empty' };

  const perm = canUserMessageTarget(target, isFriend);
  if (!perm.allowed) return { ok: false, code: 'disallowed' };

  const participants = getSortedPair(myUid, target.uid);
  const chatId = `${participants[0]}_${participants[1]}`;
  const now = new Date().toISOString();
  const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const mySnap = safeSnippet(myProfile);
  const targetSnap = safeSnippet(target);

  const chatRef = doc(db, 'chats', chatId);
  const msgRef = doc(db, 'chats', chatId, 'messages', msgId);

  const nextProfiles: Record<string, ProfileSnippet> = {
    ...(existingChat?.profiles ?? {}),
    [myUid]: mySnap,
    [target.uid]: targetSnap,
  };

  const nextLastReadAt: Record<string, string> = {
    ...(existingChat?.lastReadAt ?? {}),
    [myUid]: now,
  };

  try {
    const batch = writeBatch(db);
    if (existingChat) {
      batch.update(chatRef, {
        profiles: nextProfiles,
        lastMessage: trimmed,
        lastMessageAt: now,
        lastSenderId: myUid,
        lastReadAt: nextLastReadAt,
        updatedAt: now,
      });
    } else {
      const threadDoc: ChatThreadItem = {
        id: chatId,
        participants,
        profiles: nextProfiles,
        lastMessage: trimmed,
        lastMessageAt: now,
        lastSenderId: myUid,
        lastReadAt: nextLastReadAt,
        createdAt: now,
        updatedAt: now,
      };
      batch.set(chatRef, threadDoc);
    }

    const msgPayload: Record<string, unknown> = {
      id: msgId,
      chatId,
      senderId: myUid,
      senderName: mySnap.name,
      text: trimmed,
      type,
      createdAt: now,
    };
    if (type === 'invite' && gameType) {
      msgPayload.gameType = gameType;
    }

    batch.set(msgRef, msgPayload);
    await batch.commit();
    return { ok: true, chatId };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      return { ok: false, code: 'permission_denied' };
    }
    console.warn('sendDirectMessage failed:', err);
    return { ok: false, code: 'error' };
  }
}

export async function markChatThreadReadAction(
  chatId: string,
  myUid: string,
  existingLastReadAt?: Record<string, string>
): Promise<void> {
  if (!chatId || !myUid) return;
  const now = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'chats', chatId), {
      lastReadAt: {
        ...(existingLastReadAt ?? {}),
        [myUid]: now,
      },
      updatedAt: now,
    });
  } catch {
    // non-critical read marker update
  }
}
