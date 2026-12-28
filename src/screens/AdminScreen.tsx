import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminPollsPanel } from '../components/AdminPollsPanel';
import { BrandLogo } from '../components/BrandLogo';
import { ResilientImage } from '../components/ResilientImage';
import { useAuth } from '../contexts/AuthContext';
import { GAME_META, GAME_ORDER, IMAGES } from '../data/initialData';
import { getLocalizedProfileHonorTitle, getLocalizedSiteBrand } from '../i18n/gameTerms';
import {
  adminPurgeUserCloudData,
  getFirebaseAuthUsersConsoleUrl,
  type AdminPurgeResult,
} from '../services/adminUserService';
import {
  deleteFeedbackByAdmin,
  fetchAllPlayersForAdmin,
  updateFeedbackByAdmin,
} from '../services/feedbackService';
import {
  fetchTotalRegisteredUsersCount,
  subscribeAllPollsForAdmin,
} from '../services/pollService';
import { DEFAULT_SITE_CONFIG } from '../services/siteConfigService';
import { isPermissionDeniedError, isPlayerRecentlyOnline } from '../services/socialService';
import type {
  BoardTheme,
  FeedbackItem,
  FeedbackStatus,
  GameType,
  PublicPlayerProfile,
  SiteConfig,
  SitePoll,
} from '../types';
import { exportPublishLogoBlob, processLogoFile } from '../utils/logoUpload';

interface AdminScreenProps {
  siteConfig: SiteConfig;
  saving: boolean;
  saveError: string | null;
  feedbackItems: FeedbackItem[];
  feedbackError: string | null;
  onSaveSiteConfig: (next: SiteConfig) => Promise<boolean>;
}

type AdminTab = 'feedback' | 'polls' | 'site' | 'players';

const BOARD_THEME_OPTIONS: { id: BoardTheme; swatch: string }[] = [
  { id: 'rosewood', swatch: '#DFC29A' },
  { id: 'kaya', swatch: '#E8CE9B' },
  { id: 'walnut', swatch: '#C49F72' },
];

