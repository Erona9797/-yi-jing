import { useEffect, useId, useMemo, useState, type CSSProperties } from 'react';
import { BEGINNER_BOARD_GUIDES } from '../data/beginnerBoardGuide';
import {
  ZERO_BASIS_RULES,
  type RuleChapter,
  type RuleMiniDiagram,
} from '../data/zeroBasisRules';
import type { ChessPieceType } from '../games/chessEngine';
import type { GameType } from '../types';
import { ChessPieceDefs, ChessPieceG } from './ChessPieceSvg';

export type RulesLessonSection = 'chapter1' | 'chapter3-rules' | 'appendix';

interface ZeroBasisRulesLessonProps {
  gameType: GameType;
  section: RulesLessonSection;
  onContinueNextStage?: () => void;
  nextStageLabel?: string;
}

const CHESS_GLYPH_LOOKUP: Record<string, { type: ChessPieceType; color: 'w' | 'b' }> = {
  '♔': { type: 'k', color: 'w' },
  '♕': { type: 'q', color: 'w' },
  '♖': { type: 'r', color: 'w' },
  '♗': { type: 'b', color: 'w' },
  '♘': { type: 'n', color: 'w' },
  '♙': { type: 'p', color: 'w' },
  '♚': { type: 'k', color: 'b' },
  '♛': { type: 'q', color: 'b' },
  '♜': { type: 'r', color: 'b' },
  '♝': { type: 'b', color: 'b' },
  '♞': { type: 'n', color: 'b' },
  '♟': { type: 'p', color: 'b' },
};

type CellFeedback = {
  tone: 'green' | 'red' | 'blocked' | 'gold';
  text: string;
};

/**
 * Animated, interactive diagram stage:
 * - Continuously animates piece focus -> arrow trajectory + gliding ghost piece -> target ripple / blocked wobble
 * - Lets learners click any highlighted square/step/rank for immediate tactile feedback
 */
