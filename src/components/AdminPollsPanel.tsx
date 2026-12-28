import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createAndPublishPollByAdmin,
  deletePollByAdmin,
  setPollStatusByAdmin,
  subscribePollVotesForAdmin,
} from '../services/pollService';
import { isPermissionDeniedError } from '../services/socialService';
import type { PollVote, SitePoll } from '../types';
import { processPollPhotoFile } from '../utils/logoUpload';

interface AdminPollsPanelProps {
  adminUid: string;
  polls: SitePoll[];
  pollsError: string | null;
  totalUsersCount: number | null;
  usersCountLoading: boolean;
  onRefreshUsersCount: () => void;
  formatTimestamp: (iso?: string) => string;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function AdminPollsPanel({
  adminUid,
  polls,
  pollsError,
  totalUsersCount,
  usersCountLoading,
  onRefreshUsersCount,
  formatTimestamp,
}: AdminPollsPanelProps) {
  // New poll composer state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [options, setOptions] = useState<string[]>(['', '']);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [actionNotice, setActionNotice] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  // Selected poll & live votes subscription
  const [selectedPollId, setSelectedPollId] = useState<string | null>(null);
  const [liveVotes, setLiveVotes] = useState<PollVote[]>([]);
  const [votesLoading, setVotesLoading] = useState(false);
  const [votesError, setVotesError] = useState<string | null>(null);
  const [busyPollId, setBusyPollId] = useState<string | null>(null);
  const [confirmDeletePollId, setConfirmDeletePollId] = useState<string | null>(null);
  const [showVoterDetails, setShowVoterDetails] = useState(false);

  const activePollsCount = useMemo(
    () => polls.filter((p) => p.status === 'active').length,
    [polls]
  );

  // Keep selectedPollId pointing to an existing poll (default to newest active/first poll)
  useEffect(() => {
    if (polls.length === 0) {
      setSelectedPollId(null);
      return;
    }
    if (!selectedPollId || !polls.some((p) => p.id === selectedPollId)) {
      setSelectedPollId(polls[0].id);
    }
  }, [polls, selectedPollId]);

  const selectedPoll = useMemo(
    () => polls.find((p) => p.id === selectedPollId) ?? null,
    [polls, selectedPollId]
  );

  // Real-time subscription to votes of the currently inspected poll
  useEffect(() => {
    if (!selectedPollId) {
      setLiveVotes([]);
      setVotesError(null);
      setVotesLoading(false);
      return;
    }
    setVotesLoading(true);
    setVotesError(null);
    setShowVoterDetails(false);
    const unsub = subscribePollVotesForAdmin(
      selectedPollId,
      (votes) => {
        setLiveVotes(votes);
        setVotesLoading(false);
        setVotesError(null);
      },
      (err) => {
        setVotesLoading(false);
        if (isPermissionDeniedError(err)) {
          setVotesError(
            '權限不足：請先將最新版 firestore.rules（含 polls 與 votes 規則）發布至 Firebase Console。'
          );
        } else {
          setVotesError('無法即時載入投票結果，請稍後再試。');
        }
      }
    );
    return () => unsub();
  }, [selectedPollId]);

  const optionCounts = useMemo(() => {
    if (!selectedPoll) return [];
    const counts = new Array<number>(selectedPoll.options.length).fill(0);
    for (const vote of liveVotes) {
      for (const idx of vote.optionIndices) {
        if (idx >= 0 && idx < counts.length) {
          counts[idx] += 1;
        }
      }
    }
    return counts;
  }, [selectedPoll, liveVotes]);

  const maxOptionCount = useMemo(
    () => optionCounts.reduce((m, c) => (c > m ? c : m), 0),
    [optionCounts]
  );

  const participationRate = useMemo(() => {
    if (!totalUsersCount || totalUsersCount <= 0) return null;
    const raw = (liveVotes.length / totalUsersCount) * 100;
    return Math.min(100, Math.round(raw * 10) / 10);
  }, [liveVotes.length, totalUsersCount]);

  const handleOptionChange = (idx: number, val: string) => {
    setOptions((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  };

  const handleAddOption = () => {
    setOptions((prev) => (prev.length >= 6 ? prev : [...prev, '']));
  };

  const handleRemoveOption = (idx: number) => {
    setOptions((prev) => (prev.length <= 2 ? prev : prev.filter((_, i) => i !== idx)));
  };

  const handlePhotoFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 3 - imageUrls.length);
    if (remainingSlots <= 0) {
      setPhotoError('每次投票最多可附加 3 張圖片。');
      return;
    }

    const targets = files.slice(0, remainingSlots);
    setPhotoUploading(true);
    setPhotoError(null);
    const added: string[] = [];
    let firstErr: string | null = null;

    for (const file of targets) {
      try {
        const encoded = await processPollPhotoFile(file);
        added.push(encoded);
      } catch (err) {
        if (!firstErr) {
          firstErr = err instanceof Error ? err.message : '圖片處理失敗，請稍後再試。';
        }
      }
    }

    if (added.length > 0) {
      setImageUrls((prev) => [...prev, ...added].slice(0, 3));
    }
    if (firstErr) {
      setPhotoError(firstErr);
    } else if (files.length > remainingSlots) {
      setPhotoError('已達 3 張上限，其餘圖片略過。');
    }
    setPhotoUploading(false);
  };

  const handleRemovePhoto = (idx: number) => {
    setImageUrls((prev) => prev.filter((_, i) => i !== idx));
    setPhotoError(null);
  };

  const handlePublishPoll = async () => {
    const trimmedTitle = title.trim();
    const cleanedOptions = options.map((o) => o.trim()).filter((o) => o.length > 0);
    if (!trimmedTitle) {
      setActionNotice({ tone: 'error', text: '請填寫投票主題。' });
      return;
    }
    if (cleanedOptions.length < 2) {
      setActionNotice({ tone: 'error', text: '請至少填寫 2 個非空選項。' });
      return;
    }

    setPublishing(true);
    setActionNotice(null);
    const res = await createAndPublishPollByAdmin({
      title: trimmedTitle,
      description,
      imageUrls,
      options: cleanedOptions,
      allowMultiple,
      createdByUid: adminUid,
    });
    setPublishing(false);

    if (res.ok) {
      setTitle('');
      setDescription('');
      setImageUrls([]);
      setPhotoError(null);
      setOptions(['', '']);
      setAllowMultiple(false);
      setSelectedPollId(res.poll.id);
      setActionNotice({
        tone: 'success',
        text: '投票已發布！玩家回到大廳主頁上方將會看到持久通知條，點擊即可進入投票頁面。',
      });
      window.setTimeout(() => setActionNotice(null), 4500);
    } else if (res.code === 'permission_denied') {
      setActionNotice({
        tone: 'error',
        text: '權限不足：請先將最新版 firestore.rules（含 polls 規則）發布至 Firebase Console，並確認以已驗證的管理者信箱登入。',
      });
    } else {
      setActionNotice({
        tone: 'error',
        text: '發布投票失敗，請檢查網路連線後重試。',
      });
    }
  };

  const handleTogglePollStatus = async (poll: SitePoll) => {
    setBusyPollId(poll.id);
    setActionNotice(null);
    const nextStatus = poll.status === 'active' ? 'closed' : 'active';
    const res = await setPollStatusByAdmin(poll.id, nextStatus);
    setBusyPollId(null);
    if (res.ok) {
      setActionNotice({
        tone: 'success',
        text:
          nextStatus === 'closed'
            ? '已結束此投票，大廳將不再彈出通知。'
            : '已重新開放此投票，尚未投票的玩家回大廳時會收到通知。',
      });
      window.setTimeout(() => setActionNotice(null), 3500);
    } else if (res.code === 'permission_denied') {
      setActionNotice({
        tone: 'error',
        text: '權限不足：請確認最新版 firestore.rules 已發布至 Firebase Console。',
      });
    } else {
      setActionNotice({ tone: 'error', text: '更新投票狀態失敗，請稍後再試。' });
    }
  };

  const handleDeletePoll = async (pollId: string) => {
    setBusyPollId(pollId);
    setActionNotice(null);
    const res = await deletePollByAdmin(pollId);
    setBusyPollId(null);
    setConfirmDeletePollId(null);
    if (res.ok) {
      setActionNotice({ tone: 'success', text: '已刪除投票及其所有投票紀錄。' });
      window.setTimeout(() => setActionNotice(null), 3000);
    } else if (res.code === 'permission_denied') {
      setActionNotice({
        tone: 'error',
        text: '權限不足：請確認最新版 firestore.rules 已發布至 Firebase Console。',
      });
    } else {
      setActionNotice({ tone: 'error', text: '刪除投票失敗，請稍後再試。' });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top KPI Overview */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="imperial-card rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between gap-1">
            <span className="font-label text-[11px] sm:text-caption text-ink-2">全站總用戶</span>
            <button
              type="button"
              onClick={onRefreshUsersCount}
              disabled={usersCountLoading}
              aria-label="重新整理全站用戶數"
              title="重新整理全站用戶數"
              className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-ink-2 hover:text-ink hover:bg-surface-2 transition cursor-pointer disabled:opacity-50"
            >
              <span
                className={`material-symbols-outlined text-[16px] ${
                  usersCountLoading ? 'animate-spin' : ''
                }`}
              >
                refresh
              </span>
            </button>
          </div>
          <div className="font-headline text-headline-sm sm:text-headline-md text-ink tabular-nums">
            {totalUsersCount !== null ? `${totalUsersCount} 人` : '—'}
          </div>
        </div>

        <div className="imperial-card rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-1">
          <span className="font-label text-[11px] sm:text-caption text-ink-2">進行中投票</span>
          <div className="font-headline text-headline-sm sm:text-headline-md text-emerald-800 tabular-nums">
            {activePollsCount} 項
          </div>
        </div>

        <div className="imperial-card rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-1">
          <span className="font-label text-[11px] sm:text-caption text-ink-2">累計建立投票</span>
          <div className="font-headline text-headline-sm sm:text-headline-md text-ink tabular-nums">
            {polls.length} 項
          </div>
        </div>
      </div>

      {pollsError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-danger/10 border border-danger/30 text-danger font-body text-body-sm"
        >
          {pollsError}
        </div>
      )}

      {actionNotice && (
        <div
          role="status"
          className={`px-4 py-3 rounded-xl font-body text-body-sm ${
            actionNotice.tone === 'success'
              ? 'bg-emerald-500/12 border border-emerald-700/30 text-emerald-900'
              : 'bg-danger/10 border border-danger/30 text-danger'
          }`}
        >
          {actionNotice.text}
        </div>
      )}

      {/* ==================== 1. PUBLISH NEW POLL COMPOSER ==================== */}
      <section className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-4 border border-[#C89B4C]/45">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-gold-deep">how_to_vote</span>
            <h3 className="font-headline text-headline-sm text-ink">發布新投票</h3>
          </div>
          <p className="font-body text-body-sm text-ink-2 leading-relaxed">
            發布後，普通用戶回到「大廳主頁」上方會出現常駐通知條（僅顯示標題與「前往投票」按鈕，不會擋住畫面、完成投票前也不會消失）；正在下棋中的玩家不會被打擾。
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-ink">
              投票主題 <span className="text-danger">*</span>
            </span>
            <input
              type="text"
              value={title}
              maxLength={80}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：下一版最希望優先調整哪個功能？"
              className="min-h-[44px] w-full rounded-xl border border-line bg-background px-3.5 py-2 text-body-md text-ink focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-ink">補充說明（選填）</span>
            <textarea
              rows={2}
              value={description}
              maxLength={300}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="可簡短說明這次徵集意見的背景或考量…"
              className="w-full rounded-xl border border-line bg-background px-3.5 py-2.5 text-body-md text-ink focus:border-primary focus:outline-none resize-y"
            />
          </label>

          {/* Optional Reference Photos (up to 3) */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-label-md text-ink">
                參考圖片／截圖（選填，最多 3 張）
              </span>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="hidden"
                onChange={(e) => void handlePhotoFilesSelected(e)}
              />
              {imageUrls.length < 3 && (
                <button
                  type="button"
                  disabled={photoUploading}
                  onClick={() => photoInputRef.current?.click()}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-sm hover:bg-primary-soft/60 transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-55"
                >
                  <span className="material-symbols-outlined text-[17px]">add_photo_alternate</span>
                  <span>
                    {photoUploading ? '圖片壓縮中…' : `新增照片（${imageUrls.length}/3）`}
                  </span>
                </button>
              )}
            </div>
            <p className="font-body text-caption text-ink-2">
              可上傳介面截圖或示意圖，讓玩家在投票頁面一目了然您要調整的項目。
            </p>
            {photoError && (
              <p role="alert" className="font-body text-body-sm text-danger">
                {photoError}
              </p>
            )}
            {imageUrls.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                {imageUrls.map((src, idx) => (
                  <div
                    key={`poll-draft-img-${idx}`}
                    className="relative group rounded-xl overflow-hidden border border-line bg-background aspect-[4/3]"
                  >
                    <img
                      src={src}
                      alt={`投票附圖預覽 ${idx + 1}`}
                      className="w-full h-full object-contain bg-[#F3EAD8]"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      aria-label={`移除第 ${idx + 1} 張圖片`}
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/70 text-white inline-flex items-center justify-center hover:bg-danger transition cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Single vs Multi-choice toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <span className="font-label text-label-md text-ink">投票選項（2～6 項）</span>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-2/80 border border-line/70">
              <button
                type="button"
                onClick={() => setAllowMultiple(false)}
                className={`px-3 py-1.5 rounded-lg font-label text-label-sm transition cursor-pointer ${
                  !allowMultiple
                    ? 'btn-imperial-walnut shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                單選
              </button>
              <button
                type="button"
                onClick={() => setAllowMultiple(true)}
                className={`px-3 py-1.5 rounded-lg font-label text-label-sm transition cursor-pointer ${
                  allowMultiple
                    ? 'btn-imperial-walnut shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                可複選
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {options.map((opt, idx) => (
              <div key={`draft-opt-${idx}`} className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-surface-2 border border-line/70 font-label text-label-sm font-bold text-gold-deep inline-flex items-center justify-center shrink-0">
                  {OPTION_LETTERS[idx] ?? idx + 1}
                </span>
                <input
                  type="text"
                  value={opt}
                  maxLength={60}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  placeholder={`輸入選項 ${OPTION_LETTERS[idx] ?? idx + 1} 內容`}
                  className="min-h-[44px] flex-1 rounded-xl border border-line bg-background px-3 py-2 text-body-md text-ink focus:border-primary focus:outline-none"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(idx)}
                    aria-label={`刪除選項 ${idx + 1}`}
                    className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-surface-2 border border-line/70 text-ink-2 hover:text-danger cursor-pointer shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            {options.length < 6 ? (
              <button
                type="button"
                onClick={handleAddOption}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-sm hover:bg-primary-soft/60 transition cursor-pointer inline-flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[17px]">add</span>
                <span>新增選項（{options.length}/6）</span>
              </button>
            ) : (
              <span className="font-body text-body-sm text-ink-2">已達最多 6 個選項</span>
            )}

            <button
              type="button"
              disabled={publishing}
              onClick={() => void handlePublishPoll()}
              className="min-h-[44px] px-5 py-2.5 rounded-xl btn-imperial-gold font-label text-label-md font-bold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-55"
            >
              <span className="material-symbols-outlined text-[18px]">campaign</span>
              <span>{publishing ? '發布中…' : '立即發布投票'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* ==================== 2. REAL-TIME POLL RESULTS MONITOR ==================== */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-headline text-headline-sm text-ink">即時投票狀況</h3>
          {selectedPoll?.status === 'active' && (
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-emerald-800">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
              </span>
              即時同步中
            </span>
          )}
        </div>

        {polls.length === 0 ? (
          <div className="imperial-card rounded-2xl p-6 text-center text-ink-2 font-body text-body-md">
            尚未發布任何投票。在上方填寫主題與選項後，點擊「立即發布投票」即可開始收集玩家意見。
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {/* Poll Selector List */}
            {polls.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {polls.map((p) => {
                  const isSelected = p.id === selectedPoll?.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPollId(p.id)}
                      className={`min-h-[40px] max-w-full px-3.5 py-2 rounded-xl border text-left font-label text-label-sm inline-flex items-center gap-2 transition cursor-pointer ${
                        isSelected
                          ? 'btn-imperial-walnut border-primary/70 shadow-xs'
                          : 'bg-surface-2/75 border-line text-ink hover:bg-primary-soft/50'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          p.status === 'active' ? 'bg-emerald-500' : 'bg-ink-2/50'
                        }`}
                      />
                      <span className="truncate max-w-[200px] sm:max-w-[260px]">{p.title}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Selected Poll Live Detail Card */}
            {selectedPoll && (
              <div className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-md font-label text-[11px] font-bold ${
                          selectedPoll.status === 'active'
                            ? 'bg-emerald-500/15 text-emerald-800 border border-emerald-700/25'
                            : 'bg-surface-2 text-ink-2 border border-line'
                        }`}
                      >
                        {selectedPoll.status === 'active' ? '進行中' : '已結束'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-primary-soft/65 text-gold-deep font-label text-[11px] font-semibold">
                        {selectedPoll.allowMultiple ? '可複選' : '單選'}
                      </span>
                      <span className="font-body text-caption text-ink-2">
                        發布於 {formatTimestamp(selectedPoll.createdAt)}
                      </span>
                    </div>
                    <h4 className="font-serif text-[18px] sm:text-[19px] font-bold text-ink break-words mt-0.5">
                      {selectedPoll.title}
                    </h4>
                    {selectedPoll.description && (
                      <p className="font-body text-body-sm text-ink-2 whitespace-pre-wrap">
                        {selectedPoll.description}
                      </p>
                    )}
                    {selectedPoll.imageUrls && selectedPoll.imageUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1.5">
                        {selectedPoll.imageUrls.map((src, idx) => (
                          <img
                            key={`${selectedPoll.id}-thumb-${idx}`}
                            src={src}
                            alt={`附圖 ${idx + 1}`}
                            className="h-20 w-auto max-w-[140px] rounded-lg border border-line object-contain bg-[#F3EAD8]"
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Admin Controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyPollId === selectedPoll.id}
                      onClick={() => void handleTogglePollStatus(selectedPoll)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-xl font-label text-label-sm font-semibold transition cursor-pointer disabled:opacity-55 ${
                        selectedPoll.status === 'active'
                          ? 'bg-surface-2 border border-line text-ink hover:bg-primary-soft/60'
                          : 'btn-imperial-walnut'
                      }`}
                    >
                      {selectedPoll.status === 'active' ? '結束投票' : '重新開放'}
                    </button>

                    {confirmDeletePollId === selectedPoll.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyPollId === selectedPoll.id}
                          onClick={() => void handleDeletePoll(selectedPoll.id)}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-danger text-white font-label text-label-sm font-semibold cursor-pointer disabled:opacity-55"
                        >
                          確認刪除
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePollId(null)}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-surface-2 border border-line text-ink-2 font-label text-label-sm cursor-pointer"
                        >
                          取消
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busyPollId === selectedPoll.id}
                        onClick={() => setConfirmDeletePollId(selectedPoll.id)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-danger/10 border border-danger/30 text-danger font-label text-label-sm font-semibold hover:bg-danger/15 transition cursor-pointer disabled:opacity-55"
                      >
                        刪除
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Participation Summary Strip */}
                <div className="grid grid-cols-3 gap-2.5 rounded-xl bg-surface-2/65 border border-line/70 p-3">
                  <div className="flex flex-col">
                    <span className="font-label text-[11px] text-ink-2">已投票人數</span>
                    <span className="font-headline text-title-md text-ink tabular-nums">
                      {votesLoading ? '…' : `${liveVotes.length} 人`}
                    </span>
                  </div>
                  <div className="flex flex-col border-l border-line/60 pl-2.5">
                    <span className="font-label text-[11px] text-ink-2">全站總用戶</span>
                    <span className="font-headline text-title-md text-ink tabular-nums">
                      {totalUsersCount !== null ? `${totalUsersCount} 人` : '—'}
                    </span>
                  </div>
                  <div className="flex flex-col border-l border-line/60 pl-2.5">
                    <span className="font-label text-[11px] text-ink-2">全站投票率</span>
                    <span className="font-headline text-title-md text-gold-deep tabular-nums">
                      {participationRate !== null ? `${participationRate}%` : '—'}
                    </span>
                  </div>
                </div>

                {votesError && (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 rounded-xl bg-danger/10 border border-danger/30 text-danger font-body text-body-sm"
                  >
                    {votesError}
                  </div>
                )}

                {/* Real-Time Per-Option Breakdown */}
                <div className="flex flex-col gap-3">
                  {selectedPoll.options.map((optLabel, idx) => {
                    const count = optionCounts[idx] ?? 0;
                    const pct =
                      liveVotes.length > 0
                        ? Math.round((count / liveVotes.length) * 1000) / 10
                        : 0;
                    const isLeading = count > 0 && count === maxOptionCount;

                    return (
                      <div key={`${selectedPoll.id}-res-${idx}`} className="flex flex-col gap-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-md text-[11px] font-bold inline-flex items-center justify-center shrink-0 ${
                                isLeading
                                  ? 'bg-[#2B1D10] text-[#FCE29E]'
                                  : 'bg-surface-2 text-gold-deep border border-line/70'
                              }`}
                            >
                              {OPTION_LETTERS[idx] ?? idx + 1}
                            </span>
                            <span className="font-body text-body-md font-medium text-ink break-words">
                              {optLabel}
                            </span>
                          </div>
                          <span className="font-label text-label-sm text-ink tabular-nums whitespace-nowrap shrink-0">
                            <strong className={isLeading ? 'text-gold-deep' : 'text-ink'}>
                              {count} 票
                            </strong>{' '}
                            <span className="text-ink-2">({pct}%)</span>
                          </span>
                        </div>

                        <div className="h-2.5 w-full rounded-full bg-surface-2 overflow-hidden border border-line/50">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isLeading
                                ? 'bg-gradient-to-r from-[#C89235] via-[#DFAF52] to-[#B67E26]'
                                : 'bg-[#C4A676]/75'
                            }`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Collapsible Recent Voters List (Admin Only) */}
                {liveVotes.length > 0 && (
                  <div className="pt-2 border-t border-line/60 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setShowVoterDetails((prev) => !prev)}
                      className="self-start inline-flex items-center gap-1 font-label text-label-sm text-gold-deep hover:underline cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {showVoterDetails ? 'expand_less' : 'expand_more'}
                      </span>
                      <span>
                        {showVoterDetails
                          ? '收合投票名單'
                          : `查看即時投票名單（共 ${liveVotes.length} 筆）`}
                      </span>
                    </button>

                    {showVoterDetails && (
                      <div className="max-h-56 overflow-y-auto rounded-xl bg-background/80 border border-line/70 divide-y divide-line/50">
                        {liveVotes.map((vote) => (
                          <div
                            key={vote.uid}
                            className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-body-sm"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-semibold text-ink truncate max-w-[140px]">
                                {vote.voterName}
                              </span>
                              <span className="text-gold-deep font-label text-[12px]">
                                {vote.optionIndices
                                  .map(
                                    (i) =>
                                      `${OPTION_LETTERS[i] ?? i + 1}. ${
                                        selectedPoll.options[i] ?? ''
                                      }`
                                  )
                                  .join('、')}
                              </span>
                            </div>
                            <span className="font-body text-caption text-ink-2 shrink-0">
                              {formatTimestamp(vote.createdAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
