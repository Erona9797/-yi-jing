import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GAME_META, GAME_ORDER, IMAGES } from '../data/initialData';
import { getLocalizedProfileHonorTitle, getLocalizedRankTitle } from '../i18n/gameTerms';
import {
  canUserMessageTarget,
  getPairId,
  isPlayerRecentlyOnline,
  subscribeChatMessages,
} from '../services/socialService';
import type {
  ChatMessageItem,
  ChatThreadItem,
  FriendRequestItem,
  FriendRequestSource,
  FriendshipItem,
  GameType,
  MatchRecord,
  PublicPlayerProfile,
} from '../types';
import { HeaderActionIcon } from '../components/NavTabIcon';
import { ResilientImage } from '../components/ResilientImage';
import { isPracticeBotIdentity } from '../utils/practiceBot';
import { formatMatchTimestamp } from '../utils/timeFormat';
import { useBackHandler } from '../utils/mobileBackNav';

export type SocialTab = 'chats' | 'friends' | 'discover';

interface SocialScreenProps {
  myUid: string;
  initialTab?: SocialTab;
  activeChatTarget: PublicPlayerProfile | null;
  incomingRequests: FriendRequestItem[];
  outgoingRequests: FriendRequestItem[];
  friendships: FriendshipItem[];
  chatThreads: ChatThreadItem[];
  discoverPlayers: PublicPlayerProfile[];
  discoverLoading: boolean;
  profileCache: Record<string, PublicPlayerProfile>;
  records: MatchRecord[];
  rulesSetupNeeded: boolean;
  showReadReceipts: boolean;
  getRelationship: (targetUid: string) => {
    status: 'self' | 'friends' | 'incoming_pending' | 'outgoing_pending' | 'none';
    request?: FriendRequestItem;
    friendship?: FriendshipItem;
  };
  onSearchDiscover: (query: string) => void;
  onSelectChatTarget: (target: PublicPlayerProfile | null) => void;
  onOpenPlayerProfile: (player: PublicPlayerProfile, source: FriendRequestSource) => void;
  onInspectOpponentFromHistory: (opponentName: string, opponentUid?: string) => void;
  onAddFriend: (player: PublicPlayerProfile, source: FriendRequestSource) => Promise<void>;
  onAcceptRequest: (req: FriendRequestItem) => Promise<void>;
  onDeclineRequest: (requestId: string) => Promise<void>;
  onCancelRequest: (requestId: string) => Promise<void>;
  onSendMessage: (
    target: PublicPlayerProfile,
    text: string,
    type?: 'text' | 'invite',
    gameType?: GameType
  ) => Promise<boolean>;
  onMarkChatRead: (chatId: string) => void;
  onJumpToGame: (gameType: GameType) => void;
}

function formatShortTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (sameDay) return `${hh}:${mm}`;
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function SocialScreen({
  myUid,
  initialTab = 'chats',
  activeChatTarget,
  incomingRequests,
  outgoingRequests,
  friendships,
  chatThreads,
  discoverPlayers,
  discoverLoading,
  profileCache,
  records,
  rulesSetupNeeded,
  showReadReceipts,
  getRelationship,
  onSearchDiscover,
  onSelectChatTarget,
  onOpenPlayerProfile,
  onInspectOpponentFromHistory,
  onAddFriend,
  onAcceptRequest,
  onDeclineRequest,
  onCancelRequest,
  onSendMessage,
  onMarkChatRead,
  onJumpToGame,
}: SocialScreenProps) {
  const { t, i18n } = useTranslation();
  const [tab, setTab] = useState<SocialTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [visibleRecentOpponentsCount, setVisibleRecentOpponentsCount] = useState(10);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useBackHandler(inviteOpen, () => setInviteOpen(false));

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const onSearchDiscoverRef = useRef(onSearchDiscover);
  onSearchDiscoverRef.current = onSearchDiscover;
  const onMarkChatReadRef = useRef(onMarkChatRead);
  onMarkChatReadRef.current = onMarkChatRead;

  // Debounced server-side indexed prefix search when user enters a nickname/UID on Discover tab
  useEffect(() => {
    if (tab !== 'discover') return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      onSearchDiscoverRef.current('');
      return;
    }
    const timer = window.setTimeout(() => {
      onSearchDiscoverRef.current(trimmed);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [tab, searchQuery]);

  const activeChatId = activeChatTarget ? getPairId(myUid, activeChatTarget.uid) : null;
  const activeThread = useMemo(
    () => (activeChatId ? chatThreads.find((c) => c.id === activeChatId) ?? null : null),
    [activeChatId, chatThreads]
  );

  // Real-time messages subscription for active chat room
  useEffect(() => {
    if (!activeChatId) {
      setMessages([]);
      return;
    }
    const unsub = subscribeChatMessages(activeChatId, (items) => {
      setMessages(items);
    });
    onMarkChatReadRef.current(activeChatId);
    return unsub;
  }, [activeChatId]);

  // Mark read on new incoming message while viewing room & auto-scroll
  useEffect(() => {
    if (!activeChatId || messages.length === 0) return;
    const latest = messages[messages.length - 1];
    if (latest.senderId !== myUid) {
      onMarkChatReadRef.current(activeChatId);
    }
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeChatId, myUid]);

  const resolvePartnerProfile = (
    partnerUid: string,
    fallback?: { name?: string; avatarUrl?: string; rankTitle?: string }
  ): PublicPlayerProfile => {
    const cached = profileCache[partnerUid];
    if (cached) return cached;
    const name = fallback?.name || t('common.opponent');
    return {
      uid: partnerUid,
      name,
      nameLower: name.toLowerCase(),
      avatarUrl: fallback?.avatarUrl || IMAGES.avatar_lin,
      rankTitle: fallback?.rankTitle || '布網一段',
      elo: 600,
      winRate: 0,
      totalGames: 0,
      wins: 0,
      unlockedBadges: 0,
      goldBadges: 0,
      silverBadges: 0,
      bronzeBadges: 0,
      allowFriendRequests: true,
      allowMessagesFrom: 'friends',
      showOnlineStatus: false,
      updatedAt: '',
    };
  };

  const filteredDiscoverPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return discoverPlayers.filter(
      (p) =>
        p.nameLower.includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.uid.toLowerCase() === q
    );
  }, [discoverPlayers, searchQuery]);

  // Unique recent opponents from match history
  const recentOpponents = useMemo(() => {
    const seen = new Set<string>();
    const out: {
      key: string;
      opponentUid?: string;
      opponentName: string;
      opponentRank: string;
      opponentAvatar: string;
      gameType: GameType;
      date: string;
      createdAt?: string;
    }[] = [];
    for (const r of records) {
      if (isPracticeBotIdentity(r.opponentUid, r.opponentName)) continue;
      const key = r.opponentUid || r.opponentName.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const cachedProfile = r.opponentUid ? profileCache[r.opponentUid] : undefined;
      out.push({
        key,
        opponentUid: r.opponentUid,
        opponentName: cachedProfile?.name || r.opponentName,
        opponentRank: cachedProfile?.rankTitle || r.opponentRank,
        opponentAvatar: cachedProfile?.avatarUrl || r.opponentAvatar,
        gameType: r.gameType,
        date: r.date,
        createdAt: r.createdAt,
      });
      if (out.length >= 20) break;
    }
    return out;
  }, [records, profileCache]);

  const unreadChatsCount = useMemo(
    () =>
      chatThreads.filter((th) => {
        if (!th.lastMessageAt || th.lastSenderId === myUid) return false;
        const myRead = th.lastReadAt?.[myUid];
        return !myRead || th.lastMessageAt > myRead;
      }).length,
    [chatThreads, myUid]
  );

  const sourceLabel = (src: FriendRequestSource) =>
    src === 'history'
      ? t('social.sourceHistory')
      : src === 'profile'
      ? t('social.sourceProfile')
      : t('social.sourceSearch');

  // ===== ACTIVE 1-ON-1 CHAT ROOM VIEW =====
  if (activeChatTarget && activeChatId) {
    const liveTarget = profileCache[activeChatTarget.uid] ?? activeChatTarget;
    const rel = getRelationship(liveTarget.uid);
    const isFriend = rel.status === 'friends';
    const msgPerm = canUserMessageTarget(liveTarget, isFriend);
    const isOnline = isPlayerRecentlyOnline(liveTarget);
    const partnerReadAt = activeThread?.lastReadAt?.[liveTarget.uid];

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!draft.trim() || sending || !msgPerm.allowed) return;
      setSending(true);
      const textToSend = draft.trim();
      setDraft('');
      const ok = await onSendMessage(liveTarget, textToSend, 'text');
      if (!ok) setDraft(textToSend);
      setSending(false);
    };

    const handleQuickSend = async (text: string) => {
      if (sending || !msgPerm.allowed) return;
      setSending(true);
      await onSendMessage(liveTarget, text, 'text');
      setSending(false);
    };

    const handleSendInvite = async (gameType: GameType) => {
      if (sending || !msgPerm.allowed) return;
      const gName = t(`games.${gameType}.name`, { defaultValue: GAME_META[gameType].name });
      setInviteOpen(false);
      setSending(true);
      await onSendMessage(
        liveTarget,
        t('social.inviteCardTitle', { game: gName }),
        'invite',
        gameType
      );
      setSending(false);
    };

    return (
      <div className="flex flex-col gap-3 min-h-[calc(100vh-176px)] lg:min-h-[calc(100vh-140px)]">
        {/* Chat Room Header */}
        <div className="imperial-card rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setInviteOpen(false);
                onSelectChatTarget(null);
              }}
              aria-label={t('common.back')}
              className="w-10 h-10 rounded-full imperial-topbar-btn inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <HeaderActionIcon kind="back" className="w-[19px] h-[19px]" />
            </button>
            <button
              type="button"
              onClick={() => onOpenPlayerProfile(liveTarget, 'profile')}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
            >
              <div className="relative shrink-0">
                <ResilientImage
                  src={liveTarget.avatarUrl || IMAGES.avatar_lin}
                  alt={liveTarget.name}
                  className="w-10 h-10 rounded-full object-cover border border-[#C89B4C]/70"
                />
                {liveTarget.showOnlineStatus && (
                  <span
                    className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-[#FAF3E6] ${
                      isOnline ? 'bg-emerald-500' : 'bg-[#A69278]'
                    }`}
                  />
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md text-ink truncate group-hover:text-primary transition-colors">
                  {liveTarget.name}
                </span>
                <span className="font-label text-[11px] text-ink-2 truncate">
                  {getLocalizedProfileHonorTitle(t, liveTarget.rankTitle)}
                  {liveTarget.showOnlineStatus
                    ? ` · ${isOnline ? t('social.online') : t('social.offline')}`
                    : ''}
                </span>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isFriend && rel.status === 'none' && liveTarget.allowFriendRequests && (
              <button
                type="button"
                onClick={() => void onAddFriend(liveTarget, 'profile')}
                className="min-h-[38px] px-3 py-1.5 rounded-xl btn-imperial-gold font-label text-label-sm font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">person_add</span>
                <span className="hidden sm:inline">{t('social.addFriend')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenPlayerProfile(liveTarget, 'profile')}
              aria-label={t('social.viewProfile')}
              className="w-10 h-10 rounded-full imperial-topbar-btn inline-flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[19px]">badge</span>
            </button>
          </div>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 imperial-card rounded-2xl px-3.5 pt-3.5 pb-6 sm:px-4 sm:pt-4 sm:pb-6 flex flex-col gap-3 overflow-y-auto overscroll-contain max-h-[56vh] min-h-[280px]">
          {messages.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-6">
              <span className="w-12 h-12 rounded-2xl bg-primary-soft/80 border border-line text-primary inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">forum</span>
              </span>
              <p className="font-body text-body-md text-ink-2">
                {t('social.emptyChatHint', { name: liveTarget.name })}
              </p>
              {msgPerm.allowed && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {[t('social.quickGreet1'), t('social.quickGreet2'), t('social.quickGreet3')].map(
                    (greet) => (
                      <button
                        key={greet}
                        type="button"
                        onClick={() => void handleQuickSend(greet)}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-background border border-line hover:border-primary/60 hover:bg-primary-soft/50 font-label text-label-sm text-ink cursor-pointer transition-colors"
                      >
                        {greet}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 pb-4">
              {messages.map((msg, idx) => {
                const isMine = msg.senderId === myUid;
                const isLastMine =
                  isMine &&
                  idx === messages.length - 1 &&
                  showReadReceipts &&
                  Boolean(partnerReadAt && partnerReadAt >= msg.createdAt);

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col gap-0.5 ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    {msg.type === 'invite' && msg.gameType ? (
                      <div
                        className={`max-w-[82%] rounded-2xl p-3 border shadow-xs flex flex-col gap-2 ${
                          isMine
                            ? 'bg-gradient-to-br from-[#2B1D10] to-[#1A1109] text-[#FFF4DA] border-[#D4A44D]/55'
                            : 'bg-gradient-to-br from-[#FFFDF7] to-[#F4E8D2] text-ink border-[#C9A055]/60'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[18px] text-[#E6BC63]">
                            swords
                          </span>
                          <span className="font-title text-title-md leading-snug">{msg.text}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onJumpToGame(msg.gameType!)}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl btn-imperial-gold font-label text-label-sm font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                          <span>{t('social.inviteGoPlay')}</span>
                        </button>
                      </div>
                    ) : (
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 font-body text-body-md leading-relaxed break-words shadow-xs ${
                          isMine
                            ? 'bg-gradient-to-br from-[#6F4C22] to-[#4F3515] text-[#FFFBF1] rounded-br-md border border-[#C89B4C]/35'
                            : 'bg-background text-ink rounded-bl-md border border-line'
                        }`}
                      >
                        {msg.text}
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 px-1 text-[10px] font-label text-ink-2 tabular-nums">
                      <span>{formatShortTime(msg.createdAt)}</span>
                      {isLastMine && <span className="text-primary">{t('social.readLabel')}</span>}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Optional Match Invite Picker Tray */}
        {inviteOpen && msgPerm.allowed && (
          <div className="imperial-card rounded-2xl p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-ink">{t('social.sendInvite')}</span>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="text-ink-2 hover:text-ink cursor-pointer"
                aria-label={t('common.close')}
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {GAME_ORDER.map((gType) => (
                <button
                  key={gType}
                  type="button"
                  onClick={() => void handleSendInvite(gType)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-background border border-line hover:bg-primary-soft hover:border-primary/50 font-label text-label-sm text-ink truncate cursor-pointer"
                >
                  {t(`games.${gType}.shortName`, { defaultValue: GAME_META[gType].shortName })}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Composer */}
        {msgPerm.allowed ? (
          <form
            onSubmit={handleSubmit}
            className="imperial-card rounded-2xl p-2 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => setInviteOpen((v) => !v)}
              aria-label={t('social.sendInvite')}
              className={`w-11 h-11 rounded-xl border inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                inviteOpen
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-background border-line text-primary hover:bg-primary-soft'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">swords</span>
            </button>
            <input
              type="text"
              value={draft}
              maxLength={500}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t('social.inputPlaceholder')}
              className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-background border border-line px-3.5 py-2 text-body-md text-ink focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="min-h-[44px] px-4 rounded-xl btn-imperial-gold font-label text-label-md font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">send</span>
              <span className="hidden sm:inline">{t('social.send')}</span>
            </button>
          </form>
        ) : (
          <div className="imperial-card rounded-2xl px-4 py-3 text-center font-body text-body-sm text-ink-2">
            {msgPerm.reason === 'disabled'
              ? t('social.msgDisabledNotice')
              : t('social.msgFriendsOnlyNotice')}
          </div>
        )}
      </div>
    );
  }

  // ===== MAIN SOCIAL HUB (CHATS / FRIENDS / DISCOVER) =====
  void rulesSetupNeeded;
  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {/* Segmented Navigation Tabs */}
      <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl imperial-card">
        {(
          [
            { id: 'chats', label: t('social.tabChats'), badge: unreadChatsCount, icon: 'forum' },
            {
              id: 'friends',
              label: t('social.tabFriends'),
              badge: incomingRequests.length,
              icon: 'group',
            },
            { id: 'discover', label: t('social.tabDiscover'), badge: 0, icon: 'person_search' },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative min-h-[44px] px-2 py-2 rounded-xl font-label text-label-md inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? 'btn-imperial-walnut shadow-xs'
                  : 'text-ink-2 hover:text-ink hover:bg-primary-soft/45'
              }`}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0">{item.icon}</span>
              <span className="truncate">{item.label}</span>
              {item.badge > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CHATS */}
      {tab === 'chats' && (
        <section className="flex flex-col gap-3">
          {chatThreads.length === 0 ? (
            <div className="imperial-card rounded-2xl p-7 text-center flex flex-col items-center gap-3">
              <span className="w-13 h-13 rounded-2xl bg-primary-soft/80 border border-line text-primary inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[26px]">chat_bubble</span>
              </span>
              <p className="font-body text-body-md text-ink-2 leading-relaxed">
                {t('social.noChats')}
              </p>
              <button
                type="button"
                onClick={() => setTab('discover')}
                className="min-h-[44px] px-5 py-2 rounded-xl btn-imperial-gold font-label text-label-md font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">person_search</span>
                <span>{t('social.tabDiscover')}</span>
              </button>
            </div>
          ) : (
            <ul className="imperial-card rounded-2xl divide-y divide-line/80 overflow-hidden">
              {chatThreads.map((thread) => {
                const partnerUid = thread.participants.find((p) => p !== myUid) || '';
                const partner = resolvePartnerProfile(partnerUid, thread.profiles?.[partnerUid]);
                const isOnline = isPlayerRecentlyOnline(partner);
                const isUnread =
                  Boolean(thread.lastMessageAt) &&
                  thread.lastSenderId !== myUid &&
                  (!thread.lastReadAt?.[myUid] || thread.lastMessageAt! > thread.lastReadAt[myUid]);

                return (
                  <li key={thread.id}>
                    <button
                      type="button"
                      onClick={() => onSelectChatTarget(partner)}
                      className="w-full min-h-[70px] text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-primary-soft/45 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="relative shrink-0">
                          <ResilientImage
                            src={partner.avatarUrl || IMAGES.avatar_lin}
                            alt={partner.name}
                            className="w-12 h-12 rounded-full object-cover border border-[#C89B4C]/70"
                          />
                          {partner.showOnlineStatus && (
                            <span
                              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-[#FCF8F0] ${
                                isOnline ? 'bg-emerald-500' : 'bg-[#A69278]'
                              }`}
                            />
                          )}
                        </div>
                        <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-title text-title-md text-ink truncate">
                              {partner.name}
                            </span>
                            <span className="font-label text-[11px] text-ink-2 tabular-nums shrink-0">
                              {formatShortTime(thread.lastMessageAt || thread.updatedAt)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={`font-body text-body-sm truncate ${
                                isUnread ? 'text-ink font-semibold' : 'text-ink-2'
                              }`}
                            >
                              {thread.lastMessage || '…'}
                            </p>
                            {isUnread && (
                              <span
                                aria-label={t('common.unread')}
                                className="w-2.5 h-2.5 rounded-full bg-danger shrink-0"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* TAB 2: FRIENDS & REQUESTS */}
      {tab === 'friends' && (
        <div className="flex flex-col gap-5">
          {/* Incoming Friend Requests */}
          {incomingRequests.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19]" />
                <h2 className="font-headline text-headline-sm text-ink">
                  {t('social.pendingIncoming')}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-danger text-white font-label text-label-sm tabular-nums">
                  {incomingRequests.length}
                </span>
              </div>

              <ul className="imperial-card rounded-2xl divide-y divide-line/80 overflow-hidden">
                {incomingRequests.map((req) => {
                  const senderProfile = resolvePartnerProfile(req.fromUid, {
                    name: req.fromName,
                    avatarUrl: req.fromAvatar,
                    rankTitle: req.fromRank,
                  });
                  const busy = actionBusyId === req.id;
                  return (
                    <li key={req.id} className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenPlayerProfile(senderProfile, req.source)}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      >
                        <ResilientImage
                          src={senderProfile.avatarUrl || IMAGES.avatar_lin}
                          alt={senderProfile.name}
                          className="w-11 h-11 rounded-full object-cover border border-[#C89B4C]/70 shrink-0"
                        />
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-title text-title-md text-ink truncate">
                            {senderProfile.name}
                          </span>
                          <span className="font-label text-[11px] text-ink-2 truncate">
                            {getLocalizedProfileHonorTitle(t, senderProfile.rankTitle)} ·{' '}
                            {sourceLabel(req.source)}
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setActionBusyId(req.id);
                            await onDeclineRequest(req.id);
                            setActionBusyId(null);
                          }}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-surface-2 border border-line text-ink-2 hover:text-ink font-label text-label-md cursor-pointer"
                        >
                          {t('social.decline')}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setActionBusyId(req.id);
                            await onAcceptRequest(req);
                            setActionBusyId(null);
                          }}
                          className="min-h-[40px] px-4 py-1.5 rounded-xl btn-imperial-gold font-label text-label-md font-bold cursor-pointer"
                        >
                          {t('social.accept')}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Confirmed Friends List */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19]" />
                <h2 className="font-headline text-headline-sm text-ink">
                  {t('social.myFriends')}
                </h2>
              </div>
              <span className="font-label text-label-md text-ink-2 tabular-nums">
                {t('social.friendsCount', { count: friendships.length })}
              </span>
            </div>

            {friendships.length === 0 ? (
              <div className="imperial-card rounded-2xl p-6 text-center flex flex-col items-center gap-3">
                <p className="font-body text-body-md text-ink-2 leading-relaxed">
                  {t('social.noFriends')}
                </p>
                <button
                  type="button"
                  onClick={() => setTab('discover')}
                  className="min-h-[44px] px-5 py-2 rounded-xl btn-imperial-gold font-label text-label-md font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                  <span>{t('social.tabDiscover')}</span>
                </button>
              </div>
            ) : (
              <ul className="imperial-card rounded-2xl divide-y divide-line/80 overflow-hidden">
                {friendships.map((fr) => {
                  const friendUid = fr.participants.find((p) => p !== myUid) || '';
                  const friend = resolvePartnerProfile(friendUid, fr.profiles?.[friendUid]);
                  const isOnline = isPlayerRecentlyOnline(friend);
                  const msgPerm = canUserMessageTarget(friend, true);

                  return (
                    <li
                      key={fr.id}
                      className="px-4 py-3.5 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenPlayerProfile(friend, 'profile')}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                      >
                        <div className="relative shrink-0">
                          <ResilientImage
                            src={friend.avatarUrl || IMAGES.avatar_lin}
                            alt={friend.name}
                            className="w-11 h-11 rounded-full object-cover border border-[#C89B4C]/70"
                          />
                          {friend.showOnlineStatus && (
                            <span
                              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-[#FCF8F0] ${
                                isOnline ? 'bg-emerald-500' : 'bg-[#A69278]'
                              }`}
                            />
                          )}
                        </div>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-title text-title-md text-ink truncate group-hover:text-primary transition-colors">
                            {friend.name}
                          </span>
                          <span className="font-label text-[11px] text-ink-2 truncate">
                            {getLocalizedProfileHonorTitle(t, friend.rankTitle)}
                            {friend.showOnlineStatus
                              ? ` · ${isOnline ? t('social.online') : t('social.offline')}`
                              : ''}
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={!msgPerm.allowed}
                          onClick={() => onSelectChatTarget(friend)}
                          className={`min-h-[40px] px-3.5 py-1.5 rounded-xl font-label text-label-sm font-bold inline-flex items-center gap-1 cursor-pointer ${
                            msgPerm.allowed
                              ? 'btn-imperial-walnut'
                              : 'bg-surface-2 border border-line text-ink-2 opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]">chat</span>
                          <span>{t('social.startChat')}</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Outgoing Pending Requests */}
          {outgoingRequests.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19]" />
                <h2 className="font-headline text-headline-sm text-ink">
                  {t('social.pendingOutgoing')}
                </h2>
              </div>
              <ul className="imperial-card rounded-2xl divide-y divide-line/80 overflow-hidden">
                {outgoingRequests.map((req) => {
                  const targetProfile = resolvePartnerProfile(req.toUid, {
                    name: req.toName,
                    avatarUrl: req.toAvatar,
                    rankTitle: req.toRank,
                  });
                  return (
                    <li
                      key={req.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenPlayerProfile(targetProfile, req.source)}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      >
                        <ResilientImage
                          src={targetProfile.avatarUrl || IMAGES.avatar_lin}
                          alt={targetProfile.name}
                          className="w-10 h-10 rounded-full object-cover border border-line shrink-0"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="font-title text-title-md text-ink truncate">
                            {targetProfile.name}
                          </span>
                          <span className="font-label text-[11px] text-ink-2 truncate">
                            {t('social.requestSent')} · {sourceLabel(req.source)}
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void onCancelRequest(req.id)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-surface-2 border border-line text-ink-2 hover:text-ink font-label text-label-sm cursor-pointer shrink-0"
                      >
                        {t('social.cancelRequest')}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* TAB 3: DISCOVER / SEARCH BY NAME & MATCH HISTORY */}
      {tab === 'discover' && (
        <div className="flex flex-col gap-5">
          {/* Nickname Search Bar */}
          <div className="imperial-card rounded-2xl p-3 flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-primary pl-1 shrink-0">
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('social.searchPlaceholder')}
              className="flex-1 min-w-0 min-h-[42px] bg-transparent text-body-md text-ink placeholder:text-ink-2/70 focus:outline-none"
            />
            {searchQuery.trim().length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t('common.close')}
                  className="w-9 h-9 rounded-xl bg-background border border-line text-ink-2 hover:text-ink hover:bg-primary-soft inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSearchDiscover(searchQuery)}
                  disabled={discoverLoading}
                  aria-label={t('social.refresh')}
                  className="w-9 h-9 rounded-xl bg-background border border-line text-ink hover:bg-primary-soft inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50 transition-opacity"
                >
                  <span className="material-symbols-outlined text-[18px]">refresh</span>
                </button>
              </>
            )}
          </div>

          {/* Search Results — Only displayed once the user enters a nickname query */}
          {searchQuery.trim().length > 0 &&
            (discoverLoading && discoverPlayers.length === 0 ? (
              <div className="imperial-card rounded-2xl p-6 text-center font-body text-body-md text-ink-2">
                {t('social.searchingPlayer')}
              </div>
            ) : filteredDiscoverPlayers.length === 0 ? (
              <div className="imperial-card rounded-2xl p-6 text-center flex flex-col items-center gap-2.5">
                <span className="w-11 h-11 rounded-2xl bg-primary-soft/80 border border-line text-primary inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">person_search</span>
                </span>
                <p className="font-body text-body-md text-ink-2 leading-relaxed">
                  {t('social.searchEmpty')}
                </p>
              </div>
            ) : (
              <ul className="imperial-card rounded-2xl divide-y divide-line/80 overflow-hidden">
                {filteredDiscoverPlayers.map((player) => {
                  const rel = getRelationship(player.uid);
                  const isOnline = isPlayerRecentlyOnline(player);
                  return (
                    <li
                      key={player.uid}
                      className="px-4 py-3.5 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenPlayerProfile(player, 'search')}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                      >
                        <div className="relative shrink-0">
                          <ResilientImage
                            src={player.avatarUrl || IMAGES.avatar_lin}
                            alt={player.name}
                            className="w-11 h-11 rounded-full object-cover border border-[#C89B4C]/70"
                          />
                          {player.showOnlineStatus && isOnline && (
                            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-[#FCF8F0]" />
                          )}
                        </div>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-title text-title-md text-ink truncate group-hover:text-primary transition-colors">
                            {player.name}
                          </span>
                          <span className="font-label text-[11px] text-ink-2 truncate">
                            {getLocalizedProfileHonorTitle(t, player.rankTitle)} · {player.elo} Elo
                          </span>
                        </div>
                      </button>

                      <div className="shrink-0">
                        {rel.status === 'friends' ? (
                          <button
                            type="button"
                            onClick={() => onSelectChatTarget(player)}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl btn-imperial-walnut font-label text-label-sm font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[15px]">chat</span>
                            <span>{t('social.startChat')}</span>
                          </button>
                        ) : rel.status === 'outgoing_pending' ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-2 border border-line text-ink-2 font-label text-label-sm">
                            {t('social.requestSent')}
                          </span>
                        ) : rel.status === 'incoming_pending' && rel.request ? (
                          <button
                            type="button"
                            onClick={() => void onAcceptRequest(rel.request!)}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl btn-imperial-gold font-label text-label-sm font-bold cursor-pointer"
                          >
                            {t('social.accept')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!player.allowFriendRequests}
                            onClick={() => void onAddFriend(player, 'search')}
                            className={`min-h-[38px] px-3 py-1.5 rounded-xl font-label text-label-sm font-bold inline-flex items-center gap-1 cursor-pointer ${
                              player.allowFriendRequests
                                ? 'btn-imperial-gold'
                                : 'bg-surface-2 border border-line text-ink-2 opacity-60 cursor-not-allowed'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[15px]">
                              {player.allowFriendRequests ? 'person_add' : 'lock'}
                            </span>
                            <span>{t('social.addFriend')}</span>
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ))}

          {/* Add Friends from Match History Opponents */}
          <section className="flex flex-col gap-2.5">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19]" />
                <h2 className="font-headline text-headline-sm text-ink">
                  {t('social.recentOpponents')}
                </h2>
              </div>
              <p className="font-body text-body-sm text-ink-2 pl-3">
                {t('social.recentOpponentsHint')}
              </p>
            </div>

            {recentOpponents.length === 0 ? (
              <div className="imperial-card rounded-2xl p-5 text-center font-body text-body-sm text-ink-2">
                {t('social.noRecentOpponents')}
              </div>
            ) : (
              <div className="imperial-card rounded-2xl overflow-hidden">
                <ul className="divide-y divide-line/80">
                  {recentOpponents.slice(0, visibleRecentOpponentsCount).map((opp) => (
                  <li
                    key={opp.key}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ResilientImage
                        src={opp.opponentAvatar || IMAGES.avatar_lin}
                        alt={opp.opponentName}
                        className="w-10 h-10 rounded-full object-cover border border-[#D4B98C] shrink-0"
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-md text-ink truncate">
                          {opp.opponentName}
                        </span>
                        <span className="font-label text-[11px] text-ink-2 truncate">
                          {t(`games.${opp.gameType}.shortName`, {
                            defaultValue: GAME_META[opp.gameType].shortName,
                          })}{' '}
                          · {getLocalizedRankTitle(t, opp.opponentRank)} · {formatMatchTimestamp(opp.createdAt, opp.date, i18n.language)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onInspectOpponentFromHistory(opp.opponentName, opp.opponentUid)
                      }
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-surface border border-line hover:bg-primary-soft text-ink font-label text-label-sm font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px] text-primary">
                        person_search
                      </span>
                      <span>{t('social.viewProfile')}</span>
                    </button>
                  </li>
                ))}
                </ul>
                {recentOpponents.length > visibleRecentOpponentsCount && (
                  <button
                    type="button"
                    onClick={() => setVisibleRecentOpponentsCount((c) => c + 10)}
                    className="w-full py-3 border-t border-line/80 text-center font-label text-label-md text-primary hover:bg-primary-soft/35 transition-colors cursor-pointer"
                  >
                    {t('common.showMore', { defaultValue: '顯示更多...' })}
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
