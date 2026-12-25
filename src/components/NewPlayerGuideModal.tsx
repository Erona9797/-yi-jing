import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatedModal } from './AnimatedOverlay';
import { useBackHandler } from '../utils/mobileBackNav';
import {
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  Scale,
  ShieldCheck,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { GAME_META, GAME_ORDER } from '../data/initialData';
import {
  formatLocalizedRank,
  getLocalizedRankCrest,
  getLocalizedRankGroupName,
} from '../i18n/gameTerms';
import {
  CULTIVATION_CEILING_ELO,
  CULTIVATION_REWARD_ELO,
  CULTIVATION_UNLOCK_ELO,
  MATCHMAKING_BASE_ELO_RANGE,
  MATCHMAKING_WIDENED_ELO_RANGE,
  RANK_MAJOR_GROUPS,
  STARTING_ELO,
} from '../utils/eloRanking';
import { ResilientImage } from './ResilientImage';

export const ONBOARDING_STORAGE_PREFIX = 'yijing_onboarding_seen_v1_';
export const ONBOARDING_DEVICE_SEEN_KEY = 'yijing_device_onboarding_seen_v1';

// Snapshot at initial page load (before auth/store effects write new keys)
// so returning users who already installed or used this app never auto-see onboarding.
const HAD_PRIOR_APP_USAGE_AT_BOOT: boolean = (() => {
  if (typeof window === 'undefined') return true;
  try {
    if (window.localStorage.getItem(ONBOARDING_DEVICE_SEEN_KEY) === '1') return true;
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      if (
        key.startsWith(ONBOARDING_STORAGE_PREFIX) ||
        key.startsWith('yijing_user_state_v3_') ||
        key.startsWith('qiyuan_app_state_v2') ||
        key.startsWith('yijing_recent_opponents_v1') ||
        key.startsWith('yijing_active_match_v1_')
      ) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
})();

export function getOnboardingStorageKey(uid: string): string {
  return `${ONBOARDING_STORAGE_PREFIX}${uid}`;
}

export function hasSeenOnboardingGuide(uid: string): boolean {
  if (typeof window === 'undefined') return true;
  if (HAD_PRIOR_APP_USAGE_AT_BOOT) return true;
  try {
    if (window.localStorage.getItem(ONBOARDING_DEVICE_SEEN_KEY) === '1') return true;
    return window.localStorage.getItem(getOnboardingStorageKey(uid)) === '1';
  } catch {
    return false;
  }
}

export function markOnboardingGuideSeen(uid: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ONBOARDING_DEVICE_SEEN_KEY, '1');
    window.localStorage.setItem(getOnboardingStorageKey(uid), '1');
  } catch {
    // Ignore storage access errors
  }
}

interface NewPlayerGuideModalProps {
  open: boolean;
  playerName?: string;
  onComplete: () => void;
  onSkip: () => void;
}

const TOTAL_STEPS = 5;

const FORMATION_KEYS = [
  'sudoku',
  'lightsOut',
  'nonogram',
  'hashi',
  'futoshiki',
  'klotski',
] as const;