export function AdminScreen({
  siteConfig,
  saving,
  saveError,
  feedbackItems,
  feedbackError,
  onSaveSiteConfig,
}: AdminScreenProps) {
  const { t, i18n } = useTranslation();
  const { user, sendVerificationEmail, authBusy } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('feedback');

  // Site Config state
  const [draft, setDraft] = useState<SiteConfig>(siteConfig);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [verifySent, setVerifySent] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Feedback management state
  const [fbFilter, setFbFilter] = useState<'all' | FeedbackStatus>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<string, FeedbackStatus>>({});
  const [fbBusyId, setFbBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [fbActionNotice, setFbActionNotice] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  // Players directory state
  const [players, setPlayers] = useState<PublicPlayerProfile[]>([]);
  const [playersLoading, setPlayersLoading] = useState(false);
  const [playerQuery, setPlayerQuery] = useState('');
  const [manualPurgeUid, setManualPurgeUid] = useState('');
  const [confirmPurgeTarget, setConfirmPurgeTarget] = useState<{
    uid: string;
    label: string;
  } | null>(null);
  const [purgeBusyUid, setPurgeBusyUid] = useState<string | null>(null);
  const [purgeResult, setPurgeResult] = useState<AdminPurgeResult | null>(null);
  const [purgeError, setPurgeError] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState<string | null>(null);
  // Polls & total registered users state
  const [adminPolls, setAdminPolls] = useState<SitePoll[]>([]);
  const [adminPollsError, setAdminPollsError] = useState<string | null>(null);
  const [totalUsersCount, setTotalUsersCount] = useState<number | null>(null);
  const [usersCountLoading, setUsersCountLoading] = useState(false);

  const authConsoleUrl = useMemo(() => getFirebaseAuthUsersConsoleUrl(), []);

  useEffect(() => {
    setDraft(siteConfig);
  }, [siteConfig]);

  const refreshTotalUsersCount = async () => {
    setUsersCountLoading(true);
    const count = await fetchTotalRegisteredUsersCount();
    if (count !== null) {
      setTotalUsersCount(count);
    }
    setUsersCountLoading(false);
  };

  useEffect(() => {
    void refreshTotalUsersCount();
    return subscribeAllPollsForAdmin(
      (list) => {
        setAdminPolls(list);
        setAdminPollsError(null);
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          setAdminPollsError(
            '權限不足：請先將最新版 firestore.rules（含 polls 規則）發布至 Firebase Console。'
          );
        } else {
          setAdminPollsError('無法載入投票列表，請稍後再試。');
        }
      }
    );
  }, []);

  const loadPlayers = async () => {
    setPlayersLoading(true);
    const list = await fetchAllPlayersForAdmin();
    setPlayers(list);
    setTotalUsersCount((prev) => (prev === null || list.length > prev ? list.length : prev));
    setPlayersLoading(false);
  };

  useEffect(() => {
    if (activeTab === 'players') {
      void loadPlayers();
    }
  }, [activeTab]);

  const activePollsCount = useMemo(
    () => adminPolls.filter((p) => p.status === 'active').length,
    [adminPolls]
  );

  const previewBrand = getLocalizedSiteBrand(t, draft);

  const openCount = useMemo(
    () => feedbackItems.filter((f) => f.status === 'open').length,
    [feedbackItems]
  );
  const inProgressCount = useMemo(
    () => feedbackItems.filter((f) => f.status === 'in_progress').length,
    [feedbackItems]
  );
  const resolvedCount = useMemo(
    () => feedbackItems.filter((f) => f.status === 'resolved').length,
    [feedbackItems]
  );

  const filteredFeedback = useMemo(() => {
    if (fbFilter === 'all') return feedbackItems;
    return feedbackItems.filter((f) => f.status === fbFilter);
  }, [feedbackItems, fbFilter]);

  const filteredPlayers = useMemo(() => {
    const q = playerQuery.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) =>
        p.nameLower.includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.uid.toLowerCase().includes(q)
    );
  }, [players, playerQuery]);

  const handleCopyUid = async (uid: string) => {
    try {
      await navigator.clipboard?.writeText(uid);
      setCopiedUid(uid);
      window.setTimeout(() => {
        setCopiedUid((prev) => (prev === uid ? null : prev));
      }, 2200);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  };

  const handlePurgeUserCloudData = async (rawUid: string) => {
    const uid = rawUid.trim();
    if (!uid) {
      setPurgeError('請輸入要清除資料的玩家 UID。');
      return;
    }
    if (user?.uid && uid === user.uid) {
      setPurgeError('無法透過後台清除目前登入中的管理者自身資料。');
      setConfirmPurgeTarget(null);
      return;
    }

    setPurgeBusyUid(uid);
    setPurgeError(null);
    setPurgeResult(null);
    try {
      const result = await adminPurgeUserCloudData(uid);
      setPlayers((prev) => prev.filter((p) => p.uid !== result.uid));
      setPurgeResult(result);
      setConfirmPurgeTarget(null);
      if (manualPurgeUid.trim() === result.uid) {
        setManualPurgeUid('');
      }
      void handleCopyUid(result.uid);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      if (
        rawMsg.toLowerCase().includes('permission') ||
        rawMsg.toLowerCase().includes('insufficient')
      ) {
        setPurgeError(
          '權限不足：請先將最新版 firestore.rules 發布至 Firebase Console（Firestore → Rules → Publish），再重新點擊清除。'
        );
      } else {
        setPurgeError(rawMsg || '清除雲端資料時發生錯誤，請稍後再試。');
      }
    } finally {
      setPurgeBusyUid(null);
    }
  };

  const totalCommunityMatches = useMemo(
    () => players.reduce((acc, p) => acc + (p.totalGames || 0), 0),
    [players]
  );

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const processedUrl = await processLogoFile(file);
      setDraft((prev) => ({ ...prev, logoUrl: processedUrl }));
      setLogoError(null);
      setStatusMessage(t('admin.logoPreviewLoaded'));
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : t('admin.logoImportFailed'));
    }
  };

  const handleDownloadPublishLogo = async () => {
    try {
      const targetSrc = draft.logoUrl || '/pwa-512x512.png';
      const { blob, ext, sizeKb } = await exportPublishLogoBlob(targetSrc);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yijing-logo-512.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setLogoError(null);
      setStatusMessage(t('admin.downloadPublishLogoDone', { size: sizeKb }));
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : t('admin.logoImportFailed'));
    }
  };

  const toggleGameEnabled = (gameType: GameType) => {
    setDraft((prev) => {
      const exists = prev.enabledGames.includes(gameType);
      if (exists && prev.enabledGames.length <= 1) {
        return prev;
      }
      const nextGames = exists
        ? prev.enabledGames.filter((g) => g !== gameType)
        : GAME_ORDER.filter((g) => prev.enabledGames.includes(g) || g === gameType);
      return { ...prev, enabledGames: nextGames };
    });
  };

  const updateRule = (idx: number, value: string) => {
    setDraft((prev) => {
      const nextRules = [...prev.seasonRules];
      nextRules[idx] = value;
      return { ...prev, seasonRules: nextRules };
    });
  };

  const addRule = () => {
    setDraft((prev) => {
      if (prev.seasonRules.length >= 10) return prev;
      return { ...prev, seasonRules: [...prev.seasonRules, ''] };
    });
  };

  const removeRule = (idx: number) => {
    setDraft((prev) => {
      if (prev.seasonRules.length <= 1) return prev;
      return { ...prev, seasonRules: prev.seasonRules.filter((_, i) => i !== idx) };
    });
  };

  const handlePublish = async () => {
    setStatusMessage(null);
    const cleanedRules = draft.seasonRules
      .map((r) => r.trim())
      .filter((r) => r.length > 0);
    const payload: SiteConfig = {
      ...draft,
      siteName: draft.siteName.trim() || DEFAULT_SITE_CONFIG.siteName,
      siteSubtitle: draft.siteSubtitle.trim() || DEFAULT_SITE_CONFIG.siteSubtitle,
      sidebarTagline: draft.sidebarTagline.trim() || DEFAULT_SITE_CONFIG.sidebarTagline,
      seasonRules: cleanedRules.length > 0 ? cleanedRules : DEFAULT_SITE_CONFIG.seasonRules,
    };
    const ok = await onSaveSiteConfig(payload);
    if (ok) {
      setStatusMessage(t('admin.publishSuccess'));
      window.setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  const handleResetDefaults = async () => {
    setDraft(DEFAULT_SITE_CONFIG);
    setLogoError(null);
    const ok = await onSaveSiteConfig(DEFAULT_SITE_CONFIG);
    if (ok) {
      setStatusMessage(t('admin.resetSuccess'));
      window.setTimeout(() => setStatusMessage(null), 3500);
    }
  };

  const handleSaveFeedbackReply = async (item: FeedbackItem) => {
    setFbBusyId(item.id);
    setFbActionNotice(null);
    const nextStatus = statusDrafts[item.id] ?? item.status;
    const replyText = replyDrafts[item.id] ?? item.adminReply ?? '';
    const finalStatus: FeedbackStatus =
      replyText.trim() && nextStatus === 'open' ? 'resolved' : nextStatus;

    const res = await updateFeedbackByAdmin({
      feedbackId: item.id,
      status: finalStatus,
      adminReply: replyText,
    });
    setFbBusyId(null);
    if (res.ok) {
      setFbActionNotice({ tone: 'success', text: t('admin.feedbackSaved') });
      window.setTimeout(() => setFbActionNotice(null), 3000);
    } else if (res.code === 'permission_denied') {
      setFbActionNotice({ tone: 'error', text: t('admin.feedbackPermissionErr') });
    } else {
      setFbActionNotice({ tone: 'error', text: t('admin.feedbackSaveErr') });
    }
  };

  const handleDeleteFeedback = async (feedbackId: string) => {
    setFbBusyId(feedbackId);
    setFbActionNotice(null);
    const res = await deleteFeedbackByAdmin(feedbackId);
    setFbBusyId(null);
    setConfirmDeleteId(null);
    if (res.ok) {
      setFbActionNotice({ tone: 'success', text: t('admin.feedbackDeleted') });
      window.setTimeout(() => setFbActionNotice(null), 2500);
    } else {
      setFbActionNotice({ tone: 'error', text: t('admin.feedbackPermissionErr') });
    }
  };

  const formatTimestamp = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString(i18n.language || 'zh-TW', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const lastUpdatedLabel = siteConfig.updatedAt
    ? formatTimestamp(siteConfig.updatedAt)
    : t('admin.notPublished');

  return (
    <div className="flex flex-col gap-5">
      {/* Admin Identity Obsidian Header */}
      <section className="imperial-obsidian rounded-2xl p-4 sm:p-5 text-[#FFF6DE] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-11 h-11 rounded-xl bg-[#E5BA68]/20 border border-[#E5BA68]/55 text-[#F6CE72] inline-flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">admin_panel_settings</span>
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <h2 className="font-headline text-headline-sm text-[#FFF8E7]">{t('admin.title')}</h2>
            <p className="font-body text-body-sm text-[#DFC89E] break-all sm:break-normal">
              {t('admin.accountMeta', { email: user?.email ?? '', time: lastUpdatedLabel })}
            </p>
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0">
          <div className="rounded-xl bg-white/8 border border-[#E9C479]/30 px-3 py-2 text-center">
            <div className="font-headline text-title-md text-[#FCE2A6] tabular-nums">
              {totalUsersCount !== null ? totalUsersCount : '—'}
            </div>
            <div className="font-label text-[11px] text-[#DFC89E] whitespace-nowrap">
              全站總用戶
            </div>
          </div>
          <div className="rounded-xl bg-white/8 border border-[#E9C479]/30 px-3 py-2 text-center">
            <div className="font-headline text-title-md text-[#FCE2A6] tabular-nums">
              {openCount}
            </div>
            <div className="font-label text-[11px] text-[#DFC89E] whitespace-nowrap">
              {t('admin.kpiOpenFeedback')}
            </div>
          </div>
          <div className="rounded-xl bg-white/8 border border-[#E9C479]/30 px-3 py-2 text-center">
            <div className="font-headline text-title-md text-[#FFF6DE] tabular-nums">
              {activePollsCount}
            </div>
            <div className="font-label text-[11px] text-[#DFC89E] whitespace-nowrap">
              進行中投票
            </div>
          </div>
          <div className="rounded-xl bg-white/8 border border-[#E9C479]/30 px-3 py-2 text-center">
            <div className="font-headline text-title-md text-[#FFF6DE] tabular-nums">
              {draft.enabledGames.length}/{GAME_ORDER.length}
            </div>
            <div className="font-label text-[11px] text-[#DFC89E] whitespace-nowrap">
              {t('admin.kpiOpenHalls')}
            </div>
          </div>
        </div>
      </section>

      {/* Email verification notice if logged in via unverified email/password */}
      {user && !user.emailVerified && (
        <section className="rounded-2xl bg-primary-soft/60 border border-primary/40 p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="font-body text-body-md text-ink">{t('admin.verifyEmailNotice')}</p>
          <button
            type="button"
            disabled={authBusy || verifySent}
            onClick={async () => {
              const ok = await sendVerificationEmail();
              if (ok) setVerifySent(true);
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl btn-imperial-walnut font-label text-label-md cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {verifySent ? t('admin.verifySent') : t('admin.sendVerify')}
          </button>
        </section>
      )}

      {/* 4-Tab Admin Workspace Switcher */}
      <nav
        aria-label={t('admin.title')}
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl imperial-card"
      >
        {(
          [
            {
              id: 'feedback' as AdminTab,
              icon: 'inbox',
              label: t('admin.tabFeedback'),
              badge: openCount,
              badgeTone: 'danger' as const,
            },
            {
              id: 'polls' as AdminTab,
              icon: 'how_to_vote',
              label: '投票管理',
              badge: activePollsCount,
              badgeTone: 'live' as const,
            },
            {
              id: 'site' as AdminTab,
              icon: 'tune',
              label: t('admin.tabSite'),
              badge: 0,
              badgeTone: 'danger' as const,
            },
            {
              id: 'players' as AdminTab,
              icon: 'groups',
              label: t('admin.tabPlayers'),
              badge: 0,
              badgeTone: 'danger' as const,
            },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[46px] px-2.5 py-2 rounded-xl font-label text-[12px] sm:text-label-md inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'btn-imperial-walnut shadow-xs'
                  : 'text-ink-2 hover:text-ink hover:bg-surface-2/60'
              }`}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0">{tab.icon}</span>
              <span className="truncate">{tab.label}</span>
              {tab.badge > 0 && (
                <span
                  className={`min-w-[18px] h-[18px] px-1 rounded-full text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums ${
                    tab.badgeTone === 'live' ? 'bg-emerald-600' : 'bg-danger'
                  }`}
                >
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* ==================== TAB 1: USER FEEDBACK INBOX ==================== */}
      {activeTab === 'feedback' && (
        <div className="flex flex-col gap-4">
          {feedbackError && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-danger/10 border border-danger/30 text-danger font-body text-body-sm"
            >
              {feedbackError}
            </div>
          )}

          {fbActionNotice && (
            <div
              role="status"
              className={`px-4 py-3 rounded-xl border font-label text-label-md ${
                fbActionNotice.tone === 'success'
                  ? 'bg-[#E7F4EC] border-[#6FA783] text-[#1D4E31]'
                  : 'bg-danger/10 border-danger/30 text-danger'
              }`}
            >
              {fbActionNotice.text}
            </div>
          )}

          {/* Filter Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: 'all' as const, label: `${t('common.all')} (${feedbackItems.length})` },
                { id: 'open' as const, label: `${t('feedback.statuses.open')} (${openCount})` },
                {
                  id: 'in_progress' as const,
                  label: `${t('feedback.statuses.in_progress')} (${inProgressCount})`,
                },
                {
                  id: 'resolved' as const,
                  label: `${t('feedback.statuses.resolved')} (${resolvedCount})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFbFilter(f.id)}
                className={`shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-xl font-label text-[12px] transition-all cursor-pointer border whitespace-nowrap ${
                  fbFilter === f.id
                    ? 'bg-primary text-on-primary border-primary shadow-xs'
                    : 'imperial-card text-ink-2 hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredFeedback.length === 0 ? (
            <div className="imperial-card rounded-2xl p-8 text-center flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-[36px] text-primary/60">
                mark_email_read
              </span>
              <p className="font-body text-body-md text-ink-2">{t('admin.feedbackEmpty')}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              {filteredFeedback.map((item) => {
                const currentStatus = statusDrafts[item.id] ?? item.status;
                const currentReply = replyDrafts[item.id] ?? item.adminReply ?? '';
                const isBusy = fbBusyId === item.id;
                return (
                  <article
                    key={item.id}
                    className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5"
                  >
                    {/* Header row */}
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line/80 pb-3">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-caption font-label">
                          <span className="text-primary font-semibold">
                            {t(`feedback.categories.${item.category}`)}
                          </span>
                          <span aria-hidden="true" className="text-ink-2">
                            ·
                          </span>
                          <span className="text-ink font-semibold">{item.userName}</span>
                          {item.userEmail && (
                            <span className="text-ink-2 break-all">({item.userEmail})</span>
                          )}
                        </div>
                        {item.title && (
                          <h3 className="font-headline text-title-md text-ink mt-0.5">
                            {item.title}
                          </h3>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-caption font-label">
                        <span className="text-ink-2 tabular-nums">
                          {formatTimestamp(item.createdAt)}
                        </span>
                        <span
                          className={`font-semibold ${
                            item.status === 'resolved'
                              ? 'text-[#2E7D4F]'
                              : item.status === 'in_progress'
                              ? 'text-[#9C6514]'
                              : 'text-danger'
                          }`}
                        >
                          {t(`feedback.statuses.${item.status}`)}
                        </span>
                      </div>
                    </div>

                    {/* User message content */}
                    <p className="font-body text-body-md text-ink leading-relaxed whitespace-pre-wrap break-words bg-background/80 border border-line/70 rounded-xl p-3.5">
                      {item.content}
                    </p>

                    {/* Admin triage & reply controls */}
                    <div className="flex flex-col gap-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-label text-[12px] text-ink-2 mr-1">
                          {t('admin.feedbackStatusLabel')}
                        </span>
                        {(['open', 'in_progress', 'resolved'] as FeedbackStatus[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              setStatusDrafts((prev) => ({ ...prev, [item.id]: st }))
                            }
                            className={`min-h-[34px] px-3 py-1 rounded-lg font-label text-[12px] cursor-pointer border transition-all ${
                              currentStatus === st
                                ? 'bg-primary text-on-primary border-primary'
                                : 'bg-surface-2/60 border-line text-ink-2 hover:text-ink'
                            }`}
                          >
                            {t(`feedback.statuses.${st}`)}
                          </button>
                        ))}
                      </div>

                      <textarea
                        rows={2}
                        value={currentReply}
                        maxLength={1000}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder={t('admin.feedbackReplyPlaceholder')}
                        className="w-full rounded-xl border border-line bg-background px-3.5 py-2.5 text-body-sm text-ink placeholder:text-ink-2/70 focus:border-primary focus:outline-none resize-none"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDeleteFeedback(item.id)}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-danger text-white font-label text-[12px] cursor-pointer disabled:opacity-50"
                            >
                              {t('admin.confirmDelete')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-surface-2 border border-line text-ink font-label text-[12px] cursor-pointer"
                            >
                              {t('common.cancel')}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl text-ink-2 hover:text-danger hover:bg-danger/8 font-label text-[12px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                            <span>{t('admin.deleteFeedback')}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSaveFeedbackReply(item)}
                          className="min-h-[40px] px-4 py-2 rounded-xl btn-imperial-gold font-label text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-55"
                        >
                          <span className="material-symbols-outlined text-[17px]">reply</span>
                          <span>{isBusy ? t('admin.savingReply') : t('admin.saveReply')}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: POLLS MANAGEMENT & LIVE RESULTS ==================== */}
      {activeTab === 'polls' && (
        <AdminPollsPanel
          adminUid={user?.uid ?? 'admin'}
          polls={adminPolls}
          pollsError={adminPollsError}
          totalUsersCount={totalUsersCount}
          usersCountLoading={usersCountLoading}
          onRefreshUsersCount={() => void refreshTotalUsersCount()}
          formatTimestamp={formatTimestamp}
        />
      )}

      {/* ==================== TAB 3: WEBSITE CONFIGURATION ==================== */}
      {activeTab === 'site' && (
        <div className="flex flex-col gap-5">
          {/* Publish / Reset Action Bar */}
          <div className="imperial-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="font-body text-body-sm text-ink-2">{t('admin.siteTabDesc')}</p>
            <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleResetDefaults()}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-md hover:bg-primary-soft active:scale-95 transition-all cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {t('admin.resetDefaults')}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handlePublish()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl btn-imperial-gold font-label text-label-md font-bold active:scale-95 transition-all cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  cloud_upload
                </span>
                <span>{saving ? t('admin.publishing') : t('admin.saveAndPublish')}</span>
              </button>
            </div>
          </div>

          {saveError && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-danger/10 border border-danger/30 text-danger font-body text-body-sm"
            >
              {saveError}
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="px-4 py-3 rounded-xl bg-primary-soft border border-line text-ink font-label text-label-md"
            >
              {statusMessage}
            </div>
          )}

          {/* 1. Brand Logo & Site Appearance */}
          <section className="flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-headline-sm text-ink">{t('admin.brandSection')}</h3>
            <div className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-5">
              <div className="imperial-obsidian rounded-2xl px-4 sm:px-5 py-4 flex items-center gap-4">
                <BrandLogo size="xl" customSrc={draft.logoUrl} />
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="font-serif text-[22px] sm:text-[24px] font-bold tracking-[0.16em] text-[#F4E6CC] leading-tight truncate">
                    {previewBrand.siteName || t('common.brandDefault')}
                  </span>
                  <span className="font-body text-body-md text-[#CEBE9E] leading-snug">
                    {previewBrand.siteSubtitle || t('brand.siteSubtitle')}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-title-md text-ink">{t('admin.logoTitle')}</span>
                  <span className="font-body text-body-md text-ink-2">{t('admin.logoDesc')}</span>
                  {logoError && (
                    <span role="alert" className="font-label text-label-sm text-danger">
                      {logoError}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoFileChange}
                    className="hidden"
                    aria-label={t('admin.importLogo')}
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-imperial-walnut font-label text-label-md active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      upload
                    </span>
                    <span>{t('admin.importLogo')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownloadPublishLogo()}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl btn-imperial-gold font-label text-label-md font-semibold active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    <span>{t('admin.downloadPublishLogo')}</span>
                  </button>
                  {draft.logoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({ ...prev, logoUrl: undefined }));
                        setLogoError(null);
                      }}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-md hover:bg-primary-soft active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                    >
                      {t('admin.restoreLogo')}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-ink-2">{t('admin.siteName')}</span>
                  <input
                    type="text"
                    value={draft.siteName}
                    maxLength={32}
                    onChange={(e) => setDraft((prev) => ({ ...prev, siteName: e.target.value }))}
                    placeholder={t('common.brandDefault')}
                    className="rounded-xl border border-line bg-background px-3.5 py-2.5 text-body-md text-ink focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-ink-2">
                    {t('admin.sidebarTagline')}
                  </span>
                  <input
                    type="text"
                    value={draft.sidebarTagline}
                    maxLength={60}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, sidebarTagline: e.target.value }))
                    }
                    placeholder={t('brand.sidebarTagline')}
                    className="rounded-xl border border-line bg-background px-3.5 py-2.5 text-body-md text-ink focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-ink-2">
                  {t('admin.lobbySubtitle')}
                </span>
                <input
                  type="text"
                  value={draft.siteSubtitle}
                  maxLength={120}
                  onChange={(e) => setDraft((prev) => ({ ...prev, siteSubtitle: e.target.value }))}
                  placeholder={t('brand.siteSubtitle')}
                  className="rounded-xl border border-line bg-background px-3.5 py-2.5 text-body-md text-ink focus:border-primary focus:outline-none"
                />
              </label>
            </div>
          </section>

          {/* 2. Global Announcement & Season Rules */}
          <section className="flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-headline-sm text-ink">
              {t('admin.announcementSection')}
            </h3>
            <div className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-title-md text-ink">
                    {t('admin.pinnedAnnouncement')}
                  </span>
                  <span className="font-body text-body-md text-ink-2">
                    {t('admin.pinnedAnnouncementDesc')}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.announcementEnabled}
                  aria-label={t('admin.pinnedAnnouncement')}
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      announcementEnabled: !prev.announcementEnabled,
                    }))
                  }
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-150 ${
                    draft.announcementEnabled ? 'justify-end bg-primary' : 'justify-start bg-line'
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-full shadow-sm ${
                      draft.announcementEnabled ? 'bg-on-primary' : 'bg-surface'
                    }`}
                  />
                </button>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-ink-2">
                  {t('admin.announcementContent')}
                </span>
                <textarea
                  rows={2}
                  value={draft.announcementText}
                  maxLength={200}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, announcementText: e.target.value }))
                  }
                  placeholder={t('admin.announcementPlaceholder')}
                  className="rounded-xl border border-line bg-background px-3.5 py-2.5 text-body-md text-ink focus:border-primary focus:outline-none resize-none"
                />
              </label>

              <div className="border-t border-line pt-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-title text-title-md text-ink">
                    {t('admin.seasonRulesTitle')}
                  </span>
                  <button
                    type="button"
                    disabled={draft.seasonRules.length >= 10}
                    onClick={addRule}
                    className="min-h-[40px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-md hover:bg-primary-soft cursor-pointer disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                    <span>{t('admin.addRule')}</span>
                  </button>
                </div>
                <div className="flex flex-col gap-2.5">
                  {draft.seasonRules.map((rule, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={rule}
                        maxLength={180}
                        onChange={(e) => updateRule(index, e.target.value)}
                        placeholder={t('admin.rulePlaceholder', { index: index + 1 })}
                        className="min-h-[44px] flex-1 rounded-xl border border-line bg-background px-3 py-2 text-body-md text-ink focus:border-primary focus:outline-none"
                      />
                      {draft.seasonRules.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeRule(index)}
                          aria-label={t('admin.deleteRuleAria', { index: index + 1 })}
                          className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-surface-2 border border-line/70 text-ink-2 hover:text-danger cursor-pointer shrink-0"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Open Game Halls */}
          <section className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-headline text-headline-sm text-ink">{t('admin.hallsSection')}</h3>
              <span className="font-label text-label-md text-gold-deep tabular-nums">
                {t('admin.hallsEnabledCount', {
                  enabled: draft.enabledGames.length,
                  total: GAME_ORDER.length,
                })}
              </span>
            </div>
            <div className="imperial-card rounded-2xl p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {GAME_ORDER.map((gameType) => {
                const meta = GAME_META[gameType];
                const enabled = draft.enabledGames.includes(gameType);
                return (
                  <button
                    key={gameType}
                    type="button"
                    onClick={() => toggleGameEnabled(gameType)}
                    className={`min-h-[60px] p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                      enabled
                        ? 'bg-primary-soft/65 border-primary/55 text-ink shadow-xs'
                        : 'bg-background/80 border-line text-ink-2 hover:bg-surface-2'
                    }`}
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md truncate">
                        {t(`games.${gameType}.name`, { defaultValue: meta.name })}
                      </span>
                      <span className="font-body text-body-sm text-ink-2 truncate">
                        {t(`games.${gameType}.subtitle`, { defaultValue: meta.subtitle })}
                      </span>
                    </div>
                    <span
                      className={`font-label text-label-md shrink-0 ${
                        enabled ? 'text-gold-deep' : 'text-ink-2'
                      }`}
                    >
                      {enabled ? t('admin.hallOpen') : t('admin.hallHidden')}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Default Site Board Theme */}
          <section className="flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-headline-sm text-ink">
              {t('admin.defaultBoardSection')}
            </h3>
            <div className="imperial-card rounded-2xl p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {BOARD_THEME_OPTIONS.map((opt) => {
                const active = draft.defaultBoardTheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, defaultBoardTheme: opt.id }))}
                    className={`min-h-[60px] p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      active
                        ? 'bg-primary-soft/75 border-primary shadow-xs'
                        : 'bg-background/80 border-line hover:bg-surface-2'
                    }`}
                  >
                    <span
                      className="w-8 h-8 rounded-full border border-line shrink-0 shadow-xs"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-ink truncate">
                        {t(`settings.boardThemes.${opt.id}.label`)}
                      </span>
                      <span className="font-body text-body-sm text-ink-2 truncate">
                        {t(`settings.boardThemes.${opt.id}.desc`)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 3: REGISTERED PLAYERS OVERVIEW ==================== */}
      {activeTab === 'players' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="imperial-card rounded-2xl p-4">
              <div className="font-label text-caption text-ink-2">{t('admin.registeredPlayers')}</div>
              <div className="font-headline text-headline-md text-ink mt-1 tabular-nums">
                {players.length}
              </div>
            </div>
            <div className="imperial-card rounded-2xl p-4">
              <div className="font-label text-caption text-ink-2">{t('admin.communityMatches')}</div>
              <div className="font-headline text-headline-md text-ink mt-1 tabular-nums">
                {totalCommunityMatches}
              </div>
            </div>
          </div>

          {/* Account Deletion & Cloud Data Purge Card */}
          <div className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 border border-[#C89B4C]/45">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px] text-danger">
                    person_remove
                  </span>
                  <h3 className="font-title text-title-md text-ink">
                    帳號刪除與雲端資料清除
                  </h3>
                </div>
                <p className="font-body text-body-sm text-ink-2 leading-relaxed">
                  核對刪除申請信後，可直接在下方棋手名單點擊「清除資料」，或貼上申請人的 Firebase UID 一鍵清空其 Firestore 個人檔案、戰績、棋譜與排行榜紀錄；完成後點擊前往 Firebase Auth 刪除登入帳號即可結案。
                </p>
              </div>
              <a
                href={authConsoleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-sm hover:bg-primary-soft transition-colors shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                <span>開啟 Firebase Auth</span>
              </a>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={manualPurgeUid}
                onChange={(e) => {
                  setManualPurgeUid(e.target.value);
                  setPurgeError(null);
                  if (confirmPurgeTarget?.label === '__manual__') {
                    setConfirmPurgeTarget(null);
                  }
                }}
                placeholder="貼上欲清除的玩家 UID（例：aB3x9K...）"
                className="flex-1 min-w-0 min-h-[42px] rounded-xl border border-line bg-background px-3.5 py-2 text-body-sm text-ink font-mono placeholder:font-sans placeholder:text-ink-2/70 focus:border-primary focus:outline-none"
              />
              {confirmPurgeTarget?.label === '__manual__' &&
              confirmPurgeTarget.uid === manualPurgeUid.trim() ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={purgeBusyUid !== null}
                    onClick={() => void handlePurgeUserCloudData(manualPurgeUid)}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-danger text-white font-label text-label-md hover:opacity-90 cursor-pointer disabled:opacity-50"
                  >
                    {purgeBusyUid === manualPurgeUid.trim() ? '清除中…' : '確認永久清除'}
                  </button>
                  <button
                    type="button"
                    disabled={purgeBusyUid !== null}
                    onClick={() => setConfirmPurgeTarget(null)}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-ink-2 font-label text-label-md hover:text-ink cursor-pointer"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!manualPurgeUid.trim() || purgeBusyUid !== null}
                  onClick={() => {
                    const trimmed = manualPurgeUid.trim();
                    if (!trimmed) return;
                    setPurgeError(null);
                    setConfirmPurgeTarget({ uid: trimmed, label: '__manual__' });
                  }}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-danger/10 border border-danger/40 text-danger font-label text-label-md hover:bg-danger/15 cursor-pointer disabled:opacity-45 shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]">delete_forever</span>
                  <span>清除該 UID 雲端資料</span>
                </button>
              )}
            </div>

            {purgeError && (
              <div className="rounded-xl bg-danger/10 border border-danger/35 px-3.5 py-2.5 text-body-sm text-danger leading-relaxed">
                {purgeError}
              </div>
            )}

            {purgeResult && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-600/35 px-3.5 py-3 flex flex-col gap-2.5">
                <div className="flex items-start gap-2 text-emerald-900">
                  <span className="material-symbols-outlined text-[20px] text-emerald-700 shrink-0 mt-0.5">
                    check_circle
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-title text-body-md font-semibold">
                      已清空雲端資料（共移除 {purgeResult.deletedRecords} 筆棋譜與個人／排行檔案）
                    </span>
                    <span className="font-body text-body-sm text-emerald-900/85 break-all">
                      UID：<code className="font-mono font-semibold">{purgeResult.uid}</code>
                    </span>
                    <span className="font-body text-body-sm text-emerald-900/85">
                      最後一步：前往 Firebase Auth 貼上此 UID 搜尋並刪除該帳號的登入憑證，即完成全部刪除流程。
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pl-7">
                  <button
                    type="button"
                    onClick={() => void handleCopyUid(purgeResult.uid)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 border border-emerald-600/35 text-emerald-900 font-label text-label-sm hover:bg-white cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {copiedUid === purgeResult.uid ? 'check' : 'content_copy'}
                    </span>
                    <span>{copiedUid === purgeResult.uid ? '已複製 UID' : '複製 UID'}</span>
                  </button>
                  <a
                    href={purgeResult.authConsoleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 text-white font-label text-label-sm hover:bg-emerald-800 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                    <span>前往 Firebase Auth 刪除登入帳號</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          <div className="imperial-card rounded-2xl p-3 flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-primary pl-1 shrink-0">
              search
            </span>
            <input
              type="search"
              value={playerQuery}
              onChange={(e) => setPlayerQuery(e.target.value)}
              placeholder={`${t('admin.searchPlayersPlaceholder')} / UID`}
              className="flex-1 min-w-0 min-h-[40px] bg-transparent text-body-md text-ink placeholder:text-ink-2/70 focus:outline-none"
            />
            <button
              type="button"
              disabled={playersLoading}
              onClick={() => void loadPlayers()}
              aria-label={t('social.refresh')}
              className="w-10 h-10 rounded-xl bg-background border border-line text-ink hover:bg-primary-soft inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[19px]">refresh</span>
            </button>
          </div>

          {playersLoading && players.length === 0 ? (
            <div className="imperial-card rounded-2xl p-6 text-center font-body text-body-md text-ink-2">
              {t('social.searchingPlayer')}
            </div>
          ) : filteredPlayers.length === 0 ? (
            <div className="imperial-card rounded-2xl p-6 text-center font-body text-body-md text-ink-2">
              {t('admin.playersEmpty')}
            </div>
          ) : (
            <ul className="imperial-card rounded-2xl divide-y divide-line/80 overflow-hidden">
              {filteredPlayers.map((p) => {
                const online = isPlayerRecentlyOnline(p);
                const isSelf = Boolean(user?.uid && p.uid === user.uid);
                const isConfirming =
                  confirmPurgeTarget?.uid === p.uid &&
                  confirmPurgeTarget.label !== '__manual__';
                const isBusy = purgeBusyUid === p.uid;

                return (
                  <li
                    key={p.uid}
                    className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <ResilientImage
                          src={p.avatarUrl || IMAGES.avatar_lin}
                          alt={p.name}
                          className="w-11 h-11 rounded-full object-cover border border-[#C89B4C]/70"
                        />
                        {online && (
                          <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-[#FCF8F0]" />
                        )}
                      </div>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-title text-title-md text-ink truncate">
                            {p.name}
                          </span>
                          <span className="font-label text-[11px] text-ink-2 shrink-0">
                            {online ? t('social.online') : t('social.offline')}
                          </span>
                        </div>
                        <span className="font-label text-[11px] text-ink-2 truncate tabular-nums">
                          {getLocalizedProfileHonorTitle(t, p.rankTitle)} · {p.elo} Elo ·{' '}
                          {p.totalGames} {t('profile.matchCount')} · {p.winRate}%
                        </span>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-[11px] text-ink-2/80 truncate">
                            UID: {p.uid}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopyUid(p.uid)}
                            title="複製 UID"
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-surface-2 hover:bg-primary-soft text-[10px] font-label text-ink-2 hover:text-ink cursor-pointer shrink-0"
                          >
                            <span className="material-symbols-outlined text-[12px]">
                              {copiedUid === p.uid ? 'check' : 'content_copy'}
                            </span>
                            <span>{copiedUid === p.uid ? '已複製' : '複製'}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                      {isSelf ? (
                        <span className="px-2.5 py-1 rounded-lg bg-primary-soft/70 text-gold-deep font-label text-[11px]">
                          目前管理者
                        </span>
                      ) : isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={purgeBusyUid !== null}
                            onClick={() => void handlePurgeUserCloudData(p.uid)}
                            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-danger text-white font-label text-label-sm hover:opacity-90 cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? '清除中…' : '確認清除'}
                          </button>
                          <button
                            type="button"
                            disabled={purgeBusyUid !== null}
                            onClick={() => setConfirmPurgeTarget(null)}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-surface-2 border border-line text-ink-2 font-label text-label-sm hover:text-ink cursor-pointer"
                          >
                            取消
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={purgeBusyUid !== null}
                          onClick={() => {
                            setPurgeError(null);
                            setConfirmPurgeTarget({ uid: p.uid, label: p.name });
                          }}
                          className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-danger/10 border border-danger/35 text-danger font-label text-label-sm hover:bg-danger/15 cursor-pointer disabled:opacity-45"
                        >
                          <span className="material-symbols-outlined text-[15px]">
                            delete_forever
                          </span>
                          <span>清除資料</span>
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
