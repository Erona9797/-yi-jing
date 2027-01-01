import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FullBoardDemoPlayer } from '../components/FullBoardDemoPlayer';
import { GuidedPlaythroughPlayer } from '../components/GuidedPlaythroughPlayer';
import { InitialBoardExplorer } from '../components/InitialBoardExplorer';
import { StreamerCoachPlaybook } from '../components/StreamerCoachPlaybook';
import { ACADEMY_CURRICULA } from '../data/academyCurricula';
import type { FullAcademyItem } from '../data/academyFullTypes';
import { ACADEMY_OPENINGS } from '../data/academyOpenings';
import { BEGINNER_BOARD_GUIDES } from '../data/beginnerBoardGuide';
import { GAME_META, GAME_ORDER } from '../data/initialData';
import { STREAMER_PLAYBOOKS } from '../data/streamerPlaybook';
import { TIME_CONTROL_PRESETS, getTimeControlPreset } from '../data/timeControls';
import { getLocalizedRankTitle } from '../i18n/gameTerms';
import type { ActiveRoute, GameProfileStats, GameType, TimeControlId, UserSettings } from '../types';

interface AcademyScreenProps {
  gameStats: Record<GameType, GameProfileStats>;
  settings: UserSettings;
  completedLessons: string[];
  initialGame?: GameType;
  onCompleteLesson: (lessonId: string) => void;
  onNavigate: (route: ActiveRoute) => void;
  onOpenGameHub: (gameType: GameType) => void;
  onOpenGameProfile: (gameType: GameType) => void;
  onStartPractice: (gameType: GameType) => void;
  onSelectTimeControl?: (tc: TimeControlId) => void;
}

type AcademyStageId = 'rules' | 'pieces' | 'strategy' | 'practice';

interface AcademyStageMeta {
  id: AcademyStageId;
  stepNum: string;
  titleKey: string;
  defaultTitle: string;
  icon: string;
}

const ACADEMY_STAGES: AcademyStageMeta[] = [
  {
    id: 'rules',
    stepNum: '1',
    titleKey: 'academy.stages.rules',
    defaultTitle: '入門必懂',
    icon: 'menu_book',
  },
  {
    id: 'pieces',
    stepNum: '2',
    titleKey: 'academy.stages.pieces',
    defaultTitle: '棋子試走',
    icon: 'grid_on',
  },
  {
    id: 'strategy',
    stepNum: '3',
    titleKey: 'academy.stages.strategy',
    defaultTitle: '開局殺法',
    icon: 'swords',
  },
  {
    id: 'practice',
    stepNum: '4',
    titleKey: 'academy.stages.practice',
    defaultTitle: '實戰練習',
    icon: 'school',
  },
];

