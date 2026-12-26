import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { AnimatedModal } from './AnimatedOverlay';
import { getLocalizedBadge, getLocalizedBadgeTierLabel } from '../i18n/gameTerms';
import type { MedalVisualTier, RankBadge } from '../types';
import {
  BADGE_TIER_ORDER,
  getBadgeDecayRule,
  getBadgeVisualTier,
  isBadgeDemoted,
  isBadgeLost,
} from '../utils/badgeSystem';
import { MedalArt, MiniTierMedal } from './MedalArt';

export const MEDAL_TIER_STYLES: Record<
  MedalVisualTier,
  {
    cardBorder: string;
    accentBar: string;
    alcoveBg: string;
    tierText: string;
    spotlight: string;
    burstRing: string;
    moteColor: string;
  }
> = {
  locked: {
    cardBorder: 'border-line opacity-95',
    accentBar: 'from-transparent via-line/70 to-transparent',
    alcoveBg: 'bg-gradient-to-b from-[#EDE4D5] to-[#DFD3C0] border-[#D3C4AD]',
    tierText: 'text-ink-2',
    spotlight: 'radial-gradient(circle at 50% 45%, rgba(154,147,137,0.22), transparent 68%)',
    burstRing: 'rgba(154,147,137,0.35)',
    moteColor: 'rgba(200,192,182,0.5)',
  },
  lost: {
    cardBorder: 'border-[#B85454]/80 bg-gradient-to-br from-[#FCF5F4] via-[#FAF1EE] to-[#F3E4E1]',
    accentBar: 'from-transparent via-[#B83E3E] to-transparent',
    alcoveBg: 'bg-gradient-to-b from-[#2E1015] via-[#1F0A0E] to-[#120407] border-[#B85252]/70',
    tierText: 'text-[#A63631]',
    spotlight: 'radial-gradient(circle at 50% 45%, rgba(196,74,74,0.36), transparent 68%)',
    burstRing: 'rgba(208,82,82,0.55)',
    moteColor: 'rgba(232,126,118,0.65)',
  },
  bronze: {
    cardBorder: 'border-[#C99664]',
    accentBar: 'from-transparent via-[#C98E55] to-transparent',
    alcoveBg: 'bg-gradient-to-b from-[#2E1B0F] via-[#21130A] to-[#140A04] border-[#C28147]/70',
    tierText: 'text-[#844B1A]',
    spotlight:
      'radial-gradient(circle at 50% 46%, rgba(226,154,84,0.38), rgba(140,78,28,0.12) 45%, transparent 72%)',
    burstRing: 'rgba(232,164,96,0.72)',
    moteColor: 'rgba(248,202,148,0.75)',
  },
  silver: {
    cardBorder: 'border-[#8FA5C2] shadow-[0_8px_24px_rgba(32,58,96,0.12)]',
    accentBar: 'from-transparent via-[#96B4D8] to-transparent',
    alcoveBg: 'bg-gradient-to-b from-[#172844] via-[#101C32] to-[#080F1D] border-[#9BB6D9]/75',
    tierText: 'text-[#2F4A70]',
    spotlight:
      'radial-gradient(circle at 50% 46%, rgba(154,202,255,0.44), rgba(52,102,186,0.18) 46%, transparent 74%)',
    burstRing: 'rgba(174,218,255,0.85)',
    moteColor: 'rgba(218,238,255,0.88)',
  },
  gold: {
    cardBorder: 'border-[#DAA33B] shadow-[0_10px_28px_rgba(164,108,16,0.18)]',
    accentBar: 'from-transparent via-[#F5CA5C] to-transparent',
    alcoveBg: 'bg-gradient-to-b from-[#3B160F] via-[#240D09] to-[#120504] border-[#E8B84E]/85',
    tierText: 'text-[#8C5A08]',
    spotlight:
      'radial-gradient(circle at 50% 46%, rgba(252,208,94,0.5), rgba(186,62,38,0.2) 48%, transparent 76%)',
    burstRing: 'rgba(255,220,116,0.95)',
    moteColor: 'rgba(255,238,168,0.95)',
  },
};

