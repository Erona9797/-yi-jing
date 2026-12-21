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

type HandbookChapterId =
  | 'ch1-basics'
  | 'ch2-pieces'
  | 'ch3-special'
  | 'ch4-strategy'
  | 'ch5-practice'
  | 'ch6-appendix';

type StrategyFilter = 'all' | 'openings' | 'tactics' | 'endgame';
type PracticeStep = 'guided' | 'bot';

interface HandbookChapterMeta {
  id: HandbookChapterId;
  numKey: string;
  defaultNum: string;
  titleKey: string;
  defaultTitle: string;
  descKey: string;
  defaultDesc: string;
  goalKey: string;
  defaultGoal: string;
  icon: string;
}

const HANDBOOK_CHAPTERS: HandbookChapterMeta[] = [
  {
    id: 'ch1-basics',
    numKey: 'academy.handbook.ch1Num',
    defaultNum: '第 1 章',
    titleKey: 'academy.handbook.ch1Title',
    defaultTitle: '認識棋盤與玩法',
    descKey: 'academy.handbook.ch1Desc',
    defaultDesc: '先看懂棋盤結構、行棋順序與勝負判定',
    goalKey: 'academy.handbook.ch1Goal',
    defaultGoal: '從零開始認識這項棋類的棋盤長相、誰先走、以及怎麼樣才算贏棋或和局。',
    icon: 'menu_book',
  },
  {
    id: 'ch2-pieces',
    numKey: 'academy.handbook.ch2Num',
    defaultNum: '第 2 章',
    titleKey: 'academy.handbook.ch2Title',
    defaultTitle: '棋子走法全圖解',
    descKey: 'academy.handbook.ch2Desc',
    defaultDesc: '逐顆學每個棋子怎麼走、怎麼吃並實際試走',
    goalKey: 'academy.handbook.ch2Goal',
    defaultGoal: '點選任一棋子即可直接看圖示範與走法說明，也能切到自由試走棋盤動手擺弄。',
    icon: 'grid_on',
  },
  {
    id: 'ch3-special',
    numKey: 'academy.handbook.ch3Num',
    defaultNum: '第 3 章',
    titleKey: 'academy.handbook.ch3Title',
    defaultTitle: '特殊規則與禁忌',
    descKey: 'academy.handbook.ch3Desc',
    defaultDesc: '認識各棋種最容易混淆的特殊規則與常見禁手',
    goalKey: 'academy.handbook.ch3Goal',
    defaultGoal: '用連貫動畫一次看懂新手最容易混淆的特殊規則、升變或犯規禁手。',
    icon: 'gavel',
  },
  {
    id: 'ch4-strategy',
    numKey: 'academy.handbook.ch4Num',
    defaultNum: '第 4 章',
    titleKey: 'academy.handbook.ch4Title',
    defaultTitle: '開局與戰術殘局',
    descKey: 'academy.handbook.ch4Desc',
    defaultDesc: '瀏覽經典開局佈局、中盤吃子戰術與殘局殺招',
    goalKey: 'academy.handbook.ch4Goal',
    defaultGoal: '熟悉規則後，可自由挑選經典開局陣型、中盤實戰戰術或殘局定勝法觀摩。',
    icon: 'swords',
  },
  {
    id: 'ch5-practice',
    numKey: 'academy.handbook.ch5Num',
    defaultNum: '第 5 章',
    titleKey: 'academy.handbook.ch5Title',
    defaultTitle: '手把手實戰演練',
    descKey: 'academy.handbook.ch5Desc',
    defaultDesc: '先由教練引導走完一局，再自由與 AI 對練',
    goalKey: 'academy.handbook.ch5Goal',
    defaultGoal: '兩階段銜接實戰：先跟著教練提示走完標準對局，熟悉後再進入不扣分 AI 自由對練。',
    icon: 'school',
  },
  {
    id: 'ch6-appendix',
    numKey: 'academy.handbook.ch6Num',
    defaultNum: '附錄',
    titleKey: 'academy.handbook.ch6Title',
    defaultTitle: '術語辭典',
    descKey: 'academy.handbook.ch6Desc',
    defaultDesc: '新手常聽棋壇名詞白話解說，需要時隨時翻查',
    goalKey: 'academy.handbook.ch6Goal',
    defaultGoal: '對局或複盤時遇到不熟的術語，隨時回來翻查白話解釋與實戰畫面。',
    icon: 'translate',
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
  const [activeChapter, setActiveChapter] = useState<HandbookChapterId>('ch1-basics');
  const [chapterDir, setChapterDir] = useState<'next' | 'prev'>('next');
  const [strategyFilter, setStrategyFilter] = useState<StrategyFilter>('all');
  const [practiceStep, setPracticeStep] = useState<PracticeStep>('guided');
  const [selectedItemId, setSelectedItemId] = useState<string>('');

  const gameStripRef = useRef<HTMLDivElement>(null);
  const chapterTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedGame(initialGame);
    setActiveChapter('ch1-basics');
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
    if (activeChapter === 'ch4-strategy') return strategyItems;
    return [];
  }, [activeChapter, strategyItems]);

  const activeDemoItem: FullAcademyItem | undefined = useMemo(() => {
    if (activeDemoItems.length === 0) return undefined;
    return activeDemoItems.find((i) => i.id === selectedItemId) ?? activeDemoItems[0];
  }, [activeDemoItems, selectedItemId]);

  useEffect(() => {
    if (activeDemoItems.length > 0 && !activeDemoItems.some((i) => i.id === selectedItemId)) {
      setSelectedItemId(activeDemoItems[0].id);
    }
  }, [activeDemoItems, selectedItemId]);

  const activeChapterIndex = HANDBOOK_CHAPTERS.findIndex((c) => c.id === activeChapter);
  const currentChapterMeta = HANDBOOK_CHAPTERS[activeChapterIndex] ?? HANDBOOK_CHAPTERS[0];
  const prevChapterMeta = activeChapterIndex > 0 ? HANDBOOK_CHAPTERS[activeChapterIndex - 1] : null;
  const nextChapterMeta =
    activeChapterIndex < HANDBOOK_CHAPTERS.length - 1
      ? HANDBOOK_CHAPTERS[activeChapterIndex + 1]
      : null;

  const goToChapter = (chapterId: HandbookChapterId, scrollToHeader = true) => {
    const nextIdx = HANDBOOK_CHAPTERS.findIndex((c) => c.id === chapterId);
    setChapterDir(nextIdx >= activeChapterIndex ? 'next' : 'prev');
    setActiveChapter(chapterId);
    if (scrollToHeader) {
      window.requestAnimationFrame(() => {
        chapterTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const renderDemoWorkspace = (sidebarTitle: string, showStrategyFilter: boolean) => {
    if (!activeDemoItem) return null;
    return (
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Sidebar: Topic Selector */}
        <aside className="lg:col-span-4 rounded-2xl imperial-card p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-1 pb-2 border-b border-line/80">
            <h4 className="font-headline text-title-md text-ink">{sidebarTitle}</h4>
          </div>

          {showStrategyFilter && (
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
          )}

          <div className="flex flex-col gap-1.5 max-h-[320px] lg:max-h-[540px] overflow-y-auto overscroll-contain pr-1 pb-5">
            {activeDemoItems.map((it, idx) => {
              const selected = it.id === activeDemoItem.id;
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => setSelectedItemId(it.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                    selected
                      ? 'btn-imperial-walnut border-gold/60'
                      : 'bg-surface-2/45 border-line/80 text-ink hover:bg-surface-2'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`font-label text-caption tabular-nums ${
                        selected ? 'text-[#FCE2A6]' : 'text-primary'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')} · {it.badge}
                    </div>
                    <div className="font-headline text-[14px] sm:text-body-lg leading-snug mt-0.5">
                      {it.title}
                    </div>
                  </div>
                  <span
                    className={`material-symbols-outlined text-[20px] shrink-0 mt-0.5 ${
                      selected ? 'text-[#FCE2A6]/85' : 'text-ink-2/50'
                    }`}
                    aria-hidden="true"
                  >
                    play_circle
                  </span>
                </button>
              );
            })}
            <div aria-hidden="true" className="h-2 shrink-0" />
          </div>
        </aside>

        {/* Right Main Stage: Full-Size Animated Board Player */}
        <div className="lg:col-span-8 rounded-2xl imperial-card p-4 sm:p-5 flex flex-col gap-4">
          <div className="pb-3 border-b border-line/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-caption text-primary">
                {activeDemoItem.badge} · {curriculum.boardSpec}
              </span>
            </div>
            <h4 className="font-headline text-headline-md text-ink mt-1">
              {activeDemoItem.title}
            </h4>
            <p className="font-body text-body-md text-ink-2 mt-1 leading-relaxed">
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

          <div className="rounded-xl bg-surface-2/70 border border-line px-4 py-3 flex items-start gap-2.5">
            <span className="material-symbols-outlined text-primary text-[20px] shrink-0 mt-0.5">
              lightbulb
            </span>
            <div>
              <span className="font-label text-label-md text-primary mr-1.5">
                {t('academy.sidebar.keyTakeaway')}
              </span>
              <span className="font-body text-body-sm sm:text-body-md text-ink">
                {activeDemoItem.keyTakeaway}
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {/* 1. Compact Single-Row Horizontal Sliding Game Selector */}
      <section aria-label={t('academy.selectGameTitle')}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
            />
            <h2 className="font-headline text-headline-sm text-ink truncate">
              {t('academy.selectGameTitle')}
            </h2>
          </div>
          <span className="font-label text-[11px] sm:text-label-md text-gold-deep shrink-0">
            {t('academy.fullBoardTag')}
          </span>
        </div>

        <div
          ref={gameStripRef}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1"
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
                onClick={() => {
                  setSelectedGame(g);
                  setSelectedItemId('');
                  setStrategyFilter('all');
                  setActiveChapter('ch1-basics');
                }}
                className={`shrink-0 snap-start min-h-[44px] px-3 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-2.5 whitespace-nowrap ${
                  active
                    ? 'btn-imperial-walnut'
                    : 'imperial-card text-ink hover:border-[#B98635]'
                }`}
              >
                <span
                  className={`font-headline text-[14px] shrink-0 w-7 h-7 rounded-lg flex items-center justify-center ${
                    active
                      ? 'bg-[#E5BA68]/25 text-[#FCE2A6] border border-[#E5BA68]/45'
                      : 'bg-primary-soft text-primary'
                  }`}
                >
                  {gShort.slice(0, 1)}
                </span>
                <span className="font-label text-[13px] sm:text-label-lg leading-tight">
                  {gName}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Selected Game Overview Imperial Banner */}
      <section className="relative overflow-hidden rounded-2xl imperial-obsidian p-4 sm:p-5 text-[#FFF6DE] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-12 w-56 h-56 rounded-full bg-[radial-gradient(circle,rgba(232,195,114,0.2)_0%,transparent_70%)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2 w-3.5 h-3.5 border-t border-l border-[#E9C479]/65 rounded-tl-sm"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 w-3.5 h-3.5 border-b border-r border-[#E9C479]/65 rounded-br-sm"
        />

        <div className="relative z-10 flex items-start gap-3.5 min-w-0">
          <div className="shrink-0 p-[2px] rounded-xl bg-gradient-to-br from-[#ECC774] via-[#B7812D] to-[#6B4817] shadow-md">
            <img
              src={meta.imageUrl}
              alt={t(`games.${selectedGame}.name`, { defaultValue: meta.name })}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-[10px] object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-headline text-headline-md text-[#FFF9E8] leading-snug">
                {t('academy.handbook.manualTitle', {
                  name: t(`games.${selectedGame}.name`, { defaultValue: meta.name }),
                  defaultValue: `${t(`games.${selectedGame}.name`, { defaultValue: meta.name })}・互動動畫學堂`,
                })}
              </h3>
              <span className="font-label text-[11px] text-[#FCE2A6]/90">
                · {curriculum.boardSpec}
              </span>
            </div>
            <p className="font-body text-body-sm sm:text-body-md text-[#DFCDB0] mt-1 leading-relaxed">
              {t('academy.handbook.manualSubtitle', {
                defaultValue: '用連續動畫一步步看懂棋盤、走法與實戰技巧，邊看邊點直接上手。',
              })}
            </p>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenGameProfile(selectedGame)}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-white/8 border border-[#E9C479]/45 text-[#FFF6DE] hover:bg-white/15 font-label text-[12px] sm:text-label-md inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap min-w-0"
          >
            <span className="material-symbols-outlined text-[17px] text-[#FCE2A6] shrink-0">
              military_tech
            </span>
            <span className="truncate">
              {localizedRank} · {stats.elo}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onOpenGameHub(selectedGame)}
            className="min-h-[42px] px-3 py-2 rounded-xl btn-imperial-gold font-label text-[12px] sm:text-label-md font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap min-w-0"
          >
            <span className="material-symbols-outlined text-[17px] shrink-0">storefront</span>
            <span className="truncate">
              {t('academy.enterHall', {
                name: t(`games.${selectedGame}.shortName`, { defaultValue: meta.shortName }),
              })}
            </span>
          </button>
        </div>
      </section>

      {/* 3. FREE-BROWSE CHAPTER DIRECTORY (Zero completion pressure, no checkmarks) */}
      <nav
        aria-label={t('academy.handbook.tocTitle', { defaultValue: '章節目錄' })}
        className="rounded-2xl imperial-card p-3.5 sm:p-4 flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-primary text-[19px] shrink-0">
              menu_book
            </span>
            <h3 className="font-headline text-title-md text-ink">
              {t('academy.handbook.tocTitle', { defaultValue: '章節目錄' })}
            </h3>
            <span className="hidden sm:inline font-body text-body-sm text-ink-2">
              — {t('academy.handbook.tocHint', { defaultValue: '自由點選想看的章節，需要時隨時翻閱' })}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2">
          {HANDBOOK_CHAPTERS.map((ch) => {
            const isActive = activeChapter === ch.id;
            const metaNote =
              ch.id === 'ch2-pieces'
                ? t('academy.handbook.piecesCount', {
                    count: pieceCount,
                    defaultValue: `${pieceCount} 種棋子`,
                  })
                : null;

            return (
              <button
                key={ch.id}
                type="button"
                aria-current={isActive ? 'step' : undefined}
                onClick={() => goToChapter(ch.id, false)}
                className={`text-left p-3 rounded-xl border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-1.5 min-h-[92px] hover:-translate-y-0.5 ${
                  isActive
                    ? 'btn-imperial-walnut border-gold/60 shadow-sm'
                    : 'bg-surface-2/45 border-line/80 text-ink hover:bg-surface-2 hover:border-[#B98635]/70'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`font-label text-[11px] tracking-wide ${
                      isActive ? 'text-[#FCE2A6]' : 'text-primary'
                    }`}
                  >
                    {t(ch.numKey, { defaultValue: ch.defaultNum })}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {metaNote && (
                      <span
                        className={`font-label text-[11px] tabular-nums ${
                          isActive ? 'text-[#F5DFAF]' : 'text-ink-2'
                        }`}
                      >
                        {metaNote}
                      </span>
                    )}
                    <span
                      className={`material-symbols-outlined text-[16px] ${
                        isActive
                          ? 'material-symbols-filled text-[#FCE2A6]'
                          : 'text-primary/85'
                      }`}
                    >
                      {ch.icon}
                    </span>
                  </div>
                </div>

                <div>
                  <div
                    className={`font-headline text-[14px] leading-snug ${
                      isActive ? 'text-[#FFF9E8]' : 'text-ink'
                    }`}
                  >
                    {t(ch.titleKey, { defaultValue: ch.defaultTitle })}
                  </div>
                  <p
                    className={`font-body text-[11.5px] leading-snug mt-1 line-clamp-2 ${
                      isActive ? 'text-[#EDE0C4]' : 'text-ink-2'
                    }`}
                  >
                    {t(ch.descKey, { defaultValue: ch.defaultDesc })}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </nav>

      {/* 4. CURRENT CHAPTER HEADER */}
      <div
        ref={chapterTopRef}
        className="scroll-mt-4 rounded-2xl bg-surface border border-line px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-label text-caption text-primary">
              {t(currentChapterMeta.numKey, { defaultValue: currentChapterMeta.defaultNum })}
            </span>
            <span className="text-line-strong">·</span>
            <span className="font-label text-caption text-ink-2">
              {t(`games.${selectedGame}.name`, { defaultValue: meta.name })}
            </span>
          </div>
          <h3 className="font-headline text-headline-sm sm:text-headline-md text-ink mt-0.5 leading-snug">
            {t(currentChapterMeta.titleKey, { defaultValue: currentChapterMeta.defaultTitle })}
          </h3>
          <p className="font-body text-body-sm sm:text-body-md text-ink-2 mt-1 leading-relaxed">
            {t(currentChapterMeta.goalKey, { defaultValue: currentChapterMeta.defaultGoal })}
          </p>
        </div>
      </div>

      {/* 5. CHAPTER WORKSPACE CONTENT (Animated Continuous Stage Container) */}
      <div
        key={`${selectedGame}-${activeChapter}`}
        className={chapterDir === 'next' ? 'animate-academy-next' : 'animate-academy-prev'}
      >
        {/* CHAPTER 1: Continuous Animated Story Theater */}
        {activeChapter === 'ch1-basics' && (
          <ZeroBasisRulesLesson
            gameType={selectedGame}
            section="chapter1"
            onContinueNextStage={() => goToChapter('ch2-pieces')}
            nextStageLabel={`下一章：${t('academy.handbook.ch2Title', { defaultValue: '棋子走法全圖解' })}`}
          />
        )}

        {/* CHAPTER 2: Piece-by-Piece Interactive Board Explorer Only */}
        {activeChapter === 'ch2-pieces' && (
          <InitialBoardExplorer
            gameType={selectedGame}
            settings={settings}
            onStartPractice={onStartPractice}
            defaultBoardMode="open-demo"
            defaultGuideTab="first-piece"
          />
        )}

        {/* CHAPTER 3: Special Rules & Beginner Pitfalls (Unique Animated Story Theater) */}
        {activeChapter === 'ch3-special' && (
          <ZeroBasisRulesLesson
            gameType={selectedGame}
            section="chapter3-rules"
            onContinueNextStage={() => goToChapter('ch4-strategy')}
            nextStageLabel={`下一章：${t('academy.handbook.ch4Title', { defaultValue: '開局與戰術殘局' })}`}
          />
        )}

        {/* CHAPTER 4: Openings, Midgame Tactics & Endgame Studies */}
        {activeChapter === 'ch4-strategy' && (
          <div className="flex flex-col gap-4">
            {renderDemoWorkspace(
              t('academy.handbook.strategySidebarTitle', {
                defaultValue: '開局、戰術與殘局課表',
              }),
              true
            )}
          </div>
        )}

      {/* CHAPTER 5: Step-by-Step Practical Play (Step A Guided -> Step B Free AI) */}
      {activeChapter === 'ch5-practice' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPracticeStep('guided')}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                practiceStep === 'guided'
                  ? 'btn-imperial-walnut border-gold/60 shadow-sm'
                  : 'imperial-card text-ink hover:border-[#B98635]'
              }`}
            >
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  practiceStep === 'guided'
                    ? 'bg-[#E5BA68]/20 text-[#FCE2A6] border border-[#E5BA68]/45'
                    : 'bg-primary-soft text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[22px]">school</span>
              </span>
              <div className="min-w-0">
                <div
                  className={`font-label text-caption ${
                    practiceStep === 'guided' ? 'text-[#FCE2A6]' : 'text-primary'
                  }`}
                >
                  {t('academy.handbook.stepALabel', { defaultValue: '步驟 A · 新手首選' })}
                </div>
                <div
                  className={`font-headline text-title-md mt-0.5 ${
                    practiceStep === 'guided' ? 'text-[#FFF9E8]' : 'text-ink'
                  }`}
                >
                  {t('academy.practiceModes.guided', { defaultValue: '教練手把手引導實戰' })}
                </div>
                <p
                  className={`font-body text-body-sm mt-1 leading-relaxed ${
                    practiceStep === 'guided' ? 'text-[#EDE0C4]' : 'text-ink-2'
                  }`}
                >
                  {t('academy.handbook.stepADesc', {
                    defaultValue: '每一步棋盤都會標出推薦落點與解說，陪你從頭到尾完整走完第一局。',
                  })}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPracticeStep('bot')}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                practiceStep === 'bot'
                  ? 'btn-imperial-walnut border-gold/60 shadow-sm'
                  : 'imperial-card text-ink hover:border-[#B98635]'
              }`}
            >
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  practiceStep === 'bot'
                    ? 'bg-[#E5BA68]/20 text-[#FCE2A6] border border-[#E5BA68]/45'
                    : 'bg-primary-soft text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[22px]">smart_toy</span>
              </span>
              <div className="min-w-0">
                <div
                  className={`font-label text-caption ${
                    practiceStep === 'bot' ? 'text-[#FCE2A6]' : 'text-primary'
                  }`}
                >
                  {t('academy.handbook.stepBLabel', { defaultValue: '步驟 B · 自由實戰' })}
                </div>
                <div
                  className={`font-headline text-title-md mt-0.5 ${
                    practiceStep === 'bot' ? 'text-[#FFF9E8]' : 'text-ink'
                  }`}
                >
                  {t('academy.practiceModes.bot', { defaultValue: 'AI 不扣分自由對練' })}
                </div>
                <p
                  className={`font-body text-body-sm mt-1 leading-relaxed ${
                    practiceStep === 'bot' ? 'text-[#EDE0C4]' : 'text-ink-2'
                  }`}
                >
                  {t('academy.handbook.stepBDesc', {
                    defaultValue: '已經熟悉走法與勝負規則後，直接和 AI 打完整對局，不計算段位積分。',
                  })}
                </p>
              </div>
            </button>
          </div>

          {practiceStep === 'guided' ? (
            <GuidedPlaythroughPlayer
              gameType={selectedGame}
              settings={settings}
              onStartPractice={onStartPractice}
              onOpenPieceGuide={() => goToChapter('ch2-pieces')}
            />
          ) : (
            <section className="rounded-2xl imperial-card p-4 sm:p-6 flex flex-col gap-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-line/80">
                <div>
                  <span className="font-label text-caption text-primary">
                    {t('academy.practiceBadge')}
                  </span>
                  <h4 className="font-headline text-headline-md text-ink mt-1">
                    {t('academy.practiceHeading', {
                      name: t(`games.${selectedGame}.name`, { defaultValue: meta.name }),
                    })}
                  </h4>
                  <p className="font-body text-body-md text-ink-2 mt-1 max-w-[640px] leading-relaxed">
                    {t('academy.practiceDesc', { boardSpec: curriculum.boardSpec })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartPractice(selectedGame)}
                  className="min-h-[48px] px-6 py-3 rounded-xl btn-imperial-gold font-label text-title-md font-bold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined material-symbols-filled text-[22px]">
                    play_arrow
                  </span>
                  <span>{t('academy.startPracticeNow')}</span>
                </button>
              </div>

              {onSelectTimeControl && (
                <div className="rounded-xl bg-surface-2/55 border border-line p-3.5 flex flex-col gap-2.5">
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
                              : 'bg-surface border-line text-ink hover:bg-primary-soft/50'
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

              <div className="rounded-xl bg-surface-2/55 border border-line p-4 flex flex-col gap-3">
                <h5 className="font-headline text-title-md text-ink flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    tips_and_updates
                  </span>
                  <span>{t('academy.coachTipsTitle')}</span>
                </h5>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {curriculum.practiceCoachTips.map((tip, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl bg-surface border border-line/80 p-3 flex items-start gap-2.5"
                    >
                      <span className="w-6 h-6 rounded-md bg-primary-soft text-primary font-label text-label-md flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <p className="font-body text-body-sm text-ink leading-relaxed">{tip}</p>
                    </li>
                  ))}
                </ul>
                <div className="pt-2 grid grid-cols-2 sm:flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStrategyFilter('openings');
                      goToChapter('ch4-strategy');
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface border border-line text-ink hover:bg-primary-soft/50 font-label text-label-md cursor-pointer"
                  >
                    {t('academy.learnOpeningsFirst')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartPractice(selectedGame)}
                    className="min-h-[44px] px-4 py-2 rounded-xl btn-imperial-walnut font-label text-label-md cursor-pointer"
                  >
                    {t('academy.enterFullPractice')}
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* CHAPTER 6 (APPENDIX): Plain-Language Glossary */}
      {activeChapter === 'ch6-appendix' && (
        <ZeroBasisRulesLesson
          gameType={selectedGame}
          section="appendix"
        />
      )}
      </div>

      {/* 6. PREV / NEXT CHAPTER NAVIGATION */}
      <footer className="rounded-2xl imperial-card p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {prevChapterMeta ? (
          <button
            type="button"
            onClick={() => goToChapter(prevChapterMeta.id)}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-surface-2/80 hover:bg-surface-2 border border-line text-ink transition-colors cursor-pointer inline-flex items-center justify-start gap-2.5"
          >
            <span className="material-symbols-outlined text-[20px] text-primary shrink-0">
              arrow_back
            </span>
            <div className="text-left leading-tight">
              <div className="font-label text-[11px] text-ink-2">
                {t('academy.handbook.prevChapter', { defaultValue: '上一章' })}
              </div>
              <div className="font-label text-label-lg text-ink mt-0.5">
                {t(prevChapterMeta.numKey, { defaultValue: prevChapterMeta.defaultNum })} ·{' '}
                {t(prevChapterMeta.titleKey, { defaultValue: prevChapterMeta.defaultTitle })}
              </div>
            </div>
          </button>
        ) : (
          <div className="hidden sm:block" />
        )}

        {nextChapterMeta ? (
          <button
            type="button"
            onClick={() => goToChapter(nextChapterMeta.id)}
            className="min-h-[48px] px-5 py-2.5 rounded-xl btn-imperial-gold font-bold transition-opacity hover:opacity-95 cursor-pointer inline-flex items-center justify-end sm:justify-center gap-2.5"
          >
            <div className="text-right sm:text-left leading-tight">
              <div className="font-label text-[11px] opacity-85">
                {t('academy.handbook.nextChapter', { defaultValue: '下一章' })}
              </div>
              <div className="font-label text-label-lg mt-0.5">
                {t(nextChapterMeta.numKey, { defaultValue: nextChapterMeta.defaultNum })} ·{' '}
                {t(nextChapterMeta.titleKey, { defaultValue: nextChapterMeta.defaultTitle })}
              </div>
            </div>
            <span className="material-symbols-outlined text-[20px] shrink-0">arrow_forward</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStartPractice(selectedGame)}
            className="min-h-[48px] px-5 py-2.5 rounded-xl btn-imperial-gold font-bold transition-opacity hover:opacity-95 cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[20px] shrink-0">smart_toy</span>
            <span className="font-label text-label-lg">{t('academy.startPracticeNow')}</span>
          </button>
        )}
      </footer>
    </div>
  );
}
