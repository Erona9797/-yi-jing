import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ArrowRight, Clock, Swords } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { ActiveMatchResumeInfo } from './components/ActiveMatchResumeCard';
import {
  BACKDROP_MOTION,
  CENTER_CARD_MOTION,
  TOAST_BOTTOM_MOTION,
} from './components/AnimatedOverlay';
import { AppShell } from './components/AppShell';
import { IncomingRematchBanner } from './components/IncomingRematchBanner';
import { LobbyPollBanner } from './components/LobbyPollBanner';
import { MatchmakingModal } from './components/MatchmakingModal';
import { HeaderActionIcon, NavTabIcon, type NavIconId } from './components/NavTabIcon';
import {
  NewPlayerGuideModal,
  hasSeenOnboardingGuide,
  markOnboardingGuideSeen,
} from './components/NewPlayerGuideModal';
import { useAuth } from './contexts/AuthContext';
import { CheckersMatch } from './components/games/CheckersMatch';
import { ChessMatch } from './components/games/ChessMatch';
import { DarkChessMatch } from './components/games/DarkChessMatch';
import { GomokuMatch } from './components/games/GomokuMatch';
import { GoMatch } from './components/games/GoMatch';
import { OthelloMatch } from './components/games/OthelloMatch';
import { ShogiMatch } from './components/games/ShogiMatch';
import { XiangqiMatch } from './components/games/XiangqiMatch';
import {
  botToPublicPlayerProfile,
  clearBotFriendRequest,
  findBotProfileByIdOrName,
  hasSentBotFriendRequest,
  isBotProfileUid,
  markBotFriendRequestSent,
  type BotPoolProfile,
} from './data/botPool';
import { GAME_META, GAME_ORDER } from './data/initialData';
import { sanitizeProfileTags } from './data/profileTags';
import { useSocial } from './hooks/useSocial';
import { getLocalizedSiteBrand } from './i18n/gameTerms';
import { AcademyScreen } from './screens/AcademyScreen';
import { AdminScreen } from './screens/AdminScreen';
import {
  CultivationPavilionHeader,
  CultivationPavilionScreen,
} from './screens/CultivationPavilionScreen';
import { GameHubHeader, GameHubScreen } from './screens/GameHubScreen';
import { GameProfileHeader, GameProfileScreen } from './screens/GameProfileScreen';
import { GameReviewHeader, GameReviewScreen } from './screens/GameReviewScreen';
import {
  LegalPageScreen,
  resolveLegalSlugFromPath,
  type LegalPageSlug,
} from './screens/LegalPageScreen';
import { LobbyHeader, LobbyScreen } from './screens/LobbyScreen';
import {
  MatchReplayHeader,
  MatchReplayScreen,
  type ReplaySubjectInfo,
} from './screens/MatchReplayScreen';
import { PlayerProfileHeader, PlayerProfilePage } from './screens/PlayerProfilePage';
import { PollVoteHeader, PollVoteScreen } from './screens/PollVoteScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { ProfileTagsHeader, ProfileTagsScreen } from './screens/ProfileTagsScreen';
import { SettingsScreen, type ProfileEditDraft } from './screens/SettingsScreen';
import { SocialScreen, type SocialTab } from './screens/SocialScreen';
import { SpectateHeader, SpectateScreen } from './screens/SpectateScreen';
import { AuthLoadingSplash, WelcomeScreen } from './screens/WelcomeScreen';
import { buildVisitedPlayerProfileData } from './utils/visitedPlayerProfile';
import { subscribeAllFeedback } from './services/feedbackService';
import {
  hasUserVotedOnPoll,
  isLocallyMarkedPollVoted,
  subscribeActivePolls,
} from './services/pollService';
import {
  fetchGlobalSiteConfig,
  loadLocalSiteConfig,
  saveGlobalSiteConfig,
} from './services/siteConfigService';
import {
  findPlayerByNameOrUid,
  getPairId,
  isPermissionDeniedError,
} from './services/socialService';
import { OfflineIndicator } from './components/PWAInstallButton';
import { saveBotLearningToCloud } from './services/firestoreSync';
import { useAppStore } from './store/useAppStore';
import {
  clearOccupancyForScope,
  setOccupancyForScope,
} from './utils/activeMatchOccupancy';
import {
  beginBotLearningMatch,
  exportCompactBotLearningSnapshot,
  learnFromFinishedMatch,
  recordHumanPostMatchReview,
  recordHumanRematchInviteReaction,
  recordHumanRematchRequest,
  type BotLossCarelessnessAnalysis,
} from './utils/botSelfLearning';
import {
  computeRankedStreaksForGame,
  loadRecentOpponents,
  recordRecentOpponent,
} from './utils/recentOpponents';
import {
  canReceiveRematchRequest,
  decideBotRematchResponse,
  INCOMING_REMATCH_TTL_MS,
  planBotInitiatedRematch,
  recordRematchSeriesResult,
  RematchContext,
  type IncomingRematchRequest,
  type OutgoingRematchState,
} from './utils/rematchManager';
import {
  clearPersistedActiveMatch,
  computeLiveClockFromSnapshot,
  createInitialClockSnapshot,
  loadPersistedActiveMatch,
  savePersistedActiveMatch,
  setActiveMatchStorageUid,
  subscribeOpeningAutoAbort,
  type PersistedClockSnapshot,
} from './utils/activeMatchPersistence';
import { pickBalancedPlayerGoesFirst } from './utils/turnRotation';
import { resolveRankByElo } from './utils/eloRanking';
import { preloadImages } from './utils/imagePreloader';
import { isBrowserOnline } from './utils/networkStatus';
import {
  ensureHistoryGuard,
  initHistoryGuard,
  popTopBackHandler,
  useBackHandler,
} from './utils/mobileBackNav';
import type {
  ActiveRoute,
  FeedbackItem,
  FriendRequestItem,
  FriendRequestSource,
  GameType,
  MatchRecord,
  PublicPlayerProfile,
  SiteConfig,
  SitePoll,
} from './types';