const STAGE_MOTES = [
  { left: '16%', top: '24%', size: 4, delay: '0s' },
  { left: '82%', top: '20%', size: 5, delay: '0.75s' },
  { left: '12%', top: '64%', size: 3.5, delay: '1.4s' },
  { left: '86%', top: '60%', size: 4.5, delay: '2.1s' },
  { left: '26%', top: '76%', size: 3, delay: '0.45s' },
  { left: '74%', top: '74%', size: 3.5, delay: '1.85s' },
];

const PREVIEW_TIERS: MedalVisualTier[] = ['bronze', 'silver', 'gold', 'lost', 'locked'];

function clampPct(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getTierSegmentFills(badge: RankBadge, currentRank: number) {
  const val = Math.max(0, badge.progressValue);
  const b = Math.max(1, badge.bronzeTarget);
  const s = Math.max(b + 1, badge.silverTarget);
  const g = Math.max(s + 1, badge.goldTarget);

  const bronzePct = currentRank >= 1 ? 100 : clampPct((val / b) * 100);

  const silverPct =
    currentRank >= 2
      ? 100
      : currentRank === 1
      ? clampPct((val >= b ? (val - b) / (s - b) : val / s) * 100)
      : 0;

  const goldPct =
    currentRank >= 3
      ? 100
      : currentRank === 2
      ? clampPct((val >= s ? (val - s) / (g - s) : val / g) * 100)
      : 0;

  return { bronzePct, silverPct, goldPct };
}

export function BadgeCard({
  badge,
  showGameScope = false,
}: {
  badge: RankBadge;
  showGameScope?: boolean;
}) {
  const { t } = useTranslation();
  const [inspectOpen, setInspectOpen] = useState(false);
  const visualTier = getBadgeVisualTier(badge);
  const [previewTier, setPreviewTier] = useState<MedalVisualTier>(visualTier);

  const isLost = isBadgeLost(badge);
  const isDemoted = isBadgeDemoted(badge);
  const style = MEDAL_TIER_STYLES[visualTier];
  const currentRank = BADGE_TIER_ORDER[badge.tier];
  const loc = getLocalizedBadge(t, badge);
  const decayRule = getBadgeDecayRule(badge.id);
  const decayLabel = loc.decayLabel;
  const peakTierLabel =
    badge.highestTier && badge.highestTier !== 'locked'
      ? getLocalizedBadgeTierLabel(t, badge.highestTier)
      : null;
  const { bronzePct, silverPct, goldPct } = getTierSegmentFills(badge, currentRank);

  const steps: {
    key: 'bronze' | 'silver' | 'gold';
    label: string;
    req: string;
    rank: number;
    pct: number;
    fillGradient: string;
    labelColor: string;
  }[] = [
    {
      key: 'bronze',
      label: t('badges.tiers.bronze'),
      req: loc.bronzeReq,
      rank: 1,
      pct: bronzePct,
      fillGradient: 'from-[#9A5822] via-[#CC8748] to-[#F0BA82]',
      labelColor: 'text-[#844B1A]',
    },
    {
      key: 'silver',
      label: t('badges.tiers.silver'),
      req: loc.silverReq,
      rank: 2,
      pct: silverPct,
      fillGradient: 'from-[#5D6E85] via-[#98A8BD] to-[#DCE6F3]',
      labelColor: 'text-[#394A60]',
    },
    {
      key: 'gold',
      label: t('badges.tiers.gold'),
      req: loc.goldReq,
      rank: 3,
      pct: goldPct,
      fillGradient: 'from-[#A56C0E] via-[#DDA437] to-[#FCE293]',
      labelColor: 'text-[#8C5A08]',
    },
  ];

  const handleOpenInspect = () => {
    setPreviewTier(visualTier);
    setInspectOpen(true);
  };

  return (
    <>
      <li
        className={`relative overflow-hidden imperial-card rounded-2xl transition-all duration-150 ${style.cardBorder}`}
      >
        {/* Metallic Top Accent Hairline */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-4 top-0 h-[2.5px] bg-gradient-to-r ${style.accentBar}`}
        />

        <button
          type="button"
          onClick={handleOpenInspect}
          aria-label={t('badges.inspectAria', { title: loc.title })}
          className="group w-full text-left p-[clamp(11px,3vw,16px)] flex flex-col gap-3 cursor-pointer active:scale-[0.99] transition-transform duration-150"
        >
          {/* Top showcase row: Real Minted Medal in Velvet Alcove + Compact Info */}
          <div className="flex items-center gap-[clamp(9px,2.8vw,14px)]">
            <div
              className={`relative rounded-2xl border px-1.5 pt-1.5 pb-1.5 flex flex-col items-center justify-center shrink-0 overflow-hidden shadow-[0_6px_16px_rgba(28,16,6,0.24)] ${style.alcoveBg}`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{ backgroundImage: style.spotlight }}
              />
              <MedalArt
                badgeId={badge.id}
                tier={visualTier}
                size="md"
                className="relative z-10 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-[1.03]"
              />
            </div>

            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-headline text-[clamp(14.5px,4vw,18px)] text-ink leading-snug group-hover:text-gold-deep transition-colors truncate">
                  {loc.title}
                </span>
                <span
                  className={`font-label text-[clamp(11px,2.9vw,12.5px)] font-semibold shrink-0 whitespace-nowrap tabular-nums ${
                    isLost
                      ? 'text-[#A63631]'
                      : badge.tier === 'gold'
                      ? 'text-success'
                      : badge.unlocked
                      ? 'text-gold-deep'
                      : 'text-ink-2'
                  }`}
                >
                  {loc.progressText}
                </span>
              </div>

              {/* Clean unboxed typographic metadata line */}
              <div className="flex items-center gap-1.5 flex-wrap font-label text-[clamp(10.5px,2.8vw,12.5px)] leading-snug">
                <span className={`font-semibold ${style.tierText}`}>
                  {isLost ? t('badges.status.lostEver') : loc.tierLabel}
                </span>
                {isDemoted && peakTierLabel && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#F9E4E2] border border-[#D48A84] text-[#9A2E2A] text-[clamp(9.5px,2.5vw,11px)] font-bold">
                    <span className="material-symbols-outlined text-[12px]">trending_down</span>
                    <span>
                      {isLost
                        ? t('badges.status.peakTier', { tier: peakTierLabel })
                        : `${t('badges.status.demoted')} · ${t('badges.status.peakTier', { tier: peakTierLabel })}`}
                    </span>
                  </span>
                )}
                <span aria-hidden="true" className="text-line">
                  ·
                </span>
                <span className="text-ink-2">{loc.categoryLabel}</span>
                {showGameScope && loc.gameScopeLabel && (
                  <>
                    <span aria-hidden="true" className="text-line">
                      ·
                    </span>
                    <span className="text-gold-deep font-medium">{loc.gameScopeLabel}</span>
                  </>
                )}
                {loc.limitedTag && (
                  <>
                    <span aria-hidden="true" className="text-line">
                      ·
                    </span>
                    <span className="text-primary font-medium">{loc.limitedTag}</span>
                  </>
                )}
              </div>

              {/* Short behavior summary */}
              <p className="font-body text-[clamp(11.5px,3.1vw,13.5px)] text-ink-2 leading-snug line-clamp-2 pt-0.5">
                {loc.description}
              </p>

              {/* Decay / Retention Rule Hint */}
              <div
                className={`flex items-center gap-1 font-label text-[clamp(10px,2.65vw,11.5px)] pt-0.5 ${
                  decayRule.kind === 'permanent'
                    ? 'text-success/90'
                    : isLost || isDemoted
                    ? 'text-[#A63631]'
                    : 'text-[#855C22]'
                }`}
              >
                <span className="material-symbols-outlined text-[13px] shrink-0">
                  {decayRule.kind === 'permanent' ? 'verified_user' : 'history_toggle_off'}
                </span>
                <span className="truncate">{decayLabel}</span>
              </div>
            </div>
          </div>

          {/* 3-Stage Metallic Milestone Progress Bar (Bronze → Silver → Gold) */}
          <div className="pt-2.5 border-t border-line/75 flex flex-col gap-2">
            <div className="grid grid-cols-3 gap-1.5">
              {steps.map((step) => {
                const done = currentRank >= step.rank;
                return (
                  <div key={step.key} className="flex flex-col gap-1">
                    <div className="h-2.5 w-full rounded-full bg-[#E6DAC6] border border-[#D4C3A7]/80 overflow-hidden shadow-inner">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${step.fillGradient} transition-all duration-300`}
                        style={{ width: `${step.pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1 px-0.5">
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <MiniTierMedal
                          tier={step.key}
                          className={`w-[14px] h-[16px] ${
                            done ? 'opacity-100' : 'opacity-45 grayscale-[35%]'
                          }`}
                        />
                        <span
                          className={`font-label text-[clamp(10px,2.65vw,11.5px)] truncate ${
                            done ? `${step.labelColor} font-semibold` : 'text-ink-2'
                          }`}
                        >
                          {step.label}
                        </span>
                      </span>
                      {done && (
                        <span
                          className="material-symbols-outlined text-[14px] text-success shrink-0"
                          aria-hidden="true"
                        >
                          check_circle
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {isLost ? (
              <div className="flex items-center justify-between gap-2 font-label text-[clamp(10px,2.65vw,11.5px)] text-[#9A2E2A] tabular-nums">
                <span>{t('badges.status.reclaimHint')}</span>
                {badge.lostDate && <span>{t('badges.status.lostDate', { date: badge.lostDate })}</span>}
              </div>
            ) : badge.unlocked && badge.unlockedDate ? (
              <div className="flex items-center justify-between font-label text-[clamp(10px,2.65vw,11.5px)] text-ink-2 tabular-nums">
                <span>{t('badges.tapToInspect')}</span>
                <span>
                  {isDemoted && badge.lostDate
                    ? t('badges.status.demotedDate', { date: badge.lostDate })
                    : t('badges.unlockedDate', { date: badge.unlockedDate })}
                </span>
              </div>
            ) : null}
          </div>
        </button>
      </li>

      {/* Velvet Medal Showcase Inspection Modal */}
      <AnimatedModal
        open={inspectOpen}
        variant="sheet"
        backdropClassName="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#120A04]/70 backdrop-blur-[3px] p-0 sm:p-4"
        cardClassName="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-surface border border-line shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
        role="dialog"
        ariaLabel={loc.title}
        onBackdropClick={() => setInspectOpen(false)}
      >
            {/* Mobile bottom-sheet grab handle + Velvet Stage */}
            <div
              className="relative overflow-hidden px-5 pt-3 pb-6 flex flex-col items-center text-center bg-gradient-to-b from-[#22130B] via-[#150C07] to-[#0C0603] border-b border-[#C99B49]/40 transition-colors duration-300"
              style={{ backgroundImage: MEDAL_TIER_STYLES[previewTier].spotlight }}
            >
              <div className="w-10 h-1 rounded-full bg-[#DFC59A]/35 mb-3 sm:hidden" />

              {/* Subtle floating ambient light motes for Silver & Gold stages */}
              {(previewTier === 'gold' || previewTier === 'silver') && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                  {STAGE_MOTES.map((mote, i) => (
                    <span
                      key={i}
                      className="absolute rounded-full animate-medal-mote"
                      style={{
                        left: mote.left,
                        top: mote.top,
                        width: `${mote.size}px`,
                        height: `${mote.size}px`,
                        backgroundColor: MEDAL_TIER_STYLES[previewTier].moteColor,
                        boxShadow: `0 0 ${mote.size * 2.5}px ${MEDAL_TIER_STYLES[previewTier].moteColor}`,
                        animationDelay: mote.delay,
                      }}
                    />
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setInspectOpen(false)}
                aria-label={t('common.close')}
                className="absolute top-3 right-3 z-20 inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#2E1E12]/80 border border-[#C99B49]/35 text-[#F4E6CC] hover:bg-[#3F2A1A] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>

              {/* Animated ceremonial medal pedestal with tier-ascension flare burst */}
              <div className="relative flex items-center justify-center min-h-[236px] w-full">
                {(previewTier === 'gold' || previewTier === 'silver' || previewTier === 'bronze') && (
                  <motion.span
                    key={`burst-${previewTier}`}
                    aria-hidden="true"
                    initial={{ opacity: 0.9, scale: 0.48 }}
                    animate={{ opacity: 0, scale: 1.48 }}
                    transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute w-40 h-40 rounded-full border-2"
                    style={{
                      borderColor: MEDAL_TIER_STYLES[previewTier].burstRing,
                      boxShadow: `0 0 28px ${MEDAL_TIER_STYLES[previewTier].burstRing}`,
                    }}
                  />
                )}

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={previewTier}
                    initial={{ opacity: 0, scale: 0.84, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92, y: -6 }}
                    transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                    className="relative z-10 flex items-center justify-center"
                  >
                    <MedalArt badgeId={badge.id} tier={previewTier} size="xl" />
                  </motion.div>
                </AnimatePresence>
              </div>

              <h3 className="relative z-10 mt-1 font-headline text-[clamp(18px,5vw,22px)] text-[#F8EBD2]">
                {loc.title}
              </h3>
              <p className="relative z-10 mt-1 font-label text-[clamp(11.5px,3.1vw,13.5px)] text-[#D4BE98]">
                {t(`badges.tiers.${previewTier}`)} · {loc.categoryLabel}
                {loc.gameScopeLabel ? ` · ${loc.gameScopeLabel}` : ''}
              </p>
            </div>

            {/* Interactive Tier Craft Preview Switcher & Detailed Conditions */}
            <div className="min-h-0 flex-1 px-4 pt-4 sm:px-5 sm:pt-5 pb-[max(2rem,calc(env(safe-area-inset-bottom)+1.5rem))] flex flex-col gap-3.5 overflow-y-auto overscroll-contain">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-[clamp(11.5px,3.1vw,13px)] text-ink-2">
                    {t('badges.previewHeading')}
                  </span>
                  <span className="font-label text-[clamp(11px,2.9vw,12.5px)] text-gold-deep tabular-nums">
                    {t('badges.currentStatus')}：{loc.tierLabel}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-surface-2 border border-line">
                  {PREVIEW_TIERS.map((tierKey) => {
                    const active = previewTier === tierKey;
                    const activeClasses =
                      tierKey === 'gold'
                        ? 'btn-imperial-gold shadow-xs'
                        : tierKey === 'silver'
                        ? 'bg-gradient-to-b from-[#3A5A8C] to-[#1F3558] text-[#F5F9FF] border border-[#9BB6D9]/60 shadow-xs'
                        : tierKey === 'lost'
                        ? 'bg-[#8F2828] text-[#FCEBE8] shadow-xs'
                        : 'btn-imperial-walnut shadow-xs';
                    return (
                      <button
                        key={tierKey}
                        type="button"
                        onClick={() => setPreviewTier(tierKey)}
                        className={`min-h-[38px] px-1 py-1.5 rounded-lg font-label text-[clamp(10px,2.7vw,12px)] transition-all cursor-pointer truncate ${
                          active ? activeClasses : 'text-ink-2 hover:text-ink'
                        }`}
                      >
                        {t(`badges.tiers.${tierKey}`)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="font-body text-[clamp(12.5px,3.3vw,14px)] text-ink leading-relaxed">
                {loc.description}
              </p>

              {/* Decay Rule Callout inside Inspection Modal */}
              <div
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs border ${
                  decayRule.kind === 'permanent'
                    ? 'bg-success/8 border-success/30 text-success'
                    : 'bg-[#FDF1EE] border-[#D99B94]/70 text-[#8F2925]'
                }`}
              >
                <span className="material-symbols-outlined text-[16px] shrink-0">
                  {decayRule.kind === 'permanent' ? 'verified_user' : 'trending_down'}
                </span>
                <span className="font-label font-medium leading-snug">{decayLabel}</span>
              </div>

              <div className="flex flex-col gap-1.5">
                {steps.map((step) => {
                  const done = currentRank >= step.rank;
                  const activePreview = previewTier === step.key;
                  return (
                    <div
                      key={step.key}
                      className={`flex items-start gap-2.5 rounded-xl px-3 py-2 text-xs border transition-colors ${
                        activePreview
                          ? 'bg-primary-soft/75 border-primary/50 text-ink'
                          : done
                          ? 'bg-primary-soft/35 border-line/60 text-ink'
                          : 'bg-background/70 border-line/60 text-ink-2'
                      }`}
                    >
                      <MiniTierMedal tier={step.key} className="w-[18px] h-[20px] mt-0.5" />
                      <span className="font-semibold shrink-0 pt-0.5 text-ink">{step.label}</span>
                      <span className="flex-1 leading-snug pt-0.5">{step.req}</span>
                      {done && (
                        <span
                          className="material-symbols-outlined text-[16px] text-success mt-0.5 shrink-0"
                          aria-hidden="true"
                        >
                          check_circle
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
              <div aria-hidden="true" className="h-2 shrink-0" />
            </div>
      </AnimatedModal>
    </>
  );
}