function RuleMiniDiagramView({
  diagram,
  compact = false,
  stageMode = false,
}: {
  diagram: RuleMiniDiagram;
  compact?: boolean;
  stageMode?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const [animPlaying, setAnimPlaying] = useState(true);
  const [replayNonce, setReplayNonce] = useState(0);
  const [beat, setBeat] = useState(0);
  const [cellFeedback, setCellFeedback] = useState<CellFeedback | null>(null);
  const [selectedTierIdx, setSelectedTierIdx] = useState<number | null>(null);
  const [selectedSeqIdx, setSelectedSeqIdx] = useState<number | null>(null);

  useEffect(() => {
    setBeat(0);
    setCellFeedback(null);
    setSelectedTierIdx(null);
    setSelectedSeqIdx(null);
  }, [diagram.title, replayNonce]);

  useEffect(() => {
    if (!animPlaying) return;
    const stepCount =
      diagram.kind === 'sequence' && diagram.sequenceSteps
        ? diagram.sequenceSteps.length
        : diagram.kind === 'hierarchy' && diagram.tiers
        ? diagram.tiers.length
        : Math.max(3, (diagram.arrows?.length ?? 0) + 1);
    const intervalMs =
      diagram.kind === 'sequence' ? 2600 : diagram.kind === 'hierarchy' ? 1900 : 2600;

    const timer = window.setInterval(() => {
      setBeat((b) => (b + 1) % stepCount);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [animPlaying, diagram.arrows?.length, diagram.kind, diagram.sequenceSteps, diagram.tiers]);

  const handleReplay = () => {
    setAnimPlaying(true);
    setBeat(0);
    setReplayNonce((n) => n + 1);
    setSelectedTierIdx(null);
    setSelectedSeqIdx(null);
  };

  // ==================== 1. HIERARCHY ANIMATED STAGE ====================
  if (diagram.kind === 'hierarchy' && diagram.tiers) {
    const activeIdx = selectedTierIdx !== null ? selectedTierIdx : beat % diagram.tiers.length;
    return (
      <div
        className={`rounded-2xl bg-surface-2/70 border border-line ${
          stageMode ? 'p-4 sm:p-5' : compact ? 'p-3.5' : 'p-4'
        } flex flex-col gap-3.5`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-primary text-[19px] shrink-0">
              leaderboard
            </span>
            <span className="font-label text-label-md text-ink truncate">{diagram.title}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setAnimPlaying((v) => !v)}
              aria-label={animPlaying ? '暫停動畫' : '播放動畫'}
              className="w-8 h-8 rounded-lg bg-surface border border-line text-ink hover:bg-primary-soft inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]">
                {animPlaying ? 'pause' : 'play_arrow'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleReplay}
              aria-label="重播動畫"
              className="w-8 h-8 rounded-lg bg-surface border border-line text-ink hover:bg-primary-soft inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]">replay</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 py-2">
          {diagram.tiers.map((tier, idx) => {
            const isSpotlight = idx === activeIdx;
            const isWeaker = idx > activeIdx;
            return (
              <div key={tier.symbol} className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTierIdx(idx);
                    setAnimPlaying(false);
                  }}
                  className={`px-3 py-2.5 rounded-xl border text-center min-w-[74px] transition-all duration-300 cursor-pointer ${
                    isSpotlight
                      ? 'btn-imperial-walnut border-[#E9C479] scale-105 shadow-md'
                      : isWeaker
                      ? 'bg-surface/90 border-line/80 text-ink hover:border-primary/50'
                      : 'bg-primary-soft/65 border-[#C89B4C]/60 text-ink'
                  }`}
                >
                  <div
                    className={`font-headline text-title-md leading-tight ${
                      isSpotlight ? 'text-[#FCE2A6]' : 'text-primary'
                    }`}
                  >
                    {tier.symbol}
                  </div>
                  <div
                    className={`font-label text-caption mt-0.5 ${
                      isSpotlight ? 'text-[#FFF9E8]' : 'text-ink'
                    }`}
                  >
                    {tier.name}
                  </div>
                  {tier.note && (
                    <div
                      className={`font-body text-[11px] mt-0.5 ${
                        isSpotlight ? 'text-[#EDE0C4]' : 'text-ink-2'
                      }`}
                    >
                      {tier.note}
                    </div>
                  )}
                </button>
                {idx < diagram.tiers!.length - 1 && (
                  <span
                    className={`font-headline text-title-md transition-all duration-300 ${
                      idx === activeIdx ? 'text-[#C93124] scale-125' : 'text-primary/65'
                    }`}
                    aria-hidden="true"
                  >
                    ＞
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="rounded-xl bg-surface border border-line/80 px-3.5 py-2 font-body text-caption text-ink flex items-center justify-between gap-2">
          <span>
            目前聚焦：<strong className="text-primary">{diagram.tiers[activeIdx]?.name}</strong>
            {activeIdx < diagram.tiers.length - 1
              ? ` — 可吃掉右側 ${diagram.tiers.length - 1 - activeIdx} 階棋子`
              : ' — 階級最小，但別忘了特殊克制規則！'}
          </span>
          <span className="font-label text-[11px] text-ink-2 shrink-0">點擊可切換</span>
        </div>

        {diagram.hierarchyFooter && (
          <div className="rounded-xl bg-[#FBF3E0] border border-[#D7B26A] px-3.5 py-2 font-label text-caption text-[#5B3607]">
            {diagram.hierarchyFooter}
          </div>
        )}

        <p className="font-body text-caption text-ink-2 leading-relaxed">{diagram.caption}</p>
      </div>
    );
  }

  // ==================== 2. SEQUENCE ANIMATED STAGE ====================
  if (diagram.kind === 'sequence' && diagram.sequenceSteps) {
    const activeIdx =
      selectedSeqIdx !== null ? selectedSeqIdx : beat % diagram.sequenceSteps.length;
    return (
      <div
        className={`rounded-2xl bg-surface-2/70 border border-line ${
          stageMode ? 'p-4 sm:p-5' : compact ? 'p-3.5' : 'p-4'
        } flex flex-col gap-3`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-primary text-[19px] shrink-0">
              auto_awesome_motion
            </span>
            <span className="font-label text-label-md text-ink truncate">{diagram.title}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setAnimPlaying((v) => !v)}
              aria-label={animPlaying ? '暫停步驟動畫' : '播放步驟動畫'}
              className="w-8 h-8 rounded-lg bg-surface border border-line text-ink hover:bg-primary-soft inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]">
                {animPlaying ? 'pause' : 'play_arrow'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleReplay}
              aria-label="重播步驟"
              className="w-8 h-8 rounded-lg bg-surface border border-line text-ink hover:bg-primary-soft inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]">replay</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {diagram.sequenceSteps.map((step, sIdx) => {
            const isActive = sIdx === activeIdx;
            const isPast = sIdx < activeIdx;
            return (
              <button
                key={sIdx}
                type="button"
                onClick={() => {
                  setSelectedSeqIdx(sIdx);
                  setAnimPlaying(false);
                }}
                className={`w-full text-left rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center gap-2 transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'bg-[#FFFDF7] border-[#C89B4C] ring-2 ring-[#E8C374]/45 shadow-sm scale-[1.01]'
                    : isPast
                    ? 'bg-surface/95 border-line opacity-90'
                    : 'bg-surface/65 border-line/70 opacity-65 hover:opacity-95'
                }`}
              >
                <span
                  className={`px-2 py-0.5 rounded-md font-label text-caption shrink-0 transition-colors ${
                    isActive
                      ? 'btn-imperial-walnut'
                      : 'bg-primary-soft text-primary'
                  }`}
                >
                  {step.label}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {step.items.map((item, iIdx) =>
                    item.tone === 'arrow' ? (
                      <span
                        key={iIdx}
                        className={`font-headline text-title-md px-1 transition-transform duration-300 ${
                          isActive ? 'text-[#C93124] scale-110' : 'text-primary'
                        }`}
                        aria-hidden="true"
                      >
                        {item.text}
                      </span>
                    ) : (
                      <span
                        key={iIdx}
                        className={`px-2.5 py-1 rounded-lg font-label text-label-md border transition-all duration-300 ${
                          item.tone === 'self'
                            ? 'bg-[#2C241B] text-[#FAF3E6] border-[#2C241B]'
                            : item.tone === 'enemy'
                            ? 'bg-[#FDFBF7] text-[#3B2F23] border-[#B69B78]'
                            : 'bg-[#E7F4EC] text-[#1D4E31] border-[#6FA783] border-dashed'
                        }`}
                      >
                        {item.text}
                      </span>
                    )
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <p className="font-body text-caption text-ink-2 leading-relaxed">{diagram.caption}</p>
      </div>
    );
  }

  // ==================== 3. LIVING ANIMATED BOARD DIAGRAM ====================
  const rows = diagram.rows ?? 4;
  const cols = diagram.cols ?? 5;
  const cell = 46;
  const pad = 28;
  const isIntersection = diagram.kind === 'intersection';
  const width = isIntersection ? pad * 2 + (cols - 1) * cell : pad * 2 + cols * cell;
  const height = isIntersection ? pad * 2 + (rows - 1) * cell : pad * 2 + rows * cell;

  const getPt = (r: number, c: number) => ({
    x: isIntersection ? pad + c * cell : pad + c * cell + cell / 2,
    y: isIntersection ? pad + r * cell : pad + r * cell + cell / 2,
  });

  const cells = diagram.cells ?? [];
  const arrows = diagram.arrows ?? [];

  const hasChessPieces = cells.some((c) => c.piece && CHESS_GLYPH_LOOKUP[c.piece.label]);
  const hasGreen = cells.some((c) => c.highlight === 'green');
  const hasRed = cells.some((c) => c.highlight === 'red');
  const hasBlocked = cells.some((c) => c.highlight === 'blocked');
  const hasGold = cells.some((c) => c.highlight === 'gold');
  const hasLegend = hasGreen || hasRed || hasBlocked || hasGold;

  // Determine the active arrow for the gliding ghost piece animation
  const activeArrowIdx = arrows.length > 0 ? beat % arrows.length : -1;
  const activeArrow = activeArrowIdx >= 0 ? arrows[activeArrowIdx] : null;
  const activeArrowSourcePiece = activeArrow
    ? cells.find(
        (c) => c.piece && c.r === activeArrow.from.r && c.c === activeArrow.from.c
      )?.piece
    : undefined;

  const handleCellTap = (highlight: 'green' | 'red' | 'blocked' | 'gold', tag?: string) => {
    if (highlight === 'green') {
      setCellFeedback({
        tone: 'green',
        text: tag ? `沒錯！「${tag}」是合法落點，可以直接走過去。` : '答對了！綠點代表可以直接走過去的合法落點。',
      });
    } else if (highlight === 'red') {
      setCellFeedback({
        tone: 'red',
        text: tag ? `關鍵目標「${tag}」！落到這裡就能吃子或觸發得分。` : '目標鎖定！紅虛框標出可攻擊、吃子或決定勝負的位置。',
      });
    } else if (highlight === 'blocked') {
      setCellFeedback({
        tone: 'blocked',
        text: tag ? `不能走！「${tag}」位置被擋住或違反規則。` : '紅叉禁止！這條路被棋子擋住或不符合走法規則喔。',
      });
    } else {
      setCellFeedback({
        tone: 'gold',
        text: tag ? `重點區域「${tag}」：請特別留意這個位置的規則！` : '藍圈重點區！這是本條規則特別要留意的範圍。',
      });
    }
  };

  return (
    <div
      className={`rounded-2xl bg-surface-2/70 border border-line ${
        stageMode ? 'p-4 sm:p-5' : compact ? 'p-3.5' : 'p-4'
      } flex flex-col gap-3`}
    >
      {/* Top Stage Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-primary text-[19px] shrink-0">
            animation
          </span>
          <span className="font-label text-label-md text-ink truncate">{diagram.title}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setAnimPlaying((v) => !v)}
            aria-label={animPlaying ? '暫停示範動畫' : '播放示範動畫'}
            title={animPlaying ? '暫停示範動畫' : '播放示範動畫'}
            className="w-8 h-8 rounded-lg bg-surface border border-line text-ink hover:bg-primary-soft inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[17px]">
              {animPlaying ? 'pause' : 'play_arrow'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleReplay}
            aria-label="重播動畫"
            title="重播動畫"
            className="w-8 h-8 rounded-lg bg-surface border border-line text-ink hover:bg-primary-soft inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[17px]">replay</span>
          </button>
        </div>
      </div>

      {/* Animated Interactive SVG Stage */}
      <div className="w-full flex justify-center">
        <svg
          key={`svg-${replayNonce}`}
          viewBox={`0 0 ${width} ${height}`}
          className={`w-full ${
            stageMode ? 'max-w-[400px]' : compact ? 'max-w-[300px]' : 'max-w-[340px]'
          } h-auto rounded-xl border border-[#C6A270] shadow-sm select-none`}
          role="img"
          aria-label={diagram.title}
        >
          <defs>
            {hasChessPieces && <ChessPieceDefs prefix={`diag-${uid}`} />}
            <marker
              id={`arr-green-${uid}`}
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.2 L 8.5 5 L 0 8.8 z" fill="#1F7A48" />
            </marker>
            <marker
              id={`arr-red-${uid}`}
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.2 L 8.5 5 L 0 8.8 z" fill="#C93124" />
            </marker>
            <marker
              id={`arr-gold-${uid}`}
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.2 L 8.5 5 L 0 8.8 z" fill="#1D4ED8" />
            </marker>
          </defs>

          <rect x="0" y="0" width={width} height={height} fill="#E6CA9B" rx="10" />

          {/* Grid surface */}
          {!isIntersection &&
            Array.from({ length: rows }, (_, r) =>
              Array.from({ length: cols }, (__, c) => {
                const isDark = diagram.checkerboard ? (r + c) % 2 === 1 : false;
                const isEnemyZone = diagram.enemyZoneRows?.includes(r);
                return (
                  <g key={`sq-${r}-${c}`}>
                    <rect
                      x={pad + c * cell}
                      y={pad + r * cell}
                      width={cell}
                      height={cell}
                      fill={isDark ? '#A5784B' : '#F3E5CE'}
                      stroke="#8A643B"
                      strokeWidth="1"
                    />
                    {isEnemyZone && (
                      <rect
                        x={pad + c * cell}
                        y={pad + r * cell}
                        width={cell}
                        height={cell}
                        fill="#B83226"
                        fillOpacity="0.11"
                      />
                    )}
                  </g>
                );
              })
            )}

          {/* Shogi Enemy Zone subtle badge */}
          {!isIntersection && diagram.enemyZoneRows && diagram.enemyZoneRows.length > 0 && (
            <g>
              <line
                x1={pad}
                y1={pad + (Math.max(...diagram.enemyZoneRows) + 1) * cell}
                x2={pad + cols * cell}
                y2={pad + (Math.max(...diagram.enemyZoneRows) + 1) * cell}
                stroke="#B83226"
                strokeWidth="1.8"
                strokeDasharray="5 3"
              />
              <rect
                x={pad + cols * cell - 44}
                y={pad + Math.min(...diagram.enemyZoneRows) * cell + 3}
                width="41"
                height="15"
                rx="4"
                fill="#A62520"
                opacity="0.88"
              />
              <text
                x={pad + cols * cell - 23.5}
                y={pad + Math.min(...diagram.enemyZoneRows) * cell + 13.5}
                textAnchor="middle"
                fill="#FFF8EA"
                fontSize="9.5"
                fontWeight="700"
              >
                升變區
              </text>
            </g>
          )}

          {/* Intersection lines */}
          {isIntersection && (
            <g stroke="#7A5630" strokeWidth="1.3">
              {Array.from({ length: rows }, (_, r) => (
                <line
                  key={`hr-${r}`}
                  x1={pad}
                  y1={pad + r * cell}
                  x2={pad + (cols - 1) * cell}
                  y2={pad + r * cell}
                />
              ))}
              {Array.from({ length: cols }, (_, c) => {
                if (diagram.riverAfterRow !== undefined && c > 0 && c < cols - 1) {
                  const riverTop = pad + diagram.riverAfterRow * cell;
                  const riverBot = pad + (diagram.riverAfterRow + 1) * cell;
                  return (
                    <g key={`vc-${c}`}>
                      <line x1={pad + c * cell} y1={pad} x2={pad + c * cell} y2={riverTop} />
                      <line
                        x1={pad + c * cell}
                        y1={riverBot}
                        x2={pad + c * cell}
                        y2={pad + (rows - 1) * cell}
                      />
                    </g>
                  );
                }
                return (
                  <line
                    key={`vc-${c}`}
                    x1={pad + c * cell}
                    y1={pad}
                    x2={pad + c * cell}
                    y2={pad + (rows - 1) * cell}
                  />
                );
              })}
            </g>
          )}

          {/* Optional Xiangqi River label */}
          {isIntersection && diagram.riverAfterRow !== undefined && (
            <g>
              <rect
                x={pad + 1}
                y={pad + diagram.riverAfterRow * cell + 1}
                width={(cols - 1) * cell - 2}
                height={cell - 2}
                fill="#D9B783"
                fillOpacity="0.45"
              />
              <text
                x={width / 2}
                y={pad + (diagram.riverAfterRow + 0.5) * cell + 5}
                textAnchor="middle"
                fill="#6B441C"
                fontSize="13.5"
                fontWeight="700"
                letterSpacing="5"
              >
                楚河 漢界
              </text>
            </g>
          )}

          {/* Optional Xiangqi Palace X diagonals */}
          {isIntersection && diagram.palace && (
            <g stroke="#7A5630" strokeWidth="1.25" strokeDasharray="3 2" opacity="0.85">
              <line
                x1={pad + diagram.palace.c1 * cell}
                y1={pad + diagram.palace.r1 * cell}
                x2={pad + diagram.palace.c2 * cell}
                y2={pad + diagram.palace.r2 * cell}
              />
              <line
                x1={pad + diagram.palace.c2 * cell}
                y1={pad + diagram.palace.r1 * cell}
                x2={pad + diagram.palace.c1 * cell}
                y2={pad + diagram.palace.r2 * cell}
              />
            </g>
          )}

          {/* Animated & Clickable Cell Highlights */}
          {cells.map((item, idx) => {
            if (!item.highlight) return null;
            const pt = getPt(item.r, item.c);
            const hl = item.highlight;
            const isTargetOfActiveArrow = Boolean(
              activeArrow && activeArrow.to.r === item.r && activeArrow.to.c === item.c
            );

            if (hl === 'green') {
              return (
                <g
                  key={`hl-${idx}`}
                  onClick={() => handleCellTap('green', item.tag)}
                  className="cursor-pointer"
                >
                  {animPlaying && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isTargetOfActiveArrow ? '14' : '11'}
                      fill="none"
                      stroke="#1F7A48"
                      strokeWidth="2"
                      className="animate-academy-ripple"
                      style={{ animationDelay: `${(idx % 4) * 220}ms` }}
                    />
                  )}
                  <circle cx={pt.x} cy={pt.y} r="13.5" fill="#2E8B57" opacity="0.24" />
                  <circle cx={pt.x} cy={pt.y} r="7.5" fill="#1F7A48" />
                </g>
              );
            }
            if (hl === 'red') {
              return (
                <g
                  key={`hl-${idx}`}
                  onClick={() => handleCellTap('red', item.tag)}
                  className="cursor-pointer"
                >
                  {animPlaying && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="17.5"
                      fill="none"
                      stroke="#C93124"
                      strokeWidth="2"
                      className="animate-academy-ripple"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="17.5"
                    fill="#D93829"
                    fillOpacity="0.16"
                    stroke="#C93124"
                    strokeWidth="2.3"
                    strokeDasharray="4 3"
                  />
                </g>
              );
            }
            if (hl === 'gold') {
              return (
                <g
                  key={`hl-${idx}`}
                  onClick={() => handleCellTap('gold', item.tag)}
                  className="cursor-pointer"
                >
                  {animPlaying && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="15.5"
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth="1.8"
                      className="animate-academy-ripple"
                      style={{ animationDelay: `${(idx % 3) * 260}ms` }}
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="15.5"
                    fill="#3B82F6"
                    fillOpacity="0.22"
                    stroke="#1D4ED8"
                    strokeWidth="1.7"
                  />
                </g>
              );
            }
            return (
              <g
                key={`hl-${idx}-${beat}`}
                onClick={() => handleCellTap('blocked', item.tag)}
                className={`cursor-pointer ${animPlaying ? 'animate-academy-blocked' : ''}`}
              >
                <circle cx={pt.x} cy={pt.y} r="12" fill="#A62520" opacity="0.95" />
                <text
                  x={pt.x}
                  y={pt.y + 4.2}
                  textAnchor="middle"
                  fill="#FFF6DE"
                  fontSize="12.5"
                  fontWeight="700"
                >
                  ✕
                </text>
              </g>
            );
          })}

          {/* Animated Arrows with crisp arrowheads */}
          {arrows.map((ar, idx) => {
            const p1 = getPt(ar.from.r, ar.from.c);
            const p2 = getPt(ar.to.r, ar.to.c);
            const tone = ar.tone ?? 'green';
            const isActive = idx === activeArrowIdx;
            const stroke =
              tone === 'red' ? '#C93124' : tone === 'gold' ? '#1D4ED8' : '#1F7A48';
            const markerId =
              tone === 'red'
                ? `url(#arr-red-${uid})`
                : tone === 'gold'
                ? `url(#arr-gold-${uid})`
                : `url(#arr-green-${uid})`;
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const uy = dy / len;
            const startOffset = Math.min(16, len * 0.25);
            const endOffset = Math.min(16, len * 0.28);
            const sx = p1.x + ux * startOffset;
            const sy = p1.y + uy * startOffset;
            const ex = p2.x - ux * endOffset;
            const ey = p2.y - uy * endOffset;
            return (
              <line
                key={`ar-${idx}-${isActive && animPlaying ? beat : 's'}`}
                x1={sx}
                y1={sy}
                x2={ex}
                y2={ey}
                stroke={stroke}
                strokeWidth={isActive ? '3.4' : '2.4'}
                strokeOpacity={isActive || !animPlaying ? 0.96 : 0.45}
                strokeLinecap="round"
                markerEnd={markerId}
                className={animPlaying && isActive ? 'animate-academy-arrow' : undefined}
              />
            );
          })}

          {/* Pieces (spotlight hero piece gently floats when playing) */}
          {cells.map((item, idx) => {
            if (!item.piece) return null;
            const pt = getPt(item.r, item.c);
            const isHeroPiece = Boolean(
              item.piece.ring ||
                (activeArrow && activeArrow.from.r === item.r && activeArrow.from.c === item.c)
            );
            const chessInfo = CHESS_GLYPH_LOOKUP[item.piece.label];
            if (chessInfo) {
              return (
                <g
                  key={`pc-${idx}`}
                  className={animPlaying && isHeroPiece ? 'animate-academy-float' : undefined}
                >
                  {item.piece.ring && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="18"
                      fill="#3B82F6"
                      fillOpacity="0.22"
                      stroke="#1D4ED8"
                      strokeWidth="2.2"
                    />
                  )}
                  <ChessPieceG
                    type={chessInfo.type}
                    color={chessInfo.color}
                    cx={pt.x}
                    cy={pt.y}
                    size={38}
                    prefix={`diag-${uid}`}
                  />
                </g>
              );
            }

            const fill =
              item.piece.tone === 'self'
                ? '#FFF7E8'
                : item.piece.tone === 'enemy'
                ? '#2B231B'
                : item.piece.tone === 'hidden'
                ? '#7E542B'
                : '#E9D9BF';
            const stroke =
              item.piece.ring
                ? '#1D4ED8'
                : item.piece.tone === 'self'
                ? '#9F3224'
                : '#19130D';
            const textColor =
              item.piece.tone === 'self'
                ? '#A62520'
                : item.piece.tone === 'enemy' || item.piece.tone === 'hidden'
                ? '#FFF6E5'
                : '#3D2E1E';
            return (
              <g
                key={`pc-${idx}`}
                className={animPlaying && isHeroPiece ? 'animate-academy-float' : undefined}
              >
                {item.piece.ring && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="18"
                    fill="#3B82F6"
                    fillOpacity="0.2"
                    stroke="#1D4ED8"
                    strokeWidth="1.7"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="15"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={item.piece.ring ? 2.6 : 1.6}
                />
                <text
                  x={pt.x}
                  y={pt.y + 5}
                  textAnchor="middle"
                  fill={textColor}
                  fontSize="14"
                  fontWeight="700"
                >
                  {item.piece.label}
                </text>
              </g>
            );
          })}

          {/* Gliding Motion Ghost Piece traveling smoothly along the active arrow */}
          {animPlaying && activeArrow && activeArrowSourcePiece && (() => {
            const p1 = getPt(activeArrow.from.r, activeArrow.from.c);
            const p2 = getPt(activeArrow.to.r, activeArrow.to.c);
            const chessInfo = CHESS_GLYPH_LOOKUP[activeArrowSourcePiece.label];
            const ghostStyle = {
              '--gx0': `${p1.x}px`,
              '--gy0': `${p1.y}px`,
              '--gx1': `${p2.x}px`,
              '--gy1': `${p2.y}px`,
            } as CSSProperties;

            return (
              <g
                key={`ghost-${activeArrowIdx}-${beat}`}
                className="animate-academy-ghost pointer-events-none"
                style={ghostStyle}
              >
                {chessInfo ? (
                  <g opacity="0.82">
                    <ChessPieceG
                      type={chessInfo.type}
                      color={chessInfo.color}
                      cx={0}
                      cy={0}
                      size={36}
                      prefix={`diag-${uid}`}
                    />
                  </g>
                ) : (
                  <g opacity="0.82">
                    <circle
                      cx={0}
                      cy={0}
                      r="14.5"
                      fill={activeArrowSourcePiece.tone === 'enemy' ? '#2B231B' : '#FFF7E8'}
                      stroke="#E5B24C"
                      strokeWidth="2.2"
                    />
                    <text
                      x={0}
                      y={4.8}
                      textAnchor="middle"
                      fill={activeArrowSourcePiece.tone === 'enemy' ? '#FFF6E5' : '#A62520'}
                      fontSize="13.5"
                      fontWeight="700"
                    >
                      {activeArrowSourcePiece.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })()}

          {/* Short Labels */}
          {cells.map((item, idx) => {
            if (!item.tag) return null;
            const pt = getPt(item.r, item.c);
            const tagW = Math.max(36, item.tag.length * 10.5 + 10);
            return (
              <g key={`tg-${idx}`} className="pointer-events-none">
                <rect
                  x={pt.x - tagW / 2}
                  y={pt.y + 11}
                  width={tagW}
                  height="15"
                  rx="4"
                  fill="#2C2217"
                  opacity="0.92"
                />
                <text
                  x={pt.x}
                  y={pt.y + 21.5}
                  textAnchor="middle"
                  fill="#FFF7E6"
                  fontSize="9.5"
                  fontWeight="600"
                >
                  {item.tag}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Tap Feedback Banner */}
      {cellFeedback ? (
        <div
          role="status"
          className={`rounded-xl px-3.5 py-2 border font-label text-caption flex items-center justify-between gap-2 animate-academy-stagger-1 ${
            cellFeedback.tone === 'green'
              ? 'bg-[#E7F4EC] border-[#6FA783] text-[#1D4E31]'
              : cellFeedback.tone === 'red'
              ? 'bg-[#FDECEB] border-[#E39A94] text-[#8E221A]'
              : cellFeedback.tone === 'blocked'
              ? 'bg-[#FDF0E3] border-[#D7A26A] text-[#7A3F0B]'
              : 'bg-[#FBF3E0] border-[#D7B26A] text-[#5B3607]'
          }`}
        >
          <span>{cellFeedback.text}</span>
          <button
            type="button"
            onClick={() => setCellFeedback(null)}
            aria-label="關閉提示"
            className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[15px]">close</span>
          </button>
        </div>
      ) : hasLegend ? (
        <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[11px] font-label text-ink-2">
          {hasGreen && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1F7A48] inline-block" />
              <span>綠點可點：合法落點</span>
            </span>
          )}
          {hasRed && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-dashed border-[#C93124] inline-block" />
              <span>紅虛框：吃子／關鍵</span>
            </span>
          )}
          {hasBlocked && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#A62520] inline-block" />
              <span>紅叉：禁止／擋住</span>
            </span>
          )}
          {hasGold && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] inline-block" />
              <span>藍圈：重點區域</span>
            </span>
          )}
        </div>
      ) : null}

      <p className="font-body text-caption text-ink-2 leading-relaxed">{diagram.caption}</p>
    </div>
  );
}

interface StoryScene {
  id: string;
  chapterTag: string;
  title: string;
  lead?: string;
  body: string;
  diagram?: RuleMiniDiagram;
  example?: string;
  warning?: string;
  takeaway?: string;
  quickFacts?: {
    difficultyLabel: string;
    estimatedMinutes: string;
    whoMovesFirst: string;
    piecePlacement: string;
    howToWin: string;
  };
}

function buildScenesFromChapters(
  chapters: Array<{
    chapter: RuleChapter;
    tag: string;
    extraCard?: { heading: string; body: string };
  }>,
  introScene?: StoryScene
): StoryScene[] {
  const scenes: StoryScene[] = [];
  if (introScene) scenes.push(introScene);

  for (const entry of chapters) {
    const { chapter, tag, extraCard } = entry;
    if (chapter.diagram) {
      scenes.push({
        id: `${chapter.id}-overview`,
        chapterTag: tag,
        title: chapter.title,
        body: chapter.lead,
        diagram: chapter.diagram,
      });
    }

    chapter.cards.forEach((card, idx) => {
      const isLastCard = idx === chapter.cards.length - 1 && !extraCard;
      scenes.push({
        id: `${chapter.id}-card-${idx}`,
        chapterTag: `${tag} · ${chapter.shortTitle}`,
        title: card.heading,
        body: card.plainExplanation,
        diagram: card.diagram,
        example: card.example,
        warning: card.warning,
        takeaway: isLastCard ? chapter.rememberThis : undefined,
      });
    });

    if (extraCard) {
      scenes.push({
        id: `${chapter.id}-extra`,
        chapterTag: `${tag} · ${chapter.shortTitle}`,
        title: extraCard.heading,
        body: extraCard.body,
        takeaway: chapter.rememberThis,
      });
    }
  }

  return scenes;
}

/**
 * Interactive Continuous Story-Theater Player
 * Replaces static textbook scrolling with fluid, animated, auto-playable scenes
 * plus an optional "全章一覽" switch for quick scanning.
 */
function AnimatedStoryDeck({
  deckKey,
  scenes,
  onContinueNextStage,
  nextStageLabel,
}: {
  deckKey: string;
  scenes: StoryScene[];
  onContinueNextStage?: () => void;
  nextStageLabel?: string;
}) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [autoPlay, setAutoPlay] = useState(false);
  const [viewMode, setViewMode] = useState<'theater' | 'overview'>('theater');

  useEffect(() => {
    setSceneIdx(0);
    setDirection('next');
    setAutoPlay(false);
  }, [deckKey]);

  const safeIdx = Math.min(sceneIdx, Math.max(0, scenes.length - 1));
  const current = scenes[safeIdx];
  const isFirst = safeIdx <= 0;
  const isLast = safeIdx >= scenes.length - 1;

  // Auto-Play Story Cinema progression (9.5s per scene so learners have time to watch & read)
  useEffect(() => {
    if (!autoPlay || viewMode !== 'theater') return;
    if (isLast) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setDirection('next');
      setSceneIdx((idx) => Math.min(idx + 1, scenes.length - 1));
    }, 9500);
    return () => window.clearTimeout(timer);
  }, [autoPlay, isLast, safeIdx, scenes.length, viewMode]);

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(nextIdx, scenes.length - 1));
    setDirection(clamped >= safeIdx ? 'next' : 'prev');
    setSceneIdx(clamped);
  };

  if (!current) return null;

  return (
    <section className="rounded-2xl imperial-card overflow-hidden flex flex-col">
      {/* Top Cinema Control Bar & Segmented Story Progress Track */}
      <div className="px-4 sm:px-5 pt-4 pb-3 bg-gradient-to-b from-[#FAF2E3] to-transparent border-b border-line/70 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-primary text-[19px] shrink-0">
              movie_filter
            </span>
            <span className="font-label text-label-md text-primary truncate">
              {current.chapterTag}
            </span>
            <span aria-hidden="true" className="text-line-strong">
              ·
            </span>
            <span className="font-label text-caption text-ink-2 tabular-nums shrink-0">
              第 {safeIdx + 1} / {scenes.length} 幕
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {viewMode === 'theater' && (
              <button
                type="button"
                onClick={() => {
                  if (isLast && !autoPlay) {
                    setDirection('next');
                    setSceneIdx(0);
                    setAutoPlay(true);
                  } else {
                    setAutoPlay((v) => !v);
                  }
                }}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg font-label text-[12px] inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                  autoPlay
                    ? 'btn-imperial-walnut shadow-xs'
                    : 'bg-surface border border-line text-ink hover:bg-primary-soft/60'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">
                  {autoPlay ? 'pause_circle' : 'play_circle'}
                </span>
                <span>{autoPlay ? '連播中' : '自動連播'}</span>
              </button>
            )}

            <div className="inline-flex p-0.5 rounded-lg bg-surface-2 border border-line gap-0.5">
              <button
                type="button"
                onClick={() => setViewMode('theater')}
                className={`min-h-[32px] px-2.5 py-1 rounded-md font-label text-[11.5px] transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'theater'
                    ? 'btn-imperial-walnut shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                動畫劇場
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  setViewMode('overview');
                }}
                className={`min-h-[32px] px-2.5 py-1 rounded-md font-label text-[11.5px] transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'overview'
                    ? 'btn-imperial-walnut shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                全章總覽
              </button>
            </div>
          </div>
        </div>

        {/* Clickable Story Progress Segments */}
        {viewMode === 'theater' && (
          <div className="flex items-center gap-1.5" role="tablist" aria-label="動畫教學幕次進度">
            {scenes.map((sc, idx) => {
              const isPast = idx < safeIdx;
              const isCurrent = idx === safeIdx;
              return (
                <button
                  key={sc.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`第 ${idx + 1} 幕：${sc.title}`}
                  title={`第 ${idx + 1} 幕：${sc.title}`}
                  onClick={() => {
                    setAutoPlay(false);
                    goTo(idx);
                  }}
                  className="flex-1 py-1.5 group cursor-pointer"
                >
                  <span className="block h-2 w-full rounded-full bg-line/70 overflow-hidden relative">
                    {isPast && (
                      <span className="block h-full w-full bg-gradient-to-r from-[#B8822A] to-[#DFB054]" />
                    )}
                    {isCurrent && (
                      <span
                        key={`bar-${safeIdx}-${autoPlay ? 'run' : 'idle'}`}
                        className={`block h-full w-full bg-gradient-to-r from-[#8D5A18] via-[#D89F3E] to-[#F3CC74] ${
                          autoPlay ? 'animate-academy-story-fill' : ''
                        }`}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Mode A: Continuous Animated Story Theater */}
      {viewMode === 'theater' ? (
        <div
          key={`${deckKey}-${current.id}`}
          className={`p-4 sm:p-6 flex flex-col gap-5 ${
            direction === 'next' ? 'animate-academy-next' : 'animate-academy-prev'
          }`}
        >
          {current.quickFacts ? (
            /* Opening Hook Scene: Kinetic 3-Pillar Visual Intro */
            <div className="flex flex-col gap-5">
              <div className="animate-academy-stagger-1 flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2 font-label text-caption text-ink-2">
                  <span className="text-primary font-semibold">開場導覽</span>
                  <span aria-hidden="true">·</span>
                  <span>{current.quickFacts.difficultyLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{current.quickFacts.estimatedMinutes}</span>
                </div>
                <h3 className="font-headline text-headline-lg text-ink leading-snug">
                  {current.title}
                </h3>
                <p className="font-body text-body-lg text-ink-2 leading-relaxed max-w-[68ch]">
                  {current.body}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="animate-academy-stagger-1 rounded-2xl bg-surface-2/75 border border-line p-4 flex flex-col gap-2">
                  <span className="w-9 h-9 rounded-xl bg-primary-soft text-primary inline-flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">flag</span>
                  </span>
                  <span className="font-label text-caption text-primary">第一步 · 誰先走？</span>
                  <p className="font-body text-body-md text-ink leading-relaxed">
                    {current.quickFacts.whoMovesFirst}
                  </p>
                </div>

                <div className="animate-academy-stagger-2 rounded-2xl bg-surface-2/75 border border-line p-4 flex flex-col gap-2">
                  <span className="w-9 h-9 rounded-xl bg-primary-soft text-primary inline-flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">grid_view</span>
                  </span>
                  <span className="font-label text-caption text-primary">第二步 · 棋子放哪裡？</span>
                  <p className="font-body text-body-md text-ink leading-relaxed">
                    {current.quickFacts.piecePlacement}
                  </p>
                </div>

                <div className="animate-academy-stagger-3 rounded-2xl bg-[#FBF3E0] border border-[#D7B26A] p-4 flex flex-col gap-2">
                  <span className="w-9 h-9 rounded-xl bg-[#E8C374]/35 text-[#7A4B0C] inline-flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">emoji_events</span>
                  </span>
                  <span className="font-label text-caption text-[#7A4B0C]">終極目標 · 怎麼算贏？</span>
                  <p className="font-body text-body-md text-ink leading-relaxed">
                    {current.quickFacts.howToWin}
                  </p>
                </div>
              </div>
            </div>
          ) : current.diagram ? (
            /* Two-Zone Interactive Sandbox Stage: Animated Visual Left + Bite-Sized Narration Right */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-7 animate-academy-stagger-1">
                <RuleMiniDiagramView diagram={current.diagram} stageMode />
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3.5">
                <div className="animate-academy-stagger-1">
                  <span className="font-label text-caption text-primary">
                    互動動畫示範 · 第 {safeIdx + 1} 幕
                  </span>
                  <h3 className="font-headline text-headline-md text-ink mt-1 leading-snug">
                    {current.title}
                  </h3>
                  <p className="font-body text-body-md text-ink mt-2 leading-relaxed">
                    {current.body}
                  </p>
                </div>

                {current.example && (
                  <div className="animate-academy-stagger-2 rounded-xl bg-primary-soft/65 border border-primary/20 px-3.5 py-2.5 font-body text-body-sm text-ink leading-relaxed">
                    <span className="font-label text-primary mr-1">看圖懂：</span>
                    {current.example}
                  </div>
                )}

                {current.warning && (
                  <div className="animate-academy-stagger-3 rounded-xl bg-[#FBF3E0] border border-[#D7B26A] px-3.5 py-2.5 font-body text-body-sm text-[#5B3607] leading-relaxed">
                    <span className="font-label text-[#8F5B14] mr-1">新手提醒：</span>
                    {current.warning}
                  </div>
                )}

                {current.takeaway && (
                  <div className="animate-academy-stagger-3 rounded-xl bg-[#E7F4EC] border border-[#6FA783] px-3.5 py-2.5 flex items-start gap-2">
                    <span className="material-symbols-outlined text-[#1D4E31] text-[19px] shrink-0 mt-0.5">
                      lightbulb
                    </span>
                    <p className="font-body text-body-sm text-[#1D4E31] leading-relaxed">
                      <span className="font-label mr-1">記住這句就夠了：</span>
                      {current.takeaway}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Clean Focused Spotlight Card (e.g., Draw Conditions or Summary Beat) */
            <div className="max-w-2xl mx-auto w-full flex flex-col gap-4 py-2">
              <div className="animate-academy-stagger-1 flex flex-col gap-2">
                <span className="font-label text-caption text-primary">重點整理</span>
                <h3 className="font-headline text-headline-md text-ink leading-snug">
                  {current.title}
                </h3>
                <p className="font-body text-body-lg text-ink leading-relaxed">{current.body}</p>
              </div>

              {current.example && (
                <div className="animate-academy-stagger-2 rounded-xl bg-primary-soft/65 border border-primary/20 px-4 py-3 font-body text-body-sm text-ink leading-relaxed">
                  <span className="font-label text-primary mr-1">實戰畫面：</span>
                  {current.example}
                </div>
              )}

              {current.warning && (
                <div className="animate-academy-stagger-2 rounded-xl bg-[#FBF3E0] border border-[#D7B26A] px-4 py-3 font-body text-body-sm text-[#5B3607] leading-relaxed">
                  <span className="font-label text-[#8F5B14] mr-1">新手提醒：</span>
                  {current.warning}
                </div>
              )}

              {current.takeaway && (
                <div className="animate-academy-stagger-3 rounded-xl bg-primary-soft/65 border border-primary/25 px-4 py-3 flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-primary text-[20px] shrink-0 mt-0.5">
                    lightbulb
                  </span>
                  <p className="font-body text-body-md text-ink leading-relaxed">
                    <span className="font-label text-primary mr-1.5">重點整理：</span>
                    {current.takeaway}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Continuous Bottom Scene Controls */}
          <div className="pt-3 border-t border-line/80 flex items-center justify-between gap-2.5">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => {
                setAutoPlay(false);
                goTo(safeIdx - 1);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 disabled:opacity-40 font-label text-label-md inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>上一幕</span>
            </button>

            <span className="hidden sm:inline font-label text-caption text-ink-2 truncate max-w-[260px]">
              {isLast
                ? '已到本段最後一幕'
                : `下一幕：${scenes[safeIdx + 1]?.title ?? ''}`}
            </span>

            {isLast && onContinueNextStage ? (
              <button
                type="button"
                onClick={onContinueNextStage}
                className="min-h-[44px] px-5 py-2 rounded-xl btn-imperial-gold font-label text-label-md font-bold inline-flex items-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <span>{nextStageLabel ?? '前往下一章'}</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isLast}
                onClick={() => {
                  setAutoPlay(false);
                  goTo(safeIdx + 1);
                }}
                className="min-h-[44px] px-5 py-2 rounded-xl btn-imperial-walnut disabled:opacity-40 font-label text-label-md inline-flex items-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              >
                <span>下一幕</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Mode B: Optional Compact Full Overview (all diagrams still animated!) */
        <div className="p-4 sm:p-5 flex flex-col gap-4">
          {scenes.map((sc, idx) => (
            <article
              key={sc.id}
              className="rounded-xl bg-background/80 border border-line p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-caption text-primary">
                  第 {idx + 1} 幕 · {sc.chapterTag}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSceneIdx(idx);
                    setViewMode('theater');
                  }}
                  className="font-label text-[11.5px] text-primary hover:underline cursor-pointer"
                >
                  切回劇場播放
                </button>
              </div>
              <h4 className="font-headline text-title-md text-ink">{sc.title}</h4>
              <p className="font-body text-body-md text-ink leading-relaxed">{sc.body}</p>
              {sc.diagram && <RuleMiniDiagramView diagram={sc.diagram} compact />}
              {sc.example && (
                <div className="rounded-lg bg-primary-soft/60 border border-primary/20 px-3 py-2 font-body text-body-sm text-ink leading-relaxed">
                  <span className="font-label text-primary mr-1">看圖懂：</span>
                  {sc.example}
                </div>
              )}
              {sc.warning && (
                <div className="rounded-lg bg-[#FBF3E0] border border-[#D7B26A] px-3 py-2 font-body text-body-sm text-[#5B3607] leading-relaxed">
                  <span className="font-label text-[#8F5B14] mr-1">新手提醒：</span>
                  {sc.warning}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

// Games whose `board` chapter in ZERO_BASIS_RULES is a piece-by-piece list that duplicates Chapter 2 (InitialBoardExplorer)
const PIECE_LIST_BOARD_GAMES: ReadonlySet<GameType> = new Set(['chess', 'shogi', 'dark-chess']);

export function ZeroBasisRulesLesson({
  gameType,
  section,
  onContinueNextStage,
  nextStageLabel,
}: ZeroBasisRulesLessonProps) {
  const guide = ZERO_BASIS_RULES[gameType];
  const boardGuide = BEGINNER_BOARD_GUIDES[gameType];
  const goalChapter = guide.chapters.find((c) => c.id === 'goal') ?? guide.chapters[0];
  const boardChapter = guide.chapters.find((c) => c.id === 'board') ?? guide.chapters[1];
  const specialChapter = guide.chapters.find((c) => c.id === 'special') ?? guide.chapters[3];

  const chapter1Scenes = useMemo(() => {
    const intro: StoryScene = {
      id: `${gameType}-intro`,
      chapterTag: '第 1 章 · 開場速覽',
      title: `一分鐘認識「${guide.gameName}」`,
      body: guide.oneSentencePitch,
      quickFacts: {
        difficultyLabel: guide.difficultyLabel,
        estimatedMinutes: guide.estimatedMinutes,
        whoMovesFirst: guide.quickFacts.whoMovesFirst,
        piecePlacement: guide.quickFacts.piecePlacement,
        howToWin: guide.quickFacts.howToWin,
      },
    };
    const chList: Array<{
      chapter: RuleChapter;
      tag: string;
      extraCard?: { heading: string; body: string };
    }> = [];
    if (boardChapter && !PIECE_LIST_BOARD_GAMES.has(gameType)) {
      chList.push({ chapter: boardChapter, tag: '認識棋盤構造' });
    }
    if (goalChapter) {
      chList.push({
        chapter: goalChapter,
        tag: '回合與勝負判定',
        extraCard: {
          heading: '什麼情況會判定「和局（平手）」？',
          body: boardGuide.winGuide.drawConditions,
        },
      });
    }
    return buildScenesFromChapters(chList, intro);
  }, [boardChapter, boardGuide.winGuide.drawConditions, gameType, goalChapter, guide]);

  const chapter3Scenes = useMemo(() => {
    if (!specialChapter) return [];
    return buildScenesFromChapters([{ chapter: specialChapter, tag: '特殊規則與新手禁忌' }]);
  }, [specialChapter]);

  // =========================================================================
  // CHAPTER 1: CONTINUOUS ANIMATED STORY THEATER — Intro -> Board -> Win/Draw
  // =========================================================================
  if (section === 'chapter1') {
    return (
      <AnimatedStoryDeck
        deckKey={`${gameType}-ch1`}
        scenes={chapter1Scenes}
        onContinueNextStage={onContinueNextStage}
        nextStageLabel={nextStageLabel}
      />
    );
  }

  // =========================================================================
  // CHAPTER 3: SPECIAL RULES & BEGINNER TRAPS — Animated Story Theater
  // =========================================================================
  if (section === 'chapter3-rules') {
    return (
      <AnimatedStoryDeck
        deckKey={`${gameType}-ch3`}
        scenes={chapter3Scenes}
        onContinueNextStage={onContinueNextStage}
        nextStageLabel={nextStageLabel}
      />
    );
  }

  // =========================================================================
  // APPENDIX: PLAIN-LANGUAGE GLOSSARY
  // =========================================================================
  return (
    <div className="flex flex-col gap-4 animate-academy-next">
      <section className="rounded-2xl imperial-card p-4 sm:p-6 flex flex-col gap-4">
        <div className="pb-3 border-b border-line/80">
          <span className="font-label text-caption text-[#8F5B14]">附錄 · 常見棋類術語白話解說</span>
          <h4 className="font-headline text-headline-md text-ink mt-0.5">
            {guide.gameName}・術語辭典（共 {guide.glossary.length} 詞）
          </h4>
          <p className="font-body text-body-md text-ink-2 mt-1 leading-relaxed">
            對局或複盤時看到不熟的名詞，隨時回來翻查這張對照表：
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {guide.glossary.map((entry) => (
            <div
              key={entry.term}
              className="rounded-xl bg-background/80 border border-line p-4 flex flex-col gap-1.5"
            >
              <div className="flex items-center gap-2">
                <span className="font-headline text-title-md text-primary">{entry.term}</span>
                {entry.aka && (
                  <span className="font-label text-caption text-ink-2">· {entry.aka}</span>
                )}
              </div>
              <p className="font-body text-body-md text-ink leading-relaxed mt-0.5">
                {entry.plainMeaning}
              </p>
              <p className="font-body text-body-sm text-ink-2 leading-relaxed">
                <span className="font-label text-primary mr-1">實戰畫面：</span>
                {entry.example}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
