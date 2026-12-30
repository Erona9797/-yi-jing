import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import { BACKDROP_MOTION, CENTER_CARD_MOTION } from '../components/AnimatedOverlay';
import { FormationFutoshiki } from '../components/cultivation/FormationFutoshiki';
import { FormationHashi } from '../components/cultivation/FormationHashi';
import { FormationIcon } from '../components/cultivation/FormationIcons';
import { FormationKlotski } from '../components/cultivation/FormationKlotski';
import { FormationLightsOut } from '../components/cultivation/FormationLightsOut';
import { FormationNonogram } from '../components/cultivation/FormationNonogram';
import { FormationSudoku } from '../components/cultivation/FormationSudoku';
import { FORMATION_IDS, type FormationId } from '../components/cultivation/puzzlesData';
import { HeaderActionIcon } from '../components/NavTabIcon';
import { GAME_META } from '../data/initialData';
import type { GameProfileStats, GameType, SoundStyle } from '../types';
import {
  CULTIVATION_CEILING_ELO,
  CULTIVATION_REWARD_ELO,
  CULTIVATION_UNLOCK_ELO,
  isCultivationAccessible,
} from '../utils/eloRanking';
import { soundEngine } from '../utils/sound';

export interface CultivationAwardResult {
  prevElo: number;
  nextElo: number;
  gained: number;
  reachedTarget: boolean;
}

interface CultivationPavilionHeaderProps {
  gameType: GameType;
  currentElo: number;
  onBack: () => void;
  onOpenSettings: () => void;
}

export function CultivationPavilionHeader({
  gameType,
  currentElo,
  onBack,
  onOpenSettings,
}: CultivationPavilionHeaderProps) {
  const { t } = useTranslation();
  const meta = GAME_META[gameType];
  const gameName = t(`games.${gameType}.name`, { defaultValue: meta.name });

  return (
    <header className="sticky top-0 z-30 bg-[#0A162D]/95 backdrop-blur-md border-b border-[#C8933C]/50 px-page-margin sm:px-5 md:px-6 py-2.5 flex items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label={t('common.back')}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#13264B] border border-[#C8933C]/60 text-[#F5D88E] hover:bg-[#1B3566] hover:border-[#F5D88E] transition-colors cursor-pointer shrink-0"
        >
          <HeaderActionIcon kind="back" className="w-[20px] h-[20px]" />
        </button>
        <div className="flex flex-col min-w-0">
          <h1 className="font-serif text-[19px] sm:text-[21px] font-bold tracking-[0.1em] text-[#F7E3AC] truncate leading-tight">
            {t('cultivation.title')}
          </h1>
          <span className="font-label text-[11.5px] sm:text-[12px] text-[#9CB7E0] truncate tabular-nums">
            {gameName} · {currentElo} / {CULTIVATION_CEILING_ELO}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenSettings}
        aria-label={t('common.settings')}
        className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#13264B] border border-[#C8933C]/60 text-[#F5D88E] hover:bg-[#1B3566] hover:border-[#F5D88E] transition-colors cursor-pointer shrink-0"
      >
        <HeaderActionIcon kind="settings" className="w-[19px] h-[19px]" />
      </button>
    </header>
  );
}

interface CultivationPavilionScreenProps {
  gameType: GameType;
  stats: GameProfileStats;
  soundEnabled: boolean;
  soundVolume: number;
  soundStyle: SoundStyle;
  onAwardPoints: () => CultivationAwardResult;
  onBackToGameHub: () => void;
  isAdmin?: boolean;
}

