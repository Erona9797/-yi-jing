import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  GAME_ORDER,
  INITIAL_GAME_STATS,
  INITIAL_PROFILE,
  INITIAL_SETTINGS,
  IMAGES,
  resolveRankForGame,
} from '../data/initialData';
import {
  calculateEloDelta,
  computeCultivationRecovery,
  isCultivationAccessible,
  MIN_ELO_FLOOR,
  NOVICE_PROTECTION_GAMES,
  resolveCultivationUnlocked,
  resolveRankByElo,
} from '../utils/eloRanking';
import {
  BADGE_INSTANCE_TEMPLATES,
  BADGE_TIER_ORDER,
  buildBadgeFromTemplate,
  demoteBadgeOneTier,
  getBadgeDecayRule,
  getBadgeTemplate,
  getBaseBadgeId,
  getMajorGroupIndexByElo,
  syncStatDrivenBadges,
} from '../utils/badgeSystem';
import { updateProfile as updateFirebaseAuthProfile } from 'firebase/auth';
import { auth } from '../firebase';
import {
  deleteMatchRecordsFromCloud,
  loadBotLearningFromCloud,
  loadUserCloudState,
  saveBotLearningToCloud,
  saveMatchRecordToCloud,
  saveUserAccountToCloud,
  updateRecordBookmarkInCloud,
} from '../services/firestoreSync';
import {
  claimUniqueNickname,
  ensureUniqueNicknameForUser,
} from '../services/usernameService';
import { MAX_RECORDS_PER_GAME, pruneRecordsPerGame } from '../utils/recordRetention';
import {
  exportCompactBotLearningSnapshot,
  getBotLearningMatchCount,
  mergeCloudBotLearningSnapshot,
} from '../utils/botSelfLearning';
import {
  applyAppLanguage,
  DEFAULT_LANGUAGE,
  isSupportedLanguage,
  resolveDefaultLanguageByNationality,
} from '../i18n';
import { DEFAULT_PRACTICE_BOT_AVATAR, isPracticeBotIdentity } from '../utils/practiceBot';
import {
  applyBotMatchEloDelta,
  findBotProfileByIdOrName,
  getBotGameTotalGames,
} from '../data/botPool';
import { markOnboardingGuideSeen } from '../components/NewPlayerGuideModal';
import type {
  ActivityItem,
  GameProfileStats,
  GameType,
  MatchRecord,
  NotificationItem,
  RankBadge,
  ReviewMove,
  UserProfile,
  UserSettings,
} from '../types';

const STORAGE_KEY_PREFIX = 'yijing_user_state_v3_';

export type CloudSyncStatus = 'offline' | 'syncing' | 'synced' | 'error';

interface PerGameBadgeTrackers {
  lossStreak: number;
  lastPlayedDate: string | null;
  dailyStreak: number;
  slowMatchStreak: number;
  lowerTierLossStreak: number;
  quickCollapseStreak: number;
  earlyDefeatStreak: number;
  flawlessCollapseStreak: number;
  highRankLossStreak: number;
  darkChessDryStreak: number;
  blitzMatchStreak: number;
  daytimeStreak: number;
  soloMatchStreak: number;
}

const DEFAULT_PER_GAME_TRACKERS: PerGameBadgeTrackers = {
  lossStreak: 0,
  lastPlayedDate: null,
  dailyStreak: 0,
  slowMatchStreak: 0,
  lowerTierLossStreak: 0,
  quickCollapseStreak: 0,
  earlyDefeatStreak: 0,
  flawlessCollapseStreak: 0,
  highRankLossStreak: 0,
  darkChessDryStreak: 0,
  blitzMatchStreak: 0,
  daytimeStreak: 0,
  soloMatchStreak: 0,
};

interface BadgeTrackers {
  lastGameType: GameType | null;
  singleGameStreak: number;
  byGame: Partial<Record<GameType, PerGameBadgeTrackers>>;
}

const DEFAULT_BADGE_TRACKERS: BadgeTrackers = {
  lastGameType: null,
  singleGameStreak: 0,
  byGame: {},
};

function normalizeBadgeTrackers(raw?: unknown): BadgeTrackers {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_BADGE_TRACKERS, byGame: {} };
  }
  const obj = raw as Partial<BadgeTrackers>;
  const byGame: Partial<Record<GameType, PerGameBadgeTrackers>> = {};
  if (obj.byGame && typeof obj.byGame === 'object') {
    for (const g of GAME_ORDER) {
      const entry = obj.byGame[g];
      if (entry && typeof entry === 'object') {
        byGame[g] = { ...DEFAULT_PER_GAME_TRACKERS, ...entry };
      }
    }
  }
  return {
    lastGameType: obj.lastGameType ?? null,
    singleGameStreak: Math.max(0, Number(obj.singleGameStreak) || 0),
    byGame,
  };
}

interface StoredState {
  profile: UserProfile;
  gameStats: Record<GameType, GameProfileStats>;
  settings: UserSettings;
  badges: RankBadge[];
  badgeTrackers: BadgeTrackers;
  records: MatchRecord[];
  activities: ActivityItem[];
  notifications: NotificationItem[];
  completedLessons: string[];
  /** Client-only timestamp (ISO) of the latest local mutation, used to avoid clobbering newer local Elo with stale cloud reads. */
  localUpdatedAt?: string;
}

function isBrokenLegacyAssetUrl(url?: string | null): boolean {
  if (!url) return true;
  return url.includes('lh3.googleusercontent.com/aida/');
}

function isLegacyDemoRecord(record: MatchRecord): boolean {
  return /^rec-\d{1,2}$/.test(record.id);
}

function resolveOpponentAvatar(name: string, savedUrl?: string, uid?: string): string {
  if (isPracticeBotIdentity(uid, name)) return DEFAULT_PRACTICE_BOT_AVATAR;
  // Always resolve known bot opponents to their exact current bundled portrait so Vite hashes never go stale.
  const bot = findBotProfileByIdOrName(uid, name);
  if (bot?.avatarUrl) return bot.avatarUrl;
  if (savedUrl && !isBrokenLegacyAssetUrl(savedUrl)) return savedUrl;
  return IMAGES.avatar_lin;
}

function mergeMatchRecords(primary: MatchRecord[], secondary: MatchRecord[]): MatchRecord[] {
  const combined: MatchRecord[] = [];
  const collect = (rec: MatchRecord) => {
    if (!rec || !rec.id || isLegacyDemoRecord(rec)) return;
    combined.push({
      ...rec,
      opponentAvatar: resolveOpponentAvatar(rec.opponentName, rec.opponentAvatar, rec.opponentUid),
    });
  };
  for (const r of primary) collect(r);
  for (const r of secondary) collect(r);
  return pruneRecordsPerGame(combined, MAX_RECORDS_PER_GAME).kept;
}

function resolveAccountDisplayName(
  activeUser: { displayName?: string | null; email?: string | null },
  pendingName?: string
): string {
  const fromPending = pendingName?.trim();
  if (fromPending) return fromPending.slice(0, 40);
  const fromDisplay = activeUser.displayName?.trim();
  if (fromDisplay) return fromDisplay.slice(0, 40);
  const fromEmail = activeUser.email?.split('@')[0]?.trim();
  if (fromEmail) return fromEmail.slice(0, 40);
  return INITIAL_PROFILE.name;
}

