import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChatThreadItem,
  FriendRequestItem,
  FriendRequestSource,
  FriendshipItem,
  GameType,
  PublicPlayerProfile,
  UserProfile,
  UserSettings,
} from '../types';
import {
  acceptFriendRequestAction,
  cancelFriendRequestAction,
  declineFriendRequestAction,
  fetchPublicProfile,
  getPairId,
  isPermissionDeniedError,
  markChatThreadReadAction,
  removeFriendshipAction,
  searchPlayersByNickname,
  sendDirectMessageAction,
  sendFriendRequestAction,
  subscribeChatThreads,
  subscribeFriendRequests,
  subscribeFriendships,
  touchUserPresence,
} from '../services/socialService';
import { normalizeSoundStyle, soundEngine } from '../utils/sound';

export function useSocial(params: {
  uid: string | null;
  profile: UserProfile;
  settings: UserSettings;
  activeChatId: string | null;
}) {
  const { uid, profile, settings, activeChatId } = params;

  const [friendRequests, setFriendRequests] = useState<FriendRequestItem[]>([]);
  const [friendships, setFriendships] = useState<FriendshipItem[]>([]);
  const [chatThreads, setChatThreads] = useState<ChatThreadItem[]>([]);
  const [discoverPlayers, setDiscoverPlayers] = useState<PublicPlayerProfile[]>([]);
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [profileCache, setProfileCache] = useState<Record<string, PublicPlayerProfile>>({});
  const [rulesSetupNeeded, setRulesSetupNeeded] = useState(false);

  const prevChatStampRef = useRef<Record<string, string>>({});
  const initialThreadsLoadedRef = useRef(false);
  const discoverSearchSeqRef = useRef(0);
  const lastDiscoverQueryRef = useRef('');

  // Reset state cleanly on sign-out or account switch
  useEffect(() => {
    setFriendRequests([]);
    setFriendships([]);
    setChatThreads([]);
    setDiscoverPlayers([]);
    setRulesSetupNeeded(false);
    prevChatStampRef.current = {};
    initialThreadsLoadedRef.current = false;
  }, [uid]);

  // Real-time subscriptions for requests, friendships, and chat threads
  useEffect(() => {
    if (!uid) return;

    const handleErr = (err: unknown) => {
      if (isPermissionDeniedError(err)) {
        setRulesSetupNeeded(true);
      }
    };

    const unsubReq = subscribeFriendRequests(
      uid,
      (items) => {
        setRulesSetupNeeded(false);
        setFriendRequests(items);
      },
      handleErr
    );
    const unsubFriends = subscribeFriendships(
      uid,
      (items) => {
        setRulesSetupNeeded(false);
        setFriendships(items);
      },
      handleErr
    );
    const unsubChats = subscribeChatThreads(
      uid,
      (items) => {
        setRulesSetupNeeded(false);
        setChatThreads(items);
      },
      handleErr
    );

    return () => {
      unsubReq();
      unsubFriends();
      unsubChats();
    };
  }, [uid]);

  // Play gentle incoming chat sound when a new message arrives from another player
  useEffect(() => {
    if (!uid) return;
    if (!initialThreadsLoadedRef.current) {
      const initial: Record<string, string> = {};
      for (const th of chatThreads) {
        if (th.lastMessageAt) initial[th.id] = th.lastMessageAt;
      }
      prevChatStampRef.current = initial;
      initialThreadsLoadedRef.current = true;
      return;
    }

    let hasIncoming = false;
    for (const th of chatThreads) {
      const prevStamp = prevChatStampRef.current[th.id];
      if (
        th.lastMessageAt &&
        th.lastMessageAt !== prevStamp &&
        th.lastSenderId &&
        th.lastSenderId !== uid &&
        th.id !== activeChatId
      ) {
        hasIncoming = true;
      }
      if (th.lastMessageAt) {
        prevChatStampRef.current[th.id] = th.lastMessageAt;
      }
    }

    if (hasIncoming && settings.chatSoundEnabled !== false && settings.volume > 0) {
      soundEngine.play('chatMessage', {
        enabled: true,
        volume: Math.min(160, Math.max(50, settings.volume)),
        style: normalizeSoundStyle(settings.soundStyle),
      });
    }
  }, [chatThreads, uid, activeChatId, settings.chatSoundEnabled, settings.volume, settings.soundStyle]);

  // Keep lightweight online presence updated on focus/login (throttled every 2.5 minutes)
  useEffect(() => {
    if (!uid) return;
    const showOnline = settings.showOnlineStatus !== false;
    void touchUserPresence(uid, showOnline);
    if (!showOnline) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void touchUserPresence(uid, true);
      }
    }, 150_000);
    return () => window.clearInterval(timer);
  }, [uid, settings.showOnlineStatus]);

  // Hydrate live public profiles for friends & chat partners
  useEffect(() => {
    if (!uid) return;
    const partnerUids = new Set<string>();
    for (const f of friendships) {
      const other = f.participants.find((p) => p !== uid);
      if (other) partnerUids.add(other);
    }
    for (const c of chatThreads) {
      const other = c.participants.find((p) => p !== uid);
      if (other) partnerUids.add(other);
    }

    const missing = Array.from(partnerUids).filter((id) => !profileCache[id]);
    if (missing.length === 0) return;

    let cancelled = false;
    void (async () => {
      const fetched: Record<string, PublicPlayerProfile> = {};
      await Promise.all(
        missing.slice(0, 25).map(async (targetUid) => {
          const p = await fetchPublicProfile(targetUid);
          if (p) fetched[targetUid] = p;
        })
      );
      if (!cancelled && Object.keys(fetched).length > 0) {
        setProfileCache((prev) => ({ ...prev, ...fetched }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [uid, friendships, chatThreads, profileCache]);

  const searchDiscoverPlayers = useCallback(
    async (rawQuery: string) => {
      const trimmed = rawQuery.trim();
      lastDiscoverQueryRef.current = trimmed;
      const reqId = ++discoverSearchSeqRef.current;

      if (!uid || !trimmed) {
        setDiscoverPlayers([]);
        setDiscoverLoading(false);
        return;
      }

      setDiscoverLoading(true);
      try {
        const res = await searchPlayersByNickname(trimmed, uid, 25);
        if (reqId !== discoverSearchSeqRef.current) return;
        if (res.permissionBlocked) {
          setRulesSetupNeeded(true);
        }
        setDiscoverPlayers(res.players);
        if (res.players.length > 0) {
          setProfileCache((prev) => {
            const next = { ...prev };
            for (const p of res.players) next[p.uid] = p;
            return next;
          });
        }
      } finally {
        if (reqId === discoverSearchSeqRef.current) {
          setDiscoverLoading(false);
        }
      }
    },
    [uid]
  );

  const refreshDiscoverPlayers = useCallback(async () => {
    await searchDiscoverPlayers(lastDiscoverQueryRef.current);
  }, [searchDiscoverPlayers]);

  const refreshPlayerProfile = useCallback(async (targetUid: string): Promise<PublicPlayerProfile | null> => {
    const fresh = await fetchPublicProfile(targetUid);
    if (fresh) {
      setProfileCache((prev) => ({ ...prev, [fresh.uid]: fresh }));
    }
    return fresh;
  }, []);

  const incomingRequests = useMemo(
    () => friendRequests.filter((r) => r.toUid === uid && r.status === 'pending'),
    [friendRequests, uid]
  );

  const outgoingRequests = useMemo(
    () => friendRequests.filter((r) => r.fromUid === uid && r.status === 'pending'),
    [friendRequests, uid]
  );

  const friendshipIdSet = useMemo(() => new Set(friendships.map((f) => f.id)), [friendships]);

  const isFriendWith = useCallback(
    (targetUid: string) => {
      if (!uid || !targetUid) return false;
      return friendshipIdSet.has(getPairId(uid, targetUid));
    },
    [uid, friendshipIdSet]
  );

  const getRelationship = useCallback(
    (targetUid: string): {
      status: 'self' | 'friends' | 'incoming_pending' | 'outgoing_pending' | 'none';
      request?: FriendRequestItem;
      friendship?: FriendshipItem;
    } => {
      if (!uid || !targetUid || targetUid === uid) return { status: 'self' };
      const pairId = getPairId(uid, targetUid);
      const friendship = friendships.find((f) => f.id === pairId);
      if (friendship) return { status: 'friends', friendship };

      const incoming = incomingRequests.find((r) => r.fromUid === targetUid);
      if (incoming) return { status: 'incoming_pending', request: incoming };

      const outgoing = outgoingRequests.find((r) => r.toUid === targetUid);
      if (outgoing) return { status: 'outgoing_pending', request: outgoing };

      return { status: 'none' };
    },
    [uid, friendships, incomingRequests, outgoingRequests]
  );

  const unreadChatCount = useMemo(() => {
    if (!uid) return 0;
    return chatThreads.filter((th) => {
      if (!th.lastMessageAt || th.lastSenderId === uid) return false;
      const myRead = th.lastReadAt?.[uid];
      return !myRead || th.lastMessageAt > myRead;
    }).length;
  }, [chatThreads, uid]);

  const totalSocialBadgeCount = incomingRequests.length + unreadChatCount;

  const sendFriendRequest = useCallback(
    async (target: PublicPlayerProfile, source: FriendRequestSource) => {
      if (!uid) return { ok: false as const, code: 'error' as const };
      const incoming = incomingRequests.find((r) => r.fromUid === target.uid);
      const res = await sendFriendRequestAction({
        myUid: uid,
        myProfile: profile,
        target,
        source,
        existingFriendshipIds: friendshipIdSet,
        incomingPendingFromTarget: incoming,
      });
      if (!res.ok && res.code === 'permission_denied') {
        setRulesSetupNeeded(true);
      }
      return res;
    },
    [uid, profile, incomingRequests, friendshipIdSet]
  );

  const acceptFriendRequest = useCallback(
    async (request: FriendRequestItem) => {
      if (!uid) return { ok: false as const, code: 'error' as const };
      const res = await acceptFriendRequestAction(request, uid, profile);
      if (!res.ok && res.code === 'permission_denied') {
        setRulesSetupNeeded(true);
      }
      return res;
    },
    [uid, profile]
  );

  const declineFriendRequest = useCallback(async (requestId: string) => {
    return declineFriendRequestAction(requestId);
  }, []);

  const cancelFriendRequest = useCallback(async (requestId: string) => {
    return cancelFriendRequestAction(requestId);
  }, []);

  const removeFriend = useCallback(
    async (targetUid: string) => {
      if (!uid) return false;
      return removeFriendshipAction(getPairId(uid, targetUid));
    },
    [uid]
  );

  const sendMessage = useCallback(
    async (target: PublicPlayerProfile, text: string, type: 'text' | 'invite' = 'text', gameType?: GameType) => {
      if (!uid) return { ok: false as const, code: 'error' as const };
      const chatId = getPairId(uid, target.uid);
      const existingChat = chatThreads.find((c) => c.id === chatId) ?? null;
      const res = await sendDirectMessageAction({
        myUid: uid,
        myProfile: profile,
        target,
        text,
        type,
        gameType,
        existingChat,
        isFriend: friendshipIdSet.has(chatId),
      });
      if (!res.ok && res.code === 'permission_denied') {
        setRulesSetupNeeded(true);
      }
      return res;
    },
    [uid, profile, chatThreads, friendshipIdSet]
  );

  const markChatRead = useCallback(
    async (chatId: string) => {
      if (!uid || settings.showReadReceipts === false) return;
      const th = chatThreads.find((c) => c.id === chatId);
      if (!th || !th.lastMessageAt) return;
      const myRead = th.lastReadAt?.[uid];
      if (myRead && myRead >= th.lastMessageAt) return;
      await markChatThreadReadAction(chatId, uid, th.lastReadAt);
    },
    [uid, chatThreads, settings.showReadReceipts]
  );

  return {
    friendRequests,
    incomingRequests,
    outgoingRequests,
    friendships,
    chatThreads,
    discoverPlayers,
    discoverLoading,
    profileCache,
    rulesSetupNeeded,
    unreadChatCount,
    totalSocialBadgeCount,
    isFriendWith,
    getRelationship,
    searchDiscoverPlayers,
    refreshDiscoverPlayers,
    refreshPlayerProfile,
    sendFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
    cancelFriendRequest,
    removeFriend,
    sendMessage,
    markChatRead,
  };
}