export function CultivationPavilionScreen({
  gameType,
  stats,
  soundEnabled,
  soundVolume,
  soundStyle,
  onAwardPoints,
  onBackToGameHub,
  isAdmin = false,
}: CultivationPavilionScreenProps) {
  const { t } = useTranslation();

  const [activeFormation, setActiveFormation] = useState<FormationId | null>(null);
  const [puzzleSeed, setPuzzleSeed] = useState(1);
  const [settlement, setSettlement] = useState<CultivationAwardResult | null>(null);

  const meta = GAME_META[gameType];
  const gameName = t(`games.${gameType}.name`, { defaultValue: meta.name });
  const canAccess = isCultivationAccessible(stats, isAdmin);
  const isLocked = !canAccess && !settlement?.reachedTarget;

  const playClickSound = useCallback(() => {
    soundEngine.play('click', {
      enabled: soundEnabled,
      volume: soundVolume,
      style: soundStyle,
      gameType,
    });
  }, [soundEnabled, soundVolume, soundStyle, gameType]);

  const handleSelectFormation = useCallback(
    (id: FormationId) => {
      if (!canAccess) return;
      playClickSound();
      setSettlement(null);
      setActiveFormation(id);
      setPuzzleSeed((s) => s + 1);
    },
    [canAccess, playClickSound]
  );

  const handleRandomChallenge = useCallback(() => {
    if (!canAccess) return;
    playClickSound();
    const candidates = activeFormation
      ? FORMATION_IDS.filter((f) => f !== activeFormation)
      : [...FORMATION_IDS];
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    setSettlement(null);
    setActiveFormation(picked);
    setPuzzleSeed((s) => s + 1);
  }, [canAccess, activeFormation, playClickSound]);

  const handleFormationComplete = useCallback(() => {
    soundEngine.play('win', {
      enabled: soundEnabled,
      volume: soundVolume,
      style: soundStyle,
      gameType,
    });
    const result = onAwardPoints();
    setSettlement(result);
  }, [soundEnabled, soundVolume, soundStyle, gameType, onAwardPoints]);

  const handleNewPuzzle = useCallback(() => {
    playClickSound();
    setSettlement(null);
    setPuzzleSeed((s) => s + 1);
  }, [playClickSound]);

  const handleReturnToLobby = useCallback(() => {
    playClickSound();
    setSettlement(null);
    setActiveFormation(null);
  }, [playClickSound]);

  const progressPct = Math.max(
    0,
    Math.min(100, Math.round((stats.elo / CULTIVATION_CEILING_ELO) * 100))
  );

  // ============================================================================
  // Locked State (>= 600 Elo)
  // ============================================================================
  if (isLocked) {
    return (
      <div className="max-w-2xl mx-auto px-page-margin py-8 pb-16">
        <section className="rounded-3xl bg-gradient-to-b from-[#0E1E3C] via-[#0B172F] to-[#081226] border border-[#C8933C]/70 p-7 sm:p-10 text-center shadow-[0_18px_44px_rgba(4,10,24,0.45)]">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#F5D88E] via-[#D8A447] to-[#9E6B1B] text-[#0B162C] flex items-center justify-center shadow-[0_6px_20px_rgba(229,188,100,0.35)] mb-5">
            <span className="material-symbols-outlined material-symbols-filled text-[34px]">
              verified
            </span>
          </div>

          <h2 className="font-serif text-[22px] sm:text-[25px] font-bold text-[#F7E3AC] tracking-[0.06em]">
            {t('cultivation.lockedMessage')}
          </h2>
          <p className="mt-3 font-body text-[14.5px] text-[#B9CCE8] leading-relaxed max-w-md mx-auto">
            {stats.elo >= CULTIVATION_CEILING_ELO
              ? t('cultivation.lockedSubtitle', {
                  game: gameName,
                  elo: stats.elo,
                  ceiling: CULTIVATION_CEILING_ELO,
                })
              : t('cultivation.lockedThresholdSubtitle', {
                  game: gameName,
                  elo: stats.elo,
                  unlock: CULTIVATION_UNLOCK_ELO,
                  ceiling: CULTIVATION_CEILING_ELO,
                })}
          </p>

          <div className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={onBackToGameHub}
              className="min-h-[48px] px-7 rounded-xl bg-gradient-to-b from-[#E9C168] to-[#BE862B] text-[#0B162C] font-title text-[15px] font-bold tracking-[0.06em] border border-[#FFF2C6] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer shadow-[0_6px_18px_rgba(229,188,100,0.3)]"
            >
              {t('cultivation.returnToRanked')}
            </button>
          </div>
        </section>
      </div>
    );
  }

  // ============================================================================
  // Main Cultivation Sanctuary (Minimalist Lobby OR Active Formation Stage)
  // ============================================================================
  return (
    <div className="max-w-3xl mx-auto px-page-margin py-5 pb-16">
      <div className="rounded-3xl bg-gradient-to-b from-[#0E1F3F] via-[#0B1831] to-[#081226] border border-[#C8933C]/65 p-5 sm:p-7 shadow-[0_18px_44px_rgba(4,10,24,0.42)]">
        {/* Top Sanctuary Progress Strip (Zero pills — clean Gold & Blue typography + thin bar) */}
        <div className="flex flex-col gap-3 pb-5 border-b border-[#C8933C]/25">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-serif text-[20px] sm:text-[22px] font-bold text-[#F7E3AC] tracking-[0.08em]">
                {activeFormation
                  ? t(`cultivation.formations.${activeFormation}.name`)
                  : t('cultivation.mottoTitle')}
              </h2>
              <p className="mt-0.5 font-body text-[13px] text-[#9EB9E2]">
                {activeFormation
                  ? t(`cultivation.formations.${activeFormation}.rule`)
                  : t('cultivation.mottoSubtitle')}
              </p>
            </div>
            <div className="text-right font-label text-[13px] text-[#E5BC64] tabular-nums shrink-0">
              <span className="font-bold text-[16px] text-[#FFF0BF]">{stats.elo}</span>
              <span className="text-[#8FAAD6]"> / {CULTIVATION_CEILING_ELO}</span>
              <span className="ml-2 text-[#E5BC64]">
                · +{CULTIVATION_REWARD_ELO}
              </span>
            </div>
          </div>

          {/* Slim golden progress track toward 600 */}
          <div className="w-full h-1.5 rounded-full bg-[#162D56] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C8933C] via-[#F2CE74] to-[#FFF0BF] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* View 1: Minimalist 2×3 (mobile) / 3×2 (desktop) Formation Grid Lobby */}
        {!activeFormation ? (
          <div className="mt-6 flex flex-col gap-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4">
              {FORMATION_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectFormation(id)}
                  className="group relative rounded-2xl bg-gradient-to-b from-[#142A52] to-[#0E1E3B] border border-[#C8933C]/55 hover:border-[#F5D88E] hover:from-[#1A3566] hover:to-[#12264B] p-5 sm:p-6 flex flex-col items-center justify-center gap-3.5 min-h-[138px] sm:min-h-[152px] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer shadow-[0_8px_22px_rgba(4,10,24,0.35)]"
                >
                  <div className="w-14 h-14 rounded-2xl bg-[#0B162C]/80 border border-[#C8933C]/45 group-hover:border-[#F5D88E] flex items-center justify-center transition-colors">
                    <FormationIcon id={id} className="w-10 h-10" />
                  </div>
                  <span className="font-serif text-[16px] sm:text-[17px] font-bold tracking-[0.08em] text-[#F5E4B8] group-hover:text-[#FFF4D1] transition-colors text-center">
                    {t(`cultivation.formations.${id}.name`)}
                  </span>
                </button>
              ))}
            </div>

            {/* Single Random Challenge Action */}
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={handleRandomChallenge}
                className="min-h-[48px] px-7 rounded-xl bg-gradient-to-b from-[#E5BC64] to-[#BD852B] text-[#0B162C] font-title text-[15px] font-bold tracking-[0.06em] border border-[#FFF2C6] hover:brightness-105 active:scale-[0.98] transition-all inline-flex items-center gap-2 cursor-pointer shadow-[0_6px_18px_rgba(229,188,100,0.28)]"
              >
                <span className="material-symbols-outlined text-[20px]">shuffle</span>
                <span>{t('cultivation.randomChallenge')}</span>
              </button>
            </div>
          </div>
        ) : (
          /* View 2: Active Formation Stage */
          <div className="mt-5 flex flex-col gap-5">
            {/* Stage Controls: Back to 6 Formations & New Puzzle */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleReturnToLobby}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#13264B] border border-[#3E6096]/70 text-[#C8D9F2] hover:text-[#F5D88E] hover:border-[#C8933C] font-label text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">grid_view</span>
                <span>{t('cultivation.allFormations')}</span>
              </button>

              <button
                type="button"
                onClick={handleNewPuzzle}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#13264B] border border-[#C8933C]/55 text-[#F5D88E] hover:bg-[#1B3566] hover:border-[#F5D88E] font-label text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">autorenew</span>
                <span>{t('cultivation.newPuzzle')}</span>
              </button>
            </div>

            {/* Active Puzzle Canvas */}
            <div className="py-1">
              {activeFormation === 'sudoku' && (
                <FormationSudoku
                  puzzleSeed={puzzleSeed}
                  onComplete={handleFormationComplete}
                  onPlayClick={playClickSound}
                />
              )}
              {activeFormation === 'lightsOut' && (
                <FormationLightsOut
                  puzzleSeed={puzzleSeed}
                  onComplete={handleFormationComplete}
                  onPlayClick={playClickSound}
                />
              )}
              {activeFormation === 'nonogram' && (
                <FormationNonogram
                  puzzleSeed={puzzleSeed}
                  onComplete={handleFormationComplete}
                  onPlayClick={playClickSound}
                />
              )}
              {activeFormation === 'hashi' && (
                <FormationHashi
                  puzzleSeed={puzzleSeed}
                  onComplete={handleFormationComplete}
                  onPlayClick={playClickSound}
                />
              )}
              {activeFormation === 'futoshiki' && (
                <FormationFutoshiki
                  puzzleSeed={puzzleSeed}
                  onComplete={handleFormationComplete}
                  onPlayClick={playClickSound}
                />
              )}
              {activeFormation === 'klotski' && (
                <FormationKlotski
                  puzzleSeed={puzzleSeed}
                  onComplete={handleFormationComplete}
                  onPlayClick={playClickSound}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Victory Settlement / 600-Elo Graduation Modal */}
      <AnimatePresence>
        {settlement && (() => {
          const isAdminPracticeClear = Boolean(isAdmin && settlement.gained === 0);
          const showGraduation = settlement.reachedTarget && !isAdminPracticeClear;
          return (
            <motion.div
              key="cultivation-settlement-backdrop"
              initial={BACKDROP_MOTION.initial}
              animate={BACKDROP_MOTION.animate}
              exit={BACKDROP_MOTION.exit}
              className="fixed inset-0 z-50 bg-[#050C1A]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
              role="dialog"
              aria-modal="true"
            >
              <motion.div
                initial={CENTER_CARD_MOTION.initial}
                animate={CENTER_CARD_MOTION.animate}
                exit={CENTER_CARD_MOTION.exit}
                className="w-full max-w-[400px] my-auto rounded-3xl bg-gradient-to-b from-[#13284F] via-[#0D1D3B] to-[#081226] border-2 border-[#E5BC64] p-6 sm:p-8 pb-9 text-center shadow-[0_24px_60px_rgba(2,8,20,0.75)]"
              >
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#FFF2C6] via-[#E5BC64] to-[#B07921] text-[#0B162C] flex items-center justify-center shadow-[0_8px_24px_rgba(229,188,100,0.42)] mb-4">
                <span className="material-symbols-outlined material-symbols-filled text-[36px]">
                  {showGraduation ? 'military_tech' : 'workspace_premium'}
                </span>
              </div>

              <h3 className="font-serif text-[22px] sm:text-[24px] font-bold text-[#FFF0BF] tracking-[0.06em]">
                {showGraduation
                  ? t('cultivation.graduationTitle')
                  : t('cultivation.clearTitle')}
              </h3>

              <p className="mt-2.5 font-body text-[14.5px] text-[#C8D9F2] leading-relaxed">
                {showGraduation
                  ? t('cultivation.graduationBody')
                  : isAdminPracticeClear
                    ? t('cultivation.adminTestClearBody', { game: gameName })
                    : t('cultivation.clearBody', {
                        game: gameName,
                        delta: settlement.gained,
                      })}
              </p>

              {/* Score delta readout */}
              <div className="mt-5 py-3.5 px-4 rounded-2xl bg-[#091428]/80 border border-[#C8933C]/45 flex items-center justify-center gap-3 font-title tabular-nums">
                <span className="text-[18px] text-[#9EB9E2]">{settlement.prevElo}</span>
                <span className="material-symbols-outlined text-[#E5BC64] text-[20px]">
                  arrow_forward
                </span>
                <span className="text-[24px] font-bold text-[#FFF0BF]">{settlement.nextElo}</span>
                {settlement.gained > 0 && (
                  <span className="text-[14px] font-bold text-[#E5BC64]">
                    (+{settlement.gained})
                  </span>
                )}
              </div>

              {showGraduation ? (
                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={onBackToGameHub}
                    className="w-full min-h-[48px] rounded-xl bg-gradient-to-b from-[#F0CA73] to-[#BD852B] text-[#0B162C] font-title text-[15.5px] font-bold tracking-[0.06em] border border-[#FFF4D1] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer shadow-[0_6px_20px_rgba(229,188,100,0.35)]"
                  >
                    {t('cultivation.returnToRanked')}
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={handleReturnToLobby}
                      className="w-full min-h-[44px] rounded-xl bg-[#102242] border border-[#3E6096]/70 text-[#C8D9F2] hover:text-[#F5D88E] font-label text-[13.5px] font-bold transition-colors cursor-pointer"
                    >
                      {t('cultivation.backToPavilion')}
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={handleNewPuzzle}
                    className="w-full min-h-[46px] rounded-xl bg-gradient-to-b from-[#E5BC64] to-[#BD852B] text-[#0B162C] font-title text-[15px] font-bold tracking-[0.04em] border border-[#FFF2C6] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    {t('cultivation.continueSame')}
                  </button>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleRandomChallenge}
                      className="min-h-[44px] rounded-xl bg-[#152C55] border border-[#C8933C]/60 text-[#F5D88E] hover:bg-[#1C386B] font-label text-[13.5px] font-bold transition-colors cursor-pointer"
                    >
                      {t('cultivation.randomNext')}
                    </button>
                    <button
                      type="button"
                      onClick={handleReturnToLobby}
                      className="min-h-[44px] rounded-xl bg-[#102242] border border-[#3E6096]/70 text-[#C8D9F2] hover:text-[#F5D88E] font-label text-[13.5px] font-bold transition-colors cursor-pointer"
                    >
                      {t('cultivation.backToPavilion')}
                    </button>
                  </div>
                </div>
              )}
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