function mergeGameStats(
  saved?: Partial<Record<GameType, Partial<GameProfileStats>>>
): Record<GameType, GameProfileStats> {
  const build = (gameType: GameType): GameProfileStats => {
    const merged = { ...INITIAL_GAME_STATS[gameType], ...(saved?.[gameType] ?? {}) };
    return {
      ...merged,
      peakElo: merged.elo,
      weeklyEloDelta: 0,
      weeklyGamesDelta: 0,
      imageUrl: INITIAL_GAME_STATS[gameType].imageUrl,
      rankTitle: resolveRankByElo(merged.elo).title,
      cultivationUnlocked: resolveCultivationUnlocked(merged.elo, merged.cultivationUnlocked),
    };
  };
  return {
    xiangqi: build('xiangqi'),
    'dark-chess': build('dark-chess'),
    go: build('go'),
    chess: build('chess'),
    shogi: build('shogi'),
    checkers: build('checkers'),
    othello: build('othello'),
    gomoku: build('gomoku'),
  };
}

function mergeBadges(
  saved: RankBadge[] | undefined,
  gameStats: Record<GameType, GameProfileStats>
): RankBadge[] {
  const today = new Date().toISOString().slice(0, 10);
  const savedMap = new Map<string, Partial<RankBadge>>();
  if (Array.isArray(saved)) {
    for (const rawItem of saved) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const anyItem = rawItem as unknown as {
        id?: string;
        items?: Partial<RankBadge>[];
      };
      if (anyItem.id === '__overflow_badges_v1__' && Array.isArray(anyItem.items)) {
        for (const sub of anyItem.items) {
          if (sub && typeof sub.id === 'string') {
            savedMap.set(sub.id, sub);
          }
        }
        continue;
      }
      if (typeof rawItem.id === 'string') {
        savedMap.set(rawItem.id, rawItem);
      }
    }
  }

  const rebuilt = BADGE_INSTANCE_TEMPLATES.map((tpl) => {
    const existing = savedMap.get(tpl.id);
    if (!existing) {
      return buildBadgeFromTemplate(tpl, 0, 'locked', undefined);
    }
    const progressValue = Math.max(0, Number(existing.progressValue) || 0);
    const savedTier =
      existing.tier === 'bronze' || existing.tier === 'silver' || existing.tier === 'gold'
        ? existing.tier
        : 'locked';
    const savedHighest =
      existing.highestTier === 'bronze' ||
      existing.highestTier === 'silver' ||
      existing.highestTier === 'gold'
        ? existing.highestTier
        : savedTier;
    const savedEverUnlocked = Boolean(
      existing.everUnlocked || savedTier !== 'locked' || savedHighest !== 'locked'
    );
    return buildBadgeFromTemplate(tpl, progressValue, savedTier, existing.unlockedDate, {
      everUnlocked: savedEverUnlocked,
      highestTier: savedHighest,
      lostDate: existing.lostDate,
    });
  });

  return syncStatDrivenBadges(rebuilt, gameStats, today, { allowBootstrap: true });
}

function createNoviceState(settingsOverride?: Partial<UserSettings>): StoredState {
  const freshGameStats = mergeGameStats(INITIAL_GAME_STATS);
  const freshBadges = mergeBadges(undefined, freshGameStats);
  const today = new Date().toISOString().slice(0, 10);
  return {
    profile: {
      ...INITIAL_PROFILE,
      registeredDate: today,
    },
    gameStats: freshGameStats,
    settings: {
      ...INITIAL_SETTINGS,
      ...(settingsOverride ?? {}),
      language: isSupportedLanguage(settingsOverride?.language)
        ? settingsOverride.language
        : DEFAULT_LANGUAGE,
    },
    badges: freshBadges,
    badgeTrackers: { ...DEFAULT_BADGE_TRACKERS },
    records: [],
    activities: [],
    notifications: [],
    completedLessons: [],
  };
}

function loadUserLocalCache(uid: string, fallbackSettings: UserSettings): StoredState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    const mergedGameStats = mergeGameStats(parsed.gameStats);
    const mergedBadges = mergeBadges(parsed.badges, mergedGameStats);
    const allGames = GAME_ORDER.map((g) => mergedGameStats[g]);
    const sumTotal = allGames.reduce((acc, g) => acc + g.totalGames, 0);
    const sumWins = allGames.reduce((acc, g) => acc + g.wins, 0);
    const highestElo = Math.max(...allGames.map((g) => g.elo));
    const overallWinRate = sumTotal > 0 ? Math.round((sumWins / sumTotal) * 100) : 0;

    const baseProfile = { ...INITIAL_PROFILE, ...(parsed.profile ?? {}) };
    return {
      profile: {
        ...baseProfile,
        avatarUrl: isBrokenLegacyAssetUrl(baseProfile.avatarUrl)
          ? INITIAL_PROFILE.avatarUrl
          : baseProfile.avatarUrl,
        elo: highestElo,
        totalGames: sumTotal,
        wins: sumWins,
        winRate: overallWinRate,
      },
      gameStats: mergedGameStats,
      settings: {
        ...fallbackSettings,
        ...(parsed.settings ?? {}),
        language: isSupportedLanguage(parsed.settings?.language)
          ? parsed.settings.language
          : fallbackSettings.language,
      },
      badges: mergedBadges,
      badgeTrackers: normalizeBadgeTrackers(parsed.badgeTrackers),
      records: Array.isArray(parsed.records)
        ? mergeMatchRecords(parsed.records, [])
        : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      localUpdatedAt: typeof parsed.localUpdatedAt === 'string' ? parsed.localUpdatedAt : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Detects an existing Firestore account that was auto-seeded by the legacy
 * pre-populated demo snapshot (志明 / 585 games / 2025-05-12) prior to test data removal.
 */
function isLegacyDemoSeededAccount(account: {
  profile?: Partial<UserProfile>;
  activities?: ActivityItem[];
}): boolean {
  const prof = account.profile;
  const hasLegacyDateAndGames =
    prof?.registeredDate === '2025-05-12' &&
    (prof?.totalGames === 585 || prof?.name === '志明');
  const hasLegacyActivity =
    Array.isArray(account.activities) &&
    account.activities.some(
      (a) => a.id === 'act-1' && typeof a.text === 'string' && a.text.includes('志明 · 在象棋積分賽中擊敗')
    );
  return Boolean(hasLegacyDateAndGames || hasLegacyActivity);
}

function formatFriendlySyncError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')) {
    return 'Firestore 安全規則尚未允許寫入，請先將專案內的 firestore.rules 發佈到 Firebase 控制台。';
  }
  if (msg.includes('Quota exceeded')) {
    return '今日 Firestore 免費額度已達上限，請明日再試或檢查 Firebase 方案。';
  }
  if (msg.includes('offline')) {
    return '目前無法連線至雲端資料庫，資料已暫存於本機。';
  }
  return '雲端同步失敗，資料已安全保留在本機。';
}

