import { useEffect, useMemo, useState } from 'react';
import { STREAMER_PLAYBOOKS, type HabitTier } from '../data/streamerPlaybook';
import { ZERO_BASIS_RULES, type RuleMiniDiagram } from '../data/zeroBasisRules';
import type { GameType } from '../types';
import { RuleMiniDiagramView } from './ZeroBasisRulesLesson';

interface StreamerCoachPlaybookProps {
  gameType: GameType;
  gameName: string;
  playerElo: number;
  drillsCompleted: boolean;
  onCompleteDrills: () => void;
  onGoToPieces: () => void;
  onGoToPractice: () => void;
}

interface VisualRuleCard {
  id: string;
  chapterLabel: string;
  heading: string;
  plainExplanation: string;
  warning?: string;
  diagram: RuleMiniDiagram;
}

function pickTierForElo(tiers: [HabitTier, HabitTier, HabitTier], elo: number): HabitTier {
  if (elo < 900) return tiers[0];
  if (elo < 1350) return tiers[1];
  return tiers[2];
}

/**
 * Single unified, visual-first beginner guide per game — zero nested sub-tabs.
 * Leads with live animated interactive board diagrams for visual learning:
 * 1) Chant + 30-second rules + 2 Hero Interactive Diagrams right up top
 * 2) Visual Rule & Trap Gallery (animated clickable board cards for moves & special rules)
 * 3) Value Scale + Pre-Move 3 Questions + Top 3 Beginner Traps
 * 4) 3-Question Interactive Quick Check
 * 5) Collapsible Plain-Language Glossary
 */
