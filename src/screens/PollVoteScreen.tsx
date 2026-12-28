import { useEffect, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, ImageIcon, Vote, X, ZoomIn } from 'lucide-react';
import { AnimatedModal } from '../components/AnimatedOverlay';
import { submitPollVote } from '../services/pollService';
import type { SitePoll } from '../types';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

interface PollVoteHeaderProps {
  onBack: () => void;
}

export function PollVoteHeader({ onBack }: PollVoteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 imperial-topbar backdrop-blur-md px-page-margin sm:px-5 md:px-6 py-2.5 flex items-center justify-between gap-3">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-4 h-[1px] bg-gradient-to-r from-transparent via-[#D7A74E]/80 to-transparent"
      />
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="返回上一頁"
          className="inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-5 h-5 text-[#231507]" />
        </button>
        <div className="flex flex-col min-w-0">
          <h1 className="font-serif text-[20px] sm:text-[22px] font-bold tracking-[0.12em] text-[#231507] leading-tight truncate">
            意見投票
          </h1>
          <span className="font-label text-[11px] font-semibold tracking-[0.12em] text-[#8A6124] truncate">
            站長意見徵集
          </span>
        </div>
      </div>
      <span
        aria-hidden="true"
        className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2B1D10] via-[#1C1209] to-[#110A05] border border-[#D4A34C]/75 text-[#FCE29E] inline-flex items-center justify-center shrink-0 shadow-xs"
      >
        <Vote className="w-5 h-5" />
      </span>
    </header>
  );
}

interface PollVoteScreenProps {
  poll: SitePoll | null;
  alreadyVoted: boolean;
  userUid: string;
  userName: string;
  onVoted: (pollId: string) => void;
  onBackToLobby: () => void;
}