export function AcademyScreen({
  gameStats,
  settings,
  completedLessons,
  initialGame = 'xiangqi',
  onCompleteLesson,
  onOpenGameHub,
  onOpenGameProfile,
  onStartPractice,
  onSelectTimeControl,
}: AcademyScreenProps) {
  const activeTimeControl = getTimeControlPreset(settings.timeControl);
  const { t } = useTranslation();
  const [selectedGame, setSelectedGame] = useState<GameType>(initialGame);
  const [activeStage, setActiveStage] = useState<AcademyStageId>('rules');
  const [stageDir, setStageDir] = useState<'next' | 'prev'>('next');
  const [selectedItemId, setSelectedItemId] = useState<string>('');

  const gameStripRef = useRef<HTMLDivElement>(null);
  const stageTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedGame(initialGame);
    setActiveStage('rules');
    setSelectedItemId('');
  }, [initialGame]);

  const curriculum = ACADEMY_CURRICULA[selectedGame];
  const playbook = STREAMER_PLAYBOOKS[selectedGame];
  const meta = GAME_META[selectedGame];
  const stats = gameStats[selectedGame];
  const localizedRank = getLocalizedRankTitle(t, stats.rankTitle, stats.elo);
  const openingItems = ACADEMY_OPENINGS[selectedGame];
  const pieceCount = BEGINNER_BOARD_GUIDES[selectedGame].pieces.length;

  const completedSet = useMemo(() => new Set(completedLessons), [completedLessons]);
  const drillsLessonId = `${selectedGame}-streamer-drills`;

  const allDemoItems: FullAcademyItem[] = useMemo(
    () => [...openingItems, ...curriculum.tacticsItems, ...curriculum.endgameItems],
    [openingItems, curriculum.tacticsItems, curriculum.endgameItems]
  );

  const allGameLessonIds = useMemo(
    () => [drillsLessonId, ...allDemoItems.map((i) => i.id)],
    [drillsLessonId, allDemoItems]
  );

  const completedGameLessonsCount = useMemo(
    () => allGameLessonIds.filter((id) => completedSet.has(id)).length,
    [allGameLessonIds, completedSet]
  );

  const activeDemoItem: FullAcademyItem | undefined = useMemo(() => {
    if (allDemoItems.length === 0) return undefined;
    return allDemoItems.find((i) => i.id === selectedItemId) ?? allDemoItems[0];
  }, [allDemoItems, selectedItemId]);

  useEffect(() => {
    if (allDemoItems.length > 0 && !allDemoItems.some((i) => i.id === selectedItemId)) {
      setSelectedItemId(allDemoItems[0].id);
    }
  }, [allDemoItems, selectedItemId]);

  const activeStageIndex = ACADEMY_STAGES.findIndex((s) => s.id === activeStage);
  const prevStageMeta = activeStageIndex > 0 ? ACADEMY_STAGES[activeStageIndex - 1] : null;
  const nextStageMeta =
    activeStageIndex < ACADEMY_STAGES.length - 1 ? ACADEMY_STAGES[activeStageIndex + 1] : null;

  const goToStage = (stageId: AcademyStageId, scrollToTop = true) => {
    const nextIdx = ACADEMY_STAGES.findIndex((s) => s.id === stageId);
    setStageDir(nextIdx >= activeStageIndex ? 'next' : 'prev');
    setActiveStage(stageId);
    if (scrollToTop) {
      window.requestAnimationFrame(() => {
        stageTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const gameName = t(`games.${selectedGame}.name`, { defaultValue: meta.name });
  const gameShortName = t(`games.${selectedGame}.shortName`, { defaultValue: meta.shortName });

  return (
    <div className="flex flex-col gap-3.5 sm:gap-4">
      {/* 1. 8-Game Switcher Grid */}
      <nav
        aria-label={t('academy.selectGameTitle')}
        ref={gameStripRef}
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2"
      >
        {GAME_ORDER.map((g) => {
          const m = GAME_META[g];
          const gName = t(`games.${g}.name`, { defaultValue: m.name });
          const gShort = t(`games.${g}.shortName`, { defaultValue: m.shortName });
          const active = selectedGame === g;
          return (
            <button
              key={g}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                setSelectedGame(g);
                setSelectedItemId('');
                setActiveStage('rules');
              }}
              className={`w-full min-h-[42px] px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-2 min-w-0 ${
                active
                  ? 'btn-imperial-walnut'
                  : 'bg-surface border border-line/90 text-ink hover:border-[#B98635]'
              }`}
            >
              <span
                className={`font-headline text-[13px] shrink-0 w-6 h-6 rounded-md flex items-center justify-center ${
                  active
                    ? 'bg-[#E5BA68]/25 text-[#FCE2A6] border border-[#E5BA68]/45'
                    : 'bg-primary-soft text-primary'
                }`}
              >
                {gShort.slice(0, 1)}
              </span>
              <span className="font-label text-[12.5px] sm:text-[13px] leading-tight truncate">
                {gName}
              </span>
            </button>
          );
        })}
      </nav>

      {/* 2. Unified Game Header + Single Flat 4-Step Learning Bar (Zero Nested Sub-Tabs) */}
      <section
        ref={stageTopRef}
        className="scroll-mt-4 rounded-2xl imperial-card overflow-hidden"
      >
        <div className="relative overflow-hidden imperial-obsidian px-4 py-3 sm:px-5 sm:py-3.5 text-[#FFF6DE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full bg-[radial-gradient(circle,rgba(232,195,114,0.18)_0%,transparent_70%)]"
          />

          <div className="relative z-10 flex items-center gap-3 min-w-0">
            <div className="shrink-0 p-[1.5px] rounded-xl bg-gradient-to-br from-[#ECC774] via-[#B7812D] to-[#6B4817]">
              <img
                src={meta.imageUrl}
                alt={gameName}
                className="w-11 h-11 rounded-[10px] object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2 flex-wrap">
                <h2 className="font-headline text-title-lg sm:text-headline-sm text-[#FFF9E8] leading-tight truncate">
                  {gameName}學堂
                </h2>
                <span className="font-label text-[11.5px] text-[#FCE2A6]/85 whitespace-nowrap tabular-nums">
                  {curriculum.boardSpec} · {pieceCount} 種棋子 · 已修 {completedGameLessonsCount}/{allGameLessonIds.length} 課
                </span>
              </div>
              <p className="font-body text-[12px] text-[#DFCDB0]/90 mt-0.5 truncate">
                照順序四步走完：看懂口訣 → 棋盤試走 → 經典套路 → 實戰上手
              </p>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenGameProfile(selectedGame)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/8 border border-[#E9C479]/40 text-[#FFF6DE] hover:bg-white/15 font-label text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap min-w-0"
            >
              <span className="material-symbols-outlined text-[16px] text-[#FCE2A6] shrink-0">
                military_tech
              </span>
              <span className="truncate">
                {localizedRank} · {stats.elo}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpenGameHub(selectedGame)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl btn-imperial-gold font-label text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap min-w-0"
            >
              <span className="material-symbols-outlined text-[16px] shrink-0">storefront</span>
              <span className="truncate">
                {t('academy.enterHall', { name: gameShortName })}
              </span>
            </button>
          </div>
        </div>

        {/* Single Clear 4-Step Bar */}
        <div
          role="tablist"
          aria-label={t('academy.handbook.tocTitle', { defaultValue: '學習階段' })}
          className="grid grid-cols-4 gap-1.5 p-1.5 sm:p-2 bg-[#EFE6D5] border-t border-[#D8C7A8]/80"
        >
          {ACADEMY_STAGES.map((stage) => {
            const isActive = activeStage === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => goToStage(stage.id, false)}
                className={`relative min-h-[52px] px-1.5 sm:px-3 py-2 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer whitespace-nowrap border ${
                  isActive
                    ? 'bg-gradient-to-b from-[#3B2816] to-[#23160B] border-[#CFA04E]/80 text-[#FCE7B5] font-bold shadow-[0_3px_10px_rgba(32,19,7,0.22)]'
                    : 'bg-transparent border-transparent text-[#6E5B45] hover:text-[#2D1D0F] hover:bg-[#FAF4E8]/80 font-medium'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[19px] shrink-0 ${
                    isActive ? 'material-symbols-filled text-[#F5D388]' : 'text-[#8C775E]'
                  }`}
                >
                  {stage.icon}
                </span>
                <span className="font-label text-[12px] sm:text-label-lg leading-tight">
                  {stage.defaultTitle}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. SINGLE-LAYER STAGE WORKSPACE (NO SUB-TABS) */}
      <div
        key={`${selectedGame}-${activeStage}`}
        className={stageDir === 'next' ? 'animate-academy-next' : 'animate-academy-prev'}
      >
        {/* STEP 1: ONE UNIFIED BEGINNER GUIDE */}
        {activeStage === 'rules' && (
          <StreamerCoachPlaybook
            gameType={selectedGame}
            gameName={gameName}
            playerElo={stats.elo}
            drillsCompleted={completedSet.has(drillsLessonId)}
            onCompleteDrills={() => onCompleteLesson(drillsLessonId)}
            onGoToPieces={() => goToStage('pieces')}
            onGoToPractice={() => goToStage('practice')}
          />
        )}

        {/* STEP 2: INTERACTIVE PIECE SANDBOX */}
        {activeStage === 'pieces' && (
          <InitialBoardExplorer
            gameType={selectedGame}
            settings={settings}
            onStartPractice={onStartPractice}
            defaultBoardMode="open-demo"
            defaultGuideTab="first-piece"
          />
        )}

        {/* STEP 3: ONE ORDERED PLAYLIST OF OPENINGS → TACTICS → ENDGAMES */}
        {activeStage === 'strategy' && activeDemoItem && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <aside className="lg:col-span-4 rounded-2xl imperial-card p-3.5 flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between gap-2 px-0.5">
                <span className="font-headline text-[14.5px] text-ink">
                  精選課程順序（開局 → 戰術 → 殘局）
                </span>
                <span className="font-label text-[11.5px] text-ink-2 tabular-nums shrink-0">
                  共 {allDemoItems.length} 課
                </span>
              </div>

              {/* Mobile: Horizontal snap strip */}
              <div className="flex lg:hidden items-stretch gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-0.5">
                {allDemoItems.map((it, idx) => {
                  const selected = it.id === activeDemoItem.id;
                  const done = completedSet.has(it.id);
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => setSelectedItemId(it.id)}
                      className={`shrink-0 snap-start w-[210px] text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                        selected
                          ? 'btn-imperial-walnut border-gold/60'
                          : 'bg-surface-2/45 border-line/80 text-ink'
                      }`}
                    >
                      <span
                        className={`font-label text-[11px] tabular-nums truncate flex items-center justify-between gap-1 ${
                          selected ? 'text-[#FCE2A6]' : 'text-primary'
                        }`}
                      >
                        <span className="truncate">
                          {String(idx + 1).padStart(2, '0')} · {it.badge}
                        </span>
                        {done && (
                          <span className="material-symbols-outlined text-[15px] text-emerald-500 shrink-0">
                            check_circle
                          </span>
                        )}
                      </span>
                      <span className="font-headline text-[13.5px] leading-snug line-clamp-2">
                        {it.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Desktop: Vertical ordered list */}
              <div className="hidden lg:flex flex-col gap-1.5 max-h-[580px] overflow-y-auto overscroll-contain pr-1">
                {allDemoItems.map((it, idx) => {
                  const selected = it.id === activeDemoItem.id;
                  const done = completedSet.has(it.id);
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => setSelectedItemId(it.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                        selected
                          ? 'btn-imperial-walnut border-gold/60'
                          : 'bg-surface-2/40 border-line/75 text-ink hover:bg-surface-2'
                      }`}
                    >
                      <div className="min-w-0">
                        <div
                          className={`font-label text-[11px] tabular-nums ${
                            selected ? 'text-[#FCE2A6]' : 'text-primary'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')} · {it.badge}
                        </div>
                        <div className="font-headline text-[14px] leading-snug mt-0.5 truncate">
                          {it.title}
                        </div>
                      </div>
                      <span
                        className={`material-symbols-outlined text-[18px] shrink-0 ${
                          done
                            ? selected
                              ? 'text-[#7EE2A8]'
                              : 'text-[#267044]'
                            : selected
                            ? 'text-[#FCE2A6]/90'
                            : 'text-ink-2/45'
                        }`}
                        aria-hidden="true"
                      >
                        {done ? 'check_circle' : 'play_circle'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            <div className="lg:col-span-8 rounded-2xl imperial-card p-4 sm:p-5 flex flex-col gap-4">
              <div className="pb-3 border-b border-line/80">
                <div className="font-label text-caption text-primary">
                  {activeDemoItem.badge} · {curriculum.boardSpec}
                </div>
                <h3 className="font-headline text-headline-sm sm:text-headline-md text-ink mt-0.5">
                  {activeDemoItem.title}
                </h3>
                <p className="font-body text-body-sm sm:text-body-md text-ink-2 mt-1 leading-relaxed">
                  {activeDemoItem.summary}
                </p>
              </div>

              <FullBoardDemoPlayer
                key={`${selectedGame}-${activeDemoItem.id}`}
                gameType={selectedGame}
                item={activeDemoItem}
                settings={settings}
                isCompleted={completedSet.has(activeDemoItem.id)}
                onComplete={() => onCompleteLesson(activeDemoItem.id)}
              />
            </div>
          </section>
        )}

        {/* STEP 4: UNIFIED PRACTICAL PLAY (Direct Practice Launch Bar + Guided Walkthrough Below) */}
        {activeStage === 'practice' && (
          <div className="flex flex-col gap-4">
            {/* Direct Unrated Practice Card with Time Control + Chant Reminder */}
            <section className="rounded-2xl imperial-card p-4 sm:p-5 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-label text-caption text-primary">
                    不計分自由對練 · 不影響排位積分
                  </span>
                  <h3 className="font-headline text-title-lg sm:text-headline-sm text-ink mt-0.5">
                    準備好了？直接跟學堂陪練實戰一盤
                  </h3>
                  <p className="font-body text-body-sm text-ink-2 mt-0.5">
                    上場口訣：「{playbook.mantra}」
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartPractice(selectedGame)}
                  className="min-h-[46px] px-6 py-2.5 rounded-xl btn-imperial-gold font-label text-title-md font-bold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined material-symbols-filled text-[21px]">
                    play_arrow
                  </span>
                  <span>{t('academy.startPracticeNow')}</span>
                </button>
              </div>

              {onSelectTimeControl && (
                <div className="pt-3 border-t border-line/75 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <span className="font-label text-[12.5px] text-ink-2 shrink-0">
                    對局時間：
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 flex-1 max-w-xl">
                    {TIME_CONTROL_PRESETS.map((preset) => {
                      const selected = preset.id === activeTimeControl.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onSelectTimeControl(preset.id)}
                          className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-center transition-all cursor-pointer flex items-center justify-center gap-1 ${
                            selected
                              ? 'bg-gradient-to-b from-[#3B2816] to-[#23160B] border-[#CFA04E]/80 text-[#FCE7B5] font-bold'
                              : 'bg-surface-2/40 border-line text-ink hover:bg-primary-soft/50'
                          }`}
                        >
                          <span className="font-label text-[12px] tabular-nums leading-tight">
                            {t(preset.labelKey, { defaultValue: preset.defaultLabel })}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Guided Walkthrough directly underneath for absolute beginners */}
            <GuidedPlaythroughPlayer
              gameType={selectedGame}
              settings={settings}
              onStartPractice={onStartPractice}
              onOpenPieceGuide={() => goToStage('pieces')}
            />
          </div>
        )}
      </div>

      {/* 4. Quiet Single-Row Stage Progression Bar */}
      <footer className="pt-2 border-t border-line/80 flex items-center justify-between gap-3">
        {prevStageMeta ? (
          <button
            type="button"
            onClick={() => goToStage(prevStageMeta.id)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface hover:bg-surface-2 border border-line text-ink transition-colors cursor-pointer inline-flex items-center gap-1.5 font-label text-label-md whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">arrow_back</span>
            <span>{prevStageMeta.defaultTitle}</span>
          </button>
        ) : (
          <div />
        )}

        {nextStageMeta ? (
          <button
            type="button"
            onClick={() => goToStage(nextStageMeta.id)}
            className="min-h-[44px] px-4 py-2 rounded-xl btn-imperial-walnut font-label text-label-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span>下一步：{nextStageMeta.defaultTitle}</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStartPractice(selectedGame)}
            className="min-h-[44px] px-4 py-2 rounded-xl btn-imperial-gold font-label text-label-md font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">play_arrow</span>
            <span>{t('academy.startPracticeNow')}</span>
          </button>
        )}
      </footer>
    </div>
  );
}
