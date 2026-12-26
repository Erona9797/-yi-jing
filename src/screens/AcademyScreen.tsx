import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FullBoardDemoPlayer } from '../components/FullBoardDemoPlayer';
import { GuidedPlaythroughPlayer } from '../components/GuidedPlaythroughPlayer';
import { InitialBoardExplorer } from '../components/InitialBoardExplorer';
import { ZeroBasisRulesLesson } from '../components/ZeroBasisRulesLesson';
import { ACADEMY_CURRICULA } from '../data/academyCurricula';
import type { FullAcademyItem } from '../data/academyFullTypes';
import { ACADEMY_OPENINGS } from '../data/academyOpenings';
import { BEGINNER_BOARD_GUIDES } from '../data/beginnerBoardGuide';
import { GAME_META, GAME_ORDER } from '../data/initialData';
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
type RulesSubTab = 'basics' | 'special' | 'glossary';
type StrategyFilter = 'all' | 'openings' | 'tactics' | 'endgame';
type PracticeMode = 'guided' | 'bot';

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
    stepNum: '01',
    titleKey: 'academy.stages.rules',
    defaultTitle: '入門規則',
    icon: 'menu_book',
  },
  {
    id: 'pieces',
    stepNum: '02',
    titleKey: 'academy.stages.pieces',
    defaultTitle: '棋子試走',
    icon: 'grid_on',
  },
  {
    id: 'strategy',
    stepNum: '03',
    titleKey: 'academy.stages.strategy',
    defaultTitle: '開局戰術',
    icon: 'swords',
  },
  {
    id: 'practice',
    stepNum: '04',
    titleKey: 'academy.stages.practice',
    defaultTitle: '實戰演練',
    icon: 'school',
  },
];