export function useAppStore() {
  const {
    user,
    authReady,
    consumePendingRegistration,
    consumePendingNewAccount,
    rejectUnregisteredSession,
  } = useAuth();
  const [state, setState] = useState<StoredState>(() => createNoviceState());
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('offline');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [newlyRegisteredUid, setNewlyRegisteredUid] = useState<string | null>(null);
  const clearNewlyRegisteredUid = useCallback(() => setNewlyRegisteredUid(null), []);

  const stateRef = useRef(state);
  stateRef.current = state;
  const uidRef = useRef<string | null>(null);
  uidRef.current = user?.uid ?? null;
  const settingsDebounceRef = useRef<number | null>(null);

  useEffect(() => {
    applyAppLanguage(state.settings.language);
  }, [state.settings.language]);

  useEffect(() => {
    const uid = user?.uid;
    if (!uid) return;
    try {
      window.localStorage.setItem(`${STORAGE_KEY_PREFIX}${uid}`, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, user?.uid]);

  const persistAccount = useCallback(async (uid: string, snapshot: StoredState) => {
    setCloudSyncStatus('syncing');
    setCloudSyncError(null);
    try {
      const ts = await saveUserAccountToCloud(uid, {
        profile: snapshot.profile,
        gameStats: snapshot.gameStats,
        settings: snapshot.settings,
        badges: snapshot.badges,
        activities: snapshot.activities,
        completedLessons: snapshot.completedLessons,
      });
      setLastSyncedAt(ts);
      setCloudSyncStatus('synced');
    } catch (err) {
      setCloudSyncStatus('error');
      setCloudSyncError(formatFriendlySyncError(err));
    }
  }, []);

  // Hydrate or bootstrap cloud state once authenticated
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setState((prev) =>
        createNoviceState({
          language: prev.settings.language,
          boardTheme: prev.settings.boardTheme,
          soundEnabled: prev.settings.soundEnabled,
        })
      );
      setLastSyncedAt(null);
      setCloudSyncStatus('offline');
      setCloudSyncError(null);
      setNewlyRegisteredUid(null);
      return;
    }

    let cancelled = false;
    setNewlyRegisteredUid(null);
    const activeUser = user;
    const uid = activeUser.uid;

    // Immediately switch local state to this account's cache or clean novice state
    // so a previously signed-out user's profile never flashes.
    const currentSettings = stateRef.current.settings;
    const cached = loadUserLocalCache(uid, currentSettings);
    if (cached) {
      setState(cached);
    } else {
      const initialForAccount = createNoviceState({
        language: currentSettings.language,
        boardTheme: currentSettings.boardTheme,
        soundEnabled: currentSettings.soundEnabled,
      });
      initialForAccount.profile.name = resolveAccountDisplayName(activeUser);
      if (activeUser.photoURL) {
        initialForAccount.profile.avatarUrl = activeUser.photoURL;
      }
      setState(initialForAccount);
    }

    async function hydrateFromCloud() {
      setCloudSyncStatus('syncing');
      setCloudSyncError(null);
      try {
        const [{ account, records: cloudRecords }, cloudBotMemory] = await Promise.all([
          loadUserCloudState(uid),
          loadBotLearningFromCloud(uid),
        ]);
        if (cancelled) return;

        if (cloudBotMemory) {
          mergeCloudBotLearningSnapshot(cloudBotMemory);
        } else if (getBotLearningMatchCount() > 0) {
          // Seed cloud backup from existing local learning progress once
          void saveBotLearningToCloud(uid, exportCompactBotLearningSnapshot(uid));
        }

        const pendingReg = consumePendingRegistration();
        const registrationDefaultLang = pendingReg?.nationality
          ? resolveDefaultLanguageByNationality(pendingReg.nationality)
          : undefined;
        const today = new Date().toISOString().slice(0, 10);

        if (account && !isLegacyDemoSeededAccount(account)) {
          // Existing cloud account: never auto-show newcomer onboarding guide
          markOnboardingGuideSeen(uid);
          setNewlyRegisteredUid(null);
          const mergedCloudGameStats = mergeGameStats(account.gameStats);
          const cloudGames = GAME_ORDER.map((g) => mergedCloudGameStats[g]);
          const cloudSumTotal = cloudGames.reduce((acc, g) => acc + g.totalGames, 0);
          const cloudSumWins = cloudGames.reduce((acc, g) => acc + g.wins, 0);
          const cloudHighestElo = Math.max(...cloudGames.map((g) => g.elo));
          const cloudOverallWinRate =
            cloudSumTotal > 0 ? Math.round((cloudSumWins / cloudSumTotal) * 100) : 0;

          const rawCloudAvatar = account.profile?.avatarUrl;
          const rawCloudName = account.profile?.name?.trim();
          const effectiveName =
            pendingReg?.name?.trim() ||
            (rawCloudName && rawCloudName !== '志明' && rawCloudName !== '新進棋手'
              ? rawCloudName
              : resolveAccountDisplayName(activeUser));

          const cloudProfile: UserProfile = {
            ...INITIAL_PROFILE,
            ...(account.profile ?? {}),
            name: effectiveName,
            ...(pendingReg
              ? {
                  birthday: pendingReg.birthday,
                  gender: pendingReg.gender,
                  nationality: pendingReg.nationality,
                  bio: pendingReg.bio,
                }
              : {}),
            rankTitle:
              !account.profile?.rankTitle || account.profile.rankTitle === '八藝名家'
                ? resolveRankByElo(cloudHighestElo).title
                : account.profile.rankTitle,
            avatarUrl: isBrokenLegacyAssetUrl(rawCloudAvatar)
              ? activeUser.photoURL || INITIAL_PROFILE.avatarUrl
              : rawCloudAvatar!,
            elo: cloudHighestElo,
            totalGames: cloudSumTotal,
            wins: cloudSumWins,
            winRate: cloudOverallWinRate,
          };

          const mergedSettings: UserSettings = {
            ...stateRef.current.settings,
            ...(account.settings ?? {}),
            language:
              registrationDefaultLang ??
              (isSupportedLanguage(account.settings?.language)
                ? account.settings.language
                : stateRef.current.settings.language),
            customLogoUrl: account.settings?.customLogoUrl ?? stateRef.current.settings.customLogoUrl,
            cloudSynced: true,
          };

          const cleanedCloudRecords = mergeMatchRecords(cloudRecords, []);
          const cloudRecordIds = new Set(cleanedCloudRecords.map((r) => r.id));
          const unsyncedLocalRecords = (cached?.records ?? []).filter(
            (r) => !isLegacyDemoRecord(r) && !cloudRecordIds.has(r.id)
          );

          const localTs = cached?.localUpdatedAt ? Date.parse(cached.localUpdatedAt) : 0;
          const cloudTs = account.updatedAt ? Date.parse(account.updatedAt) : 0;
          const localIsNewer =
            Boolean(cached) &&
            Number.isFinite(localTs) &&
            localTs > 0 &&
            (!Number.isFinite(cloudTs) || localTs > cloudTs);

          if (localIsNewer && cached) {
            const mergedRecords = mergeMatchRecords(cached.records, cleanedCloudRecords);
            const keptIds = new Set(mergedRecords.map((r) => r.id));
            const evictedCloudIds = cleanedCloudRecords
              .filter((r) => !keptIds.has(r.id))
              .map((r) => r.id);
            const nextLocalState: StoredState = {
              ...cached,
              profile: {
                ...cached.profile,
                name: effectiveName,
                weeklyEloDelta: 0,
                weeklyGamesDelta: 0,
              },
              settings: {
                ...mergedSettings,
                ...cached.settings,
                cloudSynced: true,
              },
              records: mergedRecords,
              localUpdatedAt: cached.localUpdatedAt,
            };
            setState(nextLocalState);
            void persistAccount(uid, nextLocalState);
            for (const rec of unsyncedLocalRecords.filter((r) => keptIds.has(r.id)).slice(0, 10)) {
              void saveMatchRecordToCloud(uid, rec).catch(() => {});
            }
            if (evictedCloudIds.length > 0) {
              void deleteMatchRecordsFromCloud(uid, evictedCloudIds);
            }
            void claimUniqueNickname(uid, nextLocalState.profile.name);
          } else {
            const mergedRecords = mergeMatchRecords(cleanedCloudRecords, unsyncedLocalRecords);
            const keptIds = new Set(mergedRecords.map((r) => r.id));
            const evictedCloudIds = cleanedCloudRecords
              .filter((r) => !keptIds.has(r.id))
              .map((r) => r.id);
            setState({
              profile: {
                ...cloudProfile,
                weeklyEloDelta: 0,
                weeklyGamesDelta: 0,
              },
              gameStats: mergedCloudGameStats,
              settings: mergedSettings,
              badges: mergeBadges(account.badges, mergedCloudGameStats),
              badgeTrackers: cached?.badgeTrackers ?? { ...DEFAULT_BADGE_TRACKERS },
              activities: Array.isArray(account.activities) ? account.activities.slice(0, 10) : [],
              notifications: [],
              completedLessons: Array.isArray(account.completedLessons)
                ? account.completedLessons
                : [],
              records: mergedRecords,
              localUpdatedAt: account.updatedAt ?? new Date().toISOString(),
            });
            for (const rec of unsyncedLocalRecords.filter((r) => keptIds.has(r.id)).slice(0, 10)) {
              void saveMatchRecordToCloud(uid, rec).catch(() => {});
            }
            if (evictedCloudIds.length > 0) {
              void deleteMatchRecordsFromCloud(uid, evictedCloudIds);
            }
            setLastSyncedAt(account.updatedAt ?? new Date().toISOString());
            setCloudSyncStatus('synced');
            // Silently reserve existing player's nickname in /usernames index
            void claimUniqueNickname(uid, cloudProfile.name);
          }
        } else {
          const isExplicitNewSignup = Boolean(pendingReg) || consumePendingNewAccount(uid);
          if (!account && !isExplicitNewSignup) {
            // Account has no cloud record and did not come from an explicit registration flow
            // (e.g., deleted by admin or user): do NOT auto-recreate it.
            await rejectUnregisteredSession(uid);
            return;
          }

          // Brand-new Firebase account (or legacy demo-seeded doc):
          // start strictly as a novice (lowest rank 初窺一段, 0 games, 0 medals, 0 records).
          const curSettings = stateRef.current.settings;
          const preservedProfile = account?.profile;
          const preservedName =
            preservedProfile?.name && preservedProfile.name !== '志明' && preservedProfile.name !== '新進棋手'
              ? preservedProfile.name
              : undefined;

          const novice = createNoviceState({
            language:
              registrationDefaultLang ??
              (isSupportedLanguage(account?.settings?.language)
                ? account!.settings!.language
                : curSettings.language),
            boardTheme: account?.settings?.boardTheme ?? curSettings.boardTheme,
            soundEnabled: account?.settings?.soundEnabled ?? curSettings.soundEnabled,
            cloudSynced: true,
          });

          const candidateName = resolveAccountDisplayName(
            activeUser,
            pendingReg?.name || preservedName
          );
          const uniqueName = await ensureUniqueNicknameForUser(uid, candidateName);
          if (cancelled) return;

          novice.profile = {
            ...novice.profile,
            name: uniqueName,
            birthday: pendingReg?.birthday ?? preservedProfile?.birthday,
            gender: pendingReg?.gender ?? preservedProfile?.gender,
            nationality: pendingReg?.nationality ?? preservedProfile?.nationality,
            bio: pendingReg?.bio ?? preservedProfile?.bio,
            registeredDate: today,
            avatarUrl:
              preservedProfile?.avatarUrl && !isBrokenLegacyAssetUrl(preservedProfile.avatarUrl)
                ? preservedProfile.avatarUrl
                : activeUser.photoURL || INITIAL_PROFILE.avatarUrl,
          };

          setState(novice);
          const ts = await saveUserAccountToCloud(uid, {
            profile: novice.profile,
            gameStats: novice.gameStats,
            settings: novice.settings,
            badges: novice.badges,
            activities: novice.activities,
            completedLessons: novice.completedLessons,
          });
          if (!cancelled) {
            setLastSyncedAt(ts);
            setCloudSyncStatus('synced');
            if (!account && isExplicitNewSignup) {
              setNewlyRegisteredUid(uid);
            } else {
              markOnboardingGuideSeen(uid);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setCloudSyncStatus('error');
          setCloudSyncError(formatFriendlySyncError(err));
        }
      }
    }

    void hydrateFromCloud();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, consumePendingRegistration, consumePendingNewAccount, rejectUnregisteredSession]);

  const syncNow = useCallback(async () => {
    const uid = uidRef.current;
    if (!uid) return false;
    setCloudSyncStatus('syncing');
    setCloudSyncError(null);
    try {
      const cur = stateRef.current;
      const ts = await saveUserAccountToCloud(uid, {
        profile: cur.profile,
        gameStats: cur.gameStats,
        settings: cur.settings,
        badges: cur.badges,
        activities: cur.activities,
        completedLessons: cur.completedLessons,
      });
      setLastSyncedAt(ts);
      setCloudSyncStatus('synced');
      return true;
    } catch (err) {
      setCloudSyncStatus('error');
      setCloudSyncError(formatFriendlySyncError(err));
      return false;
    }
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      if (typeof patch.name === 'string' && patch.name.trim() && auth.currentUser) {
        void updateFirebaseAuthProfile(auth.currentUser, {
          displayName: patch.name.trim().slice(0, 40),
        }).catch(() => {});
      }
      setState((prev) => {
        const next: StoredState = {
          ...prev,
          profile: { ...prev.profile, ...patch },
          localUpdatedAt: new Date().toISOString(),
        };
        const uid = uidRef.current;
        if (uid) {
          void persistAccount(uid, next);
        }
        return next;
      });
    },
    [persistAccount]
  );

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      setState((prev) => {
        const next: StoredState = {
          ...prev,
          settings: { ...prev.settings, ...patch },
        };
        const uid = uidRef.current;
        if (uid) {
          if (settingsDebounceRef.current) {
            window.clearTimeout(settingsDebounceRef.current);
          }
          settingsDebounceRef.current = window.setTimeout(() => {
            void persistAccount(uid, stateRef.current);
          }, 1200);
        }
        return next;
      });
    },
    [persistAccount]
  );

  const toggleBookmark = useCallback((recordId: string) => {
    setState((prev) => {
      let nextBookmarked = false;
      const nextRecords = prev.records.map((r) => {
        if (r.id === recordId) {
          nextBookmarked = !r.bookmarked;
          return { ...r, bookmarked: nextBookmarked };
        }
        return r;
      });
      const uid = uidRef.current;
      if (uid) {
        void updateRecordBookmarkInCloud(uid, recordId, nextBookmarked).catch(() => {
          // Record may be a local starter record not yet written to cloud; ignore
        });
      }
      return {
        ...prev,
        records: nextRecords,
      };
    });
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => {
      if (prev.notifications.every((n) => n.read)) return prev;
      return {
        ...prev,
        notifications: prev.notifications.map((n) => (n.read ? n : { ...n, read: true })),
      };
    });
  }, []);

  const markLessonCompleted = useCallback(
    (lessonId: string) => {
      setState((prev) => {
        if (prev.completedLessons.includes(lessonId)) return prev;
        const next: StoredState = {
          ...prev,
          completedLessons: [...prev.completedLessons, lessonId],
          localUpdatedAt: new Date().toISOString(),
        };
        const uid = uidRef.current;
        if (uid) {
          void persistAccount(uid, next);
        }
        return next;
      });
    },
    [persistAccount]
  );

  const recordFinishedMatch = useCallback(
    (payload: {
      gameType: GameType;
      opponentUid?: string;
      opponentName: string;
      opponentRank: string;
      opponentElo?: number;
      opponentTotalGames?: number;
      opponentAvatar: string;
      result: 'win' | 'loss' | 'draw';
      totalMoves: number;
      duration: string;
      elapsedSeconds?: number;
      wasComeback?: boolean;
      flawlessWin?: boolean;
      darkChessTripleMajor?: boolean;
      isLocalTwoPlayer?: boolean;
      aiDifficulty?: 'hard' | 'master' | 'hell';
      moves: ReviewMove[];
      isPractice?: boolean;
    }): MatchRecord => {
      const currentGameSnapshot = stateRef.current.gameStats[payload.gameType];
      const opponentPreMatchElo = Math.max(
        MIN_ELO_FLOOR,
        Math.round(payload.opponentElo ?? currentGameSnapshot.elo)
      );
      const matchedBot = !payload.isPractice
        ? findBotProfileByIdOrName(payload.opponentUid, payload.opponentName)
        : null;
      const opponentGameTotalGames =
        typeof payload.opponentTotalGames === 'number' &&
        Number.isFinite(payload.opponentTotalGames) &&
        payload.opponentTotalGames >= 0
          ? Math.round(payload.opponentTotalGames)
          : matchedBot
          ? getBotGameTotalGames(matchedBot, payload.gameType)
          : NOVICE_PROTECTION_GAMES;

      const playerCalc = payload.isPractice
        ? null
        : calculateEloDelta({
            playerElo: currentGameSnapshot.elo,
            opponentElo: opponentPreMatchElo,
            result: payload.result,
            totalGames: currentGameSnapshot.totalGames,
            opponentTotalGames: opponentGameTotalGames,
          });
      const eloDelta = playerCalc ? playerCalc.delta : 0;

      const gameTitles: Record<GameType, string> = {
        xiangqi: payload.isPractice ? '象棋學堂練習賽' : '象棋積分對局',
        'dark-chess': payload.isPractice ? '暗棋學堂練習賽' : '暗棋翻牌對局',
        go: payload.isPractice ? '圍棋學堂練習賽' : '圍棋 13路對局',
        chess: payload.isPractice ? '西洋棋學堂練習賽' : '西洋棋對局',
        shogi: payload.isPractice ? '將棋學堂練習賽' : '日本將棋對局',
        checkers: payload.isPractice ? '國際跳棋學堂練習賽' : '國際跳棋對局',
        othello: payload.isPractice ? '黑白棋學堂練習賽' : '黑白棋對局',
        gomoku: payload.isPractice ? '五子棋學堂練習賽' : '五子棋對局',
      };
      const outcomeWord =
        payload.result === 'win' ? '勝' : payload.result === 'loss' ? '敗' : '和局';
      const sideLabels: Record<GameType, string> = {
        xiangqi:
          payload.result === 'draw' ? '象棋 · 和局' : `象棋 · 己方執紅${outcomeWord}`,
        'dark-chess':
          payload.result === 'draw' ? '暗棋 · 和局' : `暗棋 · 己方${outcomeWord}`,
        go:
          payload.result === 'draw' ? '圍棋 · 和局' : `圍棋 · 己方執黑${outcomeWord}`,
        chess:
          payload.result === 'draw' ? '西洋棋 · 和局' : `西洋棋 · 己方執白${outcomeWord}`,
        shogi:
          payload.result === 'draw' ? '將棋 · 和局' : `將棋 · 先手${outcomeWord}`,
        checkers:
          payload.result === 'draw' ? '跳棋 · 和局' : `跳棋 · 象牙白${outcomeWord}`,
        othello:
          payload.result === 'draw' ? '黑白棋 · 和局' : `黑白棋 · 執黑${outcomeWord}`,
        gomoku:
          payload.result === 'draw' ? '五子棋 · 和局' : `五子棋 · 執黑${outcomeWord}`,
      };

      const nowIso = new Date().toISOString();
      const today = nowIso.slice(0, 10);
      const postMatchElo = payload.isPractice
        ? currentGameSnapshot.elo
        : Math.max(MIN_ELO_FLOOR, currentGameSnapshot.elo + eloDelta);
      const opponentResult: 'win' | 'loss' | 'draw' =
        payload.result === 'win' ? 'loss' : payload.result === 'loss' ? 'win' : 'draw';
      const opponentCalc = payload.isPractice
        ? null
        : calculateEloDelta({
            playerElo: opponentPreMatchElo,
            opponentElo: currentGameSnapshot.elo,
            result: opponentResult,
            totalGames: opponentGameTotalGames,
            opponentTotalGames: currentGameSnapshot.totalGames,
          });
      const rawOpponentEloDelta = opponentCalc ? opponentCalc.delta : 0;
      let opponentPostMatchElo = Math.max(
        MIN_ELO_FLOOR,
        Math.round(opponentPreMatchElo + rawOpponentEloDelta)
      );
      let opponentEloDelta = payload.isPractice
        ? 0
        : opponentPostMatchElo - opponentPreMatchElo;

      if (!payload.isPractice && matchedBot) {
        const applied = applyBotMatchEloDelta(
          matchedBot.id,
          payload.gameType,
          rawOpponentEloDelta,
          opponentResult,
          opponentPreMatchElo
        );
        if (applied) {
          opponentPostMatchElo = applied.postMatchElo;
          opponentEloDelta = applied.appliedDelta;
        }
      }

      const noviceProtection =
        playerCalc && (playerCalc.isPlayerNovice || playerCalc.isOpponentNovice)
          ? {
              playerGameNumber: playerCalc.isPlayerNovice
                ? currentGameSnapshot.totalGames + 1
                : undefined,
              isPlayerNovice: playerCalc.isPlayerNovice,
              isOpponentNovice: playerCalc.isOpponentNovice,
              noviceSelfProtected: playerCalc.noviceSelfProtected,
              noviceOpponentCapped: playerCalc.noviceOpponentCapped,
            }
          : undefined;

      const exactOpponentAvatar = resolveOpponentAvatar(
        payload.opponentName,
        payload.opponentAvatar,
        payload.opponentUid
      );
      const newRecord: MatchRecord = {
        id: `rec-${Date.now()}`,
        gameType: payload.gameType,
        title: gameTitles[payload.gameType],
        matchTitle: `${stateRef.current.profile.name}對戰${payload.opponentName}`,
        opponentUid: payload.opponentUid,
        opponentName: payload.opponentName,
        opponentRank:
          !payload.isPractice
            ? resolveRankForGame(payload.gameType, opponentPostMatchElo).title
            : payload.opponentRank,
        opponentAvatar: exactOpponentAvatar,
        date: today,
        duration: payload.duration,
        result: payload.result,
        eloDelta,
        totalMoves: payload.totalMoves,
        playerSideLabel: sideLabels[payload.gameType],
        bookmarked: false,
        moves: payload.moves,
        createdAt: nowIso,
        postMatchElo,
        opponentEloDelta,
        opponentPreMatchElo,
        opponentPostMatchElo,
        noviceProtection,
      };

      setState((prev) => {
        const { kept: prunedRecords, evictedIds } = pruneRecordsPerGame(
          [newRecord, ...prev.records],
          MAX_RECORDS_PER_GAME
        );
        let nextState: StoredState;

        if (payload.isPractice) {
          const curGame = prev.gameStats[payload.gameType];
          const newActivity: ActivityItem = {
            id: `act-${Date.now()}`,
            gameType: payload.gameType,
            text: `${prev.profile.name} · 完成${curGame.shortName}學堂機器人實戰練習（${payload.totalMoves} 手）`,
            timeAgo: '剛剛',
            createdAt: nowIso,
          };
          nextState = {
            ...prev,
            records: prunedRecords,
            activities: [newActivity, ...prev.activities.slice(0, 7)],
            localUpdatedAt: nowIso,
          };
        } else {
          const curGame = prev.gameStats[payload.gameType];
          const nextGameTotal = curGame.totalGames + 1;
          const nextGameWins = curGame.wins + (payload.result === 'win' ? 1 : 0);
          const nextGameLosses = curGame.losses + (payload.result === 'loss' ? 1 : 0);
          const nextGameDraws = curGame.draws + (payload.result === 'draw' ? 1 : 0);
          const nextGameWinRate = Math.round((nextGameWins / nextGameTotal) * 100);
          const nextGameElo = Math.max(MIN_ELO_FLOOR, curGame.elo + eloDelta);
          const nextStreak = payload.result === 'win' ? curGame.currentStreak + 1 : 0;
          const nextBestStreak = Math.max(curGame.bestStreak, nextStreak);
          const nextRank = resolveRankForGame(payload.gameType, nextGameElo).title;

          const updatedGame: GameProfileStats = {
            ...curGame,
            elo: nextGameElo,
            peakElo: nextGameElo,
            rankTitle: nextRank,
            totalGames: nextGameTotal,
            wins: nextGameWins,
            losses: nextGameLosses,
            draws: nextGameDraws,
            winRate: nextGameWinRate,
            weeklyEloDelta: 0,
            weeklyGamesDelta: 0,
            currentStreak: nextStreak,
            bestStreak: nextBestStreak,
            cultivationUnlocked: resolveCultivationUnlocked(nextGameElo, curGame.cultivationUnlocked),
          };

          const nextGameStats: Record<GameType, GameProfileStats> = {
            ...prev.gameStats,
            [payload.gameType]: updatedGame,
          };

          const allGames = GAME_ORDER.map((g) => nextGameStats[g]);
          const sumTotal = allGames.reduce((acc, g) => acc + g.totalGames, 0);
          const sumWins = allGames.reduce((acc, g) => acc + g.wins, 0);
          const highestElo = Math.max(...allGames.map((g) => g.elo));
          const overallWinRate = sumTotal > 0 ? Math.round((sumWins / sumTotal) * 100) : 0;

          const prevTrackers = normalizeBadgeTrackers(prev.badgeTrackers);
          const prevGameTracker: PerGameBadgeTrackers = {
            ...DEFAULT_PER_GAME_TRACKERS,
            ...(prevTrackers.byGame[payload.gameType] ?? {}),
          };

          const prevLossStreak = prevGameTracker.lossStreak;
          const nextLossStreak = payload.result === 'loss' ? prevLossStreak + 1 : 0;

          let nextDailyStreak = prevGameTracker.dailyStreak;
          let dailyStreakBroken = false;
          if (prevGameTracker.lastPlayedDate !== today) {
            if (prevGameTracker.lastPlayedDate) {
              const prevDate = new Date(`${prevGameTracker.lastPlayedDate}T00:00:00`);
              const curDate = new Date(`${today}T00:00:00`);
              const diffDays = Math.round((curDate.getTime() - prevDate.getTime()) / 86_400_000);
              if (diffDays === 1) {
                nextDailyStreak = prevGameTracker.dailyStreak + 1;
              } else {
                if (diffDays > 1) dailyStreakBroken = true;
                nextDailyStreak = 1;
              }
            } else {
              nextDailyStreak = 1;
            }
          }

          const playerMajorIdx = getMajorGroupIndexByElo(curGame.elo);
          const oppEloVal = payload.opponentElo ?? curGame.elo;
          const oppMajorIdx = getMajorGroupIndexByElo(oppEloVal);
          const tierDiff = oppMajorIdx - playerMajorIdx;
          const oppIsMaxTier = oppMajorIdx >= 7;

          const playerMoveCount = Math.max(1, Math.ceil(payload.totalMoves / 2));
          const avgSecondsPerMove =
            typeof payload.elapsedSeconds === 'number' && payload.totalMoves >= 2
              ? payload.elapsedSeconds / playerMoveCount
              : null;

          const isFastWin =
            payload.result === 'win' && avgSecondsPerMove !== null && avgSecondsPerMove < 5;
          const isSlowMatch = avgSecondsPerMove !== null && avgSecondsPerMove > 15;
          const isLowerTierLoss = payload.result === 'loss' && oppMajorIdx < playerMajorIdx;
          const isQuickCollapse = payload.result === 'loss' && payload.totalMoves <= 20;
          const isEarlyDefeat = payload.result === 'loss' && payload.totalMoves < 40;
          const isUnyieldingWin = payload.result === 'win' && prevLossStreak >= 3;
          const isDeepThinkWin = payload.result === 'win' && payload.totalMoves > 60;
          const isBlitzMatch = payload.totalMoves <= 30;
          const nowHour = new Date().getHours();
          const isNightOwlMatch = nowHour >= 23 || nowHour < 3;

          const nextSlowMatchStreak = isSlowMatch ? prevGameTracker.slowMatchStreak + 1 : 0;
          const nextLowerTierLossStreak = isLowerTierLoss
            ? prevGameTracker.lowerTierLossStreak + 1
            : payload.result === 'win' && oppMajorIdx >= playerMajorIdx
            ? 0
            : prevGameTracker.lowerTierLossStreak;
          const nextQuickCollapseStreak = isQuickCollapse
            ? prevGameTracker.quickCollapseStreak + 1
            : 0;
          const nextEarlyDefeatStreak = isEarlyDefeat
            ? prevGameTracker.earlyDefeatStreak + 1
            : 0;
          const nextFlawlessCollapseStreak =
            payload.result === 'win' && payload.flawlessWin
              ? 0
              : payload.result === 'loss'
              ? prevGameTracker.flawlessCollapseStreak + 1
              : prevGameTracker.flawlessCollapseStreak;
          const isHighRankOpponent = oppEloVal >= 1500;
          const nextHighRankLossStreak = isHighRankOpponent
            ? payload.result === 'loss'
              ? prevGameTracker.highRankLossStreak + 1
              : payload.result === 'win'
              ? 0
              : prevGameTracker.highRankLossStreak
            : prevGameTracker.highRankLossStreak;
          const nextDarkChessDryStreak =
            payload.gameType === 'dark-chess'
              ? payload.darkChessTripleMajor
                ? 0
                : prevGameTracker.darkChessDryStreak + 1
              : prevGameTracker.darkChessDryStreak;
          const nextBlitzMatchStreak = isBlitzMatch ? prevGameTracker.blitzMatchStreak + 1 : 0;
          const nextDaytimeStreak = isNightOwlMatch ? 0 : prevGameTracker.daytimeStreak + 1;
          const nextSoloMatchStreak = payload.isLocalTwoPlayer
            ? 0
            : prevGameTracker.soloMatchStreak + 1;

          const nextSingleGameStreak =
            prevTrackers.lastGameType === payload.gameType
              ? prevTrackers.singleGameStreak + 1
              : 1;

          const nextGameTracker: PerGameBadgeTrackers = {
            lossStreak: nextLossStreak,
            lastPlayedDate: today,
            dailyStreak: nextDailyStreak,
            slowMatchStreak: nextSlowMatchStreak,
            lowerTierLossStreak: nextLowerTierLossStreak,
            quickCollapseStreak: nextQuickCollapseStreak,
            earlyDefeatStreak: nextEarlyDefeatStreak,
            flawlessCollapseStreak: nextFlawlessCollapseStreak,
            highRankLossStreak: nextHighRankLossStreak,
            darkChessDryStreak: nextDarkChessDryStreak,
            blitzMatchStreak: nextBlitzMatchStreak,
            daytimeStreak: nextDaytimeStreak,
            soloMatchStreak: nextSoloMatchStreak,
          };

          const nextTrackers: BadgeTrackers = {
            lastGameType: payload.gameType,
            singleGameStreak: nextSingleGameStreak,
            byGame: {
              ...prevTrackers.byGame,
              [payload.gameType]: nextGameTracker,
            },
          };

          const updatedEventBadges = prev.badges.map((badge) => {
            // Only evaluate badges belonging to the game just played
            if (badge.gameType !== payload.gameType) return badge;
            const baseId = getBaseBadgeId(badge.id);
            const tpl = getBadgeTemplate(baseId);
            if (!tpl) return badge;

            const history = {
              everUnlocked: badge.everUnlocked,
              highestTier: badge.highestTier,
              lostDate: badge.lostDate,
            };

            let nextVal = badge.progressValue;
            let minTier = badge.tier;

            if (baseId === 'badge-fast-blade' && isFastWin) {
              nextVal += 1;
            } else if (baseId === 'badge-giant-slayer' && payload.result === 'win' && tierDiff >= 1) {
              nextVal += 1;
              if (oppIsMaxTier && BADGE_TIER_ORDER.gold > BADGE_TIER_ORDER[minTier]) {
                minTier = 'gold';
              } else if (tierDiff >= 2 && BADGE_TIER_ORDER.silver > BADGE_TIER_ORDER[minTier]) {
                minTier = 'silver';
              }
            } else if (baseId === 'badge-unyielding' && isUnyieldingWin) {
              nextVal += 1;
            } else if (baseId === 'badge-comeback' && payload.result === 'win' && payload.wasComeback) {
              nextVal += 1;
            } else if (baseId === 'badge-flawless' && payload.result === 'win' && payload.flawlessWin) {
              nextVal += 1;
            } else if (
              baseId === 'badge-endgame-master' &&
              payload.result === 'win' &&
              isHighRankOpponent
            ) {
              nextVal += 1;
              if (oppEloVal >= 2100 && BADGE_TIER_ORDER.gold > BADGE_TIER_ORDER[minTier]) {
                minTier = 'gold';
              } else if (oppEloVal >= 1800 && BADGE_TIER_ORDER.silver > BADGE_TIER_ORDER[minTier]) {
                minTier = 'silver';
              }
            } else if (
              baseId === 'badge-dark-chess-god' &&
              payload.gameType === 'dark-chess' &&
              payload.darkChessTripleMajor
            ) {
              nextVal += 1;
            } else if (baseId === 'badge-perseverance' && !dailyStreakBroken) {
              nextVal = Math.max(nextVal, nextDailyStreak);
            } else if (baseId === 'badge-deep-thinker' && isDeepThinkWin) {
              nextVal += 1;
            } else if (baseId === 'badge-night-owl' && isNightOwlMatch) {
              nextVal += 1;
            } else if (baseId === 'badge-worthy-rival' && payload.isLocalTwoPlayer) {
              nextVal += 1;
            } else {
              return badge;
            }

            const rebuilt = buildBadgeFromTemplate(
              tpl,
              nextVal,
              minTier,
              badge.unlockedDate ?? today,
              history,
              badge.id,
              badge.gameType
            );
            return {
              ...rebuilt,
              unlockedDate: rebuilt.unlocked ? badge.unlockedDate ?? today : undefined,
            };
          });

          const syncedBadges = syncStatDrivenBadges(updatedEventBadges, nextGameStats, today, {
            onWin: payload.result === 'win',
            activeGameType: payload.gameType,
          });

          // Apply condition-aligned badge decay ONLY for the played game (+ global cross-game badge)
          const demotionEvents: {
            title: string;
            scopeLabel: string;
            toTier: 'locked' | 'bronze' | 'silver' | 'gold';
          }[] = [];
          const nextBadges = syncedBadges.map((badge) => {
            if (!badge.unlocked) return badge;
            if (badge.gameType !== payload.gameType && badge.gameType !== 'all') return badge;

            const rule = getBadgeDecayRule(badge.id);
            let shouldDemote = false;

            switch (rule.kind) {
              case 'lossStreak':
                shouldDemote =
                  payload.result === 'loss' &&
                  nextLossStreak > 0 &&
                  nextLossStreak % rule.threshold === 0;
                break;
              case 'slowMatchStreak':
                shouldDemote =
                  isSlowMatch &&
                  nextSlowMatchStreak > 0 &&
                  nextSlowMatchStreak % rule.threshold === 0;
                break;
              case 'lowerTierLossStreak':
                shouldDemote =
                  isLowerTierLoss &&
                  nextLowerTierLossStreak > 0 &&
                  nextLowerTierLossStreak % rule.threshold === 0;
                break;
              case 'quickCollapseStreak':
                shouldDemote =
                  isQuickCollapse &&
                  nextQuickCollapseStreak > 0 &&
                  nextQuickCollapseStreak % rule.threshold === 0;
                break;
              case 'earlyDefeatStreak':
                shouldDemote =
                  isEarlyDefeat &&
                  nextEarlyDefeatStreak > 0 &&
                  nextEarlyDefeatStreak % rule.threshold === 0;
                break;
              case 'flawlessCollapseStreak':
                shouldDemote =
                  payload.result === 'loss' &&
                  nextFlawlessCollapseStreak > 0 &&
                  nextFlawlessCollapseStreak % rule.threshold === 0;
                break;
              case 'singleGameStreak':
                shouldDemote =
                  nextSingleGameStreak > 0 &&
                  nextSingleGameStreak % rule.threshold === 0;
                break;
              case 'highRankLoss':
                shouldDemote =
                  isHighRankOpponent &&
                  payload.result === 'loss' &&
                  nextHighRankLossStreak > 0 &&
                  nextHighRankLossStreak % rule.threshold === 0;
                break;
              case 'darkChessDryStreak':
                shouldDemote =
                  payload.gameType === 'dark-chess' &&
                  !payload.darkChessTripleMajor &&
                  nextDarkChessDryStreak > 0 &&
                  nextDarkChessDryStreak % rule.threshold === 0;
                break;
              case 'streakBreak':
                shouldDemote = dailyStreakBroken;
                break;
              case 'blitzMatchStreak':
                shouldDemote =
                  isBlitzMatch &&
                  nextBlitzMatchStreak > 0 &&
                  nextBlitzMatchStreak % rule.threshold === 0;
                break;
              case 'daytimeStreak':
                shouldDemote =
                  !isNightOwlMatch &&
                  nextDaytimeStreak > 0 &&
                  nextDaytimeStreak % rule.threshold === 0;
                break;
              case 'soloMatchStreak':
                shouldDemote =
                  !payload.isLocalTwoPlayer &&
                  nextSoloMatchStreak > 0 &&
                  nextSoloMatchStreak % rule.threshold === 0;
                break;
              case 'permanent':
              default:
                shouldDemote = false;
                break;
            }

            if (!shouldDemote) return badge;
            const res = demoteBadgeOneTier(badge, today);
            if (!res) return badge;
            demotionEvents.push({
              title: badge.title,
              scopeLabel: badge.gameType === 'all' ? '綜合' : curGame.shortName,
              toTier: res.toTier,
            });
            return res.badge;
          });

          const tierNameMap = {
            locked: '已失落',
            bronze: '銅階',
            silver: '銀階',
            gold: '金階',
          } as const;

          const extraNotifications: NotificationItem[] =
            demotionEvents.length > 0
              ? [
                  {
                    id: `notif-badge-decay-${Date.now()}`,
                    title: demotionEvents.some((e) => e.toTier === 'locked')
                      ? '勳章失落警示'
                      : '勳章倒退提醒',
                    body:
                      demotionEvents
                        .slice(0, 3)
                        .map((e) =>
                          e.toTier === 'locked'
                            ? `「${e.scopeLabel}・${e.title}」已失落`
                            : `「${e.scopeLabel}・${e.title}」倒退為${tierNameMap[e.toTier]}`
                        )
                        .join('、') +
                      (demotionEvents.length > 3 ? ` 等 ${demotionEvents.length} 枚勳章` : '') +
                      '，達成條件即可再次奪回！',
                    time: '剛剛',
                    read: false,
                  },
                ]
              : [];

          const resultWord =
            payload.result === 'win' ? '擊敗' : payload.result === 'loss' ? '惜敗於' : '弈和';
          const newActivity: ActivityItem = {
            id: `act-${Date.now()}`,
            gameType: payload.gameType,
            text: `${prev.profile.name} · 在${curGame.shortName}對局中${resultWord} · ${payload.opponentName} (${nextRank})`,
            timeAgo: '剛剛',
            createdAt: nowIso,
          };

          nextState = {
            ...prev,
            gameStats: nextGameStats,
            badges: nextBadges,
            badgeTrackers: nextTrackers,
            profile: {
              ...prev.profile,
              elo: highestElo,
              rankTitle: resolveRankByElo(highestElo).title,
              totalGames: sumTotal,
              wins: sumWins,
              winRate: overallWinRate,
              weeklyEloDelta: 0,
              weeklyGamesDelta: 0,
            },
            records: prunedRecords,
            activities: [newActivity, ...prev.activities.slice(0, 7)],
            notifications:
              extraNotifications.length > 0
                ? [...extraNotifications, ...prev.notifications].slice(0, 20)
                : prev.notifications,
            localUpdatedAt: nowIso,
          };
        }

        const uid = uidRef.current;
        if (uid) {
          void persistAccount(uid, nextState);
          void saveMatchRecordToCloud(uid, newRecord, evictedIds).catch((err) => {
            setCloudSyncStatus('error');
            setCloudSyncError(formatFriendlySyncError(err));
          });
        }

        return nextState;
      });

      return newRecord;
    },
    [persistAccount]
  );

  const resetAllData = useCallback(() => {
    const cur = stateRef.current;
    const fresh = createNoviceState({
      language: cur.settings.language,
      boardTheme: cur.settings.boardTheme,
      soundEnabled: cur.settings.soundEnabled,
      cloudSynced: cur.settings.cloudSynced,
    });
    fresh.profile = {
      ...fresh.profile,
      name: cur.profile.name,
      birthday: cur.profile.birthday,
      gender: cur.profile.gender,
      nationality: cur.profile.nationality,
      bio: cur.profile.bio,
      avatarUrl: cur.profile.avatarUrl,
      registeredDate: cur.profile.registeredDate,
    };
    fresh.localUpdatedAt = new Date().toISOString();
    setState(fresh);
    const uid = uidRef.current;
    if (uid) {
      void persistAccount(uid, fresh);
    }
  }, [persistAccount]);

  const awardCultivationPoints = useCallback(
    (
      gameType: GameType,
      isAdmin = false
    ): { prevElo: number; nextElo: number; gained: number; reachedTarget: boolean } => {
      const curGame = stateRef.current.gameStats[gameType];
      if (!isCultivationAccessible(curGame, isAdmin)) {
        return {
          prevElo: curGame.elo,
          nextElo: curGame.elo,
          gained: 0,
          reachedTarget: false,
        };
      }
      const recovery = computeCultivationRecovery(curGame.elo);
      if (recovery.gained <= 0) {
        return recovery;
      }

      const nowIso = new Date().toISOString();
      setState((prev) => {
        const liveGame = prev.gameStats[gameType];
        if (!isCultivationAccessible(liveGame, isAdmin)) return prev;
        const liveRec = computeCultivationRecovery(liveGame.elo);
        if (liveRec.gained <= 0) return prev;

        const nextRank = resolveRankForGame(gameType, liveRec.nextElo).title;
        const updatedGame: GameProfileStats = {
          ...liveGame,
          elo: liveRec.nextElo,
          peakElo: liveRec.nextElo,
          rankTitle: nextRank,
          weeklyEloDelta: 0,
          cultivationUnlocked: resolveCultivationUnlocked(
            liveRec.nextElo,
            liveGame.cultivationUnlocked
          ),
        };
        const nextGameStats: Record<GameType, GameProfileStats> = {
          ...prev.gameStats,
          [gameType]: updatedGame,
        };
        const highestElo = Math.max(...GAME_ORDER.map((g) => nextGameStats[g].elo));

        const newActivity: ActivityItem = {
          id: `act-cult-${Date.now()}`,
          gameType,
          text: `${prev.profile.name} · 潛修閣推演有成，${liveGame.shortName}積分 +${liveRec.gained}（${liveRec.nextElo}）`,
          timeAgo: '剛剛',
          createdAt: nowIso,
        };

        const nextState: StoredState = {
          ...prev,
          gameStats: nextGameStats,
          profile: {
            ...prev.profile,
            elo: highestElo,
            rankTitle: resolveRankByElo(highestElo).title,
            weeklyEloDelta: 0,
          },
          activities: [newActivity, ...prev.activities.slice(0, 7)],
          localUpdatedAt: nowIso,
        };

        const uid = uidRef.current;
        if (uid) {
          void persistAccount(uid, nextState);
        }
        return nextState;
      });

      return recovery;
    },
    [persistAccount]
  );

  return {
    profile: state.profile,
    gameStats: state.gameStats,
    settings: state.settings,
    badges: state.badges,
    records: state.records,
    activities: state.activities,
    notifications: state.notifications,
    completedLessons: state.completedLessons,
    cloudSyncStatus,
    lastSyncedAt,
    cloudSyncError,
    newlyRegisteredUid,
    clearNewlyRegisteredUid,
    syncNow,
    updateProfile,
    updateSettings,
    toggleBookmark,
    markNotificationRead,
    markAllNotificationsRead,
    markLessonCompleted,
    recordFinishedMatch,
    awardCultivationPoints,
    resetAllData,
  };
}