export function PollVoteScreen({
  poll,
  alreadyVoted,
  userUid,
  userName,
  onVoted,
  onBackToLobby,
}: PollVoteScreenProps) {
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submittedNow, setSubmittedNow] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [zoomPhotoUrl, setZoomPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    setSelectedIndices([]);
    setSubmitting(false);
    setSubmittedNow(false);
    setErrorText(null);
    setZoomPhotoUrl(null);
  }, [poll?.id]);

  const handleToggleOption = (idx: number) => {
    if (!poll || submitting || submittedNow || alreadyVoted) return;
    setErrorText(null);
    if (poll.allowMultiple) {
      setSelectedIndices((prev) =>
        prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
      );
    } else {
      setSelectedIndices([idx]);
    }
  };

  const handleSubmit = async () => {
    if (!poll || selectedIndices.length === 0 || submitting || submittedNow || alreadyVoted) return;
    setSubmitting(true);
    setErrorText(null);
    const res = await submitPollVote({
      pollId: poll.id,
      uid: userUid,
      voterName: userName,
      optionIndices: selectedIndices,
      maxOptionIndex: poll.options.length - 1,
      allowMultiple: poll.allowMultiple,
    });
    setSubmitting(false);
    if (res.ok) {
      setSubmittedNow(true);
      onVoted(poll.id);
    } else if (res.code === 'permission_denied') {
      setErrorText('這項投票可能已經結束，或您先前已完成投票。');
    } else {
      setErrorText('送出投票時發生錯誤，請確認網路連線後再試一次。');
    }
  };

  const formatPublishedTime = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('zh-TW', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Poll closed or unavailable
  if (!poll || poll.status !== 'active') {
    return (
      <section className="imperial-card rounded-2xl p-6 sm:p-8 flex flex-col items-center text-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-surface-2 border border-line text-ink-2 inline-flex items-center justify-center">
          <Vote className="w-7 h-7" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h2 className="font-serif text-[20px] font-bold text-ink">此投票目前已結束</h2>
          <p className="font-body text-body-md text-ink-2">
            感謝您的關注，這項意見徵集已經截止或關閉。
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToLobby}
          className="min-h-[44px] px-6 py-2.5 rounded-xl btn-imperial-walnut font-label text-label-md font-bold cursor-pointer"
        >
          返回
        </button>
      </section>
    );
  }

  // Submitted just now OR already voted
  if (submittedNow || alreadyVoted) {
    return (
      <section className="imperial-card rounded-2xl p-6 sm:p-8 flex flex-col items-center text-center gap-4">
        <div className="w-16 h-16 rounded-full bg-emerald-700/12 border border-emerald-700/35 text-emerald-700 inline-flex items-center justify-center">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <div className="flex flex-col gap-1.5 max-w-md">
          <h2 className="font-serif text-[21px] font-bold text-ink">
            {submittedNow ? '感謝您的投票！' : '您已完成此項投票'}
          </h2>
          <p className="font-body text-body-md text-ink-2 leading-relaxed">
            {submittedNow
              ? '您的意見已即時送達站長後台，將成為後續調整的重要參考。上方的投票通知已為您消除。'
              : `您已針對「${poll.title}」送出寶貴意見，每人限投一次。`}
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToLobby}
          className="mt-1 min-h-[46px] px-7 py-2.5 rounded-xl bg-gradient-to-b from-[#3A2715] to-[#211409] border border-[#D4A34C]/75 text-[#FCE6B3] font-label text-label-md font-bold shadow-sm hover:brightness-110 transition cursor-pointer"
        >
          返回
        </button>
      </section>
    );
  }

  const photos = poll.imageUrls ?? [];

  return (
    <div className="flex flex-col gap-4 pb-4">
      {/* Poll Title & Full Description Card */}
      <section className="imperial-card rounded-2xl overflow-hidden border border-[#C89B4C]/55">
        <div className="px-5 py-4 bg-gradient-to-br from-[#2B1D10] via-[#1E130A] to-[#140C05] text-[#FFF6DE] border-b border-[#D4A758]/50">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-label text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              進行中
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-white/10 border border-[#E5BA68]/35 text-[#F6E4BE] font-label text-[11px] font-semibold">
              {poll.allowMultiple ? '可複選' : '單選'}
            </span>
            {poll.createdAt && (
              <span className="font-body text-[12px] text-[#DFC89E]/85 ml-auto">
                發布於 {formatPublishedTime(poll.createdAt)}
              </span>
            )}
          </div>
          <h2 className="font-serif text-[20px] sm:text-[22px] font-bold tracking-wide text-[#FFF8E7] leading-snug break-words">
            {poll.title}
          </h2>
        </div>

        {poll.description && (
          <div className="p-4 sm:p-5 bg-[#FBF4E6]/85">
            <div className="font-label text-[12px] font-bold text-[#8A6124] mb-1.5">
              詳細說明
            </div>
            <p className="font-body text-[14.5px] sm:text-[15px] text-[#3B2A18] leading-relaxed whitespace-pre-wrap break-words">
              {poll.description}
            </p>
          </div>
        )}
      </section>

      {/* Reference Photos Section (if admin attached screenshots/photos) */}
      {photos.length > 0 && (
        <section className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#8E6222]" />
              <h3 className="font-title text-title-md text-ink">
                參考圖片（{photos.length} 張）
              </h3>
            </div>
            <span className="font-body text-caption text-ink-2">點擊圖片可放大檢視</span>
          </div>

          <div
            className={
              photos.length === 1
                ? 'flex justify-center'
                : 'grid grid-cols-1 sm:grid-cols-2 gap-3'
            }
          >
            {photos.map((src, idx) => (
              <button
                key={`${poll.id}-photo-${idx}`}
                type="button"
                onClick={() => setZoomPhotoUrl(src)}
                className={`group relative rounded-xl overflow-hidden border border-[#D4B98C] bg-[#F3EAD8] shadow-xs hover:border-[#B67E26] transition cursor-pointer ${
                  photos.length === 1 ? 'w-full max-w-xl' : 'w-full'
                }`}
              >
                <img
                  src={src}
                  alt={`投票參考圖片 ${idx + 1}`}
                  className="w-full max-h-[420px] object-contain mx-auto"
                />
                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 text-[#FFF6DE] text-[11px] font-semibold backdrop-blur-xs opacity-90 group-hover:opacity-100 transition">
                  <ZoomIn className="w-3.5 h-3.5" />
                  放大檢視
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Options & Submit Card */}
      <section className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-title text-title-md text-ink">
            {poll.allowMultiple ? '請選擇您的選項（可複選）' : '請選擇一個選項'}
          </h3>
          <span className="font-label text-caption text-ink-2">送出後無法修改</span>
        </div>

        <div
          role={poll.allowMultiple ? 'group' : 'radiogroup'}
          aria-label={poll.title}
          className="flex flex-col gap-2.5"
        >
          {poll.options.map((optionLabel, idx) => {
            const selected = selectedIndices.includes(idx);
            return (
              <button
                key={`${poll.id}-opt-${idx}`}
                type="button"
                role={poll.allowMultiple ? 'checkbox' : 'radio'}
                aria-checked={selected}
                onClick={() => handleToggleOption(idx)}
                className={`w-full min-h-[54px] px-4 py-3.5 rounded-xl border text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#EFE0BF] border-[#B67E26] ring-1 ring-[#C99136]/60 shadow-xs text-[#231507]'
                    : 'bg-white/80 border-[#D6BE93]/80 text-[#3B2A18] hover:bg-[#F7ECD7] hover:border-[#C79C52]'
                }`}
              >
                <span
                  className={`w-7 h-7 ${
                    poll.allowMultiple ? 'rounded-lg' : 'rounded-full'
                  } border flex items-center justify-center text-[12px] font-bold shrink-0 transition-colors ${
                    selected
                      ? 'bg-[#2B1D10] border-[#D4A34C] text-[#FCE29E]'
                      : 'bg-[#F5E9D0] border-[#C9AF82] text-[#7D5822]'
                  }`}
                >
                  {selected ? (
                    <Check className="w-4 h-4 stroke-[2.6]" />
                  ) : (
                    OPTION_LETTERS[idx] ?? idx + 1
                  )}
                </span>
                <span className="font-body text-[15px] font-medium leading-snug flex-1 break-words">
                  {optionLabel}
                </span>
              </button>
            );
          })}
        </div>

        {errorText && (
          <div
            role="alert"
            className="px-4 py-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-body-sm font-medium"
          >
            {errorText}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={selectedIndices.length === 0 || submitting}
            onClick={() => void handleSubmit()}
            className="min-h-[48px] w-full sm:w-auto sm:min-w-[180px] px-6 py-2.5 rounded-xl bg-gradient-to-b from-[#3A2715] to-[#211409] border border-[#D4A34C]/80 text-[#FCE6B3] font-label text-[15px] font-bold tracking-wide shadow-sm hover:brightness-110 active:scale-[0.99] transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {submitting ? '送出中…' : '送出投票'}
          </button>
        </div>
      </section>

      {/* Full-Screen Photo Lightbox */}
      <AnimatedModal
        open={zoomPhotoUrl !== null}
        onBackdropClick={() => setZoomPhotoUrl(null)}
        backdropClassName="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs"
        cardClassName="relative max-w-[95vw] max-h-[90vh] flex flex-col items-center"
        ariaLabel="放大檢視投票參考圖片"
      >
        {zoomPhotoUrl && (
          <>
            <button
              type="button"
              onClick={() => setZoomPhotoUrl(null)}
              aria-label="關閉圖片預覽"
              className="self-end mb-2 w-10 h-10 rounded-full bg-black/70 border border-white/25 text-white inline-flex items-center justify-center hover:bg-black transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={zoomPhotoUrl}
              alt="投票參考圖片放大檢視"
              className="max-w-full max-h-[82vh] rounded-xl border border-[#D4A758]/50 shadow-2xl object-contain bg-[#1C140C]"
            />
          </>
        )}
      </AnimatedModal>
    </div>
  );
}