export function AcademyScreen({
  gameStats,
  settings,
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
  const [rulesSubTab, setRulesSubTab] = useState<RulesSubTab>('basics');
  const [strategyFilter, setStrategyFilter] = useState<StrategyFilter>('all');
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('guided');
  const [selectedItemId, setSelectedItemId] = useState<string>('');

  const gameStripRef = useRef<HTMLDivElement>(null);
  const stageTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedGame(initialGame);
    setActiveStage('rules');
    setRulesSubTab('basics');
    setStrategyFilter('all');
    setSelectedItemId('');
  }, [initialGame]);

  const curriculum = ACADEMY_CURRICULA[selectedGame];
  const meta = GAME_META[selectedGame];
  const stats = gameStats[selectedGame];
  const localizedRank = getLocalizedRankTitle(t, stats.rankTitle, stats.elo);
  const openingItems = ACADEMY_OPENINGS[selectedGame];
  const pieceCount = BEGINNER_BOARD_GUIDES[selectedGame].pieces.length;

  const strategyItems = useMemo(() => {
    if (strategyFilter === 'openings') return openingItems;
    if (strategyFilter === 'tactics') return curriculum.tacticsItems;
    if (strategyFilter === 'endgame') return curriculum.endgameItems;
    return [...openingItems, ...curriculum.tacticsItems, ...curriculum.endgameItems];
  }, [openingItems, curriculum.tacticsItems, curriculum.endgameItems, strategyFilter]);

  const activeDemoItems: FullAcademyItem[] = useMemo(() => {
    if (activeStage === 'strategy') return strategyItems;
    return [];
  }, [activeStage, strategyItems]);

  const activeDemoItem: FullAcademyItem | undefined = useMemo(() => {
    if (activeDemoItems.length === 0) return undefined;
    return activeDemoItems.find((i) => i.id === selectedItemId) ?? activeDemoItems[0];
  }, [activeDemoItems, selectedItemId]);

  useEffect(() => {
    if (activeDemoItems.length > 0 && !activeDemoItems.some((i) => i.id === selectedItemId)) {
      setSelectedItemId(activeDemoItems[0].id);
    }
  }, [activeDemoItems, selectedItemId]);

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
      {/* 1. Balanced 8-Game Switcher Grid (2x4 mobile, 4x2 tablet/desktop — zero orphans or clipping) */}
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
                setStrategyFilter('all');
                setRulesSubTab('basics');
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

      {/* 2. Unified Slim Game Header + 4-Step Learning Navigation */}
      <section
        ref={stageTopRef}
        className="scroll-mt-4 rounded-2xl imperial-card overflow-hidden"
      >
        {/* Slim Imperial Header Strip */}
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
                <span className="font-label text-[11.5px] text-[#FCE2A6]/85 whitespace-nowrap">
                  {curriculum.boardSpec} · {pieceCount} 種棋子
                </span>
              </div>
              <p className="font-body text-[12px] text-[#DFCDB0]/90 mt-0.5 truncate">
                規則 → 試走 → 戰術 → 實戰，按步驟輕鬆上手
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

        {/* Clean 4-Step Learning Tab Bar */}
        <div
          role="tablist"
          aria-label={t('academy.handbook.tocTitle', { defaultValue: '學習階段' })}
          className="grid grid-cols-4 bg-surface border-t border-line/70"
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
                className={`relative min-h-[52px] px-1.5 sm:px-3 py-2.5 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-primary-soft/55 text-primary font-semibold'
                    : 'text-ink-2 hover:text-ink hover:bg-surface-2/40'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[19px] shrink-0 ${
                    isActive ? 'material-symbols-filled text-primary' : 'text-ink-2/80'
                  }`}
                >
                  {stage.icon}
                </span>
                <span className="font-label text-[12px] sm:text-label-lg leading-tight">
                  {t(stage.titleKey, { defaultValue: stage.defaultTitle })}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-primary"
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. FOCUSED SINGLE-STAGE WORKSPACE */}
      <div
        key={`${selectedGame}-${activeStage}`}
        className={stageDir === 'next' ? 'animate-academy-next' : 'animate-academy-prev'}
      >
        {/* STAGE 1: UNIFIED RULES HANDBOOK (Basics + Special Rules + Glossary) */}
        {activeStage === 'rules' && (
          <div className="flex flex-col gap-3">
            <div
              role="tablist"
              aria-label="規則分類"
              className="grid grid-cols-3 sm:inline-flex sm:self-start p-1 rounded-xl bg-surface border border-line gap-1"
            >
              {(
                [
                  { id: 'basics' as RulesSubTab, label: '基本玩法' },
                  { id: 'special' as RulesSubTab, label: '特殊與禁忌' },
                  { id: 'glossary' as RulesSubTab, label: '術語辭典' },
                ] as const
              ).map((tab) => {
                const active = rulesSubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setRulesSubTab(tab.id)}
                    className={`min-h-[38px] px-3 sm:px-4 py-1.5 rounded-lg font-label text-[13px] transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'btn-imperial-walnut shadow-xs'
                        : 'text-ink-2 hover:text-ink hover:bg-surface-2/60'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {rulesSubTab === 'basics' && (
              <ZeroBasisRulesLesson
                gameType={selectedGame}
                section="chapter1"
                onContinueNextStage={() => setRulesSubTab('special')}
                nextStageLabel="看特殊規則與禁忌"
              />
            )}

            {rulesSubTab === 'special' && (
              <ZeroBasisRulesLesson
                gameType={selectedGame}
                section="chapter3-rules"
                onContinueNextStage={() => goToStage('pieces')}
                nextStageLabel="進入棋子試走"
              />
            )}

            {rulesSubTab === 'glossary' && (
              <ZeroBasisRulesLesson gameType={selectedGame} section="appendix" />
            )}
          </div>
        )}

        {/* STAGE 2: INTERACTIVE PIECE GUIDE & SANDBOX */}
        {activeStage === 'pieces' && (
          <InitialBoardExplorer
            gameType={selectedGame}
            settings={settings}
            onStartPractice={onStartPractice}
            defaultBoardMode="open-demo"
            defaultGuideTab="first-piece"
          />
        )}

        {/* STAGE 3: OPENINGS, TACTICS & ENDGAME STUDIES */}
        {activeStage === 'strategy' && activeDemoItem && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Compact Filter + Topic Picker (Horizontal rail on mobile, sidebar on desktop) */}
            <aside className="lg:col-span-4 rounded-2xl imperial-card p-3.5 flex flex-col gap-2.5">
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-surface-2/70 border border-line/70">
                {(
                  [
                    { id: 'all' as StrategyFilter, label: t('common.all', { defaultValue: '全部' }) },
                    {
                      id: 'openings' as StrategyFilter,
                      label: t('academy.handbook.filterOpenings', { defaultValue: '開局' }),
                    },
                    {
                      id: 'tactics' as StrategyFilter,
                      label: t('academy.handbook.filterTactics', { defaultValue: '戰術' }),
                    },
                    {
                      id: 'endgame' as StrategyFilter,
                      label: t('academy.handbook.filterEndgame', { defaultValue: '殘局' }),
                    },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStrategyFilter(f.id)}
                    className={`min-h-[36px] px-1.5 py-1 rounded-lg font-label text-[12px] transition-all cursor-pointer truncate ${
                      strategyFilter === f.id
                        ? 'bg-primary text-on-primary shadow-xs'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Mobile: Compact horizontal snap rail so the board stays immediately visible */}
              <div className="flex lg:hidden items-stretch gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-0.5">
                {activeDemoItems.map((it, idx) => {
                  const selected = it.id === activeDemoItem.id;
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
                        className={`font-label text-[11px] tabular-nums truncate ${
                          selected ? 'text-[#FCE2A6]' : 'text-primary'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')} · {it.badge}
                      </span>
                      <span className="font-headline text-[13.5px] leading-snug line-clamp-2">
                        {it.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Desktop: Vertical scrollable curriculum list */}
              <div className="hidden lg:flex flex-col gap-1.5 max-h-[560px] overflow-y-auto overscroll-contain pr-1">
                {activeDemoItems.map((it, idx) => {
                  const selected = it.id === activeDemoItem.id;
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
                          selected ? 'text-[#FCE2A6]/90' : 'text-ink-2/45'
                        }`}
                        aria-hidden="true"
                      >
                        play_circle
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Main Board Player Stage */}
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
                isCompleted={false}
                onComplete={() => onCompleteLesson(activeDemoItem.id)}
              />
            </div>
          </section>
        )}

        {/* STAGE 4: PRACTICAL PLAY (Compact 2-Way Switch: Guided vs Free AI) */}
        {activeStage === 'practice' && (
          <div className="flex flex-col gap-3">
            <div
              role="tablist"
              aria-label="實戰演練模式"
              className="grid grid-cols-2 sm:inline-flex sm:self-start p-1 rounded-xl bg-surface border border-line gap-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={practiceMode === 'guided'}
                onClick={() => setPracticeMode('guided')}
                className={`min-h-[40px] px-3.5 sm:px-4 py-1.5 rounded-lg font-label text-[13px] inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  practiceMode === 'guided'
                    ? 'btn-imperial-walnut shadow-xs'
                    : 'text-ink-2 hover:text-ink hover:bg-surface-2/60'
                }`}
              >
                <span className="material-symbols-outlined text-[17px]">school</span>
                <span>{t('academy.practiceModes.guided', { defaultValue: '手把手引導實戰' })}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={practiceMode === 'bot'}
                onClick={() => setPracticeMode('bot')}
                className={`min-h-[40px] px-3.5 sm:px-4 py-1.5 rounded-lg font-label text-[13px] inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  practiceMode === 'bot'
                    ? 'btn-imperial-walnut shadow-xs'
                    : 'text-ink-2 hover:text-ink hover:bg-surface-2/60'
                }`}
              >
                <span className="material-symbols-outlined text-[17px]">smart_toy</span>
                <span>{t('academy.practiceModes.bot', { defaultValue: 'AI 不扣分對練' })}</span>
              </button>
            </div>

            {practiceMode === 'guided' ? (
              <GuidedPlaythroughPlayer
                gameType={selectedGame}
                settings={settings}
                onStartPractice={onStartPractice}
                onOpenPieceGuide={() => goToStage('pieces')}
              />
            ) : (
              <section className="rounded-2xl imperial-card p-4 sm:p-6 flex flex-col gap-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-line/80">
                  <div className="min-w-0">
                    <span className="font-label text-caption text-primary">
                      {t('academy.practiceBadge')}
                    </span>
                    <h3 className="font-headline text-headline-sm sm:text-headline-md text-ink mt-0.5">
                      {t('academy.practiceHeading', { name: gameName })}
                    </h3>
                    <p className="font-body text-body-sm sm:text-body-md text-ink-2 mt-1 max-w-[60ch] leading-relaxed">
                      {t('academy.practiceDesc', { boardSpec: curriculum.boardSpec })}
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
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-ink inline-flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[17px] text-primary">
                          schedule
                        </span>
                        <span>{t('timeControl.title', { defaultValue: '對局時間設定' })}</span>
                      </span>
                      <span className="font-label text-caption text-primary tabular-nums">
                        {t(activeTimeControl.labelKey, {
                          defaultValue: activeTimeControl.defaultLabel,
                        })}{' '}
                        ·{' '}
                        {t(activeTimeControl.subKey, {
                          defaultValue: activeTimeControl.defaultSub,
                        })}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {TIME_CONTROL_PRESETS.map((preset) => {
                        const selected = preset.id === activeTimeControl.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => onSelectTimeControl(preset.id)}
                            className={`min-h-[46px] px-2.5 py-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                              selected
                                ? 'btn-imperial-walnut border-gold/60'
                                : 'bg-surface-2/40 border-line text-ink hover:bg-primary-soft/50'
                            }`}
                          >
                            <span className="font-label text-label-md font-bold tabular-nums leading-tight">
                              {t(preset.labelKey, { defaultValue: preset.defaultLabel })}
                            </span>
                            <span
                              className={`font-body text-[11px] tabular-nums leading-tight ${
                                selected ? 'text-[#FCE2A6]' : 'text-ink-2'
                              }`}
                            >
                              {t(preset.subKey, { defaultValue: preset.defaultSub })}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-line/80 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-headline text-title-md text-ink flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-primary text-[19px]">
                        tips_and_updates
                      </span>
                      <span>{t('academy.coachTipsTitle')}</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setStrategyFilter('openings');
                        goToStage('strategy');
                      }}
                      className="font-label text-caption text-primary hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {t('academy.learnOpeningsFirst')} →
                    </button>
                  </div>
                  <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5">
                    {curriculum.practiceCoachTips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 py-1">
                        <span className="w-5 h-5 rounded-md bg-primary-soft text-primary font-label text-[11px] flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                          {idx + 1}
                        </span>
                        <p className="font-body text-body-sm text-ink leading-relaxed">{tip}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              </section>
            )}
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
            <span>
              {t(prevStageMeta.titleKey, { defaultValue: prevStageMeta.defaultTitle })}
            </span>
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
            <span>
              下一步：{t(nextStageMeta.titleKey, { defaultValue: nextStageMeta.defaultTitle })}
            </span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStartPractice(selectedGame)}
            className="min-h-[44px] px-4 py-2 rounded-xl btn-imperial-gold font-label text-label-md font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">smart_toy</span>
            <span>{t('academy.startPracticeNow')}</span>
          </button>
        )}
      </footer>
    </div>
  );
}