export function NewPlayerGuideModal({
  open,
  playerName,
  onComplete,
  onSkip,
}: NewPlayerGuideModalProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (open) {
      setStep(0);
    }
  }, [open]);

  useBackHandler(open, () => {
    if (step > 0) {
      setStep((prev) => prev - 1);
    } else {
      onSkip();
    }
  });

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onSkip();
      } else if (e.key === 'ArrowRight') {
        setStep((prev) => (prev < TOTAL_STEPS - 1 ? prev + 1 : prev));
      } else if (e.key === 'ArrowLeft') {
        setStep((prev) => (prev > 0 ? prev - 1 : prev));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onSkip]);

  const isFirst = step === 0;
  const isLast = step === TOTAL_STEPS - 1;
  const startingRankLabel = formatLocalizedRank(t, 'buwang', 1);

  const stepHeaders = [
    {
      icon: Compass,
      eyebrow: t('onboarding.step1.eyebrow', { defaultValue: '歡迎初入弈境' }),
      title: t('onboarding.step1.title', { defaultValue: '八大經典棋種，各具乾坤' }),
      subtitle: playerName
        ? t('onboarding.step1.subtitleNamed', {
            name: playerName,
            defaultValue: '{{name}}，歡迎來到弈境！這裡匯聚八款東西方經典棋類，任您隨時開局。',
          })
        : t('onboarding.step1.subtitle', {
            defaultValue: '歡迎來到弈境！這裡匯聚八款東西方經典棋類，任您隨時開局。',
          }),
    },
    {
      icon: Award,
      eyebrow: t('onboarding.step2.eyebrow', { defaultValue: '段位與天梯' }),
      title: t('onboarding.step2.title', { defaultValue: '八大段位，各棋種獨立晉升' }),
      subtitle: t('onboarding.step2.subtitle', {
        elo: STARTING_ELO,
        rank: startingRankLabel,
        defaultValue:
          '每種棋類各自獨立計算積分與段位，初始皆為 {{elo}} 分（{{rank}}）；每個大段位再分一段、二段、三段，每 100 分晉升一小段。',
      }),
    },
    {
      icon: Scale,
      eyebrow: t('onboarding.step3.eyebrow', { defaultValue: '積分與匹配' }),
      title: t('onboarding.step3.title', { defaultValue: '實力加減分與動態匹配' }),
      subtitle: t('onboarding.step3.subtitle', {
        defaultValue: '對局採標準 ELO 評分制，勝負加減分皆依雙方實力差距公正結算。',
      }),
    },
    {
      icon: Flame,
      eyebrow: t('onboarding.step4.eyebrow', { defaultValue: '逆境重整機制' }),
      title: t('onboarding.step4.title', { defaultValue: '潛修閣：沉心演陣，重返天梯' }),
      subtitle: t('onboarding.step4.subtitle', {
        unlock: CULTIVATION_UNLOCK_ELO,
        ceiling: CULTIVATION_CEILING_ELO,
        defaultValue:
          '當單一棋種積分低於 {{unlock}} 分時，該棋種的「潛修閣」將自動敞開，陪您穩步回升至 {{ceiling}} 分。',
      }),
    },
    {
      icon: BookOpen,
      eyebrow: t('onboarding.step5.eyebrow', { defaultValue: '精進與榮譽' }),
      title: t('onboarding.step5.title', { defaultValue: '學堂、棋譜複盤與專屬勳章' }),
      subtitle: t('onboarding.step5.subtitle', {
        defaultValue: '除了實戰排位，您也能在學堂練功、回顧每盤棋譜，累積各棋種專屬勳章。',
      }),
    },
  ];

  const activeHeader = stepHeaders[step];
  const HeaderIcon = activeHeader.icon;

  return (
    <AnimatedModal
      open={open}
      role="dialog"
      ariaLabelledBy="onboarding-guide-title"
      backdropClassName="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#120A04]/70 backdrop-blur-xs"
      cardClassName="relative w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl sm:rounded-3xl bg-[#FBF4E6] border border-[#D4A758]/70 shadow-[0_24px_60px_rgba(15,8,2,0.5)] overflow-hidden text-[#231507]"
    >
        {/* Subtle top antique-gold hairline */}
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-gradient-to-r from-[#8A5D19] via-[#E5BE6D] to-[#8A5D19] shrink-0"
        />

        {/* Sticky Header */}
        <div className="px-5 sm:px-6 pt-4 pb-3.5 border-b border-[#D8BE8D]/55 bg-gradient-to-b from-[#FDF8EE] to-[#F7ECDA]/70 shrink-0">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2 text-[12px] font-label font-semibold tracking-[0.14em] text-[#8A6124] tabular-nums">
              <span>{t('onboarding.badgeLabel', { defaultValue: '新手引導' })}</span>
              <span aria-hidden="true" className="text-[#C7A160]">
                ·
              </span>
              <span>
                {step + 1} / {TOTAL_STEPS}
              </span>
            </div>

            {/* Segmented Step Progress */}
            <div
              className="flex items-center gap-1.5 flex-1 max-w-[200px] sm:max-w-[240px]"
              role="tablist"
              aria-label={t('onboarding.progressLabel', { defaultValue: '引導步驟' })}
            >
              {Array.from({ length: TOTAL_STEPS }).map((_, idx) => {
                const isCurrent = idx === step;
                const isDone = idx < step;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={t('onboarding.stepNumber', {
                      num: idx + 1,
                      defaultValue: '第 {{num}} 頁',
                    })}
                    onClick={() => setStep(idx)}
                    className={`h-2 flex-1 rounded-full transition-all duration-200 cursor-pointer ${
                      isCurrent
                        ? 'bg-[#8A5D19]'
                        : isDone
                        ? 'bg-[#CFA152]/80 hover:bg-[#B88635]'
                        : 'bg-[#DFCBA6]/75 hover:bg-[#CFA152]/50'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={onSkip}
              aria-label={t('onboarding.closeAria', { defaultValue: '關閉新手引導' })}
              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#6B502F] hover:bg-[#EAD9BA]/70 hover:text-[#231507] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#2B1D10] via-[#1C1209] to-[#110A05] border border-[#D4A34C]/75 text-[#F6CE72] inline-flex items-center justify-center shrink-0 shadow-xs mt-0.5">
              <HeaderIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-label text-[11px] font-semibold tracking-[0.14em] text-[#8A6124]">
                {activeHeader.eyebrow}
              </p>
              <h2
                id="onboarding-guide-title"
                className="font-serif text-[20px] sm:text-[22px] font-bold text-[#231507] leading-snug mt-0.5"
              >
                {activeHeader.title}
              </h2>
              <p className="font-body text-[13px] sm:text-[14px] text-[#5B4429] leading-relaxed mt-1">
                {activeHeader.subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 sm:py-5">
          {step === 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
              {GAME_ORDER.map((gameId) => {
                const meta = GAME_META[gameId];
                return (
                  <div
                    key={gameId}
                    className="rounded-xl bg-[#FDF9F1] border border-[#DFC99E]/80 overflow-hidden flex flex-col shadow-[0_2px_8px_rgba(45,27,9,0.05)]"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#E9DAC0]">
                      <ResilientImage
                        src={meta.imageUrl}
                        alt={t(`games.${gameId}.name`, { defaultValue: meta.name })}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="px-2.5 py-2 flex flex-col gap-0.5">
                      <span className="font-serif text-[14px] font-bold text-[#231507] truncate">
                        {t(`games.${gameId}.name`, { defaultValue: meta.name })}
                      </span>
                      <span className="font-body text-[11px] text-[#6B502F] line-clamp-1">
                        {t(`games.${gameId}.subtitle`, { defaultValue: meta.subtitle })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {RANK_MAJOR_GROUPS.map((group) => {
                  const isStartTier = group.id === 'buwang';
                  const rangeLabel =
                    group.maxElo === null
                      ? `${group.minElo}+`
                      : `${group.minElo}–${group.maxElo}`;
                  return (
                    <div
                      key={group.id}
                      className={`rounded-xl px-3 py-2.5 border flex flex-col gap-1.5 ${
                        isStartTier
                          ? 'bg-gradient-to-b from-[#FFF6E0] to-[#F7E5BF] border-[#C9963B] shadow-xs'
                          : 'bg-[#FDF9F1] border-[#DFC99E]/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#2B1D10] to-[#140C05] border border-[#D4A34C]/65 text-[#F6CE72] font-serif text-[13px] font-bold inline-flex items-center justify-center shrink-0">
                          {getLocalizedRankCrest(t, group.id, group.crest)}
                        </span>
                        {isStartTier && (
                          <span className="font-label text-[10px] font-bold tracking-wider text-[#8A5A12]">
                            {t('onboarding.step2.startTag', { defaultValue: '初始起點' })}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-serif text-[15px] font-bold text-[#231507]">
                          {getLocalizedRankGroupName(t, group.id, group.name)}
                        </span>
                        <span className="font-label text-[12px] text-[#6B502F] tabular-nums">
                          {rangeLabel}{' '}
                          {t('onboarding.pointsUnit', { defaultValue: '分' })}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl bg-[#F4E7CF]/75 border border-[#D8BE8D]/75 px-4 py-3 flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-[#9A6819] shrink-0 mt-0.5" />
                <p className="font-body text-[13px] text-[#4E381E] leading-relaxed">
                  {t('onboarding.step2.subLevelNote', {
                    elo: STARTING_ELO,
                    rank: startingRankLabel,
                    defaultValue:
                      '各大段位均含「一段 → 二段 → 三段」（每 100 分晉升一階）。八種棋類分開計分，例如您的象棋達到破陣，圍棋仍可從 {{elo}} 分（{{rank}}）輕鬆起步。',
                  })}
                </p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              {/* Card 1: Elo Scoring */}
              <div className="rounded-xl bg-[#FDF9F1] border border-[#DFC99E]/85 p-3.5 sm:p-4 flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#F2E2C2] border border-[#D4AF6A]/65 text-[#7A5114] inline-flex items-center justify-center shrink-0 mt-0.5">
                  <Scale className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <h3 className="font-serif text-[15px] font-bold text-[#231507]">
                    {t('onboarding.step3.eloTitle', { defaultValue: 'ELO 實力加減分' })}
                  </h3>
                  <p className="font-body text-[13px] text-[#5B4429] leading-relaxed">
                    {t('onboarding.step3.eloDesc', {
                      defaultValue:
                        '擊敗高分對手可獲較多加分，敗給低分對手扣分較多；和局依雙方分差微調，最低為 0 分（不會出現負分）。',
                    })}
                  </p>
                  {/* Mini visual bar legend matching post-match bar */}
                  <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-label text-[#6B502F]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-2 rounded-xs bg-[#C89336] inline-block" />
                      {t('onboarding.step3.barBase', { defaultValue: '原本積分' })}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-2 rounded-xs bg-[#2E8B57] inline-block" />
                      {t('onboarding.step3.barGain', { defaultValue: '勝局加分' })}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-2 rounded-xs bg-[#C83E37] inline-block" />
                      {t('onboarding.step3.barLoss', { defaultValue: '敗局扣分' })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2: Matchmaking Band */}
              <div className="rounded-xl bg-[#FDF9F1] border border-[#DFC99E]/85 p-3.5 sm:p-4 flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#F2E2C2] border border-[#D4AF6A]/65 text-[#7A5114] inline-flex items-center justify-center shrink-0 mt-0.5">
                  <Swords className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="font-serif text-[15px] font-bold text-[#231507]">
                    {t('onboarding.step3.matchTitle', { defaultValue: '動態段位匹配' })}
                  </h3>
                  <p className="font-body text-[13px] text-[#5B4429] leading-relaxed">
                    {t('onboarding.step3.matchDesc', {
                      base: MATCHMAKING_BASE_ELO_RANGE,
                      wide: MATCHMAKING_WIDENED_ELO_RANGE,
                      defaultValue:
                        '平常會為您匹配 ±{{base}} 分左右的棋手，並依前幾局勝負狀況適度向上挑戰或向下緩和；若達 4 連勝／4 連敗，匹配區間將擴大至 ±{{wide}} 分，確保每局皆有棋逢對手的樂趣。',
                    })}
                  </p>
                </div>
              </div>

              {/* Card 3: Fair Play */}
              <div className="rounded-xl bg-[#FDF9F1] border border-[#DFC99E]/85 p-3.5 sm:p-4 flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#F2E2C2] border border-[#D4AF6A]/65 text-[#7A5114] inline-flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="font-serif text-[15px] font-bold text-[#231507]">
                    {t('onboarding.step3.etiquetteTitle', { defaultValue: '落子無悔，君子對弈' })}
                  </h3>
                  <p className="font-body text-[13px] text-[#5B4429] leading-relaxed">
                    {t('onboarding.step3.etiquetteDesc', {
                      defaultValue:
                        '開局首著前可無損終止對局；正式交鋒後中途離線仍會計時，請安心專注對局。',
                    })}
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              {/* 3-Step Recovery Flow */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-[#FDF9F1] border border-[#DFC99E]/85 p-3.5 flex flex-col gap-1">
                  <span className="font-label text-[11px] font-bold tracking-wider text-[#9A6819] tabular-nums">
                    {t('onboarding.step4.stage1Tag', {
                      unlock: CULTIVATION_UNLOCK_ELO,
                      defaultValue: '積分 < {{unlock}} 分',
                    })}
                  </span>
                  <span className="font-serif text-[15px] font-bold text-[#231507]">
                    {t('onboarding.step4.stage1Title', { defaultValue: '自動開啟閣門' })}
                  </span>
                  <span className="font-body text-[12px] text-[#5B4429] leading-relaxed">
                    {t('onboarding.step4.stage1Desc', {
                      defaultValue: '若某棋種陷入低潮跌破百分，大廳棋館將為您開放潛修閣入口。',
                    })}
                  </span>
                </div>

                <div className="rounded-xl bg-[#FDF9F1] border border-[#DFC99E]/85 p-3.5 flex flex-col gap-1">
                  <span className="font-label text-[11px] font-bold tracking-wider text-[#2E7D4F] tabular-nums">
                    {t('onboarding.step4.stage2Tag', {
                      reward: CULTIVATION_REWARD_ELO,
                      defaultValue: '每破一陣 +{{reward}} 分',
                    })}
                  </span>
                  <span className="font-serif text-[15px] font-bold text-[#231507]">
                    {t('onboarding.step4.stage2Title', { defaultValue: '無壓推演六陣' })}
                  </span>
                  <span className="font-body text-[12px] text-[#5B4429] leading-relaxed">
                    {t('onboarding.step4.stage2Desc', {
                      reward: CULTIVATION_REWARD_ELO,
                      defaultValue:
                        '透過古典思維陣法鍛鍊專注與推演力，每完成一局穩定回升 +{{reward}} 分。',
                    })}
                  </span>
                </div>

                <div className="rounded-xl bg-gradient-to-b from-[#FFF6E0] to-[#F7E5BF] border border-[#C9963B] p-3.5 flex flex-col gap-1">
                  <span className="font-label text-[11px] font-bold tracking-wider text-[#8A5A12] tabular-nums">
                    {t('onboarding.step4.stage3Tag', {
                      ceiling: CULTIVATION_CEILING_ELO,
                      defaultValue: '直達 {{ceiling}} 分',
                    })}
                  </span>
                  <span className="font-serif text-[15px] font-bold text-[#231507]">
                    {t('onboarding.step4.stage3Title', {
                      rank: startingRankLabel,
                      defaultValue: '重返{{rank}}',
                    })}
                  </span>
                  <span className="font-body text-[12px] text-[#4E381E] leading-relaxed">
                    {t('onboarding.step4.stage3Desc', {
                      ceiling: CULTIVATION_CEILING_ELO,
                      defaultValue:
                        '潛修閣將一路相伴至 {{ceiling}} 分後圓滿閉閣，助您重拾信心再戰江湖。',
                    })}
                  </span>
                </div>
              </div>

              {/* Six Classical Formations Preview */}
              <div className="rounded-xl bg-[#F4E7CF]/70 border border-[#D8BE8D]/75 p-3.5 sm:p-4">
                <p className="font-label text-[12px] font-bold tracking-[0.1em] text-[#7A5114] mb-2.5">
                  {t('onboarding.step4.formationsTitle', { defaultValue: '潛修閣六大古典陣法' })}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {FORMATION_KEYS.map((key) => (
                    <div
                      key={key}
                      className="rounded-lg bg-[#FDF9F1]/90 border border-[#DFC99E]/75 px-3 py-2 flex flex-col gap-0.5"
                    >
                      <span className="font-serif text-[13px] font-bold text-[#231507]">
                        {t(`cultivation.formations.${key}.name`)}
                      </span>
                      <span className="font-body text-[11px] text-[#6B502F] line-clamp-2 leading-snug">
                        {t(`cultivation.formations.${key}.rule`)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#FDF9F1] border border-[#DFC99E]/85 p-3.5 sm:p-4 flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#F2E2C2] border border-[#D4AF6A]/65 text-[#7A5114] inline-flex items-center justify-center shrink-0 mt-0.5">
                  <BookOpen className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="font-serif text-[15px] font-bold text-[#231507]">
                    {t('onboarding.step5.academyTitle', { defaultValue: '學堂 · 規則與不計分練習' })}
                  </h3>
                  <p className="font-body text-[13px] text-[#5B4429] leading-relaxed">
                    {t('onboarding.step5.academyDesc', {
                      defaultValue:
                        '想熟悉新棋種的走法、升變（例如西洋棋小兵升變）或特殊規則？隨時進入「學堂」互動演練，也能開啟不計分練習局。',
                    })}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#FDF9F1] border border-[#DFC99E]/85 p-3.5 sm:p-4 flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#F2E2C2] border border-[#D4AF6A]/65 text-[#7A5114] inline-flex items-center justify-center shrink-0 mt-0.5">
                  <Award className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="font-serif text-[15px] font-bold text-[#231507]">
                    {t('onboarding.step5.badgeTitle', { defaultValue: '棋種獨立勳章與棋譜複盤' })}
                  </h3>
                  <p className="font-body text-[13px] text-[#5B4429] leading-relaxed">
                    {t('onboarding.step5.badgeDesc', {
                      defaultValue:
                        '除跨棋種的「全能棋手」外，各項榮譽勳章皆依棋種獨立計算；每盤對局皆可於個人紀錄中逐手複盤，精進棋藝。',
                    })}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#F4E7CF]/75 border border-[#D8BE8D]/75 px-4 py-3 flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#9A6819] shrink-0" />
                <p className="font-body text-[12px] sm:text-[13px] text-[#4E381E] leading-relaxed">
                  {t('onboarding.step5.reopenHint', {
                    defaultValue: '日後隨時可前往「設定」重新開啟此新手引導，並調整落子音效與音量。',
                  })}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer with Skip & Next Buttons */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[#D8BE8D]/60 bg-[#F7ECDA]/80 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[44px] px-3 sm:px-4 py-2 rounded-xl border border-[#CBB48C]/85 bg-white/60 hover:bg-white text-[#5B4429] hover:text-[#231507] font-label text-[13px] sm:text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            {t('onboarding.skip', { defaultValue: '跳過新手引導' })}
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStep((prev) => Math.max(0, prev - 1))}
                className="min-h-[44px] px-3 sm:px-4 py-2 rounded-xl border border-[#CBB48C] bg-[#FDF9F1] hover:bg-white text-[#4B3720] font-label text-[13px] sm:text-[14px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span>{t('onboarding.prev', { defaultValue: '上一頁' })}</span>
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={onComplete}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-gradient-to-b from-[#3A2715] to-[#211409] border border-[#D4A34C]/80 text-[#FCE6B3] font-label text-[14px] font-bold inline-flex items-center gap-1.5 shadow-sm hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
              >
                <span>{t('onboarding.finish', { defaultValue: '開始對弈' })}</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((prev) => Math.min(TOTAL_STEPS - 1, prev + 1))}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-gradient-to-b from-[#3A2715] to-[#211409] border border-[#D4A34C]/80 text-[#FCE6B3] font-label text-[14px] font-bold inline-flex items-center gap-1.5 shadow-sm hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
              >
                <span>{t('onboarding.next', { defaultValue: '下一頁' })}</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </div>
    </AnimatedModal>
  );
}
