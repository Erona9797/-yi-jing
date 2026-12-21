import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HeaderActionIcon } from '../components/NavTabIcon';
import { ResilientImage } from '../components/ResilientImage';
import {
  MistyMountainBackdrop,
  QUALITY_TIER_META,
  QUALITY_TIER_ORDER,
  QualityBadgeIcon,
  ReviewBoardCanvas,
  WinProbabilityChart,
} from '../components/ReviewBoardCanvas';
import { GAME_META } from '../data/initialData';
import { getLocalizedRankTitle } from '../i18n/gameTerms';
import type {
  GameType,
  MatchRecord,
  UserProfile,
  UserSettings,
} from '../types';
import {
  analyzeMatchRecord,
  type DiagnosisReason,
  type LocalizedMessage,
} from '../utils/matchReviewAnalyzer';
import { soundEngine } from '../utils/sound';

type ReviewStage = 'initializing' | 'summary' | 'detail';

interface GameReviewHeaderProps {
  onBack: () => void;
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
}

export function GameReviewHeader({
  onBack,
  bookmarked = false,
  onToggleBookmark,
}: GameReviewHeaderProps) {
  const { t } = useTranslation();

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
          aria-label={t('common.back')}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer shrink-0"
        >
          <HeaderActionIcon kind="back" className="w-[20px] h-[20px]" />
        </button>
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-b from-[#D7A74E] to-[#8A5D19] text-white shrink-0"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined material-symbols-filled text-[15px]">
              star
            </span>
          </span>
          <h1 className="font-serif text-[19px] sm:text-[21px] font-bold tracking-[0.06em] text-[#231507] truncate">
            {t('review.title')}
          </h1>
        </div>
      </div>

      {onToggleBookmark && (
        <button
          type="button"
          onClick={onToggleBookmark}
          aria-label={bookmarked ? t('review.bookmarkAriaRemove') : t('review.bookmarkAriaAdd')}
          className="inline-flex items-center justify-center w-10 h-10 rounded-xl transition-transform active:scale-95 cursor-pointer shrink-0"
        >
          <span
            className={`inline-flex items-center justify-center w-8 h-9 rounded-md shadow-xs border ${
              bookmarked
                ? 'bg-gradient-to-b from-[#F9D96E] to-[#C89340] border-[#9C6D1E] text-white'
                : 'bg-surface-2 border-line text-ink-2'
            }`}
          >
            <span className="material-symbols-outlined material-symbols-filled text-[19px]">
              star
            </span>
          </span>
        </button>
      )}
    </header>
  );
}