function SimpleTitleHeader({
  title,
  subtitle,
  iconId,
  unreadCount = 0,
  hideSettingsButton = false,
  isAdmin = false,
  adminBadgeCount = 0,
  onOpenAdmin,
  onOpenNotifications,
  onNavigateSettings,
}: {
  title: string;
  subtitle?: string;
  iconId: NavIconId;
  unreadCount?: number;
  hideSettingsButton?: boolean;
  isAdmin?: boolean;
  adminBadgeCount?: number;
  onOpenAdmin?: () => void;
  onOpenNotifications: () => void;
  onNavigateSettings: () => void;
}) {
  const { t } = useTranslation();
  return (
    <header className="sticky top-0 z-30 imperial-topbar backdrop-blur-md px-page-margin sm:px-5 md:px-6 py-2.5 flex items-center justify-between gap-3">
      {/* Delicate bottom gold shimmer hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-4 h-[1px] bg-gradient-to-r from-transparent via-[#D7A74E]/80 to-transparent"
      />
      <div className="flex items-center gap-3 min-w-0">
        <span
          aria-hidden="true"
          className="relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#2B1D10] via-[#1C1209] to-[#110A05] border border-[#D4A34C]/75 shadow-[0_3px_10px_rgba(32,19,7,0.22),inset_0_1px_0_rgba(255,238,190,0.3)] shrink-0"
        >
          <NavTabIcon id={iconId} active className="w-[19px] h-[19px] sm:w-[20px] sm:h-[20px]" />
        </span>
        <div className="flex flex-col min-w-0">
          <h1 className="font-serif text-[20px] sm:text-[22px] font-bold tracking-[0.12em] text-[#231507] leading-tight truncate">
            {title}
          </h1>
          {subtitle && (
            <span className="font-label text-[10px] sm:text-[11px] font-semibold tracking-[0.14em] text-[#8A6124] truncate">
              {subtitle}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {isAdmin && iconId !== 'admin' && onOpenAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label={t('nav.admin')}
            title={t('nav.admin')}
            className="relative inline-flex items-center justify-center gap-1.5 h-11 px-3 rounded-full bg-gradient-to-br from-[#2B1D10] via-[#1C1209] to-[#110A05] border border-[#D7A64E]/80 text-[#FCE29E] shadow-[0_3px_10px_rgba(32,19,7,0.22),inset_0_1px_0_rgba(255,238,190,0.26)] hover:brightness-110 active:scale-95 transition-all cursor-pointer"
          >
            <NavTabIcon id="admin" active className="w-[18px] h-[18px] shrink-0" />
            <span className="hidden sm:inline font-label text-label-md font-bold tracking-wide">
              {t('nav.adminShort')}
            </span>
            {adminBadgeCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-b from-[#C6423C] to-[#942925] text-white text-[10px] font-bold flex items-center justify-center leading-none tabular-nums ring-2 ring-[#FAF3E6] shadow-xs"
              >
                {adminBadgeCount > 99 ? '99+' : adminBadgeCount}
              </span>
            )}
          </button>
        )}
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label={t('common.notifications')}
          className="relative inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer"
        >
          <HeaderActionIcon kind="notifications" className="w-[19px] h-[19px]" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-gradient-to-b from-[#C6423C] to-[#942925] text-white text-[10px] font-bold flex items-center justify-center leading-none tabular-nums ring-2 ring-[#FAF3E6] shadow-xs"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
        {!hideSettingsButton && (
          <button
            type="button"
            onClick={onNavigateSettings}
            aria-label={t('common.settings')}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer"
          >
            <HeaderActionIcon kind="settings" className="w-[19px] h-[19px]" />
          </button>
        )}
      </div>
    </header>
  );
}

const ROUTE_LABEL_MAP: Record<ActiveRoute, string> = {
  lobby: '大廳',
  academy: '學堂',
  social: '棋友與聊天',
  profile: '個人',
  settings: '設定',
  admin: '管理後台',
  'game-review': '棋譜複盤',
  'game-replay': '對局重播',
  'player-profile': '玩家主頁',
  'profile-tags': '個人標籤',
  'game-hub': '棋館',
  'game-profile': '段位與勳章',
  spectate: '現場觀戰',
  cultivation: '潛修閣',
  poll: '意見投票',
  'match-xiangqi': '中國象棋對戰',
  'match-dark-chess': '暗棋對戰',
  'match-go': '圍棋對戰',
  'match-chess': '西洋棋對戰',
  'match-shogi': '日本將棋對戰',
  'match-checkers': '國際跳棋對戰',
  'match-othello': '黑白棋對戰',
  'match-gomoku': '五子棋對戰',
};

interface NavHistorySnapshot {
  route: ActiveRoute;
  selectedGame: GameType;
  academyGame: GameType;
  returnRoute: ActiveRoute;
  selectedRecordId: string;
  socialTab: SocialTab;
  visitedPlayer: PublicPlayerProfile | null;
  visitedSource: FriendRequestSource;
  gameProfileIsVisitor: boolean;
}

const MAX_NAV_HISTORY = 40;
const EXIT_DOUBLE_BACK_MS = 2200;

function isSameNavSnapshot(a: NavHistorySnapshot, b: NavHistorySnapshot): boolean {
  return (
    a.route === b.route &&
    a.selectedGame === b.selectedGame &&
    a.academyGame === b.academyGame &&
    a.selectedRecordId === b.selectedRecordId &&
    a.socialTab === b.socialTab &&
    (a.visitedPlayer?.uid ?? null) === (b.visitedPlayer?.uid ?? null) &&
    a.gameProfileIsVisitor === b.gameProfileIsVisitor
  );
}

export default function App() {
  const { t, i18n } = useTranslation();
  const { user, isAdmin, authReady, authBusy, signOutUser, deleteAccount } = useAuth();
  const [legalSlug, setLegalSlug] = useState<LegalPageSlug | null>(() =>
    typeof window !== 'undefined' ? resolveLegalSlugFromPath(window.location.pathname) : null
  );
  const {
    profile,
    gameStats,
    settings,
    badges,
    records,
    activities,
    notifications,
    completedLessons,
    updateProfile,
    updateSettings,
    toggleBookmark,
    markNotificationRead,
    markAllNotificationsRead,
    markLessonCompleted,
    recordFinishedMatch,
    awardCultivationPoints,
    newlyRegisteredUid,
    clearNewlyRegisteredUid,
  } = useAppStore();

  const [siteConfig, setSiteConfig] = useState<SiteConfig>(loadLocalSiteConfig);
  const [siteConfigSaving, setSiteConfigSaving] = useState(false);
  const [siteConfigError, setSiteConfigError] = useState<string | null>(null);
  const [adminFeedbackItems, setAdminFeedbackItems] = useState<FeedbackItem[]>([]);
  const [adminFeedbackError, setAdminFeedbackError] = useState<string | null>(null);
  const [activePolls, setActivePolls] = useState<SitePoll[]>([]);
  const [votedPollIds, setVotedPollIds] = useState<Record<string, boolean>>({});
  const [checkedPollIds, setCheckedPollIds] = useState<Record<string, boolean>>({});
  const [revealedPollIds, setRevealedPollIds] = useState<Record<string, boolean>>({});
  const [activePollId, setActivePollId] = useState<string | null>(null);

  const [route, setRoute] = useState<ActiveRoute>('lobby');
  const [selectedGame, setSelectedGame] = useState<GameType>('xiangqi');
  const [academyGame, setAcademyGame] = useState<GameType>('xiangqi');
  const [returnRoute, setReturnRoute] = useState<ActiveRoute>('profile');
  const [selectedRecordId, setSelectedRecordId] = useState<string>(
    () => records[0]?.id ?? 'rec-1'
  );
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [onboardingGuideOpen, setOnboardingGuideOpen] = useState(false);
  const [pendingProfileDraft, setPendingProfileDraft] = useState<ProfileEditDraft | null>(null);
  const [draftProfileTags, setDraftProfileTags] = useState<string[]>([]);
  const [savingProfileTags, setSavingProfileTags] = useState(false);
  const onboardingCheckedUidRef = useRef<string | null>(null);
  const [isPracticeMatch, setIsPracticeMatch] = useState(false);
  const [practiceSession, setPracticeSession] = useState<{
    key: string;
    playerGoesFirst: boolean;
  } | null>(null);
  const [matchmakingGame, setMatchmakingGame] = useState<GameType | null>(null);
  const [activeOnlineMatch, setActiveOnlineMatch] = useState<{
    sessionId: string;
    gameType: GameType;
    opponent: BotPoolProfile;
    playerGoesFirst: boolean;
    finished: boolean;
    finishedAt?: number;
    lastResult?: 'win' | 'loss' | 'draw';
    lastLossAnalysis?: BotLossCarelessnessAnalysis;
    initialSnapshot?: Record<string, unknown> | null;
    initialClock?: PersistedClockSnapshot | null;
  } | null>(null);
  const [outgoingRematch, setOutgoingRematch] = useState<OutgoingRematchState | null>(null);
  const [incomingRematch, setIncomingRematch] = useState<IncomingRematchRequest | null>(null);
  const outgoingRematchTimerRef = useRef<number | null>(null);
  const incomingRematchScheduleRef = useRef<number | null>(null);
  const incomingRematchExpiryRef = useRef<number | null>(null);
  const [unfinishedMatchModalOpen, setUnfinishedMatchModalOpen] = useState(false);
  const [recentOpponents, setRecentOpponents] = useState<string[]>(() =>
    loadRecentOpponents(user?.uid)
  );
  const [botFriendVersion, setBotFriendVersion] = useState(0);
  const routeRef = useRef<ActiveRoute>(route);
  routeRef.current = route;
  const rematchLiveRef = useRef({
    route,
    matchmakingGame,
    isPracticeMatch,
    activeOnlineMatch,
    outgoingRematch,
  });
  rematchLiveRef.current = {
    route,
    matchmakingGame,
    isPracticeMatch,
    activeOnlineMatch,
    outgoingRematch,
  };

  useEffect(() => {
    setRecentOpponents(loadRecentOpponents(user?.uid));
  }, [user?.uid]);

  // Register the player and their active opponent in the global cross-game occupancy registry
  // whenever an online match is in progress so neither person can appear in a second active table.
  useEffect(() => {
    if (activeOnlineMatch && !activeOnlineMatch.finished) {
      setOccupancyForScope('player-match', [
        {
          matchKey: activeOnlineMatch.sessionId,
          gameType: activeOnlineMatch.gameType,
          players: [
            {
              id: user?.uid ?? undefined,
              nickname: profile.name,
              avatarUrl: profile.avatarUrl,
            },
            {
              id: activeOnlineMatch.opponent.id,
              nickname: activeOnlineMatch.opponent.nickname,
              avatarUrl: activeOnlineMatch.opponent.avatarUrl,
            },
          ],
        },
      ]);
    } else {
      clearOccupancyForScope('player-match');
    }
  }, [activeOnlineMatch, user?.uid, profile.name, profile.avatarUrl]);

  // Warm core game board medallions, brand logo, player avatar, and recent opponent avatars
  // in idle background right after mount so entering Lobby, Game Hub, and matches feels instant.
  useEffect(() => {
    const coreUrls: Array<string | null | undefined> = [
      profile.avatarUrl,
      siteConfig.logoUrl,
      ...GAME_ORDER.map((g) => GAME_META[g].imageUrl),
      ...records.slice(0, 8).map((r) => r.opponentAvatar),
    ];
    return preloadImages(coreUrls);
  }, [profile.avatarUrl, siteConfig.logoUrl, records.length]);

  // Friends & Real-time Chat state
  const [socialTab, setSocialTab] = useState<SocialTab>('chats');
  const [activeChatTarget, setActiveChatTarget] = useState<PublicPlayerProfile | null>(null);
  const [visitedPlayerState, setVisitedPlayerState] = useState<{
    loading: boolean;
    player: PublicPlayerProfile | null;
    notFoundName: string | null;
    source: FriendRequestSource;
    busy: boolean;
    feedback: { tone: 'success' | 'error'; text: string } | null;
  }>({
    loading: false,
    player: null,
    notFoundName: null,
    source: 'profile',
    busy: false,
    feedback: null,
  });
  const [gameProfileIsVisitor, setGameProfileIsVisitor] = useState(false);
  const [replaySession, setReplaySession] = useState<{
    record: MatchRecord;
    subject: ReplaySubjectInfo;
  } | null>(null);
  const [socialToast, setSocialToast] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showSocialToast = useCallback((tone: 'success' | 'error', text: string) => {
    setSocialToast({ tone, text });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setSocialToast(null);
    }, 3200);
  }, []);

  // Restore any unfinished ranked match saved before a page reload / disconnect.
  // The match component mounts immediately (hidden on Lobby) so clocks keep counting down
  // and timeout losses or opening auto-aborts are adjudicated automatically if the player does not return in time.
  const restoredForUidRef = useRef<string | null>(null);
  useEffect(() => {
    const uid = user?.uid ?? null;
    setActiveMatchStorageUid(uid);
    if (!uid) {
      restoredForUidRef.current = null;
      setActiveOnlineMatch(null);
      return;
    }
    if (restoredForUidRef.current === uid) return;
    restoredForUidRef.current = uid;

    const saved = loadPersistedActiveMatch(uid);
    if (!saved) return;
    const liveClock = computeLiveClockFromSnapshot(saved.clock);
    if (liveClock.timeoutReason === 'opening-abort') {
      clearPersistedActiveMatch(uid);
      showSocialToast(
        'error',
        t('match.openingAutoAbortToast', {
          defaultValue: '對局開局超過 1 分鐘未落子，已自動判定棄局（不計積分）',
        })
      );
      return;
    }
    setActiveOnlineMatch((prev) => {
      if (prev && !prev.finished) return prev;
      return {
        sessionId: saved.sessionId,
        gameType: saved.gameType,
        opponent: saved.opponent,
        playerGoesFirst: saved.playerGoesFirst,
        finished: false,
        initialSnapshot: saved.gamePayload ?? null,
        initialClock: saved.clock,
      };
    });
  }, [user?.uid, showSocialToast, t]);

  // Synchronize activeOnlineMatch when an active match auto-aborts due to opening 60s timeout
  useEffect(() => {
    return subscribeOpeningAutoAbort((abortedSessionId) => {
      let abortedInBackground = false;
      setActiveOnlineMatch((prev) => {
        if (!prev || prev.sessionId !== abortedSessionId || prev.finished) return prev;
        const viewing = routeRef.current === GAME_META[prev.gameType].matchRoute;
        if (viewing) {
          // Keep mounted with finished: true so the in-match opening auto-abort modal stays interactive
          return { ...prev, finished: true };
        }
        abortedInBackground = true;
        return null;
      });
      if (abortedInBackground) {
        setUnfinishedMatchModalOpen(false);
        showSocialToast(
          'error',
          t('match.openingAutoAbortToast', {
            defaultValue: '對局開局超過 1 分鐘未落子，已自動判定棄局（不計積分）',
          })
        );
      }
    });
  }, [showSocialToast, t]);

  const navHistoryRef = useRef<NavHistorySnapshot[]>([]);
  const lastRootBackAtRef = useRef<number>(0);
  const exitingAppRef = useRef<boolean>(false);
  const legalSlugRef = useRef<LegalPageSlug | null>(legalSlug);
  legalSlugRef.current = legalSlug;

  // Register app-level overlays & sub-views into the mobile Back LIFO stack
  useBackHandler(unfinishedMatchModalOpen, () => setUnfinishedMatchModalOpen(false));
  useBackHandler(route === 'social' && activeChatTarget !== null, () => setActiveChatTarget(null));

  const getCurrentNavSnapshot = useCallback(
    (): NavHistorySnapshot => ({
      route,
      selectedGame,
      academyGame,
      returnRoute,
      selectedRecordId,
      socialTab,
      visitedPlayer: visitedPlayerState.player,
      visitedSource: visitedPlayerState.source,
      gameProfileIsVisitor,
    }),
    [
      route,
      selectedGame,
      academyGame,
      returnRoute,
      selectedRecordId,
      socialTab,
      visitedPlayerState.player,
      visitedPlayerState.source,
      gameProfileIsVisitor,
    ]
  );

  const pushNavSnapshot = useCallback((snap: NavHistorySnapshot) => {
    if (snap.route.startsWith('match-')) return;
    const stack = navHistoryRef.current;
    const top = stack[stack.length - 1];
    if (top && isSameNavSnapshot(top, snap)) return;
    stack.push(snap);
    if (stack.length > MAX_NAV_HISTORY) {
      stack.shift();
    }
    ensureHistoryGuard();
  }, []);

  // Arm browser history guard once on mount & whenever signed-in user enters the app
  useEffect(() => {
    if (!legalSlug) {
      initHistoryGuard();
    }
  }, [legalSlug, user?.uid]);

  const openLegalPage = useCallback((slug: LegalPageSlug) => {
    const targetPath = `/${slug}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ __yijingNav: 'legal', legalSlug: slug }, '', targetPath);
    }
    setLegalSlug(slug);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const closeLegalPage = useCallback(() => {
    const st = window.history.state as { __yijingNav?: string } | null;
    if (st?.__yijingNav === 'legal') {
      window.history.back();
      return;
    }
    if (window.location.pathname !== '/') {
      window.history.replaceState({ __yijingNav: 'guard' }, '', '/');
    }
    setLegalSlug(null);
    ensureHistoryGuard();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (outgoingRematchTimerRef.current) window.clearTimeout(outgoingRematchTimerRef.current);
      if (incomingRematchScheduleRef.current) window.clearTimeout(incomingRematchScheduleRef.current);
      if (incomingRematchExpiryRef.current) window.clearTimeout(incomingRematchExpiryRef.current);
    };
  }, []);

  const clearOutgoingRematch = useCallback(() => {
    if (outgoingRematchTimerRef.current) {
      window.clearTimeout(outgoingRematchTimerRef.current);
      outgoingRematchTimerRef.current = null;
    }
    setOutgoingRematch(null);
  }, []);

  const silentlyDismissIncomingRematch = useCallback(
    (cancelScheduled = false, recordAsIgnored = false) => {
      if (incomingRematchExpiryRef.current) {
        window.clearTimeout(incomingRematchExpiryRef.current);
        incomingRematchExpiryRef.current = null;
      }
      if (cancelScheduled && incomingRematchScheduleRef.current) {
        window.clearTimeout(incomingRematchScheduleRef.current);
        incomingRematchScheduleRef.current = null;
      }
      setIncomingRematch((curr) => {
        if (curr && recordAsIgnored) {
          recordHumanRematchInviteReaction({
            lastResult: curr.lastPlayerResult,
            reaction: 'ignore',
          });
        }
        return null;
      });
    },
    []
  );

  // Automatically ignore/hide any incoming rematch prompt whenever the player enters
  // matchmaking, Academy, practice, or an active unfinished match.
  useEffect(() => {
    if (
      !canReceiveRematchRequest({
        route,
        matchmakingGame,
        isPracticeMatch,
        activeOnlineMatch,
      })
    ) {
      silentlyDismissIncomingRematch(true);
    }
  }, [route, matchmakingGame, isPracticeMatch, activeOnlineMatch, silentlyDismissIncomingRematch]);

  const activeChatId =
    route === 'social' && user && activeChatTarget
      ? getPairId(user.uid, activeChatTarget.uid)
      : null;

  const social = useSocial({
    uid: user?.uid ?? null,
    profile,
    settings,
    activeChatId,
  });

  // Fetch global site configuration from Firestore on startup
  useEffect(() => {
    let active = true;
    void fetchGlobalSiteConfig().then((remote) => {
      if (active && remote) {
        setSiteConfig(remote);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to all user feedback for site administrator (azi814126@gmail.com)
  useEffect(() => {
    if (!user || !isAdmin) {
      setAdminFeedbackItems([]);
      setAdminFeedbackError(null);
      return;
    }
    return subscribeAllFeedback(
      (items) => {
        setAdminFeedbackItems(items);
        setAdminFeedbackError(null);
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          setAdminFeedbackError('permission_denied');
        } else {
          setAdminFeedbackError(err instanceof Error ? err.message : String(err));
        }
      }
    );
  }, [user, isAdmin]);

  // Subscribe to currently active sitewide polls for signed-in users (shown ONLY when returning to Lobby)
  useEffect(() => {
    const uid = user?.uid;
    if (!uid) {
      setActivePolls([]);
      setVotedPollIds({});
      setCheckedPollIds({});
      setRevealedPollIds({});
      setActivePollId(null);
      return;
    }
    return subscribeActivePolls(
      (polls) => {
        setActivePolls(polls);
      },
      () => {
        // Silently ignore if polls rules are not yet published or temporarily offline
      }
    );
  }, [user?.uid]);

  // Verify whether the signed-in user has already voted on each active poll (1 read per unseen poll)
  useEffect(() => {
    const uid = user?.uid;
    if (!uid || activePolls.length === 0) return;

    const unchecked = activePolls.filter((poll) => !checkedPollIds[poll.id]);
    if (unchecked.length === 0) return;

    let cancelled = false;
    for (const poll of unchecked) {
      if (isLocallyMarkedPollVoted(uid, poll.id)) {
        setVotedPollIds((prev) => ({ ...prev, [poll.id]: true }));
        setCheckedPollIds((prev) => ({ ...prev, [poll.id]: true }));
        continue;
      }
      void hasUserVotedOnPoll(poll.id, uid).then((alreadyVoted) => {
        if (cancelled) return;
        if (alreadyVoted) {
          setVotedPollIds((prev) => ({ ...prev, [poll.id]: true }));
        }
        setCheckedPollIds((prev) => ({ ...prev, [poll.id]: true }));
      });
    }
    return () => {
      cancelled = true;
    };
  }, [user?.uid, activePolls, checkedPollIds]);

  // Trigger poll visibility once the user visits/returns to Lobby (not during a match/matchmaking).
  // Once revealed, the top banner stays persistently visible across ALL non-match screens until voted.
  useEffect(() => {
    if (!user?.uid) return;
    if (route !== 'lobby') return;
    if (matchmakingGame !== null) return;
    if (activeOnlineMatch && !activeOnlineMatch.finished) return;

    const toReveal = activePolls.filter(
      (poll) =>
        checkedPollIds[poll.id] === true &&
        !votedPollIds[poll.id] &&
        !revealedPollIds[poll.id]
    );
    if (toReveal.length === 0) return;

    setRevealedPollIds((prev) => {
      const next = { ...prev };
      for (const p of toReveal) {
        next[p.id] = true;
      }
      return next;
    });
  }, [
    user?.uid,
    route,
    matchmakingGame,
    activeOnlineMatch,
    activePolls,
    checkedPollIds,
    votedPollIds,
    revealedPollIds,
  ]);

  // Guard admin route if user is not admin, and reset route when signed out
  useEffect(() => {
    if (!user) {
      navHistoryRef.current = [];
      setRoute('lobby');
      setNotificationsOpen(false);
      setOnboardingGuideOpen(false);
      onboardingCheckedUidRef.current = null;
      setIsPracticeMatch(false);
      setMatchmakingGame(null);
      setActiveOnlineMatch(null);
      setUnfinishedMatchModalOpen(false);
      setActiveChatTarget(null);
      setVisitedPlayerState((prev) => ({
        ...prev,
        loading: false,
        player: null,
        notFoundName: null,
        feedback: null,
      }));
      setGameProfileIsVisitor(false);
      setReplaySession(null);
      return;
    }
    if (route === 'admin' && !isAdmin) {
      setRoute('lobby');
    }
  }, [route, isAdmin, user]);

  // Show the New Player Onboarding Guide ONLY for brand-new signups on fresh devices
  // that have never used/installed the app before. Returning users or existing accounts skip it.
  useEffect(() => {
    if (!authReady || !user || legalSlug) return;
    if (newlyRegisteredUid !== user.uid) return;
    if (onboardingCheckedUidRef.current === user.uid) return;
    onboardingCheckedUidRef.current = user.uid;
    if (!hasSeenOnboardingGuide(user.uid) && !loadPersistedActiveMatch(user.uid)) {
      setOnboardingGuideOpen(true);
    } else {
      markOnboardingGuideSeen(user.uid);
      clearNewlyRegisteredUid();
    }
  }, [authReady, user, legalSlug, newlyRegisteredUid, clearNewlyRegisteredUid]);

  const handleDismissOnboardingGuide = useCallback(() => {
    if (user?.uid) {
      markOnboardingGuideSeen(user.uid);
    }
    clearNewlyRegisteredUid();
    setOnboardingGuideOpen(false);
  }, [user?.uid, clearNewlyRegisteredUid]);

  const localizedBrand = getLocalizedSiteBrand(t, siteConfig);

  useEffect(() => {
    const brand = localizedBrand.siteName || t('common.brandDefault');
    const canonicalOrigin = 'https://service-821367776124.ai.studio';
    const currentPath =
      legalSlug === 'privacy'
        ? '/privacy'
        : legalSlug === 'terms'
          ? '/terms'
          : '/';
    const canonicalUrl = `${canonicalOrigin}${currentPath}`;

    const canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.href = canonicalUrl;
    }
    const ogUrlMeta = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (ogUrlMeta) {
      ogUrlMeta.content = canonicalUrl;
    }

    if (legalSlug) {
      const legalTitleMap: Record<LegalPageSlug, string> = {
        privacy: t('routes.privacy'),
        terms: t('routes.terms'),
        'delete-account': t('routes.deleteAccount'),
      };
      document.title = `${legalTitleMap[legalSlug]} — ${brand}`;
      return;
    }
    if (!user) {
      const subtitle = localizedBrand.siteSubtitle || t('brand.siteSubtitle');
      document.title = subtitle ? `${brand} — ${subtitle}` : brand;
      return;
    }
    const gameName = t(`games.${selectedGame}.name`);
    if (route === 'game-hub') {
      document.title = `${gameName}${t('routes.gameHallSuffix')} — ${brand}`;
    } else if (route === 'game-profile') {
      document.title = `${gameName}${t('routes.rankMedalSuffix')} — ${brand}`;
    } else if (route === 'spectate') {
      document.title = `${gameName}${t('routes.spectateSuffix')} — ${brand}`;
    } else {
      const label = t(`routes.${route}`, { defaultValue: ROUTE_LABEL_MAP[route] });
      document.title = label ? `${label} — ${brand}` : brand;
    }
  }, [legalSlug, route, selectedGame, localizedBrand.siteName, localizedBrand.siteSubtitle, i18n.language, t, user]);

  useEffect(() => {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = siteConfig.logoUrl || '/pwa-192x192.png?v=3';
  }, [siteConfig.logoUrl]);

  const handleSaveSiteConfig = async (nextConfig: SiteConfig): Promise<boolean> => {
    if (!isAdmin) return false;
    setSiteConfigSaving(true);
    setSiteConfigError(null);
    setSiteConfig(nextConfig);
    try {
      const saved = await saveGlobalSiteConfig(nextConfig);
      setSiteConfig(saved);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')) {
        setSiteConfigError(
          '目前僅暫存於本機。請先將最新的 firestore.rules（含 siteConfig 管理員規則）發佈至 Firebase 控制台，並確認以已驗證的 azi814126@gmail.com 帳號登入。'
        );
      } else {
        setSiteConfigError('網站設定同步至雲端失敗，已暫存於本機。');
      }
      return false;
    } finally {
      setSiteConfigSaving(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const adminOpenFeedbackCount = adminFeedbackItems.filter((item) => item.status === 'open').length;

  const handleOpenNotifications = useCallback(() => {
    setNotificationsOpen(true);
    markAllNotificationsRead();
  }, [markAllNotificationsRead]);

  useEffect(() => {
    if (notificationsOpen && unreadCount > 0) {
      markAllNotificationsRead();
    }
  }, [notificationsOpen, unreadCount, markAllNotificationsRead]);

  const navigate = (next: ActiveRoute, options?: { recordHistory?: boolean }) => {
    if (next === 'admin' && !isAdmin) return;
    silentlyDismissIncomingRematch();
    if (activeOnlineMatch?.finished && next !== GAME_META[activeOnlineMatch.gameType].matchRoute) {
      clearOutgoingRematch();
    }
    const shouldRecord = options?.recordHistory !== false;
    if (shouldRecord && next !== route) {
      pushNavSnapshot(getCurrentNavSnapshot());
    } else {
      ensureHistoryGuard();
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  /**
   * Used by in-app top-left Back buttons so stepping back pops history cleanly
   * instead of creating ping-pong loops with the mobile Back gesture.
   */
  const navigateBackTo = (fallbackRoute: ActiveRoute) => {
    silentlyDismissIncomingRematch();
    const stack = navHistoryRef.current;
    const top = stack[stack.length - 1];
    if (top && top.route === fallbackRoute && (top.route !== 'admin' || isAdmin)) {
      stack.pop();
      setSelectedGame(top.selectedGame);
      setAcademyGame(top.academyGame);
      setReturnRoute(top.returnRoute);
      setSelectedRecordId(top.selectedRecordId);
      setSocialTab(top.socialTab);
      setGameProfileIsVisitor(top.gameProfileIsVisitor);
      if (top.visitedPlayer) {
        setVisitedPlayerState((prev) => ({
          ...prev,
          loading: false,
          player: top.visitedPlayer,
          notFoundName: null,
          source: top.visitedSource,
          feedback: null,
        }));
      }
      setRoute(top.route);
      ensureHistoryGuard();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    // If the fallback route exists earlier in history, unwind back to it
    for (let i = stack.length - 1; i >= 0; i--) {
      if (stack[i].route === fallbackRoute) {
        const target = stack[i];
        stack.length = i;
        setSelectedGame(target.selectedGame);
        setAcademyGame(target.academyGame);
        setReturnRoute(target.returnRoute);
        setSelectedRecordId(target.selectedRecordId);
        setSocialTab(target.socialTab);
        setGameProfileIsVisitor(target.gameProfileIsVisitor);
        if (target.visitedPlayer) {
          setVisitedPlayerState((prev) => ({
            ...prev,
            loading: false,
            player: target.visitedPlayer,
            notFoundName: null,
            source: target.visitedSource,
            feedback: null,
          }));
        }
        setRoute(target.route);
        ensureHistoryGuard();
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }
    }
    navigate(fallbackRoute, { recordHistory: false });
  };

  const handleOpenGameHub = (gameType: GameType, options?: { recordHistory?: boolean }) => {
    silentlyDismissIncomingRematch();
    if (options?.recordHistory !== false && (route !== 'game-hub' || selectedGame !== gameType)) {
      pushNavSnapshot(getCurrentNavSnapshot());
    }
    setSelectedGame(gameType);
    navigate('game-hub', { recordHistory: false });
  };

  const handleOpenGameProfile = (
    gameType: GameType,
    from: ActiveRoute,
    isVisitor = false
  ) => {
    silentlyDismissIncomingRematch();
    if (
      route !== 'game-profile' ||
      selectedGame !== gameType ||
      gameProfileIsVisitor !== isVisitor
    ) {
      pushNavSnapshot(getCurrentNavSnapshot());
    }
    setGameProfileIsVisitor(isVisitor);
    setSelectedGame(gameType);
    setReturnRoute(from);
    navigate('game-profile', { recordHistory: false });
  };

  const handleStartMatch = (gameType: GameType) => {
    if (activeOnlineMatch && !activeOnlineMatch.finished) {
      setUnfinishedMatchModalOpen(true);
      return;
    }
    clearOutgoingRematch();
    silentlyDismissIncomingRematch(true);
    if (activeOnlineMatch?.finished) {
      setActiveOnlineMatch(null);
    }
    setIsPracticeMatch(false);
    setSelectedGame(gameType);
    setMatchmakingGame(gameType);
  };

  // Triggered when clicking "繼續對弈" on the post-match settlement modal:
  // cleanly exits the finished match back to its Game Hub behind the scenes and immediately starts matchmaking for the next game.
  const handleContinueNextMatch = (gameType: GameType) => {
    if (isPracticeMatch) {
      handleStartPractice(gameType);
      return;
    }
    if (activeOnlineMatch && !activeOnlineMatch.finished) {
      setUnfinishedMatchModalOpen(true);
      return;
    }
    clearOutgoingRematch();
    silentlyDismissIncomingRematch(true);
    if (activeOnlineMatch?.finished) {
      setActiveOnlineMatch(null);
    }
    setIsPracticeMatch(false);
    setSelectedGame(gameType);
    setRoute('game-hub');
    setMatchmakingGame(gameType);
  };

  const startRematchWithOpponent = useCallback(
    (gameType: GameType, opponent: BotPoolProfile) => {
      clearOutgoingRematch();
      silentlyDismissIncomingRematch(true);
      const now = Date.now();
      const playerGoesFirst = pickBalancedPlayerGoesFirst(gameType, user?.uid, {
        rematchFrom: activeOnlineMatch?.playerGoesFirst,
      });
      const sessionId = `${gameType}_${opponent.id}_rematch_${now}`;
      const initialClock = createInitialClockSnapshot(
        settings.timeControl,
        playerGoesFirst,
        now
      );
      savePersistedActiveMatch(
        {
          version: 1,
          uid: user?.uid ?? 'guest',
          sessionId,
          gameType,
          opponent,
          playerGoesFirst,
          startedAt: now,
          clock: initialClock,
        },
        user?.uid
      );
      setActiveOnlineMatch({
        sessionId,
        gameType,
        opponent,
        playerGoesFirst,
        finished: false,
        initialSnapshot: null,
        initialClock,
      });
      beginBotLearningMatch(gameType, opponent.id);
      setMatchmakingGame(null);
      setIsPracticeMatch(false);
      setSelectedGame(gameType);
      setRoute(GAME_META[gameType].matchRoute);
      ensureHistoryGuard();
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [
      activeOnlineMatch?.playerGoesFirst,
      clearOutgoingRematch,
      settings.timeControl,
      silentlyDismissIncomingRematch,
      user?.uid,
    ]
  );

  const handleMatchmakingMatched = useCallback(
    (opponent: BotPoolProfile) => {
      clearOutgoingRematch();
      silentlyDismissIncomingRematch(true);
      const targetGame = matchmakingGame ?? selectedGame;
      const now = Date.now();
      const playerGoesFirst = pickBalancedPlayerGoesFirst(targetGame, user?.uid);
      const sessionId = `${targetGame}_${opponent.id}_${now}`;
      const initialClock = createInitialClockSnapshot(
        settings.timeControl,
        playerGoesFirst,
        now
      );
      savePersistedActiveMatch(
        {
          version: 1,
          uid: user?.uid ?? 'guest',
          sessionId,
          gameType: targetGame,
          opponent,
          playerGoesFirst,
          startedAt: now,
          clock: initialClock,
        },
        user?.uid
      );
      setActiveOnlineMatch({
        sessionId,
        gameType: targetGame,
        opponent,
        playerGoesFirst,
        finished: false,
        initialSnapshot: null,
        initialClock,
      });
      beginBotLearningMatch(targetGame, opponent.id);
      setMatchmakingGame(null);
      setIsPracticeMatch(false);
      setSelectedGame(targetGame);
      setRoute(GAME_META[targetGame].matchRoute);
      ensureHistoryGuard();
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [
      clearOutgoingRematch,
      settings.timeControl,
      matchmakingGame,
      selectedGame,
      silentlyDismissIncomingRematch,
      user?.uid,
    ]
  );

  // Rematch sends a request to the opponent; a new match starts only if the opponent accepts.
  const handleRequestRematch = useCallback(
    (gameType: GameType, opponent: BotPoolProfile | null) => {
      if (!opponent) {
        handleStartMatch(gameType);
        return;
      }
      if (!isBrowserOnline()) {
        showSocialToast(
          'error',
          t('matchmaking.offlineHeading', { defaultValue: '目前為離線狀態，無法進行配對' })
        );
        return;
      }
      if (activeOnlineMatch && !activeOnlineMatch.finished) {
        setUnfinishedMatchModalOpen(true);
        return;
      }

      // If the same opponent has already invited us to a rematch, accepting immediately starts the match.
      if (
        incomingRematch &&
        incomingRematch.opponent.id === opponent.id &&
        incomingRematch.gameType === gameType
      ) {
        startRematchWithOpponent(gameType, opponent);
        return;
      }

      if (outgoingRematch && outgoingRematch.opponentId === opponent.id) {
        return;
      }

      // Cancel any pending bot-initiated invite so we don't collide with our outgoing request.
      silentlyDismissIncomingRematch(true);

      const sentAt = Date.now();
      const sessionId = activeOnlineMatch?.sessionId ?? `${gameType}_${opponent.id}_${sentAt}`;
      const finishedAt = activeOnlineMatch?.finishedAt ?? sentAt;
      const lastPlayerResult = activeOnlineMatch?.lastResult;
      const lastLossAnalysis = activeOnlineMatch?.lastLossAnalysis;

      recordHumanRematchRequest({
        lastResult: lastPlayerResult,
        elapsedMs: Math.max(0, sentAt - finishedAt),
      });
      if (user?.uid) {
        void saveBotLearningToCloud(user.uid, exportCompactBotLearningSnapshot(user.uid));
      }

      setOutgoingRematch({
        sessionId,
        gameType,
        opponentId: opponent.id,
        opponentName: opponent.nickname,
        status: 'pending',
        sentAt,
      });

      const decision = decideBotRematchResponse({
        bot: opponent,
        finishedAt,
        requestedAt: sentAt,
        lastPlayerResult,
        lastLossAnalysis,
      });

      if (outgoingRematchTimerRef.current) {
        window.clearTimeout(outgoingRematchTimerRef.current);
        outgoingRematchTimerRef.current = null;
      }

      // Silent ignore (>15s elapsed or opponent already moved on): requester receives no message.
      if (decision.outcome === 'ignore') {
        return;
      }

      outgoingRematchTimerRef.current = window.setTimeout(() => {
        outgoingRematchTimerRef.current = null;
        const liveOutgoing = rematchLiveRef.current.outgoingRematch;
        if (!liveOutgoing || liveOutgoing.sessionId !== sessionId || liveOutgoing.status !== 'pending') {
          return;
        }

        if (!isBrowserOnline()) {
          clearOutgoingRematch();
          showSocialToast(
            'error',
            t('matchmaking.offlineHeading', { defaultValue: '目前為離線狀態，無法進行配對' })
          );
          return;
        }

        if (decision.outcome === 'accept') {
          startRematchWithOpponent(gameType, opponent);
        } else {
          setOutgoingRematch((prev) =>
            prev && prev.sessionId === sessionId ? { ...prev, status: 'declined' } : prev
          );
          showSocialToast(
            'error',
            t('rematch.declinedNotice', {
              name: opponent.nickname,
              defaultValue: '對方拒絕了再來一局邀請',
            })
          );
        }
      }, decision.delayMs);
    },
    [
      activeOnlineMatch,
      incomingRematch,
      outgoingRematch,
      showSocialToast,
      silentlyDismissIncomingRematch,
      startRematchWithOpponent,
      t,
      user?.uid,
    ]
  );

  const handleAcceptIncomingRematch = useCallback(
    (req: IncomingRematchRequest) => {
      if (!isBrowserOnline()) {
        silentlyDismissIncomingRematch(true);
        showSocialToast(
          'error',
          t('matchmaking.offlineHeading', { defaultValue: '目前為離線狀態，無法進行配對' })
        );
        return;
      }
      if (activeOnlineMatch && !activeOnlineMatch.finished) {
        silentlyDismissIncomingRematch(true);
        return;
      }
      recordHumanRematchInviteReaction({
        lastResult: req.lastPlayerResult,
        reaction: 'accept',
      });
      if (user?.uid) {
        void saveBotLearningToCloud(user.uid, exportCompactBotLearningSnapshot(user.uid));
      }
      startRematchWithOpponent(req.gameType, req.opponent);
    },
    [
      activeOnlineMatch,
      showSocialToast,
      silentlyDismissIncomingRematch,
      startRematchWithOpponent,
      t,
      user?.uid,
    ]
  );

  const handleDeclineIncomingRematch = useCallback(
    (req: IncomingRematchRequest) => {
      // Recipient explicitly declined the incoming rematch invitation.
      recordHumanRematchInviteReaction({
        lastResult: req.lastPlayerResult,
        reaction: 'decline',
      });
      if (user?.uid) {
        void saveBotLearningToCloud(user.uid, exportCompactBotLearningSnapshot(user.uid));
      }
      silentlyDismissIncomingRematch(true);
    },
    [silentlyDismissIncomingRematch, user?.uid]
  );

  const handleOpenSpectate = (gameType: GameType) => {
    silentlyDismissIncomingRematch();
    setSelectedGame(gameType);
    navigate('spectate');
  };

  const handleStartPractice = (gameType: GameType) => {
    if (activeOnlineMatch && !activeOnlineMatch.finished) {
      setUnfinishedMatchModalOpen(true);
      return;
    }
    clearOutgoingRematch();
    silentlyDismissIncomingRematch(true);
    if (activeOnlineMatch?.finished) {
      setActiveOnlineMatch(null);
    }
    beginBotLearningMatch(gameType);
    const nextFirst = pickBalancedPlayerGoesFirst(gameType, user?.uid);
    setPracticeSession({
      key: `practice_${gameType}_${Date.now()}`,
      playerGoesFirst: nextFirst,
    });
    setMatchmakingGame(null);
    setIsPracticeMatch(true);
    setSelectedGame(gameType);
    setAcademyGame(gameType);
    navigate(GAME_META[gameType].matchRoute);
  };

  const handleResumeActiveMatch = () => {
    if (!activeOnlineMatch) return;
    const persisted = loadPersistedActiveMatch(user?.uid);
    const clockToCheck =
      persisted && persisted.sessionId === activeOnlineMatch.sessionId
        ? persisted.clock
        : activeOnlineMatch.initialClock;
    if (clockToCheck && computeLiveClockFromSnapshot(clockToCheck).timeoutReason === 'opening-abort') {
      clearPersistedActiveMatch(user?.uid);
      setActiveOnlineMatch(null);
      setUnfinishedMatchModalOpen(false);
      showSocialToast(
        'error',
        t('match.openingAutoAbortToast', {
          defaultValue: '對局開局超過 1 分鐘未落子，已自動判定棄局（不計積分）',
        })
      );
      return;
    }
    silentlyDismissIncomingRematch(true);
    setUnfinishedMatchModalOpen(false);
    setIsPracticeMatch(false);
    setSelectedGame(activeOnlineMatch.gameType);
    setRoute(GAME_META[activeOnlineMatch.gameType].matchRoute);
    ensureHistoryGuard();
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleAddBotFriend = useCallback(
    (opponent: BotPoolProfile) => {
      markBotFriendRequestSent(opponent.id);
      setBotFriendVersion((v) => v + 1);
      showSocialToast(
        'success',
        t('matchmaking.friendInviteSent', { defaultValue: '好友邀請已送出' })
      );
    },
    [showSocialToast, t]
  );

  const handleMatchBack = (gameType: GameType) => {
    setMatchmakingGame(null);
    clearOutgoingRematch();
    silentlyDismissIncomingRematch();
    if (isPracticeMatch) {
      setIsPracticeMatch(false);
      setAcademyGame(gameType);
      navigateBackTo('academy');
      return;
    }
    if (activeOnlineMatch?.finished) {
      setActiveOnlineMatch(null);
    } else if (activeOnlineMatch && !activeOnlineMatch.finished) {
      showSocialToast('error', t('match.tempLeaveToast'));
    }
    setSelectedGame(gameType);
    navigateBackTo('game-hub');
  };

  // Voluntary abort (allowed when 0 or 1 ply has been played): terminates the match immediately with 0 Elo penalty and no opponent confirmation.
  const handleMatchAbort = (gameType: GameType) => {
    setMatchmakingGame(null);
    clearOutgoingRematch();
    silentlyDismissIncomingRematch(true);
    setUnfinishedMatchModalOpen(false);
    if (isPracticeMatch) {
      setIsPracticeMatch(false);
      setAcademyGame(gameType);
      showSocialToast('success', t('match.abortPracticeToast'));
      navigateBackTo('academy');
      return;
    }
    clearPersistedActiveMatch(user?.uid);
    setActiveOnlineMatch(null);
    showSocialToast('success', t('match.abortRankedToast'));
    setSelectedGame(gameType);
    navigateBackTo('game-hub');
  };

  const onlineMatchRecordHandler: typeof recordFinishedMatch = (payload) => {
    clearPersistedActiveMatch(user?.uid);
    const saved = recordFinishedMatch({ ...payload, isPractice: false });
    const finishedAt = Date.now();
    const finishedOpponentRaw = activeOnlineMatch?.opponent ?? null;
    const finishedOpponent =
      finishedOpponentRaw && typeof saved.opponentPostMatchElo === 'number'
        ? {
            ...finishedOpponentRaw,
            elo: saved.opponentPostMatchElo,
            rankTitle: resolveRankByElo(saved.opponentPostMatchElo).title,
          }
        : finishedOpponentRaw;
    const finishedSessionId = activeOnlineMatch?.sessionId ?? `${payload.gameType}_${finishedAt}`;
    const finishedOpponentId = payload.opponentUid || finishedOpponent?.id;
    const lossAnalysis = learnFromFinishedMatch({
      gameType: payload.gameType,
      result: payload.result,
      moves: (payload.moves ?? []).map((m) => m.notation),
      botId: finishedOpponentId,
      isPractice: false,
      wasComeback: payload.wasComeback,
    });
    if (user?.uid) {
      void saveBotLearningToCloud(user.uid, exportCompactBotLearningSnapshot(user.uid));
    }
    if (finishedOpponentId) {
      recordRematchSeriesResult(finishedOpponentId, payload.result, finishedAt);
      const updatedRecent = recordRecentOpponent(finishedOpponentId, user?.uid);
      setRecentOpponents(updatedRecent);
    }
    const viewingActive =
      activeOnlineMatch !== null &&
      !isPracticeMatch &&
      routeRef.current === GAME_META[activeOnlineMatch.gameType].matchRoute;
    if (viewingActive) {
      setActiveOnlineMatch((prev) =>
        prev
          ? {
              ...prev,
              opponent: finishedOpponent ?? prev.opponent,
              finished: true,
              finishedAt,
              lastResult: payload.result,
              lastLossAnalysis: lossAnalysis,
            }
          : null
      );
    } else {
      setActiveOnlineMatch(null);
      setUnfinishedMatchModalOpen(false);
      showSocialToast(
        payload.result === 'loss' ? 'error' : 'success',
        payload.result === 'loss' ? t('match.activeTimeoutToast') : t('match.activeEndedToast')
      );
    }

    // Let a non-lopsided bot opponent proactively press "再來一局" after a realistic pause
    // (especially when it judges it lost due to "大意失荊州" — blowing a winning/even position or toying).
    // Delivered only if the player is idle (not in an active match, matchmaking, or Academy).
    if (finishedOpponent) {
      const invitePlan = planBotInitiatedRematch({
        bot: finishedOpponent,
        lastPlayerResult: payload.result,
        lossAnalysis,
      });
      if (invitePlan) {
        if (incomingRematchScheduleRef.current) {
          window.clearTimeout(incomingRematchScheduleRef.current);
        }
        incomingRematchScheduleRef.current = window.setTimeout(() => {
          incomingRematchScheduleRef.current = null;
          const live = rematchLiveRef.current;
          if (!isBrowserOnline()) return;
          if (live.outgoingRematch !== null) return;
          if (!canReceiveRematchRequest(live)) return;

          const req: IncomingRematchRequest = {
            id: `rematch_in_${finishedOpponent.id}_${Date.now()}`,
            sessionId: finishedSessionId,
            gameType: payload.gameType,
            opponent: finishedOpponent,
            receivedAt: Date.now(),
            lastPlayerResult: payload.result,
          };
          setIncomingRematch(req);

          if (incomingRematchExpiryRef.current) {
            window.clearTimeout(incomingRematchExpiryRef.current);
          }
          incomingRematchExpiryRef.current = window.setTimeout(() => {
            incomingRematchExpiryRef.current = null;
            setIncomingRematch((curr) => {
              if (curr?.id === req.id) {
                recordHumanRematchInviteReaction({
                  lastResult: curr.lastPlayerResult,
                  reaction: 'ignore',
                });
                return null;
              }
              return curr;
            });
          }, INCOMING_REMATCH_TTL_MS);
        }, invitePlan.delayMs);
      }
    }

    return saved;
  };

  const practiceMatchRecordHandler: typeof recordFinishedMatch = (payload) => {
    learnFromFinishedMatch({
      gameType: payload.gameType,
      result: payload.result,
      moves: (payload.moves ?? []).map((m) => m.notation),
      isPractice: true,
    });
    if (user?.uid) {
      void saveBotLearningToCloud(user.uid, exportCompactBotLearningSnapshot(user.uid));
    }
    return recordFinishedMatch({ ...payload, isPractice: true });
  };

  const handleOpenAcademyForGame = (gameType: GameType) => {
    clearOutgoingRematch();
    silentlyDismissIncomingRematch(true);
    setAcademyGame(gameType);
    navigate('academy');
  };

  const handleOpenCultivation = (gameType: GameType) => {
    clearOutgoingRematch();
    silentlyDismissIncomingRematch(true);
    setSelectedGame(gameType);
    navigate('cultivation');
  };

  const handleOpenReview = (record: MatchRecord, from: ActiveRoute = route) => {
    clearOutgoingRematch();
    silentlyDismissIncomingRematch();
    if (activeOnlineMatch?.finished) {
      recordHumanPostMatchReview(activeOnlineMatch.lastResult);
      setActiveOnlineMatch(null);
    }
    setSelectedRecordId(record.id);
    setSelectedGame(record.gameType);
    setReturnRoute(
      from.startsWith('match-')
        ? isPracticeMatch
          ? 'academy'
          : 'game-hub'
        : from === 'game-review'
        ? 'profile'
        : from
    );
    setIsPracticeMatch(false);
    navigate('game-review');
  };

  const toggleSound = () => {
    updateSettings({ soundEnabled: !settings.soundEnabled });
  };

  // ===== SOCIAL & CHAT HANDLERS =====
  const handleOpenPlayerProfile = useCallback(
    (player: PublicPlayerProfile, source: FriendRequestSource) => {
      if (user && player.uid === user.uid) {
        navigate('profile');
        return;
      }
      pushNavSnapshot(getCurrentNavSnapshot());
      setVisitedPlayerState({
        loading: false,
        player,
        notFoundName: null,
        source,
        busy: false,
        feedback: null,
      });
      setRoute('player-profile');
      window.scrollTo({ top: 0, behavior: 'auto' });
      void social.refreshPlayerProfile(player.uid).then((fresh) => {
        if (!fresh) return;
        setVisitedPlayerState((prev) =>
          prev.player?.uid === fresh.uid ? { ...prev, player: fresh } : prev
        );
      });
    },
    [getCurrentNavSnapshot, pushNavSnapshot, social, user]
  );

  const handleInspectOpponentFromHistory = useCallback(
    (opponentName: string, opponentUid?: string) => {
      if (!user) return;
      if (
        (opponentUid && opponentUid === user.uid) ||
        opponentName.trim().toLowerCase() === profile.name.trim().toLowerCase()
      ) {
        navigate('profile');
        return;
      }
      const virtualPlayer = findBotProfileByIdOrName(opponentUid, opponentName);
      if (virtualPlayer) {
        pushNavSnapshot(getCurrentNavSnapshot());
        setVisitedPlayerState({
          loading: false,
          player: botToPublicPlayerProfile(virtualPlayer),
          notFoundName: null,
          source: 'history',
          busy: false,
          feedback: null,
        });
        setRoute('player-profile');
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }
      pushNavSnapshot(getCurrentNavSnapshot());
      setVisitedPlayerState({
        loading: true,
        player: null,
        notFoundName: opponentName,
        source: 'history',
        busy: false,
        feedback: null,
      });
      setRoute('player-profile');
      window.scrollTo({ top: 0, behavior: 'auto' });
      void findPlayerByNameOrUid(opponentName, opponentUid, user.uid).then((res) => {
        if (res.permissionBlocked) {
          showSocialToast('error', t('social.toastPermissionHint'));
        }
        setVisitedPlayerState((prev) => {
          if (res.player) {
            return { ...prev, loading: false, player: res.player, notFoundName: null };
          }
          return { ...prev, loading: false, player: null, notFoundName: opponentName };
        });
      });
    },
    [getCurrentNavSnapshot, profile.name, pushNavSnapshot, showSocialToast, t, user]
  );

  const handleOpenMatchReplay = useCallback(
    (record: MatchRecord, subject: ReplaySubjectInfo, from: ActiveRoute) => {
      pushNavSnapshot(getCurrentNavSnapshot());
      setReplaySession({ record, subject });
      setReturnRoute(from);
      setRoute('game-replay');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [getCurrentNavSnapshot, pushNavSnapshot]
  );

  const handleStartChatWithPlayer = useCallback(
    (player: PublicPlayerProfile) => {
      if (route !== 'social') {
        pushNavSnapshot(getCurrentNavSnapshot());
      } else {
        ensureHistoryGuard();
      }
      setActiveChatTarget(player);
      setSocialTab('chats');
      setRoute('social');
      window.scrollTo({ top: 0, behavior: 'auto' });
      void social.refreshPlayerProfile(player.uid);
    },
    [getCurrentNavSnapshot, pushNavSnapshot, route, social]
  );

  const handleAddFriend = useCallback(
    async (player: PublicPlayerProfile, source: FriendRequestSource) => {
      if (isBotProfileUid(player.uid)) {
        markBotFriendRequestSent(player.uid);
        setBotFriendVersion((v) => v + 1);
        const text = t('matchmaking.friendInviteSent', { defaultValue: '好友邀請已送出' });
        showSocialToast('success', text);
        setVisitedPlayerState((prev) =>
          prev.player?.uid === player.uid
            ? { ...prev, busy: false, feedback: { tone: 'success', text } }
            : prev
        );
        return;
      }
      setVisitedPlayerState((prev) =>
        prev.player?.uid === player.uid ? { ...prev, busy: true, feedback: null } : prev
      );
      const res = await social.sendFriendRequest(player, source);
      let tone: 'success' | 'error' = 'success';
      let text = '';
      if (res.ok) {
        if (res.status === 'accepted' || res.status === 'already_friends') {
          text = t('social.toastRequestAccepted', { name: player.name });
        } else {
          text = t('social.toastRequestSent', { name: player.name });
        }
      } else {
        tone = 'error';
        if (res.code === 'disallowed') {
          text = t('social.toastRequestDisallowed');
        } else if (res.code === 'permission_denied') {
          text = t('social.toastPermissionHint');
        } else {
          text = t('social.toastRequestDisallowed');
        }
      }
      showSocialToast(tone, text);
      setVisitedPlayerState((prev) =>
        prev.player?.uid === player.uid
          ? { ...prev, busy: false, feedback: { tone, text } }
          : prev
      );
    },
    [social, showSocialToast, t]
  );

  const handleAcceptRequest = useCallback(
    async (req: FriendRequestItem) => {
      setVisitedPlayerState((prev) =>
        prev.player?.uid === req.fromUid ? { ...prev, busy: true, feedback: null } : prev
      );
      const res = await social.acceptFriendRequest(req);
      if (res.ok) {
        const text = t('social.toastRequestAccepted', { name: req.fromName });
        showSocialToast('success', text);
        setVisitedPlayerState((prev) =>
          prev.player?.uid === req.fromUid
            ? { ...prev, busy: false, feedback: { tone: 'success', text } }
            : prev
        );
      } else {
        const text =
          res.code === 'permission_denied'
            ? t('social.toastPermissionHint')
            : t('social.toastRequestDisallowed');
        showSocialToast('error', text);
        setVisitedPlayerState((prev) =>
          prev.player?.uid === req.fromUid
            ? { ...prev, busy: false, feedback: { tone: 'error', text } }
            : prev
        );
      }
    },
    [social, showSocialToast, t]
  );

  const handleDeclineRequest = useCallback(
    async (requestId: string) => {
      setVisitedPlayerState((prev) => ({ ...prev, busy: true, feedback: null }));
      await social.declineFriendRequest(requestId);
      setVisitedPlayerState((prev) => ({ ...prev, busy: false }));
    },
    [social]
  );

  const handleCancelRequest = useCallback(
    async (requestId: string) => {
      if (requestId.startsWith('bot-req-')) {
        clearBotFriendRequest(requestId.replace('bot-req-', ''));
        setBotFriendVersion((v) => v + 1);
        setVisitedPlayerState((prev) => ({ ...prev, busy: false, feedback: null }));
        return;
      }
      setVisitedPlayerState((prev) => ({ ...prev, busy: true, feedback: null }));
      await social.cancelFriendRequest(requestId);
      setVisitedPlayerState((prev) => ({ ...prev, busy: false }));
    },
    [social]
  );

  const handleRemoveFriend = useCallback(
    async (targetUid: string) => {
      setVisitedPlayerState((prev) => ({ ...prev, busy: true, feedback: null }));
      await social.removeFriend(targetUid);
      setVisitedPlayerState((prev) => ({ ...prev, busy: false }));
    },
    [social]
  );

  const handleSendChatMessage = useCallback(
    async (
      target: PublicPlayerProfile,
      text: string,
      type: 'text' | 'invite' = 'text',
      gameType?: GameType
    ): Promise<boolean> => {
      const res = await social.sendMessage(target, text, type, gameType);
      if (!res.ok) {
        if (res.code === 'permission_denied') {
          showSocialToast('error', t('social.toastPermissionHint'));
        } else if (res.code === 'disallowed') {
          showSocialToast('error', t('social.toastMsgDisallowed'));
        }
        return false;
      }
      return true;
    },
    [social, showSocialToast, t]
  );

  const effectiveSettings = {
    ...settings,
    boardTheme: settings.boardTheme || siteConfig.defaultBoardTheme,
  };

  // Keep fresh references for the global mobile/browser Back (popstate) handler
  const backRuntimeRef = useRef({
    user,
    isAdmin,
    route,
    selectedGame,
    academyGame,
    returnRoute,
    selectedRecordId,
    socialTab,
    visitedPlayer: visitedPlayerState.player,
    visitedSource: visitedPlayerState.source,
    gameProfileIsVisitor,
    isPracticeMatch,
    activeOnlineMatch,
    handleMatchBack,
    silentlyDismissIncomingRematch,
    clearOutgoingRematch,
    showSocialToast,
    t,
  });
  backRuntimeRef.current = {
    user,
    isAdmin,
    route,
    selectedGame,
    academyGame,
    returnRoute,
    selectedRecordId,
    socialTab,
    visitedPlayer: visitedPlayerState.player,
    visitedSource: visitedPlayerState.source,
    gameProfileIsVisitor,
    isPracticeMatch,
    activeOnlineMatch,
    handleMatchBack,
    silentlyDismissIncomingRematch,
    clearOutgoingRematch,
    showSocialToast,
    t,
  };

  useEffect(() => {
    const handlePopState = () => {
      if (exitingAppRef.current) return;

      // 1. Sync legal page URL transitions (/privacy, /terms, /delete-account <-> /)
      const nextLegal = resolveLegalSlugFromPath(window.location.pathname);
      if (legalSlugRef.current !== nextLegal) {
        setLegalSlug(nextLegal);
        if (!nextLegal) {
          ensureHistoryGuard();
        }
        return;
      }

      // 2. Dismiss topmost open modal, sheet, popover, chat conversation, or spectate room
      if (popTopBackHandler()) {
        ensureHistoryGuard();
        return;
      }

      const live = backRuntimeRef.current;

      // 3. On the logged-out Welcome screen, allow normal browser back exit
      if (!live.user) return;

      // 4. If currently inside an active/practice match, step back cleanly to Hub / Academy
      const viewingOnline =
        !live.isPracticeMatch &&
        live.activeOnlineMatch !== null &&
        live.route === GAME_META[live.activeOnlineMatch.gameType].matchRoute;
      const viewingPractice = live.isPracticeMatch && live.route.startsWith('match-');
      if (viewingOnline && live.activeOnlineMatch) {
        ensureHistoryGuard();
        live.handleMatchBack(live.activeOnlineMatch.gameType);
        return;
      }
      if (viewingPractice) {
        ensureHistoryGuard();
        const practiceGame =
          (Object.keys(GAME_META) as GameType[]).find(
            (g) => GAME_META[g].matchRoute === live.route
          ) ?? live.selectedGame;
        live.handleMatchBack(practiceGame);
        return;
      }

      // 5. Pop previous in-app screen from our navigation stack
      const currentSnap: NavHistorySnapshot = {
        route: live.route,
        selectedGame: live.selectedGame,
        academyGame: live.academyGame,
        returnRoute: live.returnRoute,
        selectedRecordId: live.selectedRecordId,
        socialTab: live.socialTab,
        visitedPlayer: live.visitedPlayer,
        visitedSource: live.visitedSource,
        gameProfileIsVisitor: live.gameProfileIsVisitor,
      };
      const stack = navHistoryRef.current;
      while (stack.length > 0) {
        const prev = stack.pop()!;
        if (prev.route === 'admin' && !live.isAdmin) continue;
        if (isSameNavSnapshot(prev, currentSnap)) continue;
        ensureHistoryGuard();
        live.silentlyDismissIncomingRematch();
        if (
          live.activeOnlineMatch?.finished &&
          prev.route !== GAME_META[live.activeOnlineMatch.gameType].matchRoute
        ) {
          live.clearOutgoingRematch();
        }
        setSelectedGame(prev.selectedGame);
        setAcademyGame(prev.academyGame);
        setReturnRoute(prev.returnRoute);
        setSelectedRecordId(prev.selectedRecordId);
        setSocialTab(prev.socialTab);
        setGameProfileIsVisitor(prev.gameProfileIsVisitor);
        if (prev.visitedPlayer) {
          setVisitedPlayerState((p) => ({
            ...p,
            loading: false,
            player: prev.visitedPlayer,
            notFoundName: null,
            source: prev.visitedSource,
            feedback: null,
          }));
        }
        setRoute(prev.route);
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      // 6. If stack is empty but not yet at Lobby, return to Lobby first
      if (live.route !== 'lobby') {
        ensureHistoryGuard();
        live.silentlyDismissIncomingRematch();
        setRoute('lobby');
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      // 7. At root Lobby: press Back twice within 2.2s to leave the website cleanly
      const now = Date.now();
      if (now - lastRootBackAtRef.current < EXIT_DOUBLE_BACK_MS) {
        exitingAppRef.current = true;
        window.history.back();
        window.setTimeout(() => {
          exitingAppRef.current = false;
        }, 600);
        return;
      }

      lastRootBackAtRef.current = now;
      ensureHistoryGuard();
      live.showSocialToast(
        'success',
        live.t('nav.pressBackAgainToExit', { defaultValue: '再按一次返回鍵即可離開' })
      );
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const visitedLivePlayer = visitedPlayerState.player
    ? social.profileCache[visitedPlayerState.player.uid] ?? visitedPlayerState.player
    : null;
  const visitedPlayerBundle = useMemo(
    () =>
      visitedLivePlayer
        ? buildVisitedPlayerProfileData(visitedLivePlayer, profile, records, user?.uid)
        : null,
    [visitedLivePlayer, profile, records, user?.uid]
  );

  // Public static routes (/privacy, /terms, /delete-account) must remain accessible without login
  if (legalSlug) {
    return (
      <LegalPageScreen
        slug={legalSlug}
        siteConfig={siteConfig}
        user={user}
        authBusy={authBusy}
        onNavigateLegal={openLegalPage}
        onBackToApp={closeLegalPage}
        onDeleteAccount={deleteAccount}
      />
    );
  }

  if (!authReady) {
    return (
      <AuthLoadingSplash
        customLogoUrl={siteConfig.logoUrl}
        siteName={localizedBrand.siteName || t('common.brandDefault')}
      />
    );
  }

  if (!user) {
    return (
      <WelcomeScreen
        siteConfig={siteConfig}
        currentLanguage={settings.language}
        onChangeLanguage={(lang) => updateSettings({ language: lang })}
      />
    );
  }

  const matchmakingTargetGame = matchmakingGame ?? selectedGame;
  const matchmakingStreaks = computeRankedStreaksForGame(
    records,
    matchmakingTargetGame,
    gameStats[matchmakingTargetGame].currentStreak
  );

  const matchmakingOverlay = (
    <>
      <MatchmakingModal
        open={matchmakingGame !== null}
        gameType={matchmakingTargetGame}
        timeControl={effectiveSettings.timeControl}
        playerProfile={profile}
        playerElo={gameStats[matchmakingTargetGame].elo}
        playerRankTitle={gameStats[matchmakingTargetGame].rankTitle}
        winStreak={matchmakingStreaks.winStreak}
        lossStreak={matchmakingStreaks.lossStreak}
        recentNetScore={matchmakingStreaks.recentNetScore}
        currentUserUid={user.uid}
        recentOpponents={recentOpponents}
        onCancel={() => setMatchmakingGame(null)}
        onMatched={handleMatchmakingMatched}
      />
      <AnimatePresence>
        {socialToast && (
          <motion.div
            key={`${socialToast.tone}-${socialToast.text}`}
            initial={TOAST_BOTTOM_MOTION.initial}
            animate={TOAST_BOTTOM_MOTION.animate}
            exit={TOAST_BOTTOM_MOTION.exit}
            role="status"
            aria-live="polite"
            className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full shadow-xl border text-label-md font-semibold max-w-[92vw] text-center pointer-events-none"
            style={{
              background:
                socialToast.tone === 'success'
                  ? 'linear-gradient(135deg, #24190E 0%, #3A2715 100%)'
                  : 'linear-gradient(135deg, #6B1F1B 0%, #4A1411 100%)',
              color: socialToast.tone === 'success' ? '#F8E3B5' : '#FFE4E2',
              borderColor:
                socialToast.tone === 'success'
                  ? 'rgba(216,170,84,0.55)'
                  : 'rgba(244,142,138,0.5)',
            }}
          >
            {socialToast.text}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {unfinishedMatchModalOpen && activeOnlineMatch && !activeOnlineMatch.finished && (
          <motion.div
            key="unfinished-match-backdrop"
            initial={BACKDROP_MOTION.initial}
            animate={BACKDROP_MOTION.animate}
            exit={BACKDROP_MOTION.exit}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
            onClick={() => setUnfinishedMatchModalOpen(false)}
          >
            <motion.div
              initial={CENTER_CARD_MOTION.initial}
              animate={CENTER_CARD_MOTION.animate}
              exit={CENTER_CARD_MOTION.exit}
              className="w-full max-w-sm rounded-2xl bg-[#FBF4E6] border border-[#D4A758]/60 shadow-2xl p-6 space-y-4 text-[#231507]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-900/10 border border-amber-700/30 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-amber-800" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-serif text-[18px] font-bold tracking-wide text-[#231507]">
                    {t('unfinishedMatch.title')}
                  </h2>
                  <p className="text-[13px] text-[#5B4429] mt-1 leading-relaxed">
                    {t('unfinishedMatch.desc')}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#F1E4C9]/80 border border-[#D4A758]/40 px-3.5 py-2.5 flex items-center justify-between gap-2 text-[13px]">
                <div className="flex items-center gap-2 min-w-0">
                  <Swords className="w-4 h-4 text-[#8A5A1A] shrink-0" />
                  <span className="font-semibold text-[#2B1B0C] truncate">
                    {t(`games.${activeOnlineMatch.gameType}.name`)} vs{' '}
                    {activeOnlineMatch.opponent.nickname}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-amber-800 shrink-0 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {t('unfinishedMatch.clocking')}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setUnfinishedMatchModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#CBB48C] bg-white/70 text-[13px] font-semibold text-[#4B3720] hover:bg-white transition cursor-pointer"
                >
                  {t('unfinishedMatch.close')}
                </button>
                <button
                  type="button"
                  onClick={handleResumeActiveMatch}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-b from-[#3A2715] to-[#211409] border border-[#D4A34C]/70 text-[#FCE6B3] text-[13px] font-semibold shadow-sm hover:brightness-110 transition cursor-pointer"
                >
                  <span>{t('unfinishedMatch.resume')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );

  const renderMatchComponent = ({
    instanceKey,
    gameType,
    opponent,
    isPractice,
    initialPlayerFirst,
    sessionId,
    initialSnapshot,
    initialClock,
    recordHandler,
  }: {
    instanceKey: string;
    gameType: GameType;
    opponent: BotPoolProfile | null;
    isPractice: boolean;
    initialPlayerFirst?: boolean;
    sessionId?: string;
    initialSnapshot?: Record<string, unknown> | null;
    initialClock?: PersistedClockSnapshot | null;
    recordHandler: typeof recordFinishedMatch;
  }) => {
    const reviewFrom: ActiveRoute = isPractice ? 'academy' : 'game-hub';
    const commonProps = {
      profile,
      settings: effectiveSettings,
      matchedOpponent: opponent,
      isPractice,
      initialPlayerFirst,
      sessionId,
      initialSnapshot,
      initialClock,
      onAddFriend: handleAddBotFriend,
      onRequestRematch: !isPractice ? () => handleRequestRematch(gameType, opponent) : undefined,
      onContinueMatch: !isPractice ? () => handleContinueNextMatch(gameType) : undefined,
      onToggleSound: toggleSound,
      onBack: () => handleMatchBack(gameType),
      onAbort: () => handleMatchAbort(gameType),
      onOpenReview: (rec: MatchRecord) => handleOpenReview(rec, reviewFrom),
      recordFinishedMatch: recordHandler,
    };

    switch (gameType) {
      case 'xiangqi':
        return (
          <XiangqiMatch
            key={instanceKey}
            {...commonProps}
            gameStats={gameStats.xiangqi}
            onGameEnd={(rec) => handleOpenReview(rec, reviewFrom)}
          />
        );
      case 'dark-chess':
        return (
          <DarkChessMatch
            key={instanceKey}
            {...commonProps}
            gameStats={gameStats['dark-chess']}
          />
        );
      case 'go':
        return <GoMatch key={instanceKey} {...commonProps} gameStats={gameStats.go} />;
      case 'chess':
        return <ChessMatch key={instanceKey} {...commonProps} gameStats={gameStats.chess} />;
      case 'shogi':
        return <ShogiMatch key={instanceKey} {...commonProps} gameStats={gameStats.shogi} />;
      case 'checkers':
        return (
          <CheckersMatch key={instanceKey} {...commonProps} gameStats={gameStats.checkers} />
        );
      case 'othello':
        return <OthelloMatch key={instanceKey} {...commonProps} gameStats={gameStats.othello} />;
      case 'gomoku':
        return <GomokuMatch key={instanceKey} {...commonProps} gameStats={gameStats.gomoku} />;
    }
  };

  const isViewingActiveOnlineMatch =
    !isPracticeMatch &&
    activeOnlineMatch !== null &&
    route === GAME_META[activeOnlineMatch.gameType].matchRoute;

  const isViewingPracticeMatch = isPracticeMatch && route.startsWith('match-');
  const isViewingAnyMatch = isViewingActiveOnlineMatch || isViewingPracticeMatch;

  const practiceRouteGame: GameType | null = isViewingPracticeMatch
    ? ((Object.keys(GAME_META) as GameType[]).find(
        (g) => GAME_META[g].matchRoute === route
      ) ?? selectedGame)
    : null;

  const activeTab: 'lobby' | 'academy' | 'social' | 'profile' | 'settings' | 'admin' =
    route === 'admin' && isAdmin
      ? 'admin'
      : route === 'academy'
      ? 'academy'
      : route === 'social' || route === 'player-profile' || route === 'game-replay'
      ? 'social'
      : route === 'profile' || route === 'game-profile' || route === 'game-review'
      ? 'profile'
      : route === 'settings' || route === 'profile-tags'
      ? 'settings'
      : 'lobby';

  const activeRecord = records.find((r) => r.id === selectedRecordId) ?? records[0];

  const handleLeavePlayerProfile = () => {
    const stack = navHistoryRef.current;
    const prev = stack[stack.length - 1];
    navigateBackTo(prev ? prev.route : 'social');
  };

  const isVisitorGameProfileActive =
    route === 'game-profile' && gameProfileIsVisitor && Boolean(visitedPlayerBundle);

  const headerNode =
    route === 'lobby' ? (
      <LobbyHeader
        profile={profile}
        unreadCount={unreadCount}
        siteConfig={siteConfig}
        isAdmin={isAdmin}
        adminBadgeCount={adminOpenFeedbackCount}
        onOpenNotifications={handleOpenNotifications}
        onNavigate={navigate}
      />
    ) : route === 'game-hub' ? (
      <GameHubHeader
        gameType={selectedGame}
        unreadCount={unreadCount}
        onBack={() => navigateBackTo('lobby')}
        onOpenNotifications={handleOpenNotifications}
        onOpenSettings={() => navigate('settings')}
      />
    ) : route === 'spectate' ? (
      <SpectateHeader
        gameType={selectedGame}
        soundEnabled={settings.soundEnabled}
        onBack={() => navigateBackTo('game-hub')}
        onToggleSound={toggleSound}
      />
    ) : route === 'cultivation' ? (
      <CultivationPavilionHeader
        gameType={selectedGame}
        currentElo={gameStats[selectedGame].elo}
        onBack={() => navigateBackTo('game-hub')}
        onOpenSettings={() => navigate('settings')}
      />
    ) : route === 'player-profile' ? (
      <PlayerProfileHeader
        player={visitedLivePlayer}
        loading={visitedPlayerState.loading}
        onBack={handleLeavePlayerProfile}
      />
    ) : route === 'game-replay' && replaySession ? (
      <MatchReplayHeader
        record={replaySession.record}
        soundEnabled={settings.soundEnabled}
        onBack={() => navigateBackTo(returnRoute)}
        onToggleSound={toggleSound}
      />
    ) : route === 'game-profile' ? (
      <GameProfileHeader
        gameType={selectedGame}
        onBack={() => navigateBackTo(returnRoute)}
        onStartMatch={() => handleStartMatch(selectedGame)}
        isVisitor={isVisitorGameProfileActive}
        ownerName={isVisitorGameProfileActive ? visitedPlayerBundle?.profile.name : undefined}
      />
    ) : route === 'academy' ? (
      <SimpleTitleHeader
        title={t('routes.academy')}
        subtitle={localizedBrand.siteName}
        iconId="academy"
        unreadCount={unreadCount}
        isAdmin={isAdmin}
        adminBadgeCount={adminOpenFeedbackCount}
        onOpenAdmin={() => navigate('admin')}
        onOpenNotifications={handleOpenNotifications}
        onNavigateSettings={() => navigate('settings')}
      />
    ) : route === 'social' ? (
      <SimpleTitleHeader
        title={t('routes.social')}
        subtitle={localizedBrand.siteName}
        iconId="social"
        unreadCount={unreadCount}
        isAdmin={isAdmin}
        adminBadgeCount={adminOpenFeedbackCount}
        onOpenAdmin={() => navigate('admin')}
        onOpenNotifications={handleOpenNotifications}
        onNavigateSettings={() => navigate('settings')}
      />
    ) : route === 'profile' ? (
      <SimpleTitleHeader
        title={t('routes.profile')}
        subtitle={localizedBrand.siteName}
        iconId="profile"
        unreadCount={unreadCount}
        isAdmin={isAdmin}
        adminBadgeCount={adminOpenFeedbackCount}
        onOpenAdmin={() => navigate('admin')}
        onOpenNotifications={handleOpenNotifications}
        onNavigateSettings={() => navigate('settings')}
      />
    ) : route === 'profile-tags' ? (
      <ProfileTagsHeader
        selectedCount={draftProfileTags.length}
        saving={savingProfileTags}
        onBack={() => navigateBackTo('settings')}
        onSave={() => {
          void (async () => {
            setSavingProfileTags(true);
            try {
              await updateProfile({ tags: sanitizeProfileTags(draftProfileTags) });
              navigateBackTo('settings');
            } finally {
              setSavingProfileTags(false);
            }
          })();
        }}
      />
    ) : route === 'settings' ? (
      <SimpleTitleHeader
        title={t('routes.settings')}
        subtitle={localizedBrand.siteName}
        iconId="settings"
        unreadCount={unreadCount}
        hideSettingsButton
        isAdmin={isAdmin}
        adminBadgeCount={adminOpenFeedbackCount}
        onOpenAdmin={() => navigate('admin')}
        onOpenNotifications={handleOpenNotifications}
        onNavigateSettings={() => navigate('settings')}
      />
    ) : route === 'admin' && isAdmin ? (
      <SimpleTitleHeader
        title={t('routes.admin')}
        subtitle={localizedBrand.siteName}
        iconId="admin"
        unreadCount={unreadCount}
        onOpenNotifications={handleOpenNotifications}
        onNavigateSettings={() => navigate('settings')}
      />
    ) : route === 'poll' ? (
      <PollVoteHeader
        onBack={() => {
          const stack = navHistoryRef.current;
          const prev = stack[stack.length - 1];
          navigateBackTo(prev ? prev.route : 'lobby');
        }}
      />
    ) : (
      <GameReviewHeader
        onBack={() => navigateBackTo(returnRoute)}
        bookmarked={activeRecord?.bookmarked ?? false}
        onToggleBookmark={
          activeRecord
            ? () => {
                toggleBookmark(activeRecord.id);
                showSocialToast(
                  'success',
                  activeRecord.bookmarked ? t('review.bookmarkRemoved') : t('review.bookmarkAdded')
                );
              }
            : undefined
        }
      />
    );

  void botFriendVersion;
  const visitedRelationship = !visitedLivePlayer
    ? { status: 'none' as const }
    : isBotProfileUid(visitedLivePlayer.uid)
    ? hasSentBotFriendRequest(visitedLivePlayer.uid)
      ? {
          status: 'outgoing_pending' as const,
          request: {
            id: `bot-req-${visitedLivePlayer.uid}`,
            fromUid: user.uid,
            fromName: profile.name,
            fromAvatar: profile.avatarUrl,
            fromRank: profile.rankTitle,
            toUid: visitedLivePlayer.uid,
            toName: visitedLivePlayer.name,
            toAvatar: visitedLivePlayer.avatarUrl,
            toRank: visitedLivePlayer.rankTitle,
            status: 'pending' as const,
            source: visitedPlayerState.source,
            participants: [user.uid, visitedLivePlayer.uid] as [string, string],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }
      : { status: 'none' as const }
    : social.getRelationship(visitedLivePlayer.uid);

  const activeMatchResumeInfo: ActiveMatchResumeInfo | null =
    activeOnlineMatch && !activeOnlineMatch.finished
      ? {
          sessionId: activeOnlineMatch.sessionId,
          gameType: activeOnlineMatch.gameType,
          opponent: activeOnlineMatch.opponent,
          clock:
            activeOnlineMatch.initialClock ??
            createInitialClockSnapshot(
              effectiveSettings.timeControl,
              activeOnlineMatch.playerGoesFirst
            ),
        }
      : null;

  const pendingRevealedPolls = activePolls.filter(
    (poll) =>
      checkedPollIds[poll.id] === true &&
      !votedPollIds[poll.id] &&
      revealedPollIds[poll.id] === true
  );
  const persistentBannerPoll: SitePoll | null =
    route !== 'poll' &&
    !isViewingAnyMatch &&
    matchmakingGame === null &&
    !(activeOnlineMatch && !activeOnlineMatch.finished)
      ? pendingRevealedPolls[0] ?? null
      : null;
  const selectedPollForVote: SitePoll | null =
    (activePollId ? activePolls.find((p) => p.id === activePollId) : null) ??
    pendingRevealedPolls[0] ??
    null;

  const handleOpenPollPage = (poll: SitePoll) => {
    setActivePollId(poll.id);
    navigate('poll');
  };

  const handleLeavePollPage = () => {
    const stack = navHistoryRef.current;
    const prev = stack[stack.length - 1];
    navigateBackTo(prev ? prev.route : 'lobby');
  };

  return (
    <MotionConfig reducedMotion="user">
    <RematchContext.Provider value={{ outgoingRematch }}>
      {/* Persistent online match: stays mounted while player navigates away so clocks keep ticking */}
      {activeOnlineMatch && (
        <div className={isViewingActiveOnlineMatch ? '' : 'hidden'}>
          {renderMatchComponent({
            instanceKey: activeOnlineMatch.sessionId,
            gameType: activeOnlineMatch.gameType,
            opponent: activeOnlineMatch.opponent,
            isPractice: false,
            initialPlayerFirst: activeOnlineMatch.playerGoesFirst,
            sessionId: activeOnlineMatch.sessionId,
            initialSnapshot: activeOnlineMatch.initialSnapshot ?? null,
            initialClock: activeOnlineMatch.initialClock ?? null,
            recordHandler: onlineMatchRecordHandler,
          })}
        </div>
      )}

      {/* Standalone practice match */}
      {isViewingPracticeMatch &&
        practiceRouteGame &&
        renderMatchComponent({
          instanceKey: practiceSession?.key ?? `practice_${practiceRouteGame}`,
          gameType: practiceRouteGame,
          opponent: null,
          isPractice: true,
          initialPlayerFirst: practiceSession?.playerGoesFirst,
          recordHandler: practiceMatchRecordHandler,
        })}

      {!isViewingAnyMatch && (
        <>
          <AppShell
        activeTab={activeTab}
        onNavigate={navigate}
        header={headerNode}
        topBanner={
          <LobbyPollBanner
            poll={persistentBannerPoll}
            pendingCount={pendingRevealedPolls.length}
            onGoToVote={handleOpenPollPage}
          />
        }
        notificationsOpen={notificationsOpen}
        onCloseNotifications={() => setNotificationsOpen(false)}
        notifications={notifications}
        onMarkNotificationRead={markNotificationRead}
        onMarkAllRead={markAllNotificationsRead}
        siteName={localizedBrand.siteName}
        sidebarTagline={localizedBrand.sidebarTagline}
        customLogoUrl={siteConfig.logoUrl}
        accountName={profile.name}
        isAdmin={isAdmin}
        socialBadgeCount={social.totalSocialBadgeCount}
        adminBadgeCount={adminOpenFeedbackCount}
      >
        {route === 'lobby' && (
          <LobbyScreen
            gameStats={gameStats}
            siteConfig={siteConfig}
            activeMatch={activeMatchResumeInfo}
            onResumeActiveMatch={handleResumeActiveMatch}
            onOpenGameHub={handleOpenGameHub}
          />
        )}
        {route === 'poll' && (
          <PollVoteScreen
            poll={selectedPollForVote}
            alreadyVoted={Boolean(selectedPollForVote && votedPollIds[selectedPollForVote.id])}
            userUid={user.uid}
            userName={profile.name}
            onVoted={(pollId) => {
              setVotedPollIds((prev) => ({ ...prev, [pollId]: true }));
              setCheckedPollIds((prev) => ({ ...prev, [pollId]: true }));
            }}
            onBackToLobby={handleLeavePollPage}
          />
        )}
        {route === 'game-hub' && (
          <GameHubScreen
            gameType={selectedGame}
            stats={gameStats[selectedGame]}
            badges={badges}
            records={records}
            playerAvatar={profile.avatarUrl}
            playerName={profile.name}
            timeControl={effectiveSettings.timeControl}
            activeMatch={activeMatchResumeInfo}
            onResumeActiveMatch={handleResumeActiveMatch}
            onSelectTimeControl={(tc) => updateSettings({ timeControl: tc })}
            onStartMatch={() => handleStartMatch(selectedGame)}
            onOpenSpectate={() => handleOpenSpectate(selectedGame)}
            onOpenGameProfile={() => handleOpenGameProfile(selectedGame, 'game-hub')}
            onOpenAcademyForGame={() => handleOpenAcademyForGame(selectedGame)}
            onOpenCultivation={() => handleOpenCultivation(selectedGame)}
            onOpenReview={(rec) => handleOpenReview(rec, 'game-hub')}
            isAdmin={isAdmin}
          />
        )}
        {route === 'cultivation' && (
          <CultivationPavilionScreen
            gameType={selectedGame}
            stats={gameStats[selectedGame]}
            soundEnabled={effectiveSettings.soundEnabled}
            soundVolume={effectiveSettings.volume}
            soundStyle={effectiveSettings.soundStyle}
            onAwardPoints={() => awardCultivationPoints(selectedGame, isAdmin)}
            onBackToGameHub={() => navigateBackTo('game-hub')}
            isAdmin={isAdmin}
          />
        )}
        {route === 'spectate' && (
          <SpectateScreen
            gameType={selectedGame}
            settings={effectiveSettings}
            onStartMatch={() => handleStartMatch(selectedGame)}
          />
        )}
        {route === 'game-profile' && (
          <GameProfileScreen
            gameType={selectedGame}
            stats={
              isVisitorGameProfileActive && visitedPlayerBundle
                ? visitedPlayerBundle.gameStats[selectedGame]
                : gameStats[selectedGame]
            }
            badges={
              isVisitorGameProfileActive && visitedPlayerBundle
                ? visitedPlayerBundle.badges
                : badges
            }
            records={
              isVisitorGameProfileActive && visitedPlayerBundle
                ? visitedPlayerBundle.records
                : records
            }
            playerAvatar={
              isVisitorGameProfileActive && visitedPlayerBundle
                ? visitedPlayerBundle.profile.avatarUrl
                : profile.avatarUrl
            }
            playerName={
              isVisitorGameProfileActive && visitedPlayerBundle
                ? visitedPlayerBundle.profile.name
                : profile.name
            }
            isVisitor={isVisitorGameProfileActive}
            onSwitchGame={(next) => {
              if (next !== selectedGame) {
                pushNavSnapshot(getCurrentNavSnapshot());
                setSelectedGame(next);
              }
            }}
            onStartMatch={() => handleStartMatch(selectedGame)}
            onOpenReview={(rec) => {
              if (isVisitorGameProfileActive && visitedPlayerBundle) {
                handleOpenMatchReplay(
                  rec,
                  {
                    name: visitedPlayerBundle.profile.name,
                    avatarUrl: visitedPlayerBundle.profile.avatarUrl,
                    rankTitle: visitedPlayerBundle.gameStats[rec.gameType]?.rankTitle ?? visitedPlayerBundle.profile.rankTitle,
                    elo: visitedPlayerBundle.gameStats[rec.gameType]?.elo ?? visitedPlayerBundle.profile.elo,
                  },
                  'game-profile'
                );
              } else {
                handleOpenReview(rec, 'game-profile');
              }
            }}
            onInspectOpponent={handleInspectOpponentFromHistory}
          />
        )}
        {route === 'player-profile' && (
          <PlayerProfilePage
            loading={visitedPlayerState.loading}
            player={visitedLivePlayer}
            bundle={visitedPlayerBundle}
            notFoundName={visitedPlayerState.notFoundName}
            source={visitedPlayerState.source}
            relationship={visitedRelationship}
            busy={visitedPlayerState.busy}
            feedback={visitedPlayerState.feedback}
            onAddFriend={(p, src) => void handleAddFriend(p, src)}
            onAcceptRequest={(req) => void handleAcceptRequest(req)}
            onDeclineRequest={(reqId) => void handleDeclineRequest(reqId)}
            onCancelRequest={(reqId) => void handleCancelRequest(reqId)}
            onRemoveFriend={(uid) => void handleRemoveFriend(uid)}
            onStartChat={handleStartChatWithPlayer}
            onGoSearch={() => {
              setActiveChatTarget(null);
              setSocialTab('discover');
              navigate('social');
            }}
            onOpenGameProfile={(g) => handleOpenGameProfile(g, 'player-profile', true)}
            onOpenReplay={(rec) => {
              if (!visitedPlayerBundle) return;
              handleOpenMatchReplay(
                rec,
                {
                  name: visitedPlayerBundle.profile.name,
                  avatarUrl: visitedPlayerBundle.profile.avatarUrl,
                  rankTitle:
                    visitedPlayerBundle.gameStats[rec.gameType]?.rankTitle ??
                    visitedPlayerBundle.profile.rankTitle,
                  elo:
                    visitedPlayerBundle.gameStats[rec.gameType]?.elo ??
                    visitedPlayerBundle.profile.elo,
                },
                'player-profile'
              );
            }}
            onInspectOpponent={handleInspectOpponentFromHistory}
          />
        )}
        {route === 'game-replay' && replaySession && (
          <MatchReplayScreen
            record={replaySession.record}
            subject={replaySession.subject}
            settings={effectiveSettings}
            onBack={() => navigateBackTo(returnRoute)}
          />
        )}
        {route === 'academy' && (
          <AcademyScreen
            gameStats={gameStats}
            settings={effectiveSettings}
            completedLessons={completedLessons}
            initialGame={academyGame}
            onCompleteLesson={markLessonCompleted}
            onNavigate={navigate}
            onOpenGameHub={handleOpenGameHub}
            onOpenGameProfile={(g) => handleOpenGameProfile(g, 'academy')}
            onStartPractice={handleStartPractice}
            onSelectTimeControl={(tc) => updateSettings({ timeControl: tc })}
          />
        )}
        {route === 'social' && (
          <SocialScreen
            myUid={user.uid}
            initialTab={socialTab}
            activeChatTarget={activeChatTarget}
            incomingRequests={social.incomingRequests}
            outgoingRequests={social.outgoingRequests}
            friendships={social.friendships}
            chatThreads={social.chatThreads}
            discoverPlayers={social.discoverPlayers}
            discoverLoading={social.discoverLoading}
            profileCache={social.profileCache}
            records={records}
            rulesSetupNeeded={social.rulesSetupNeeded}
            showReadReceipts={settings.showReadReceipts !== false}
            getRelationship={social.getRelationship}
            onSearchDiscover={social.searchDiscoverPlayers}
            onSelectChatTarget={(target) => {
              setActiveChatTarget(target);
              if (target) {
                void social.refreshPlayerProfile(target.uid);
              }
            }}
            onOpenPlayerProfile={handleOpenPlayerProfile}
            onInspectOpponentFromHistory={handleInspectOpponentFromHistory}
            onAddFriend={handleAddFriend}
            onAcceptRequest={handleAcceptRequest}
            onDeclineRequest={handleDeclineRequest}
            onCancelRequest={handleCancelRequest}
            onSendMessage={handleSendChatMessage}
            onMarkChatRead={social.markChatRead}
            onJumpToGame={handleStartMatch}
          />
        )}
        {route === 'profile' && (
          <ProfileScreen
            profile={profile}
            gameStats={gameStats}
            badges={badges}
            records={records}
            activities={activities}
            onOpenGameProfile={(g) => handleOpenGameProfile(g, 'profile')}
            onOpenReview={(rec) => handleOpenReview(rec, 'profile')}
            onInspectOpponent={handleInspectOpponentFromHistory}
          />
        )}
        {route === 'settings' && (
          <SettingsScreen
            userUid={user.uid}
            userEmail={user.email}
            profile={profile}
            settings={settings}
            authBusy={authBusy}
            isAdmin={isAdmin}
            adminOpenFeedbackCount={adminOpenFeedbackCount}
            pendingEditDraft={pendingProfileDraft}
            onConsumePendingEditDraft={() => setPendingProfileDraft(null)}
            onOpenTagPicker={(draft) => {
              setPendingProfileDraft(draft);
              setDraftProfileTags(sanitizeProfileTags(profile.tags));
              navigate('profile-tags');
            }}
            onOpenAdmin={() => navigate('admin')}
            onOpenOnboardingGuide={() => setOnboardingGuideOpen(true)}
            onOpenLegalPage={openLegalPage}
            onSignOut={() => void signOutUser()}
            onUpdateProfile={updateProfile}
            onUpdateSettings={updateSettings}
          />
        )}
        {route === 'profile-tags' && (
          <ProfileTagsScreen
            selectedTags={draftProfileTags}
            onChangeTags={setDraftProfileTags}
            saving={savingProfileTags}
            onBack={() => navigateBackTo('settings')}
            onSave={() => {
              void (async () => {
                setSavingProfileTags(true);
                try {
                  await updateProfile({ tags: sanitizeProfileTags(draftProfileTags) });
                  navigateBackTo('settings');
                } finally {
                  setSavingProfileTags(false);
                }
              })();
            }}
          />
        )}
        {route === 'admin' && isAdmin && (
          <AdminScreen
            siteConfig={siteConfig}
            saving={siteConfigSaving}
            saveError={siteConfigError}
            feedbackItems={adminFeedbackItems}
            feedbackError={
              adminFeedbackError === 'permission_denied'
                ? t('admin.feedbackPermissionErr')
                : adminFeedbackError
            }
            onSaveSiteConfig={handleSaveSiteConfig}
          />
        )}
        {route === 'game-review' && activeRecord && (
          <GameReviewScreen
            record={activeRecord}
            profile={profile}
            settings={effectiveSettings}
            onToggleBookmark={toggleBookmark}
            onStartNewMatch={(gt) => handleStartMatch(gt)}
            showToast={(msg) => showSocialToast('success', msg)}
          />
        )}
      </AppShell>

      <AnimatePresence>
        {activeOnlineMatch && !activeOnlineMatch.finished && (
          <motion.button
            key={activeOnlineMatch.sessionId}
            initial={TOAST_BOTTOM_MOTION.initial}
            animate={TOAST_BOTTOM_MOTION.animate}
            exit={TOAST_BOTTOM_MOTION.exit}
            type="button"
            onClick={handleResumeActiveMatch}
            className="fixed bottom-20 lg:bottom-6 right-4 z-40 flex items-center gap-2.5 pl-3.5 pr-4 py-2.5 rounded-full bg-gradient-to-r from-[#2B1D10] via-[#1E130A] to-[#2B1D10] border border-[#D7A64E]/80 text-[#FCE4A6] shadow-[0_10px_28px_rgba(20,11,3,0.45)] hover:brightness-110 active:scale-95 transition cursor-pointer"
          >
            <span className="inline-flex rounded-full h-2 w-2 bg-[#E5B85B] shrink-0" />
            <span className="text-[12px] sm:text-[13px] font-semibold tracking-wide whitespace-nowrap">
              {t('match.activeBannerPrefix', {
                name: t(`games.${activeOnlineMatch.gameType}.name`),
              })}{' '}
              {activeOnlineMatch.opponent.nickname}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#D7A64E]/20 border border-[#D7A64E]/45 text-[#FCE4A6]">
              {t('match.returnToBoard')}
              <ArrowRight className="w-3 h-3" />
            </span>
          </motion.button>
        )}
      </AnimatePresence>
        </>
      )}

      {matchmakingOverlay}
      <NewPlayerGuideModal
        open={onboardingGuideOpen && !isViewingAnyMatch && matchmakingGame === null}
        playerName={profile.name}
        onComplete={handleDismissOnboardingGuide}
        onSkip={handleDismissOnboardingGuide}
      />
      <IncomingRematchBanner
        request={incomingRematch}
        onAccept={handleAcceptIncomingRematch}
        onDecline={handleDeclineIncomingRematch}
        onSilentIgnore={() => silentlyDismissIncomingRematch(false, true)}
      />
      <OfflineIndicator />
    </RematchContext.Provider>
    </MotionConfig>
  );
}