export function StreamerCoachPlaybook({
  gameType,
  gameName,
  playerElo,
  drillsCompleted,
  onCompleteDrills,
  onGoToPieces,
  onGoToPractice,
}: StreamerCoachPlaybookProps) {
  const playbook = STREAMER_PLAYBOOKS[gameType];
  const guide = ZERO_BASIS_RULES[gameType];

  const currentTier = useMemo(
    () => pickTierForElo(playbook.tierRoadmap, playerElo),
    [playbook.tierRoadmap, playerElo]
  );

  // Collect all animated interactive diagrams from ZERO_BASIS_RULES in beginner-friendly order:
  // board / core fundamentals -> winning goal -> special rules & traps
  const visualCards = useMemo<VisualRuleCard[]>(() => {
    const order: Array<'board' | 'goal' | 'core' | 'special'> = [
      'board',
      'goal',
      'core',
      'special',
    ];
    const seenTitles = new Set<string>();
    const list: VisualRuleCard[] = [];

    for (const chId of order) {
      const ch = guide.chapters.find((c) => c.id === chId);
      if (!ch) continue;
      if (ch.diagram && !seenTitles.has(ch.diagram.title)) {
        seenTitles.add(ch.diagram.title);
        list.push({
          id: `${ch.id}-main`,
          chapterLabel: ch.shortTitle,
          heading: ch.title,
          plainExplanation: ch.lead,
          diagram: ch.diagram,
        });
      }
      for (let i = 0; i < ch.cards.length; i++) {
        const card = ch.cards[i];
        if (!card.diagram || seenTitles.has(card.diagram.title)) continue;
        seenTitles.add(card.diagram.title);
        list.push({
          id: `${ch.id}-${i}`,
          chapterLabel: ch.shortTitle,
          heading: card.heading,
          plainExplanation: card.plainExplanation,
          warning: card.warning,
          diagram: card.diagram,
        });
      }
    }
    return list;
  }, [guide.chapters]);

  const [checkedHabits, setCheckedHabits] = useState<Record<number, boolean>>({});
  const [drillIdx, setDrillIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showAllDiagrams, setShowAllDiagrams] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  useEffect(() => {
    setCheckedHabits({});
    setDrillIdx(0);
    setAnswers({});
    setShowAllDiagrams(false);
    setGlossaryOpen(false);
  }, [gameType]);

  // First 2 hero diagrams sit right inside Section 1; remaining diagrams sit in Section 2 gallery
  const heroDiagrams = visualCards.slice(0, 2);
  const galleryAll = visualCards.slice(2);
  const galleryVisible = showAllDiagrams ? galleryAll : galleryAll.slice(0, 4);
  const hiddenDiagramCount = Math.max(0, galleryAll.length - 4);

  const drills = playbook.quickDrills;
  const currentDrill = drills[drillIdx] ?? drills[0];
  const currentChoice = answers[currentDrill.id];
  const hasAnsweredCurrent = currentChoice !== undefined;
  const isCurrentCorrect = hasAnsweredCurrent && currentChoice === currentDrill.correctIdx;

  const correctCount = drills.filter((d) => answers[d.id] === d.correctIdx).length;
  const answeredCount = drills.filter((d) => answers[d.id] !== undefined).length;
  const allDrillsCorrect = correctCount === drills.length;
  const checkedCount = playbook.preMoveChecklist.filter((_, idx) => checkedHabits[idx]).length;

  const handleSelectOption = (optIdx: number) => {
    const next = { ...answers, [currentDrill.id]: optIdx };
    setAnswers(next);
    const nextCorrect = drills.filter((d) => next[d.id] === d.correctIdx).length;
    if (nextCorrect === drills.length && !drillsCompleted) {
      onCompleteDrills();
    }
  };

  return (
    <div className="flex flex-col gap-4 animate-academy-next">
      {/* 1. VISUAL-FIRST HERO: Chant + 3 Core Facts + 2 Live Animated Board Diagrams */}
      <section className="rounded-2xl imperial-card p-4 sm:p-6 flex flex-col gap-5">
        <div className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <span className="font-label text-caption text-primary">
              看圖秒懂 {gameName} · {guide.difficultyLabel} · 共 {visualCards.length} 張互動圖解
            </span>
          </div>

          <h3 className="font-serif text-[20px] sm:text-[24px] font-bold text-ink leading-snug text-balance">
            「{playbook.mantra}」
          </h3>
          <p className="font-body text-body-md text-ink-2 leading-relaxed max-w-[68ch]">
            {guide.oneSentencePitch}
          </p>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2.5 border-t border-line/70">
            <div className="flex flex-col gap-0.5">
              <dt className="font-label text-[12px] text-primary">誰先下</dt>
              <dd className="font-body text-body-sm text-ink leading-snug">
                {guide.quickFacts.whoMovesFirst}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="font-label text-[12px] text-primary">棋子放哪</dt>
              <dd className="font-body text-body-sm text-ink leading-snug">
                {guide.quickFacts.piecePlacement}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="font-label text-[12px] text-primary">怎麼算贏</dt>
              <dd className="font-body text-body-sm text-ink leading-snug">
                {guide.quickFacts.howToWin}
              </dd>
            </div>
          </dl>
        </div>

        {/* Top 2 Hero Animated Visual Boards */}
        {heroDiagrams.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-line/80">
            {heroDiagrams.map((vc) => (
              <article key={vc.id} className="flex flex-col gap-2.5">
                <RuleMiniDiagramView diagram={vc.diagram} compact />
                <div className="px-0.5 flex flex-col gap-1">
                  <h4 className="font-headline text-[15px] text-ink leading-snug">
                    {vc.heading}
                  </h4>
                  <p className="font-body text-body-sm text-ink-2 leading-relaxed">
                    {vc.plainExplanation}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 2. INTERACTIVE PICTURE GALLERY: Core Moves, Captures & Special Rules */}
      {galleryAll.length > 0 && (
        <section className="rounded-2xl imperial-card p-4 sm:p-6 flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-2 flex-wrap pb-3 border-b border-line/80">
            <div>
              <h4 className="font-headline text-title-lg text-ink">
                圖解走法、吃子與特殊規則
              </h4>
              <p className="font-body text-body-sm text-ink-2 mt-0.5">
                每張圖都會自動示範，點棋盤上的亮格或右上角重播鍵都能互動看細節。
              </p>
            </div>
            <span className="font-label text-caption text-primary tabular-nums shrink-0">
              顯示 {galleryVisible.length} / {galleryAll.length} 張
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {galleryVisible.map((vc) => (
              <article key={vc.id} className="flex flex-col gap-2.5">
                <RuleMiniDiagramView diagram={vc.diagram} compact />
                <div className="px-0.5 flex flex-col gap-1">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-label text-[11.5px] text-primary">
                      {vc.chapterLabel}
                    </span>
                    <span aria-hidden="true" className="text-ink-2/50">·</span>
                    <h5 className="font-headline text-[15px] text-ink leading-snug">
                      {vc.heading}
                    </h5>
                  </div>
                  <p className="font-body text-body-sm text-ink-2 leading-relaxed">
                    {vc.plainExplanation}
                  </p>
                  {vc.warning && (
                    <p className="font-body text-[12.5px] text-[#7A4D12] leading-relaxed">
                      <span className="font-label font-bold mr-1">新手提醒：</span>
                      {vc.warning}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>

          {hiddenDiagramCount > 0 && (
            <div className="pt-2 border-t border-line/70 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllDiagrams((v) => !v)}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#EFE6D5] hover:bg-[#E5D7BC] border border-[#D4C09B] text-[#3A2715] font-label text-[13px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>
                  {showAllDiagrams
                    ? '收合部分圖解'
                    : `展開看其餘 ${hiddenDiagramCount} 張互動圖解（共 ${visualCards.length} 張）`}
                </span>
                <span
                  className={`material-symbols-outlined text-[18px] transition-transform ${
                    showAllDiagrams ? 'rotate-180' : ''
                  }`}
                >
                  expand_more
                </span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* 3. VALUE SCALE + PRE-MOVE 3 QUESTIONS + TOP 3 BEGINNER TRAPS */}
      <section className="rounded-2xl imperial-card p-4 sm:p-6 flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <h4 className="font-headline text-title-md text-ink">{playbook.valueTitle}</h4>
            <span className="font-label text-caption text-ink-2">由重要到次要</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
            {playbook.valueScale.map((item) => (
              <div key={item.label} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-headline text-[14.5px] text-ink">{item.label}</span>
                  <span className="font-label text-[12.5px] font-bold text-primary tabular-nums shrink-0">
                    {item.score}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#ECE2CE] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#8E5B1C] via-[#C6923A] to-[#DFB664]"
                    style={{ width: `${item.weight}%` }}
                  />
                </div>
                <p className="font-body text-[12.5px] text-ink-2 leading-snug">{item.note}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-line/80 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Pre-Move 3 Questions & Auto-Matched Level Focus */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="font-headline text-title-md text-ink">落子前三問</h4>
                <span className="font-label text-caption text-primary tabular-nums">
                  已默念 {checkedCount} / {playbook.preMoveChecklist.length}
                </span>
              </div>

              <ul className="flex flex-col divide-y divide-line/70">
                {playbook.preMoveChecklist.map((item, idx) => {
                  const checked = Boolean(checkedHabits[idx]);
                  return (
                    <li key={item.question} className="py-2.5 first:pt-1 last:pb-0">
                      <button
                        type="button"
                        onClick={() =>
                          setCheckedHabits((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        aria-pressed={checked}
                        className="w-full text-left flex items-start gap-3 cursor-pointer group"
                      >
                        <span
                          className={`mt-0.5 w-6 h-6 rounded-lg border inline-flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'bg-[#2E1E10] border-[#C99A49] text-[#FCE4A6]'
                              : 'bg-background border-line text-ink-2 group-hover:border-primary'
                          }`}
                        >
                          {checked ? (
                            <span className="material-symbols-outlined text-[16px]">check</span>
                          ) : (
                            <span className="font-label text-[11.5px] font-bold tabular-nums">
                              {idx + 1}
                            </span>
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`font-headline text-[14.5px] leading-snug transition-colors ${
                              checked ? 'text-primary' : 'text-ink'
                            }`}
                          >
                            {item.question}
                          </div>
                          <p className="font-body text-[12.5px] text-ink-2 leading-relaxed mt-0.5">
                            {item.detail}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="pt-3.5 border-t border-line/75 flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <h5 className="font-headline text-[14.5px] text-ink">
                  目前段位重點：{currentTier.title}
                </h5>
                <span className="font-label text-caption text-ink-2 tabular-nums">
                  積分 {playerElo}
                </span>
              </div>
              <p className="font-label text-[12.5px] text-primary font-semibold">
                {currentTier.focus}
              </p>
              <ol className="flex flex-col gap-1">
                {currentTier.habits.map((habit, i) => (
                  <li
                    key={habit}
                    className="flex items-start gap-2 font-body text-[13px] text-ink leading-relaxed"
                  >
                    <span className="font-label text-[12px] text-primary font-bold tabular-nums shrink-0 mt-0.5">
                      {i + 1}.
                    </span>
                    <span>{habit}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Right: Top 3 Beginner Traps */}
          <div className="lg:col-span-6 flex flex-col gap-3 lg:pl-6 lg:border-l lg:border-line/75">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="font-headline text-title-md text-ink">新手最常踩的 3 個地雷</h4>
              <span className="font-label text-caption text-ink-2">先避坑再進攻</span>
            </div>

            <div className="flex flex-col divide-y divide-line/75">
              {playbook.commonTraps.map((trap, idx) => (
                <article key={trap.title} className="py-3 first:pt-1 last:pb-0 flex flex-col gap-1.5">
                  <h5 className="font-headline text-[14.5px] text-ink leading-snug">
                    0{idx + 1}. {trap.title}
                  </h5>
                  <div className="flex items-start gap-2 font-body text-[12.5px] text-[#7D2420] leading-relaxed">
                    <span className="material-symbols-outlined text-[16px] text-[#B4342E] shrink-0 mt-0.5">
                      cancel
                    </span>
                    <p>
                      <span className="font-label font-bold mr-1">別這樣下：</span>
                      {trap.wrongMove}
                    </p>
                  </div>
                  <div className="flex items-start gap-2 font-body text-[12.5px] text-[#1D4E31] leading-relaxed">
                    <span className="material-symbols-outlined text-[16px] text-[#267044] shrink-0 mt-0.5">
                      check_circle
                    </span>
                    <p>
                      <span className="font-label font-bold mr-1">改成這樣：</span>
                      {trap.coachFix}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. INTERACTIVE 3-QUESTION QUICK CHECK */}
      <section className="rounded-2xl imperial-card p-4 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-line/80">
          <div>
            <span className="font-label text-caption text-primary">
              實戰小測驗 · {currentDrill.tag}
            </span>
            <h4 className="font-headline text-title-lg text-ink mt-0.5">
              換你下這步！測測看剛才記住了嗎
            </h4>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {drills.map((d, i) => {
              const ans = answers[d.id];
              const isCurrent = i === drillIdx;
              const isRight = ans === d.correctIdx;
              const isWrong = ans !== undefined && ans !== d.correctIdx;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDrillIdx(i)}
                  className={`min-h-[34px] px-3 rounded-lg font-label text-[12px] font-bold tabular-nums transition-all cursor-pointer border ${
                    isCurrent
                      ? 'bg-[#2B1D10] border-[#CFA04E] text-[#FCE7B5]'
                      : isRight
                      ? 'bg-[#E7F4EC] border-[#6FA783] text-[#1D4E31]'
                      : isWrong
                      ? 'bg-[#FCECEB] border-[#D9827B] text-[#7D221D]'
                      : 'bg-[#EFE6D5] border-transparent text-[#6E5B45] hover:text-ink'
                  }`}
                >
                  第 {i + 1} 題
                </button>
              );
            })}
          </div>
        </div>

        <p className="font-body text-body-md sm:text-body-lg text-ink leading-relaxed font-medium">
          {currentDrill.situation}
        </p>

        <div className="grid grid-cols-1 gap-2">
          {currentDrill.options.map((opt, idx) => {
            const isPicked = currentChoice === idx;
            const isCorrectOpt = idx === currentDrill.correctIdx;
            const letter = ['A', 'B', 'C'][idx];

            let btnStyle =
              'bg-background/85 border-line text-ink hover:border-[#B98635] hover:bg-primary-soft/35';
            if (hasAnsweredCurrent) {
              if (isCorrectOpt) {
                btnStyle = 'bg-[#E7F4EC] border-[#5B9A73] text-[#153E25] font-semibold';
              } else if (isPicked) {
                btnStyle = 'bg-[#FCECEB] border-[#D4756D] text-[#7D221D]';
              } else {
                btnStyle = 'bg-surface-2/40 border-line/60 text-ink-2 opacity-75';
              }
            }

            return (
              <button
                key={opt}
                type="button"
                onClick={() => handleSelectOption(idx)}
                className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${btnStyle}`}
              >
                <span
                  className={`w-7 h-7 rounded-lg font-label text-[12.5px] font-bold inline-flex items-center justify-center shrink-0 ${
                    hasAnsweredCurrent && isCorrectOpt
                      ? 'bg-[#267044] text-white'
                      : hasAnsweredCurrent && isPicked
                      ? 'bg-[#B4342E] text-white'
                      : 'bg-[#EFE6D5] text-[#5C4326]'
                  }`}
                >
                  {letter}
                </span>
                <span className="font-body text-body-sm sm:text-body-md leading-snug flex-1">
                  {opt}
                </span>
                {hasAnsweredCurrent && isCorrectOpt && (
                  <span className="material-symbols-outlined text-[20px] text-[#267044] shrink-0">
                    check_circle
                  </span>
                )}
                {hasAnsweredCurrent && isPicked && !isCorrectOpt && (
                  <span className="material-symbols-outlined text-[20px] text-[#B4342E] shrink-0">
                    cancel
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {hasAnsweredCurrent && (
          <div
            className={`rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              isCurrentCorrect
                ? 'bg-[#E7F4EC] border-[#6FA783] text-[#1D4E31]'
                : 'bg-[#FBF3E0] border-[#D7B26A] text-[#5B3607]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">
                {isCurrentCorrect ? 'verified' : 'lightbulb'}
              </span>
              <p className="font-body text-body-sm leading-relaxed">
                <span className="font-label font-bold mr-1.5">
                  {isCurrentCorrect ? '答對了！' : '這步容易踩雷：'}
                </span>
                {currentDrill.explanation}
              </p>
            </div>

            {drillIdx < drills.length - 1 && (
              <button
                type="button"
                onClick={() => setDrillIdx((i) => Math.min(drills.length - 1, i + 1))}
                className="min-h-[40px] px-4 py-1.5 rounded-xl btn-imperial-walnut font-label text-[13px] inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
              >
                <span>下一題</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            )}
          </div>
        )}

        <div className="pt-3 border-t border-line/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="font-label text-[13px] text-ink-2">
            {allDrillsCorrect || drillsCompleted
              ? `已完成${gameName}隨堂測驗，現在就能去棋盤親手試走。`
              : answeredCount === drills.length
              ? `已答對 ${correctCount} / 3 題，點題號可重新挑戰。`
              : `已作答 ${answeredCount} / 3 題`}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoToPieces}
              className="min-h-[40px] px-4 py-1.5 rounded-xl btn-imperial-walnut font-label text-[13px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>去棋盤試走棋子</span>
              <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
            </button>
            {(allDrillsCorrect || drillsCompleted) && (
              <button
                type="button"
                onClick={onGoToPractice}
                className="min-h-[40px] px-4 py-1.5 rounded-xl btn-imperial-gold font-label text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[17px]">swords</span>
                <span>直接去實戰練習</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 5. Collapsible Plain-Language Glossary */}
      <section className="rounded-2xl imperial-card overflow-hidden">
        <button
          type="button"
          onClick={() => setGlossaryOpen((v) => !v)}
          aria-expanded={glossaryOpen}
          className="w-full min-h-[50px] px-4 sm:px-6 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-surface-2/40 transition-colors"
        >
          <div className="min-w-0">
            <div className="font-headline text-title-md text-ink">常見術語白話速查</div>
            <div className="font-label text-caption text-ink-2 mt-0.5 tabular-nums">
              共 {guide.glossary.length} 個術語（遇到看不懂的名詞再點開查）
            </div>
          </div>
          <span
            className={`material-symbols-outlined text-[22px] text-primary shrink-0 transition-transform duration-200 ${
              glossaryOpen ? 'rotate-180' : ''
            }`}
          >
            expand_more
          </span>
        </button>

        {glossaryOpen && (
          <div className="px-4 sm:px-6 pb-5 pt-3 border-t border-line/80">
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
              {guide.glossary.map((entry) => (
                <div
                  key={entry.term}
                  className="pb-3 border-b border-line/65 flex flex-col gap-0.5"
                >
                  <dt className="flex items-baseline gap-1.5">
                    <span className="font-headline text-[14.5px] text-ink">{entry.term}</span>
                    {entry.aka && (
                      <span className="font-label text-caption text-ink-2">· {entry.aka}</span>
                    )}
                  </dt>
                  <dd className="font-body text-body-sm text-ink-2 leading-relaxed">
                    {entry.plainMeaning}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </section>
    </div>
  );
}