/** Friendly circular SVG Coach portrait in warm walnut-gold vest. */
function CoachPortraitAvatar() {
  return (
    <div
      className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-surface-2 border border-line overflow-hidden shrink-0 flex items-center justify-center shadow-2xs"
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <circle cx="32" cy="32" r="32" fill="#EFE2CE" />
        {/* Shoulders & walnut-bronze vest */}
        <path d="M12 64 C12 49, 20 44, 32 44 C44 44, 52 49, 52 64 Z" fill="#5C3B17" />
        <path d="M24 44 L32 54 L40 44 Z" fill="#FFFBF2" />
        <path d="M30 49 L32 58 L34 49 Z" fill="#C8973E" />
        {/* Neck */}
        <rect x="28" y="38" width="8" height="8" rx="3" fill="#F5C9A6" />
        {/* Face */}
        <ellipse cx="32" cy="28" rx="12.5" ry="14" fill="#F8D2B2" />
        {/* Ears */}
        <circle cx="19.5" cy="29" r="2.6" fill="#F3C19C" />
        <circle cx="44.5" cy="29" r="2.6" fill="#F3C19C" />
        {/* Neat dark hair */}
        <path
          d="M19 25 C19 14, 26 11, 33 11 C40 11, 45 15, 45 25 C43 20, 39 18, 32 18 C25 18, 21 20, 19 25 Z"
          fill="#2D231C"
        />
        {/* Friendly eyes & glasses */}
        <circle cx="27" cy="28" r="1.6" fill="#2A1F18" />
        <circle cx="37" cy="28" r="1.6" fill="#2A1F18" />
        <circle cx="27" cy="28" r="4.2" fill="none" stroke="#4A3A2E" strokeWidth="1.1" />
        <circle cx="37" cy="28" r="4.2" fill="none" stroke="#4A3A2E" strokeWidth="1.1" />
        <line x1="31.2" y1="28" x2="32.8" y2="28" stroke="#4A3A2E" strokeWidth="1.1" />
        {/* Warm smile */}
        <path
          d="M28.5 34.5 Q32 37.5 35.5 34.5"
          fill="none"
          stroke="#9E5542"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

interface GameReviewScreenProps {
  record: MatchRecord;
  profile: UserProfile;
  settings: UserSettings;
  onToggleBookmark: (recordId: string) => void;
  onStartNewMatch: (gameType: GameType) => void;
  showToast: (msg: string) => void;
}

function severityIcon(severity: DiagnosisReason['severity']): { icon: string; cls: string } {
  switch (severity) {
    case 'critical':
      return { icon: 'error', cls: 'text-[#E11D48]' };
    case 'warning':
      return { icon: 'warning', cls: 'text-[#F97316]' };
    case 'positive':
      return { icon: 'verified', cls: 'text-[#1E6F43]' };
    default:
      return { icon: 'insights', cls: 'text-gold-deep' };
  }
}

export function GameReviewScreen({
  record,
  profile,
  settings,
  onToggleBookmark,
  onStartNewMatch,
  showToast,
}: GameReviewScreenProps) {
  const { t } = useTranslation();

  const renderMsg = useCallback(
    (msg: LocalizedMessage) => (msg.params ? t(msg.key, msg.params) : t(msg.key)),
    [t]
  );

  const analysis = useMemo(() => analyzeMatchRecord(record), [record]);
  const maxStep = Math.max(0, analysis.frames.length - 1);

  const [stage, setStage] = useState<ReviewStage>('initializing');
  const [initProgress, setInitProgress] = useState(12);
  const [step, setStep] = useState<number>(0);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(1);
  const [flipped, setFlipped] = useState(false);
  const [showBestMoveArrow, setShowBestMoveArrow] = useState(false);
  const [showReasonsPanel, setShowReasonsPanel] = useState(false);

  const moveStripRef = useRef<HTMLDivElement | null>(null);
  const activeChipRef = useRef<HTMLButtonElement | null>(null);

  // Stage 1: Smooth initializing circular progress ring (Screenshot 3 Spec)
  useEffect(() => {
    setStage('initializing');
    setInitProgress(14);
    setStep(0);
    setAutoPlaying(false);
    setShowBestMoveArrow(false);
    setShowReasonsPanel(false);

    let pct = 14;
    const timer = window.setInterval(() => {
      pct = Math.min(100, pct + 18);
      setInitProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        window.setTimeout(() => {
          setStage('summary');
        }, 140);
      }
    }, 95);

    return () => window.clearInterval(timer);
  }, [record.id]);

  // Auto-scroll active move chip into center of horizontal strip
  useEffect(() => {
    if (stage === 'detail' && activeChipRef.current && moveStripRef.current) {
      activeChipRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [step, stage]);

  // Reset best-move toggle whenever user changes ply
  useEffect(() => {
    setShowBestMoveArrow(false);
  }, [step]);

  // Auto-play timer in Stage 3
  useEffect(() => {
    if (stage !== 'detail' || !autoPlaying) return;
    if (step >= maxStep) {
      setAutoPlaying(false);
      return;
    }
    const intervalMs = speedMultiplier === 2 ? 520 : 1020;
    const timer = window.setTimeout(() => {
      setStep((s) => Math.min(maxStep, s + 1));
      soundEngine.play('move', {
        enabled: settings.soundEnabled,
        style: settings.soundStyle,
        volume: settings.volume,
        boardTheme: settings.boardTheme,
      });
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [stage, autoPlaying, step, maxStep, speedMultiplier, settings.soundEnabled, settings.soundStyle, settings.volume, settings.boardTheme]);

  const jumpToStep = useCallback(
    (next: number, openDetail = true) => {
      const clamped = Math.max(0, Math.min(maxStep, next));
      setAutoPlaying(false);
      setStep(clamped);
      if (openDetail) setStage('detail');
      if (clamped > 0) {
        const target = analysis.frames[clamped];
        soundEngine.play(target?.trail?.isCapture ? 'capture' : 'move', {
          enabled: settings.soundEnabled,
          style: settings.soundStyle,
          volume: settings.volume,
          boardTheme: settings.boardTheme,
        });
      }
    },
    [maxStep, analysis.frames, settings.soundEnabled, settings.soundStyle, settings.volume, settings.boardTheme]
  );

  // Keyboard shortcuts (← / → / Home / End / Space) in Stage 3
  useEffect(() => {
    if (stage !== 'detail') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        jumpToStep(step - 1, false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        jumpToStep(step + 1, false);
      } else if (e.key === 'Home') {
        e.preventDefault();
        jumpToStep(0, false);
      } else if (e.key === 'End') {
        e.preventDefault();
        jumpToStep(maxStep, false);
      } else if (e.key === ' ') {
        e.preventDefault();
        if (!autoPlaying && step >= maxStep) setStep(0);
        setAutoPlaying((a) => !a);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, step, maxStep, autoPlaying, jumpToStep]);

  const activeFrame = analysis.frames[Math.min(step, maxStep)] ?? analysis.frames[0];
  const gameName = t(`games.${record.gameType}.name`, {
    defaultValue: GAME_META[record.gameType].name,
  });

  // Group moves into pairs (1. MoveA MoveB, 2. MoveA MoveB) for the horizontal strip
  const movePairs = useMemo(() => {
    const pairs: { turn: number; first: typeof analysis.frames[number]; second?: typeof analysis.frames[number] }[] = [];
    for (let i = 1; i < analysis.frames.length; i += 2) {
      pairs.push({
        turn: Math.ceil(i / 2),
        first: analysis.frames[i],
        second: analysis.frames[i + 1],
      });
    }
    return pairs;
  }, [analysis.frames]);

  const handleJumpNextMistake = () => {
    const mistakes = analysis.reviewableMistakePlies;
    if (mistakes.length === 0) {
      if (analysis.primaryTurningPly) jumpToStep(analysis.primaryTurningPly);
      return;
    }
    const nextAfter = mistakes.find((p) => p > step);
    jumpToStep(nextAfter ?? mistakes[0]);
  };

  const handleShare = async () => {
    const shareText = `${gameName} · ${record.matchTitle} (${record.date}) · ${t('review.accuracyMetric', { pct: analysis.playerAccuracyPct })}`;
    try {
      await navigator.clipboard.writeText(shareText);
      showToast(t('review.shareCopied'));
    } catch {
      showToast(t('review.shareFallback'));
    }
  };

  const handleDownload = () => {
    const opponentRank = getLocalizedRankTitle(t, record.opponentRank);
    const content = [
      `${t('review.exportTitle')}: ${record.matchTitle}`,
      `${t('review.exportInfo')}: ${record.playerSideLabel} · ${record.date}`,
      `${t('review.exportOpponent')}: ${record.opponentName} (${opponentRank})`,
      `${t('review.exportTotal')}: ${t('review.movesUnit', { count: record.totalMoves })}`,
      `${t('review.diagnosisTitle')}: ${renderMsg(analysis.headline)}`,
      '',
      t('review.exportHeader'),
      ...analysis.frames.slice(1).map((fr) => {
        const q = fr.quality ? QUALITY_TIER_META[fr.quality].symbol : '';
        const note = renderMsg(fr.commentary);
        return `${fr.ply}. ${fr.move?.notation ?? ''}${q ? ` ${q}` : ''} — ${note}`;
      }),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${record.matchTitle}_${record.date}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t('review.downloaded'));
  };

  // =========================================================================
  // STAGE 1: INITIALIZING ANALYSIS (Screenshot 3 Spec)
  // =========================================================================
  if (stage === 'initializing') {
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - initProgress / 100);

    return (
      <div className="relative min-h-[76dvh] rounded-3xl imperial-card overflow-hidden flex flex-col items-center justify-center px-6 py-16">
        <MistyMountainBackdrop className="absolute bottom-0 inset-x-0 h-56 opacity-90" />
        <div className="relative z-10 flex flex-col items-center gap-5">
          <div className="relative w-32 h-32 flex items-center justify-center">
            <svg viewBox="0 0 124 124" className="w-full h-full -rotate-90">
              <circle
                cx="62"
                cy="62"
                r={radius}
                fill="none"
                stroke="#E5D6BE"
                strokeWidth="9"
              />
              <circle
                cx="62"
                cy="62"
                r={radius}
                fill="none"
                stroke="#B88632"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-100 ease-out"
              />
            </svg>
            <span className="absolute font-headline text-[24px] font-bold text-ink tabular-nums">
              {initProgress}%
            </span>
          </div>
          <p className="font-body text-[17px] text-ink-2 tracking-wide">
            {t('review.initializingAnalysis')}
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STAGE 2: MATCH REVIEW SUMMARY SCORECARD
  // =========================================================================
  if (stage === 'summary') {
    const mistakeCount = analysis.reviewableMistakePlies.length;

    return (
      <div className="relative rounded-3xl imperial-card overflow-hidden shadow-sm max-w-2xl mx-auto w-full flex flex-col">
        {/* Full-Width Dual-Tone Evaluation Graph */}
        <WinProbabilityChart
          frames={analysis.frames}
          activePly={0}
          onSelectPly={(ply) => jumpToStep(ply, true)}
        />

        {/* Player vs Opponent Performance Cards + 7-Tier Breakdown */}
        <div className="px-4 sm:px-6 pt-5 pb-6 flex flex-col gap-5">
          {/* Player & Performance Score Comparison Row */}
          <div className="grid grid-cols-[64px_1fr_1fr] sm:grid-cols-[84px_1fr_1fr] items-center gap-2.5 sm:gap-4">
            <div className="flex flex-col justify-around h-full py-3 font-body text-[14px] text-ink-2">
              <span>{t('review.playerColLabel')}</span>
              <span>{t('review.performanceColLabel')}</span>
            </div>

            {/* Player Performance Card */}
            <div className="rounded-2xl bg-surface-2/85 border border-line/70 px-3 py-3.5 flex flex-col items-center gap-2 text-center">
              <span className="font-label text-[13px] font-semibold text-ink truncate max-w-full">
                {profile.name}
              </span>
              <div className="relative">
                <ResilientImage
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-[#D7A74E] shadow-xs"
                />
                {record.result === 'win' && (
                  <span
                    className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] text-white flex items-center justify-center shadow-sm border border-white"
                    aria-label={t('common.win')}
                  >
                    <span className="material-symbols-outlined material-symbols-filled text-[14px]">
                      crown
                    </span>
                  </span>
                )}
              </div>
              <span className="font-headline text-[24px] font-bold text-ink tabular-nums leading-none mt-0.5">
                {analysis.playerAccuracyPct}
              </span>
            </div>

            {/* Opponent Performance Card */}
            <div className="rounded-2xl bg-surface-2/85 border border-line/70 px-3 py-3.5 flex flex-col items-center gap-2 text-center">
              <span className="font-label text-[13px] font-semibold text-ink truncate max-w-full">
                {record.opponentName}
              </span>
              <div className="relative">
                <ResilientImage
                  src={record.opponentAvatar}
                  alt={record.opponentName}
                  className="w-12 h-12 rounded-full object-cover border-2 border-[#D7A74E] shadow-xs"
                />
                {record.result === 'loss' && (
                  <span
                    className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] text-white flex items-center justify-center shadow-sm border border-white"
                    aria-label={t('common.win')}
                  >
                    <span className="material-symbols-outlined material-symbols-filled text-[14px]">
                      crown
                    </span>
                  </span>
                )}
              </div>
              <span className="font-headline text-[24px] font-bold text-ink tabular-nums leading-none mt-0.5">
                {analysis.opponentAccuracyPct}
              </span>
            </div>
          </div>

          {/* 7-Tier Move Quality Breakdown Table */}
          <div className="flex flex-col divide-y divide-line/65">
            {QUALITY_TIER_ORDER.map((tier) => {
              const meta = QUALITY_TIER_META[tier];
              const myCount = analysis.qualityCounts[tier];
              const oppCount = analysis.opponentQualityCounts[tier];
              return (
                <div
                  key={tier}
                  className="grid grid-cols-[64px_1fr_44px_1fr] sm:grid-cols-[84px_1fr_56px_1fr] items-center py-2.5"
                >
                  <span className="font-body text-[14px] sm:text-[15px] text-ink">
                    {t(meta.labelKey)}
                  </span>
                  <span
                    className="font-headline text-[18px] font-bold tabular-nums text-center"
                    style={{ color: meta.color }}
                  >
                    {myCount}
                  </span>
                  <div className="flex items-center justify-center">
                    <QualityBadgeIcon quality={tier} size="md" />
                  </div>
                  <span
                    className="font-headline text-[18px] font-bold tabular-nums text-center"
                    style={{ color: meta.color }}
                  >
                    {oppCount}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Root-Cause Diagnosis Card ("為什麼輸 / 關鍵轉折") */}
          <div className="rounded-2xl bg-surface border border-line p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-title text-[15px] font-bold text-gold-deep">
                {record.result === 'loss'
                  ? t('review.lossDiagnosisTitle')
                  : t('review.diagnosisTitle')}
              </span>
              {analysis.reasons.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowReasonsPanel((v) => !v)}
                  className="font-label text-[12px] text-ink-2 hover:text-primary inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <span>
                    {showReasonsPanel ? t('review.collapseReasons') : t('review.expandReasons')}
                  </span>
                  <span className="material-symbols-outlined text-[16px]">
                    {showReasonsPanel ? 'expand_less' : 'expand_more'}
                  </span>
                </button>
              )}
            </div>

            <p className="font-body text-[14px] text-ink leading-relaxed font-medium">
              {renderMsg(analysis.headline)}
            </p>

            {(showReasonsPanel || record.result === 'loss') && analysis.reasons.length > 0 && (
              <ul className="flex flex-col gap-2 pt-1">
                {analysis.reasons.map((reason, idx) => {
                  const sev = severityIcon(reason.severity);
                  return (
                    <li
                      key={idx}
                      className="rounded-xl bg-background/85 border border-line/85 px-3 py-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          className={`material-symbols-outlined text-[17px] shrink-0 mt-0.5 ${sev.cls}`}
                          aria-hidden="true"
                        >
                          {sev.icon}
                        </span>
                        <span className="font-body text-[13px] text-ink leading-snug">
                          {renderMsg(reason.message)}
                        </span>
                      </div>
                      {reason.jumpToPly !== undefined && reason.jumpToPly > 0 && (
                        <button
                          type="button"
                          onClick={() => jumpToStep(reason.jumpToPly!, true)}
                          className="shrink-0 min-h-[32px] px-2.5 py-1 rounded-lg bg-surface border border-line text-gold-deep hover:bg-primary-soft font-label text-[12px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          {t('review.inspectPlyBtn', { ply: reason.jumpToPly })}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <p className="font-body text-[12.5px] text-ink-2 leading-relaxed border-t border-line/70 pt-2.5">
              <strong className="text-gold-deep">{t('review.nextGameTipTitle')}：</strong>
              {renderMsg(analysis.improvementTip)}
            </p>
          </div>

          {/* Primary Imperial Gold CTA Button ("詳細複盤 (N)") */}
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setStep(maxStep > 0 ? 1 : 0);
                setStage('detail');
              }}
              className="w-full min-h-[52px] rounded-2xl btn-imperial-gold font-title text-[16px] font-bold tracking-wide shadow-md transition-all cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <span>{t('review.detailedReviewBtn')}</span>
              {mistakeCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#3D260A] text-[#FFF6DE] font-bold text-[12px] tabular-nums">
                  {mistakeCount}
                </span>
              )}
            </button>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onStartNewMatch(record.gameType)}
                className="min-h-[40px] px-4 py-1.5 rounded-xl border border-[#B98635] text-gold-deep hover:bg-primary-soft font-label text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">replay</span>
                <span>{t('review.rematchSame')}</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-surface-2 text-ink hover:bg-primary-soft font-label text-[13px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">share</span>
                <span>{t('review.shareAria')}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-surface-2 text-ink hover:bg-primary-soft font-label text-[13px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">download</span>
                <span>{t('review.downloadAria')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STAGE 3: DETAILED COACH BOARD REVIEW
  // =========================================================================
  const activeQualityMeta = activeFrame.quality ? QUALITY_TIER_META[activeFrame.quality] : null;

  return (
    <div className="relative rounded-3xl imperial-card overflow-hidden shadow-sm max-w-3xl mx-auto w-full flex flex-col">
      <MistyMountainBackdrop className="absolute top-12 inset-x-0 h-44 opacity-55" />

      {/* Top Utility Row: Back to Scorecard, Game Title, Flip / Share / Bookmark */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-3.5 sm:px-5 py-2.5 border-b border-line/85 bg-surface/85">
        <button
          type="button"
          onClick={() => {
            setAutoPlaying(false);
            setStage('summary');
          }}
          className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-surface border border-line text-gold-deep hover:bg-primary-soft font-label text-[13px] font-bold cursor-pointer"
        >
          <span className="material-symbols-outlined text-[17px]">analytics</span>
          <span>{t('review.summaryTabBtn')}</span>
        </button>

        <span className="font-label text-[13px] text-ink-2 tabular-nums truncate">
          {gameName} · {t('review.stepCounter', { step, max: maxStep })}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            aria-label={t('review.flipBoard')}
            className="w-9 h-9 rounded-xl bg-surface border border-line text-ink hover:text-gold-deep flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">swap_vert</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onToggleBookmark(record.id);
              showToast(
                record.bookmarked ? t('review.bookmarkRemoved') : t('review.bookmarkAdded')
              );
            }}
            aria-label={
              record.bookmarked ? t('review.bookmarkAriaRemove') : t('review.bookmarkAriaAdd')
            }
            className="w-9 h-9 rounded-xl bg-surface border border-line text-gold hover:bg-primary-soft flex items-center justify-center cursor-pointer"
          >
            <span
              className={`material-symbols-outlined text-[18px] ${
                record.bookmarked ? 'material-symbols-filled' : ''
              }`}
            >
              star
            </span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label={t('review.shareAria')}
            className="w-9 h-9 rounded-xl bg-surface border border-line text-ink hover:text-gold-deep flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">share</span>
          </button>
        </div>
      </div>

      {/* Coach Portrait + Speech Bubble */}
      <div className="relative z-10 px-3.5 sm:px-5 pt-3 pb-2 flex items-start gap-2.5 sm:gap-3">
        <CoachPortraitAvatar />
        <div className="relative flex-1 min-w-0 rounded-2xl bg-surface border border-line px-3.5 py-2.5 shadow-2xs">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              {activeFrame.quality && (
                <QualityBadgeIcon quality={activeFrame.quality} size="sm" />
              )}
              <span className="font-title text-[14px] font-bold text-ink truncate">
                {activeFrame.move
                  ? `${activeFrame.ply}. ${activeFrame.move.notation}`
                  : t('review.initialBoard')}
              </span>
              {activeQualityMeta && (
                <span
                  className="font-label text-[12px] font-bold"
                  style={{ color: activeQualityMeta.color }}
                >
                  {t(activeQualityMeta.labelKey)}
                </span>
              )}
            </div>
            <span className="font-label text-[11.5px] text-ink-2 tabular-nums shrink-0">
              {activeFrame.scoreSummaryKey.params
                ? t(activeFrame.scoreSummaryKey.key, activeFrame.scoreSummaryKey.params)
                : t(activeFrame.scoreSummaryKey.key)}
            </span>
          </div>

          <p className="font-body text-[13.5px] sm:text-[14px] text-ink leading-relaxed">
            {renderMsg(activeFrame.commentary)}
          </p>

          {/* Best-Move Coach Hint Pill when stopped on an inaccuracy / mistake / blunder */}
          {activeFrame.bestMove && (
            <div className="mt-2 pt-2 border-t border-line/70 flex items-center justify-between gap-2 flex-wrap">
              <span className="font-label text-[12.5px] text-success font-semibold inline-flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">lightbulb</span>
                <span>
                  {t('review.bestMoveSuggestion', { notation: activeFrame.bestMove.notation })}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setShowBestMoveArrow((v) => !v)}
                className={`min-h-[30px] px-2.5 py-0.5 rounded-lg font-label text-[12px] font-bold transition-colors cursor-pointer ${
                  showBestMoveArrow
                    ? 'bg-success text-white'
                    : 'bg-success/10 text-success border border-success/35 hover:bg-success/15'
                }`}
              >
                {showBestMoveArrow ? t('review.hideBestMoveBtn') : t('review.showBestMoveBtn')}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Interactive SVG Board + Left Vertical Evaluation Bar */}
      <div className="relative z-10 px-2.5 sm:px-5 py-2 flex justify-center">
        <div className="w-full max-w-[490px]">
          <ReviewBoardCanvas
            gameType={record.gameType}
            boardTheme={settings.boardTheme}
            frame={activeFrame}
            flipped={flipped}
            showBestMoveArrow={showBestMoveArrow}
            playerName={profile.name}
            opponentName={record.opponentName}
          />
        </div>
      </div>

      {/* Horizontal Scrollable Move Strip */}
      <div className="relative z-10 bg-surface-2/90 border-y border-line px-1.5 py-2 flex items-center gap-1">
        <button
          type="button"
          disabled={step <= 0}
          onClick={() => jumpToStep(step - 1, false)}
          aria-label={t('review.prevMove')}
          className="w-9 h-9 rounded-lg text-ink-2 hover:bg-black/5 disabled:opacity-35 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[22px]">chevron_left</span>
        </button>

        <div
          ref={moveStripRef}
          className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto no-scrollbar px-1"
        >
          {movePairs.length === 0 ? (
            <span className="font-body text-[13px] text-ink-2 px-2">
              {t('review.noMoves')}
            </span>
          ) : (
            movePairs.map((pair) => (
              <div key={pair.turn} className="inline-flex items-center gap-1 shrink-0">
                <span className="font-mono text-[12px] text-ink-2/80 tabular-nums select-none">
                  {pair.turn}.
                </span>
                <button
                  ref={step === pair.first.ply ? activeChipRef : undefined}
                  type="button"
                  onClick={() => jumpToStep(pair.first.ply, false)}
                  className={`px-2 py-1 rounded-md font-label text-[13px] tabular-nums transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                    step === pair.first.ply
                      ? 'bg-[#D9C4A1] text-ink font-bold shadow-2xs'
                      : 'text-ink-2 hover:bg-black/5'
                  }`}
                >
                  <span>{pair.first.move?.notation}</span>
                  {(pair.first.quality === 'blunder' || pair.first.quality === 'mistake') && (
                    <span
                      className="w-2 h-2 rounded-full inline-block"
                      style={{ backgroundColor: QUALITY_TIER_META[pair.first.quality].color }}
                    />
                  )}
                </button>
                {pair.second && (
                  <button
                    ref={step === pair.second.ply ? activeChipRef : undefined}
                    type="button"
                    onClick={() => jumpToStep(pair.second!.ply, false)}
                    className={`px-2 py-1 rounded-md font-label text-[13px] tabular-nums transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                      step === pair.second.ply
                        ? 'bg-[#D9C4A1] text-ink font-bold shadow-2xs'
                        : 'text-ink-2 hover:bg-black/5'
                    }`}
                  >
                    <span>{pair.second.move?.notation}</span>
                    {(pair.second.quality === 'blunder' || pair.second.quality === 'mistake') && (
                      <span
                        className="w-2 h-2 rounded-full inline-block"
                        style={{ backgroundColor: QUALITY_TIER_META[pair.second.quality].color }}
                      />
                    )}
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <button
          type="button"
          disabled={step >= maxStep}
          onClick={() => jumpToStep(step + 1, false)}
          aria-label={t('review.nextMove')}
          className="w-9 h-9 rounded-lg text-ink-2 hover:bg-black/5 disabled:opacity-35 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[22px]">chevron_right</span>
        </button>
      </div>

      {/* Bottom Primary Imperial Gold Action Bar ("▶ 前進") + Compact Coach Controls */}
      <div className="relative z-10 px-4 sm:px-5 pt-3 pb-4 bg-background/60 flex flex-col gap-2.5">
        <button
          type="button"
          disabled={maxStep === 0}
          onClick={() => {
            if (step >= maxStep) {
              jumpToStep(0, false);
            } else {
              jumpToStep(step + 1, false);
            }
          }}
          className="w-full min-h-[50px] rounded-2xl btn-imperial-gold disabled:opacity-45 font-title text-[16px] font-bold tracking-wide shadow-md transition-all cursor-pointer inline-flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined material-symbols-filled text-[20px]">
            {step >= maxStep ? 'replay' : 'play_arrow'}
          </span>
          <span>
            {step >= maxStep ? t('review.restartReviewBtn') : t('review.forwardBtn')}
          </span>
        </button>

        {/* Secondary Compact Control Bar */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={step <= 0}
              onClick={() => jumpToStep(0, false)}
              aria-label={t('review.firstMove')}
              className="min-h-[36px] px-2.5 rounded-xl bg-surface border border-line text-ink disabled:opacity-40 flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">first_page</span>
            </button>
            <button
              type="button"
              disabled={maxStep === 0}
              onClick={() => {
                if (!autoPlaying && step >= maxStep) setStep(0);
                setAutoPlaying((a) => !a);
              }}
              className={`min-h-[36px] px-3 rounded-xl border font-label text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                autoPlaying
                  ? 'btn-imperial-walnut border-transparent'
                  : 'bg-surface text-ink border-line hover:bg-primary-soft'
              }`}
            >
              <span className="material-symbols-outlined text-[17px]">
                {autoPlaying ? 'pause' : 'autoplay'}
              </span>
              <span>{autoPlaying ? t('review.pausePlay') : t('review.autoPlay')}</span>
            </button>
            <button
              type="button"
              onClick={() => setSpeedMultiplier((s) => (s === 1 ? 2 : 1))}
              className="min-h-[36px] px-2.5 rounded-xl bg-surface border border-line text-ink font-label text-[12px] font-bold tabular-nums cursor-pointer"
            >
              {t('review.speedLabel', { speed: speedMultiplier })}
            </button>
          </div>

          {analysis.reviewableMistakePlies.length > 0 && (
            <button
              type="button"
              onClick={handleJumpNextMistake}
              className="min-h-[36px] px-3 rounded-xl bg-primary-soft border border-line text-gold-deep hover:brightness-95 font-label text-[12.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">flag</span>
              <span>{t('review.nextMistakeBtn')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
