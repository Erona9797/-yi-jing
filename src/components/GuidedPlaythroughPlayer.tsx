import { useEffect, useMemo, useRef, useState } from 'react';
import type { DemoHighlight, DemoPiece } from '../data/academyFullTypes';
import {
  GUIDED_PLAYTHROUGHS,
  type GameGuidedPlaythrough,
  type GuidedAction,
} from '../data/guidedPlaythroughs';
import { createInitialCheckersBoard } from '../games/checkersEngine';
import { createInitialChessState } from '../games/chessEngine';
import { createInitialOthelloBoard } from '../games/othelloEngine';
import { createInitialShogiBoard, getShogiPieceLabel } from '../games/shogiEngine';
import { createInitialXiangqiBoard, XQ_LABELS } from '../games/xiangqiEngine';
import type { GameType, UserSettings } from '../types';
import { soundEngine } from '../utils/sound';
import {
  CheckThreatHaloSvg,
  getBoardFitClass,
  MoveArcTrailSvg,
  OrnateBoardFrame,
  RoyalSelectionHaloSvg,
  SharedVfxDefs,
  SvgSmartBadge,
  ThreatBeamSvg,
  type BattleSeal,
} from './BoardEffects';
import { ChessPieceDefs, ChessPieceG } from './ChessPieceSvg';
import { getBoardWoodColors } from './MatchChrome';

interface GuidedPlaythroughPlayerProps {
  gameType: GameType;
  settings: UserSettings;
  onStartPractice: (gameType: GameType) => void;
  onOpenPieceGuide: () => void;
}

interface BoardSpec {
  rows: number;
  cols: number;
  svgW: number;
  svgH: number;
  padX: number;
  padY: number;
  isIntersection: boolean;
}

const CHESS_SYMBOL_MAP: Record<
  NonNullable<DemoPiece['chessType']>,
  { white: string; black: string }
> = {
  k: { white: '♔', black: '♚' },
  q: { white: '♕', black: '♛' },
  r: { white: '♖', black: '♜' },
  b: { white: '♗', black: '♝' },
  n: { white: '♘', black: '♞' },
  p: { white: '♙', black: '♟' },
};

function getFullBoardSpec(gameType: GameType): BoardSpec {
  switch (gameType) {
    case 'xiangqi':
      return { rows: 10, cols: 9, svgW: 380, svgH: 422, padX: 28, padY: 28, isIntersection: true };
    case 'dark-chess':
      return { rows: 4, cols: 8, svgW: 416, svgH: 224, padX: 16, padY: 16, isIntersection: false };
    case 'go':
      return { rows: 13, cols: 13, svgW: 360, svgH: 360, padX: 24, padY: 24, isIntersection: true };
    case 'chess':
      return { rows: 8, cols: 8, svgW: 360, svgH: 360, padX: 20, padY: 20, isIntersection: false };
    case 'shogi':
      return { rows: 9, cols: 9, svgW: 360, svgH: 387, padX: 18, padY: 18, isIntersection: false };
    case 'checkers':
      return { rows: 8, cols: 8, svgW: 360, svgH: 360, padX: 20, padY: 20, isIntersection: false };
    case 'othello':
      return { rows: 8, cols: 8, svgW: 360, svgH: 360, padX: 20, padY: 20, isIntersection: false };
    case 'gomoku':
      return { rows: 15, cols: 15, svgW: 380, svgH: 380, padX: 24, padY: 24, isIntersection: true };
  }
}

function buildAuthenticInitialPieces(playthrough: GameGuidedPlaythrough): DemoPiece[] {
  if (playthrough.customInitialPieces) {
    return playthrough.customInitialPieces.map((p) => ({ ...p }));
  }

  const { gameType } = playthrough;
  if (gameType === 'xiangqi') {
    const b = createInitialXiangqiBoard();
    const list: DemoPiece[] = [];
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = b[r][c];
        if (p) {
          list.push({
            id: `gp-xq-${r}-${c}`,
            r,
            c,
            label: XQ_LABELS[p.side][p.type],
            side: p.side,
          });
        }
      }
    }
    return list;
  }

  if (gameType === 'chess') {
    const st = createInitialChessState();
    const list: DemoPiece[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = st.board[r][c];
        if (p) {
          const side = p.color === 'w' ? 'white' : 'black';
          list.push({
            id: `gp-ch-${r}-${c}`,
            r,
            c,
            label: CHESS_SYMBOL_MAP[p.type][side],
            side,
            chessType: p.type,
          });
        }
      }
    }
    return list;
  }

  if (gameType === 'shogi') {
    const b = createInitialShogiBoard();
    const list: DemoPiece[] = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const p = b[r][c];
        if (p) {
          list.push({
            id: `gp-sg-${r}-${c}`,
            r,
            c,
            label: getShogiPieceLabel(p),
            side: p.side === 'sente' ? 'red' : 'black',
            promoted: p.promoted,
          });
        }
      }
    }
    return list;
  }

  if (gameType === 'checkers') {
    const b = createInitialCheckersBoard();
    const list: DemoPiece[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (p) {
          list.push({
            id: `gp-ck-${r}-${c}`,
            r,
            c,
            label: '',
            side: p.side,
            king: p.king,
          });
        }
      }
    }
    return list;
  }

  if (gameType === 'othello') {
    const b = createInitialOthelloBoard();
    const list: DemoPiece[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const s = b[r][c];
        if (s) {
          list.push({ id: `gp-ot-${r}-${c}`, r, c, label: '', side: s });
        }
      }
    }
    return list;
  }

  // Go (13x13) and Gomoku (15x15) start empty
  return [];
}

function applyGuidedAction(pieces: DemoPiece[], action: GuidedAction): DemoPiece[] {
  const rmSet = new Set((action.remove ?? []).map((pt) => `${pt.r}-${pt.c}`));
  const flipMap = new Map((action.flipToSide ?? []).map((f) => [`${f.r}-${f.c}`, f.side]));

  if (action.kind === 'flip') {
    return pieces.map((p) => {
      if (p.r === action.to.r && p.c === action.to.c) {
        return {
          ...p,
          hidden: false,
          label: action.reveal?.label ?? p.label,
          side: action.reveal?.side ?? p.side,
        };
      }
      return { ...p };
    });
  }

  if (action.kind === 'place') {
    const next = pieces
      .filter((p) => !rmSet.has(`${p.r}-${p.c}`) && !(p.r === action.to.r && p.c === action.to.c))
      .map((p) => {
        const ns = flipMap.get(`${p.r}-${p.c}`);
        return ns ? { ...p, side: ns } : { ...p };
      });
    next.push({
      id: `gp-placed-${action.to.r}-${action.to.c}-${Date.now()}`,
      r: action.to.r,
      c: action.to.c,
      label: action.placePiece?.label ?? '',
      side: action.placePiece?.side ?? 'black',
    });
    return next;
  }

  // kind === 'move'
  const from = action.from;
  if (!from) return pieces;

  return pieces
    .filter((p) => !(p.r === action.to.r && p.c === action.to.c) && !rmSet.has(`${p.r}-${p.c}`))
    .map((p) => {
      if (p.r === from.r && p.c === from.c) {
        const nextSide = p.side;
        const nextChessType = action.promoteTo?.chessType ?? p.chessType;
        const nextLabel =
          action.promoteTo?.label ??
          (nextChessType && (nextSide === 'white' || nextSide === 'black')
            ? CHESS_SYMBOL_MAP[nextChessType][nextSide]
            : p.label);
        return {
          ...p,
          r: action.to.r,
          c: action.to.c,
          label: nextLabel,
          chessType: nextChessType,
          promoted: action.promoteTo?.promoted ?? p.promoted,
          king: action.promoteTo?.king ?? p.king,
        };
      }
      const ns = flipMap.get(`${p.r}-${p.c}`);
      return ns ? { ...p, side: ns } : { ...p };
    });
}

type LessonPhase = 'awaiting-player' | 'opponent-thinking' | 'completed';

interface MoveTrail {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  isCapture?: boolean;
}

export function GuidedPlaythroughPlayer({
  gameType,
  settings,
  onStartPractice,
  onOpenPieceGuide,
}: GuidedPlaythroughPlayerProps) {
  const playthrough = GUIDED_PLAYTHROUGHS[gameType];
  const wood = getBoardWoodColors(settings.boardTheme);
  const spec = useMemo(() => getFullBoardSpec(gameType), [gameType]);

  const [pieces, setPieces] = useState<DemoPiece[]>(() => buildAuthenticInitialPieces(playthrough));
  const [turnIdx, setTurnIdx] = useState(0);
  const [phase, setPhase] = useState<LessonPhase>('awaiting-player');
  const [selectedPos, setSelectedPos] = useState<{ r: number; c: number } | null>(null);
  const [moveTrail, setMoveTrail] = useState<MoveTrail | null>(null);
  const [nudgeMessage, setNudgeMessage] = useState<string | null>(null);
  const [praiseMessage, setPraiseMessage] = useState<string | null>(null);
  const [lastOpponentNote, setLastOpponentNote] = useState<string | null>(null);
  const [checkRings, setCheckRings] = useState<{ r: number; c: number; label?: string }[]>([]);
  const [threatLines, setThreatLines] = useState<
    { from: { r: number; c: number }; to: { r: number; c: number } }[]
  >([]);
  const [winLine, setWinLine] = useState<{ r: number; c: number }[] | undefined>(undefined);
  const [seal, setSeal] = useState<BattleSeal | null>(null);
  const [showBriefing, setShowBriefing] = useState(false);

  const timersRef = useRef<number[]>([]);

  const clearAllTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  const resetPlaythrough = (targetPlaythrough: GameGuidedPlaythrough) => {
    clearAllTimers();
    setPieces(buildAuthenticInitialPieces(targetPlaythrough));
    setTurnIdx(0);
    setPhase('awaiting-player');
    setSelectedPos(null);
    setMoveTrail(null);
    setNudgeMessage(null);
    setPraiseMessage(null);
    setLastOpponentNote(null);
    setCheckRings([]);
    setThreatLines([]);
    setWinLine(undefined);
    setSeal(null);
  };

  useEffect(() => {
    resetPlaythrough(GUIDED_PLAYTHROUGHS[gameType]);
    return () => clearAllTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameType]);

  useEffect(() => {
    if (!seal) return;
    const t = window.setTimeout(() => setSeal(null), 2000);
    return () => window.clearTimeout(t);
  }, [seal]);

  const currentTurn = playthrough.turns[turnIdx] ?? playthrough.turns[playthrough.turns.length - 1];
  const totalTurns = playthrough.turns.length;

  const cellW = spec.isIntersection
    ? (spec.svgW - spec.padX * 2) / (spec.cols - 1)
    : (spec.svgW - spec.padX * 2) / spec.cols;
  const cellH = spec.isIntersection
    ? (spec.svgH - spec.padY * 2) / (spec.rows - 1)
    : (spec.svgH - spec.padY * 2) / spec.rows;
  const pieceRadius = Math.min(cellW, cellH) * 0.43;

  const getCoord = (r: number, c: number) => {
    if (spec.isIntersection) {
      return { x: spec.padX + c * cellW, y: spec.padY + r * cellH };
    }
    return {
      x: spec.padX + c * cellW + cellW / 2,
      y: spec.padY + r * cellH + cellH / 2,
    };
  };

  const playSound = (kind: 'click' | 'move' | 'capture' | 'check' | 'win' | 'royalFlip') => {
    soundEngine.play(kind, {
      enabled: settings.soundEnabled,
      volume: Math.min(settings.volume, 72),
      style: settings.soundStyle,
      gameType,
      boardTheme: settings.boardTheme,
    });
  };

  const executeCurrentPlayerMove = () => {
    if (phase !== 'awaiting-player') return;
    const turn = playthrough.turns[turnIdx];
    if (!turn) return;

    const action = turn.playerAction;
    const nextPieces = applyGuidedAction(pieces, action);
    setPieces(nextPieces);
    setSelectedPos(null);
    setNudgeMessage(null);
    setPraiseMessage(turn.afterPlayerPraise);

    if (action.kind === 'move' && action.from) {
      setMoveTrail({
        fromR: action.from.r,
        fromC: action.from.c,
        toR: action.to.r,
        toC: action.to.c,
        isCapture: Boolean(action.isCapture || action.remove?.length),
      });
    } else {
      setMoveTrail(null);
    }

    setCheckRings(turn.afterCheckRings ?? []);
    setThreatLines(turn.afterThreatLines ?? []);
    setWinLine(turn.afterWinLine);

    if (!turn.opponentReply) {
      // Final winning turn!
      setPhase('completed');
      setSeal({
        id: Date.now(),
        title: playthrough.victorySeal,
        tone: 'royal',
      });
      playSound('win');
      return;
    }

    // Play appropriate feedback sound for student move
    if (turn.afterCheckRings && turn.afterCheckRings.length > 0) {
      playSound('check');
    } else if (action.kind === 'flip') {
      playSound('royalFlip');
    } else if (action.isCapture || action.remove?.length || action.flipToSide?.length) {
      playSound('capture');
    } else {
      playSound('move');
    }

    // Schedule real legal opponent reply
    setPhase('opponent-thinking');
    const reply = turn.opponentReply;
    const timerId = window.setTimeout(() => {
      const afterOpponent = applyGuidedAction(nextPieces, reply.action);
      setPieces(afterOpponent);
      setLastOpponentNote(reply.narration);
      setPraiseMessage(null);
      setCheckRings([]);
      setThreatLines([]);
      setWinLine(undefined);

      if (reply.action.kind === 'move' && reply.action.from) {
        setMoveTrail({
          fromR: reply.action.from.r,
          fromC: reply.action.from.c,
          toR: reply.action.to.r,
          toC: reply.action.to.c,
          isCapture: Boolean(reply.action.isCapture || reply.action.remove?.length),
        });
      } else {
        setMoveTrail(null);
      }

      if (reply.action.kind === 'flip') {
        playSound('royalFlip');
      } else if (
        reply.action.isCapture ||
        reply.action.remove?.length ||
        reply.action.flipToSide?.length
      ) {
        playSound('capture');
      } else {
        playSound('move');
      }

      if (turnIdx + 1 < playthrough.turns.length) {
        setTurnIdx(turnIdx + 1);
        setPhase('awaiting-player');
      } else {
        setPhase('completed');
      }
    }, 1250);
    timersRef.current.push(timerId);
  };

  const handleCellClick = (r: number, c: number) => {
    if (phase !== 'awaiting-player') return;
    const action = currentTurn.playerAction;

    if (action.kind === 'place' || action.kind === 'flip') {
      if (action.to.r === r && action.to.c === c) {
        executeCurrentPlayerMove();
      } else {
        setNudgeMessage(currentTurn.gentleNudge);
        playSound('click');
      }
      return;
    }

    // kind === 'move'
    if (!action.from) return;

    // Step 1: Clicking the highlighted piece selects it
    if (action.from.r === r && action.from.c === c) {
      setSelectedPos({ r, c });
      setNudgeMessage(null);
      playSound('click');
      return;
    }

    // Step 2: Clicking the destination executes the move!
    // (If beginner clicks the glowing destination directly, gently guide them to pick up the piece first — or if already selected, move!)
    if (action.to.r === r && action.to.c === c) {
      if (selectedPos && selectedPos.r === action.from.r && selectedPos.c === action.from.c) {
        executeCurrentPlayerMove();
      } else {
        setSelectedPos({ r: action.from.r, c: action.from.c });
        setNudgeMessage('已選中提示棋子，請再點擊一次高亮目標格完成此步。');
        playSound('click');
      }
      return;
    }

    setNudgeMessage(currentTurn.gentleNudge);
    playSound('click');
  };

  // Compute interactive guide highlights on the board
  const activeHighlights: DemoHighlight[] = useMemo(() => {
    if (phase !== 'awaiting-player') return [];
    const list: DemoHighlight[] = [];
    if (currentTurn.guideHighlights) {
      list.push(...currentTurn.guideHighlights);
    }

    const action = currentTurn.playerAction;
    if (action.kind === 'place') {
      list.push({
        r: action.to.r,
        c: action.to.c,
        tone: 'legal',
        label: '點這裡落子',
      });
    } else if (action.kind === 'flip') {
      list.push({
        r: action.to.r,
        c: action.to.c,
        tone: 'win',
        label: '點這顆翻開',
      });
    } else if (action.kind === 'move') {
      const isCapture = Boolean(action.isCapture || action.remove?.length);
      list.push({
        r: action.to.r,
        c: action.to.c,
        tone: isCapture ? 'capture' : 'legal',
        label: selectedPos ? (isCapture ? '點此吃子' : '點此落點') : undefined,
      });
    }
    return list;
  }, [phase, currentTurn, selectedPos]);

  const guideOriginPos =
    phase === 'awaiting-player' && currentTurn.playerAction.kind === 'move'
      ? currentTurn.playerAction.from
      : undefined;

  const isOriginSelected = Boolean(
    guideOriginPos &&
      selectedPos &&
      selectedPos.r === guideOriginPos.r &&
      selectedPos.c === guideOriginPos.c
  );

  // Render full-size authentic board surface
  const renderBoardSurface = () => {
    if (gameType === 'xiangqi') {
      const left = spec.padX;
      const right = spec.svgW - spec.padX;
      const top = spec.padY;
      const bottom = spec.svgH - spec.padY;
      const y4 = top + 4 * cellH;
      const y5 = top + 5 * cellH;
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
          <rect x="8" y="8" width={spec.svgW - 16} height={spec.svgH - 16} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
          <rect x="12" y="12" width={spec.svgW - 24} height={spec.svgH - 24} rx="3" fill="none" stroke="#C59852" strokeWidth="1" />
          <rect x={left} y={y4} width={right - left} height={y5 - y4} fill={wood.river} />
          <g stroke="#4E3416" strokeWidth="1.1">
            {Array.from({ length: 10 }, (_, r) => (
              <line key={`gp-xq-h-${r}`} x1={left} y1={top + r * cellH} x2={right} y2={top + r * cellH} />
            ))}
            {Array.from({ length: 9 }, (_, c) => {
              const x = left + c * cellW;
              if (c === 0 || c === 8) {
                return <line key={`gp-xq-v-${c}`} x1={x} y1={top} x2={x} y2={bottom} />;
              }
              return (
                <g key={`gp-xq-v-${c}`}>
                  <line x1={x} y1={top} x2={x} y2={y4} />
                  <line x1={x} y1={y5} x2={x} y2={bottom} />
                </g>
              );
            })}
            <line x1={left + 3 * cellW} y1={top} x2={left + 5 * cellW} y2={top + 2 * cellH} />
            <line x1={left + 5 * cellW} y1={top} x2={left + 3 * cellW} y2={top + 2 * cellH} />
            <line x1={left + 3 * cellW} y1={top + 7 * cellH} x2={left + 5 * cellW} y2={bottom} />
            <line x1={left + 5 * cellW} y1={top + 7 * cellH} x2={left + 3 * cellW} y2={bottom} />
          </g>
          <text x={left + 2 * cellW} y={(y4 + y5) / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontSize="16" fontWeight="700" fill="#5C3D1A" opacity="0.82">
            楚 河
          </text>
          <text x={left + 6 * cellW} y={(y4 + y5) / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontSize="16" fontWeight="700" fill="#5C3D1A" opacity="0.82">
            漢 界
          </text>
        </>
      );
    }

    if (gameType === 'chess' || gameType === 'checkers') {
      const files = 'abcdefgh';
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill="#4B2E17" />
          {Array.from({ length: 8 }, (_, r) =>
            Array.from({ length: 8 }, (__, c) => (
              <rect
                key={`gp-sq-${r}-${c}`}
                x={spec.padX + c * cellW}
                y={spec.padY + r * cellH}
                width={cellW}
                height={cellH}
                fill={(r + c) % 2 === 1 ? '#9B6C43' : '#F3E5CE'}
              />
            ))
          )}
          <rect x={spec.padX} y={spec.padY} width={cellW * 8} height={cellH * 8} fill="none" stroke="#D4A860" strokeWidth="1.5" />
          {Array.from({ length: 8 }, (_, i) => (
            <g key={`gp-coord-${i}`} fill="#E8C988" fontSize="9.5" fontWeight="600" opacity="0.88">
              <text x={spec.padX + i * cellW + cellW / 2} y={spec.svgH - 6} textAnchor="middle">
                {files[i]}
              </text>
              <text x={9} y={spec.padY + i * cellH + cellH / 2 + 3} textAnchor="middle">
                {8 - i}
              </text>
            </g>
          ))}
        </>
      );
    }

    if (gameType === 'othello') {
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill="#3C2512" />
          <rect x={spec.padX} y={spec.padY} width={cellW * 8} height={cellH * 8} fill="#164B30" />
          <g stroke="#C8A054" strokeWidth="1" opacity="0.74">
            {Array.from({ length: 9 }, (_, i) => (
              <g key={`gp-ot-l-${i}`}>
                <line x1={spec.padX} y1={spec.padY + i * cellH} x2={spec.padX + cellW * 8} y2={spec.padY + i * cellH} />
                <line x1={spec.padX + i * cellW} y1={spec.padY} x2={spec.padX + i * cellW} y2={spec.padY + cellH * 8} />
              </g>
            ))}
          </g>
          {[
            [2, 2],
            [2, 6],
            [6, 2],
            [6, 6],
          ].map(([r, c]) => (
            <circle key={`gp-ot-d-${r}-${c}`} cx={spec.padX + c * cellW} cy={spec.padY + r * cellH} r="2.4" fill="#E5C075" />
          ))}
        </>
      );
    }

    if (gameType === 'shogi') {
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
          <rect x="6" y="6" width={spec.svgW - 12} height={spec.svgH - 12} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
          <rect x="10" y="10" width={spec.svgW - 20} height={spec.svgH - 20} rx="3" fill="none" stroke="#C59852" strokeWidth="1" />
          <rect x={spec.padX} y={spec.padY} width={cellW * 9} height={cellH * 3} fill="#A62520" fillOpacity="0.07" />
          <rect x={spec.padX} y={spec.padY + cellH * 6} width={cellW * 9} height={cellH * 3} fill="#2E6B47" fillOpacity="0.06" />
          <g stroke="#4E3416" strokeWidth="1.05">
            {Array.from({ length: 10 }, (_, i) => (
              <g key={`gp-sg-l-${i}`}>
                <line x1={spec.padX} y1={spec.padY + i * cellH} x2={spec.padX + cellW * 9} y2={spec.padY + i * cellH} />
                <line x1={spec.padX + i * cellW} y1={spec.padY} x2={spec.padX + i * cellW} y2={spec.padY + cellH * 9} />
              </g>
            ))}
          </g>
          {[
            [3, 3],
            [3, 6],
            [6, 3],
            [6, 6],
          ].map(([r, c]) => (
            <circle key={`gp-sg-d-${r}-${c}`} cx={spec.padX + c * cellW} cy={spec.padY + r * cellH} r="2.4" fill="#4E3416" />
          ))}
        </>
      );
    }

    if (gameType === 'go' || gameType === 'gomoku') {
      const n = spec.rows;
      const stars =
        gameType === 'go'
          ? [
              [3, 3],
              [3, 9],
              [6, 6],
              [9, 3],
              [9, 9],
            ]
          : [
              [3, 3],
              [3, 11],
              [7, 7],
              [11, 3],
              [11, 11],
            ];
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
          <rect x="7" y="7" width={spec.svgW - 14} height={spec.svgH - 14} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
          <rect x="11" y="11" width={spec.svgW - 22} height={spec.svgH - 22} rx="3" fill="none" stroke="#C59852" strokeWidth="1" />
          <g stroke="#4E381C" strokeWidth="0.95">
            {Array.from({ length: n }, (_, i) => (
              <g key={`gp-gg-l-${i}`}>
                <line x1={spec.padX} y1={spec.padY + i * cellH} x2={spec.svgW - spec.padX} y2={spec.padY + i * cellH} />
                <line x1={spec.padX + i * cellW} y1={spec.padY} x2={spec.padX + i * cellW} y2={spec.svgH - spec.padY} />
              </g>
            ))}
          </g>
          {stars.map(([r, c]) => (
            <circle key={`gp-gg-s-${r}-${c}`} cx={spec.padX + c * cellW} cy={spec.padY + r * cellH} r="2.8" fill="#4E381C" />
          ))}
        </>
      );
    }

    // Dark Chess 4x8
    return (
      <>
        <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
        <rect x="6" y="6" width={spec.svgW - 12} height={spec.svgH - 12} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
        <g stroke="#4E3416" strokeWidth="1.2">
          {Array.from({ length: 5 }, (_, r) => (
            <line key={`gp-dc-h-${r}`} x1={spec.padX} y1={spec.padY + r * cellH} x2={spec.padX + cellW * 8} y2={spec.padY + r * cellH} />
          ))}
          {Array.from({ length: 9 }, (_, c) => (
            <line key={`gp-dc-v-${c}`} x1={spec.padX + c * cellW} y1={spec.padY} x2={spec.padX + c * cellW} y2={spec.padY + cellH * 4} />
          ))}
        </g>
      </>
    );
  };

  const renderPiece = (p: DemoPiece, idx: number) => {
    const { x, y } = getCoord(p.r, p.c);
    const r = pieceRadius;
    const isLifted =
      isOriginSelected && guideOriginPos?.r === p.r && guideOriginPos?.c === p.c;

    if (gameType === 'go' || gameType === 'gomoku' || gameType === 'othello') {
      const sr = gameType === 'othello' ? r * 0.88 : r * 0.96;
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`} pointerEvents="none">
          <circle cx="1.2" cy="2" r={sr} fill="#140B04" opacity="0.38" />
          <circle
            cx="0"
            cy="0"
            r={sr}
            fill={p.side === 'black' ? 'url(#gp-stone-black)' : 'url(#gp-stone-white)'}
            stroke={gameType === 'othello' ? '#C89B54' : p.side === 'white' ? '#B0A08A' : 'none'}
            strokeWidth={gameType === 'othello' ? '1.2' : '0.7'}
          />
        </g>
      );
    }

    if (gameType === 'chess') {
      const pieceType = p.chessType ?? 'p';
      const pieceColor = p.side === 'white' ? 'w' : 'b';
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${isLifted ? y - 3.5 : y})`} pointerEvents="none">
          <ChessPieceG
            type={pieceType}
            color={pieceColor}
            cx={0}
            cy={0}
            size={Math.min(cellW, cellH) * 0.92}
            prefix="gp"
          />
        </g>
      );
    }

    if (gameType === 'checkers') {
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${isLifted ? y - 3.5 : y})`} pointerEvents="none">
          <ellipse cx="1.2" cy="3.4" rx={r * 0.92} ry={r * 0.84} fill="#120904" opacity="0.45" />
          <circle
            cx="0"
            cy="0"
            r={r * 0.9}
            fill={p.side === 'white' ? 'url(#gp-ivory)' : 'url(#gp-ebony)'}
            stroke={p.king || isLifted ? '#F3C767' : p.side === 'white' ? '#B59360' : '#856542'}
            strokeWidth={p.king || isLifted ? '2.4' : '1.4'}
          />
          <circle cx="0" cy="0" r={r * 0.65} fill="none" stroke={p.side === 'white' ? '#CBB084' : '#6A5643'} strokeWidth="1" opacity="0.8" />
          {p.king && (
            <text y="0.8" textAnchor="middle" dominantBaseline="central" fontSize={r * 0.85} fill={p.side === 'white' ? '#9C6B16' : '#F8D47C'}>
              ♛
            </text>
          )}
        </g>
      );
    }

    if (gameType === 'shogi') {
      const rot = p.side === 'black' ? 180 : 0;
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${isLifted ? y - 3.5 : y}) rotate(${rot})`} pointerEvents="none">
          <polygon points="0,-16 12,-11 14,15 -14,15 -12,-11" fill="#1D1106" opacity="0.34" transform="translate(1, 2.2)" />
          <polygon
            points="0,-16 12,-11 14,15 -14,15 -12,-11"
            fill="url(#gp-wood-disc)"
            stroke={isLifted ? '#2563EB' : p.promoted ? '#A62520' : '#7D572A'}
            strokeWidth={isLifted ? '2.2' : '1.2'}
          />
          <text y="2" textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontWeight="800" fontSize="15" fill={p.promoted ? '#B31F1A' : '#1E140B'}>
            {p.label}
          </text>
        </g>
      );
    }

    if (p.hidden) {
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`} pointerEvents="none">
          <ellipse cx="1.6" cy="3.2" rx={r} ry={r * 0.92} fill="#1A0E04" opacity="0.42" />
          <ellipse cx="0" cy="0" rx={r} ry={r * 0.92} fill="url(#gp-back-disc)" />
          <ellipse cx="0" cy="0" rx={r * 0.76} ry={r * 0.7} fill="none" stroke="#F1CF86" strokeWidth="1.1" opacity="0.82" />
          <path d="M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2 Z" fill="#F3D186" opacity="0.88" />
        </g>
      );
    }

    const isXiangqi = gameType === 'xiangqi';
    const dr = isXiangqi ? r * 1.1 : r;
    return (
      <g key={p.id || idx} transform={`translate(${x}, ${isLifted ? y - 3.5 : y})`} pointerEvents="none">
        <ellipse cx="1.5" cy="3.2" rx={dr} ry={dr * 0.94} fill="#1A0E04" opacity="0.4" />
        <ellipse cx="0" cy="0" rx={dr} ry={dr * 0.94} fill="url(#gp-wood-disc)" />
        <ellipse
          cx="0"
          cy="0"
          rx={dr * 0.84}
          ry={dr * 0.79}
          fill="none"
          stroke={isLifted ? '#2563EB' : p.side === 'red' ? '#9E2B25' : '#25180B'}
          strokeWidth={isLifted ? '2.3' : '1.4'}
          opacity="0.92"
        />
        <text y="0.2" textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontWeight="800" fontSize={isXiangqi ? dr * 1.24 : dr * 1.12} fill={p.side === 'red' ? '#9E2B25' : '#1E140A'}>
          {p.label}
        </text>
      </g>
    );
  };

  const renderHighlight = (h: DemoHighlight, idx: number) => {
    const { x, y } = getCoord(h.r, h.c);
    const hr = pieceRadius * 0.92;
    if (h.tone === 'legal') {
      return (
        <g key={`gp-hl-${idx}`} pointerEvents="none">
          <g transform={`translate(${x}, ${y})`}>
            <circle cx="0" cy="0" r={hr * 0.98} fill="#2E8B57" fillOpacity="0.3" stroke="#2E8B57" strokeWidth="2" />
            <circle cx="0" cy="0" r={Math.max(4.5, hr * 0.38)} fill="#2E8B57" stroke="#FFF8E2" strokeWidth="1.3" />
          </g>
          {h.label && (
            <SvgSmartBadge
              x={x}
              y={y}
              label={h.label}
              offsetY={hr + 11}
              fill="#1F633C"
              stroke="#C9F2D7"
              textColor="#FFF9EC"
              fontSize={9}
              boardWidth={spec.svgW}
              boardHeight={spec.svgH}
            />
          )}
        </g>
      );
    }
    if (h.tone === 'capture') {
      return (
        <g key={`gp-hl-${idx}`} pointerEvents="none">
          <g transform={`translate(${x}, ${y})`}>
            <circle cx="0" cy="0" r={hr * 1.16} fill="#D93829" fillOpacity="0.24" stroke="#E04338" strokeWidth="2.2" strokeDasharray="4 2" />
          </g>
          {h.label && (
            <SvgSmartBadge
              x={x}
              y={y}
              label={h.label}
              offsetY={hr + 11}
              fill="#B91C1C"
              stroke="#FFFFFF"
              textColor="#FFFFFF"
              fontSize={9}
              boardWidth={spec.svgW}
              boardHeight={spec.svgH}
            />
          )}
        </g>
      );
    }
    if (h.tone === 'zone') {
      return (
        <g key={`gp-hl-${idx}`} pointerEvents="none">
          <g transform={`translate(${x}, ${y})`}>
            <circle cx="0" cy="0" r={hr * 1.05} fill="#10B981" fillOpacity="0.24" stroke="#059669" strokeWidth="2.1" strokeDasharray="4 3" />
          </g>
          {h.label && (
            <SvgSmartBadge
              x={x}
              y={y}
              label={h.label}
              offsetY={hr + 11}
              preferBelow
              fill="#047857"
              stroke="#FFFFFF"
              textColor="#FFFFFF"
              fontSize={8.8}
              boardWidth={spec.svgW}
              boardHeight={spec.svgH}
            />
          )}
        </g>
      );
    }
    return (
      <g key={`gp-hl-${idx}`} pointerEvents="none">
        <g transform={`translate(${x}, ${y})`}>
          <circle cx="0" cy="0" r={hr * 1.18} fill="#38BDF8" fillOpacity="0.22" stroke="#2563EB" strokeWidth="2.5" />
        </g>
        {h.label && (
          <SvgSmartBadge
            x={x}
            y={y}
            label={h.label}
            offsetY={hr + 11}
            fill="#1D4ED8"
            stroke="#FFFFFF"
            textColor="#FFFFFF"
            fontSize={9}
            boardWidth={spec.svgW}
            boardHeight={spec.svgH}
          />
        )}
      </g>
    );
  };

  const completedTurnsCount = phase === 'completed' ? totalTurns : turnIdx;
  const progressPct = Math.round((completedTurnsCount / totalTurns) * 100);

  return (
    <div className="flex flex-col gap-3.5">
      {/* 1. COMPACT ORIENTATION BAR (Collapsible on mobile so the board stays immediately visible) */}
      <section className="rounded-2xl imperial-card px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h3 className="font-headline text-title-md sm:text-title-lg text-ink leading-snug truncate">
              {playthrough.lessonTitle}
            </h3>
            <p className="font-body text-caption sm:text-body-sm text-ink-2 mt-0.5 line-clamp-1">
              {playthrough.lessonSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowBriefing((v) => !v)}
              aria-expanded={showBriefing}
              className="md:hidden min-h-[38px] px-2.5 py-1.5 rounded-xl bg-surface-2 border border-line text-ink font-label text-[12px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px] text-primary">
                {showBriefing ? 'expand_less' : 'info'}
              </span>
              <span>{showBriefing ? '收起說明' : '局前說明'}</span>
            </button>
            <button
              type="button"
              onClick={() => resetPlaythrough(playthrough)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 font-label text-[12px] sm:text-label-md inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[17px]">restart_alt</span>
              <span>重來</span>
            </button>
          </div>
        </div>

        {/* Clean 3-column inline orientation strip (always open on md+, toggleable on mobile) */}
        <div
          className={`${
            showBriefing ? 'grid' : 'hidden md:grid'
          } grid-cols-1 md:grid-cols-3 gap-2.5 pt-2.5 border-t border-line/70`}
        >
          <div className="flex items-start gap-2 min-w-0">
            <span className="font-label text-[11px] text-primary shrink-0 mt-0.5">① 我是誰</span>
            <p className="font-body text-body-sm text-ink leading-snug">
              {playthrough.orientation.whoAmI}
            </p>
          </div>
          <div className="flex items-start gap-2 min-w-0">
            <span className="font-label text-[11px] text-primary shrink-0 mt-0.5">② 輪流方式</span>
            <p className="font-body text-body-sm text-ink leading-snug">
              {playthrough.orientation.howTurnsWork}
            </p>
          </div>
          <div className="flex items-start gap-2 min-w-0">
            <span className="font-label text-[11px] text-[#8F5B14] shrink-0 mt-0.5">③ 獲勝條件</span>
            <p className="font-body text-body-sm text-ink leading-snug">
              {playthrough.orientation.howToWin}
            </p>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE LIVE BOARD + TEACHER COACHING JOURNEY */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left/Center: Live Interactive Full-Size Board */}
        <div className="lg:col-span-7 rounded-2xl imperial-card p-3.5 sm:p-5 flex flex-col gap-3">
          {/* Status bar above board (fixed min-height so button visibility never shifts board) */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line min-h-[44px]">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  phase === 'completed'
                    ? 'bg-[#2E7D4F]'
                    : phase === 'opponent-thinking'
                    ? 'bg-[#C98A1B]'
                    : 'bg-primary'
                }`}
              />
              <span className="font-headline text-title-md text-ink truncate">
                {phase === 'completed'
                  ? '第一盤引導對局走完囉！'
                  : phase === 'opponent-thinking'
                  ? '對手正在回應一步合法棋⋯⋯'
                  : `第 ${currentTurn.turnNumber} / ${totalTurns} 回合 · ${currentTurn.skillTitle}`}
              </span>
            </div>
            <button
              type="button"
              onClick={executeCurrentPlayerMove}
              disabled={phase !== 'awaiting-player'}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg bg-primary-soft border border-primary/25 text-primary hover:bg-primary hover:text-on-primary transition-colors font-label text-label-md inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                phase === 'awaiting-player' ? '' : 'invisible pointer-events-none'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">auto_fix_high</span>
              <span>示範此步</span>
            </button>
          </div>

          {/* Live Teacher Dialogue Bubble right above the board (fixed height so text swaps never push the board!) */}
          <div
            role="status"
            className={`h-[80px] sm:h-[88px] overflow-y-auto overscroll-contain rounded-xl border px-3.5 pt-2 pb-3.5 flex flex-col justify-start gap-1 transition-colors ${
              phase === 'completed'
                ? 'bg-[#E7F4EC] border-[#6FA783] text-[#1D4E31]'
                : nudgeMessage
                ? 'bg-[#FFF3E0] border-[#DFAA5E] text-[#6A3B06]'
                : praiseMessage
                ? 'bg-[#E7F4EC] border-[#6FA783] text-[#1D4E31]'
                : 'bg-primary-soft/65 border-primary/25 text-ink'
            }`}
          >
            {lastOpponentNote && phase === 'awaiting-player' && !nudgeMessage && !praiseMessage && (
              <div className="font-body text-caption text-ink-2 pb-1 border-b border-line/70">
                對手剛才回應：{lastOpponentNote}
              </div>
            )}

            <div className="flex items-start gap-2.5">
              <span className="material-symbols-outlined material-symbols-filled text-[20px] shrink-0 mt-0.5 text-primary">
                {phase === 'completed'
                  ? 'celebration'
                  : nudgeMessage
                  ? 'front_hand'
                  : praiseMessage
                  ? 'thumb_up'
                  : 'school'}
              </span>
              <div className="font-body text-body-md leading-relaxed font-medium">
                {phase === 'completed'
                  ? playthrough.graduationHeadline
                  : nudgeMessage
                  ? nudgeMessage
                  : praiseMessage
                  ? praiseMessage
                  : isOriginSelected
                  ? `太好了！已拿起棋子，現在點棋盤上發亮的目標格就能完成第 ${currentTurn.turnNumber} 步！`
                  : currentTurn.teacherPrompt}
              </div>
            </div>
          </div>

          {/* Authentic Full-Size Interactive SVG Board (viewport-fit for desktop & mobile) */}
          <div className={getBoardFitClass(gameType, 'academy')}>
            <OrnateBoardFrame
              ariaLabel={`${playthrough.lessonTitle} 實戰互動教學棋盤`}
              seal={seal}
            >
              <svg
                viewBox={`0 0 ${spec.svgW} ${spec.svgH}`}
                className="w-full h-auto block rounded-xl"
                role="img"
                aria-label={playthrough.lessonTitle}
              >
                <defs>
                  <SharedVfxDefs prefix="gp" />
                  <ChessPieceDefs prefix="gp" />
                  <radialGradient id="gp-wood-disc" cx="32%" cy="28%" r="72%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="38%" stopColor="#FAF0DF" />
                    <stop offset="80%" stopColor="#DEC6A2" />
                    <stop offset="100%" stopColor="#B8976B" />
                  </radialGradient>
                  <radialGradient id="gp-back-disc" cx="32%" cy="28%" r="72%">
                    <stop offset="0%" stopColor="#C49357" />
                    <stop offset="45%" stopColor="#8A5E30" />
                    <stop offset="100%" stopColor="#3D260E" />
                  </radialGradient>
                  <radialGradient id="gp-stone-black" cx="32%" cy="28%" r="68%">
                    <stop offset="0%" stopColor="#776552" />
                    <stop offset="32%" stopColor="#32271B" />
                    <stop offset="100%" stopColor="#0C0804" />
                  </radialGradient>
                  <radialGradient id="gp-stone-white" cx="32%" cy="28%" r="68%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="56%" stopColor="#F5EFE5" />
                    <stop offset="100%" stopColor="#B9A78E" />
                  </radialGradient>
                  <radialGradient id="gp-ivory" cx="32%" cy="28%" r="72%">
                    <stop offset="0%" stopColor="#FFFDF8" />
                    <stop offset="65%" stopColor="#EDE0C9" />
                    <stop offset="100%" stopColor="#BDA682" />
                  </radialGradient>
                  <radialGradient id="gp-ebony" cx="32%" cy="28%" r="72%">
                    <stop offset="0%" stopColor="#5D6472" />
                    <stop offset="55%" stopColor="#272C36" />
                    <stop offset="100%" stopColor="#12141A" />
                  </radialGradient>
                </defs>

                {renderBoardSurface()}

                {/* Subtle dashed guide line from piece -> target once piece is selected */}
                {isOriginSelected && guideOriginPos && phase === 'awaiting-player' && (
                  <line
                    x1={getCoord(guideOriginPos.r, guideOriginPos.c).x}
                    y1={getCoord(guideOriginPos.r, guideOriginPos.c).y}
                    x2={getCoord(currentTurn.playerAction.to.r, currentTurn.playerAction.to.c).x}
                    y2={getCoord(currentTurn.playerAction.to.r, currentTurn.playerAction.to.c).y}
                    stroke="#2E8B57"
                    strokeWidth="2.4"
                    strokeDasharray="5 4"
                    opacity="0.78"
                    pointerEvents="none"
                  />
                )}

                {/* Royal Selection Halo on the piece to move */}
                {guideOriginPos && (
                  <RoyalSelectionHaloSvg
                    x={getCoord(guideOriginPos.r, guideOriginPos.c).x}
                    y={getCoord(guideOriginPos.r, guideOriginPos.c).y}
                    prefix="gp"
                    radius={pieceRadius + 4.5}
                  />
                )}

                {/* Move Arc Trail of the latest executed move */}
                {moveTrail && (
                  <MoveArcTrailSvg
                    fromX={getCoord(moveTrail.fromR, moveTrail.fromC).x}
                    fromY={getCoord(moveTrail.fromR, moveTrail.fromC).y}
                    toX={getCoord(moveTrail.toR, moveTrail.toC).x}
                    toY={getCoord(moveTrail.toR, moveTrail.toC).y}
                    prefix="gp"
                    isCapture={Boolean(moveTrail.isCapture)}
                  />
                )}

                {/* All Pieces */}
                {pieces.map((p, idx) => renderPiece(p, idx))}

                {/* Interactive Guide Highlights rendered cleanly over empty/target cells */}
                {activeHighlights.map((h, i) => renderHighlight(h, i))}

                {/* Threat beams & Check rings */}
                {threatLines.map((line, i) => (
                  <ThreatBeamSvg
                    key={`gp-tb-${i}`}
                    fromX={getCoord(line.from.r, line.from.c).x}
                    fromY={getCoord(line.from.r, line.from.c).y}
                    toX={getCoord(line.to.r, line.to.c).x}
                    toY={getCoord(line.to.r, line.to.c).y}
                  />
                ))}
                {checkRings.map((ring, i) => (
                  <CheckThreatHaloSvg
                    key={`gp-cr-${i}`}
                    x={getCoord(ring.r, ring.c).x}
                    y={getCoord(ring.r, ring.c).y}
                    prefix="gp"
                    radius={pieceRadius + 2.5}
                    label={ring.label ?? '將軍!'}
                    boardWidth={spec.svgW}
                    boardHeight={spec.svgH}
                  />
                ))}

                {/* Gomoku 5-in-a-row Golden Win Beam */}
                {winLine && winLine.length >= 2 && (
                  <g pointerEvents="none">
                    <line
                      x1={getCoord(winLine[0].r, winLine[0].c).x}
                      y1={getCoord(winLine[0].r, winLine[0].c).y}
                      x2={getCoord(winLine[1].r, winLine[1].c).x}
                      y2={getCoord(winLine[1].r, winLine[1].c).y}
                      stroke="#2563EB"
                      strokeWidth="7"
                      strokeLinecap="round"
                      opacity="0.78"
                    />
                    <line
                      x1={getCoord(winLine[0].r, winLine[0].c).x}
                      y1={getCoord(winLine[0].r, winLine[0].c).y}
                      x2={getCoord(winLine[1].r, winLine[1].c).x}
                      y2={getCoord(winLine[1].r, winLine[1].c).y}
                      stroke="#FFF9E6"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {/* Transparent Clickable Cells */}
                {Array.from({ length: spec.rows }, (_, r) =>
                  Array.from({ length: spec.cols }, (__, c) => {
                    const pt = getCoord(r, c);
                    const hitW = spec.isIntersection ? cellW : cellW;
                    const hitH = spec.isIntersection ? cellH : cellH;
                    return (
                      <rect
                        key={`gp-hit-${r}-${c}`}
                        x={pt.x - hitW / 2}
                        y={pt.y - hitH / 2}
                        width={hitW}
                        height={hitH}
                        fill="transparent"
                        className={phase === 'awaiting-player' ? 'cursor-pointer' : 'cursor-default'}
                        onClick={() => handleCellClick(r, c)}
                      />
                    );
                  })
                )}
              </svg>
            </OrnateBoardFrame>
          </div>
        </div>

        {/* Right: Teacher's Why-Card + Live Skill Checklist + Graduation Actions */}
        <aside className="lg:col-span-5 flex flex-col gap-3.5">
          {/* Why This Move Matters Card OR Graduation Card */}
          {phase === 'completed' ? (
            <div className="rounded-card bg-[#FBF3E0] border border-[#D7B26A] p-5 flex flex-col gap-3.5">
              <div className="flex items-center gap-2 text-[#7E4C0E] font-label text-label-md">
                <span className="material-symbols-outlined material-symbols-filled text-[22px]">
                  workspace_premium
                </span>
                <span>新手畢業認證 · 你已經會下完整一盤了！</span>
              </div>
              <h4 className="font-headline text-title-lg text-[#472905]">
                {playthrough.graduationHeadline}
              </h4>
              <p className="font-body text-body-md text-[#5B3607] leading-relaxed">
                {playthrough.graduationSummary}
              </p>
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onStartPractice(gameType)}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-primary text-on-primary hover:opacity-95 transition-opacity font-label text-label-md inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]">smart_toy</span>
                  <span>馬上跟機器人實戰一盤</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenPieceGuide}
                  className="px-4 py-2.5 rounded-xl bg-surface border border-line text-ink hover:bg-surface-2 transition-colors font-label text-label-md inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]">menu_book</span>
                  <span>查看全棋子圖鑑</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-card bg-surface border border-line p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-primary inline-flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]">lightbulb</span>
                  <span>老師解釋：為什麼走這一步？</span>
                </span>
                <span className="font-label text-caption text-ink-2 tabular-nums">
                  第 {currentTurn.turnNumber}/{totalTurns} 步
                </span>
              </div>
              <p className="font-body text-body-md text-ink leading-relaxed">
                {currentTurn.whyItMatters}
              </p>
              <div className="pt-2 border-t border-line flex items-center justify-between gap-2 text-caption text-ink-2">
                <span>
                  {currentTurn.playerAction.kind === 'move'
                    ? '操作方式：先點金框棋子 → 再點發亮目標格'
                    : currentTurn.playerAction.kind === 'flip'
                    ? '操作方式：直接點擊發亮暗子翻開'
                    : '操作方式：直接點擊綠點交叉點／格子落子'}
                </span>
              </div>
            </div>
          )}

          {/* Live Skill Milestones Journey */}
          <div className="rounded-card bg-surface border border-line p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-headline text-title-md text-ink">本局實戰技能進度</h4>
              <span className="font-label text-caption text-primary tabular-nums">
                {completedTurnsCount}/{totalTurns} 項已掌握（{progressPct}%）
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-surface-2 overflow-hidden border border-line/60">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <ol className="flex flex-col gap-2 mt-0.5">
              {playthrough.turns.map((turn, idx) => {
                const isDone = phase === 'completed' || idx < turnIdx;
                const isActive = phase !== 'completed' && idx === turnIdx;
                return (
                  <li
                    key={turn.turnNumber}
                    className={`rounded-xl border px-3 py-2.5 flex items-center gap-2.5 transition-colors ${
                      isDone
                        ? 'bg-[#EEF7F1] border-[#A7D3B7] text-[#1D4E31]'
                        : isActive
                        ? 'bg-primary-soft/75 border-primary/40 text-ink'
                        : 'bg-surface-2/40 border-line/70 text-ink-2'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 font-label text-caption ${
                        isDone
                          ? 'bg-[#2E7D4F] text-white'
                          : isActive
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface border border-line text-ink-2'
                      }`}
                    >
                      {isDone ? (
                        <span className="material-symbols-outlined text-[15px]">check</span>
                      ) : (
                        turn.turnNumber
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-label text-label-md leading-snug">
                        {turn.skillTitle}
                      </div>
                    </div>
                    {isActive && (
                      <span className="font-label text-caption text-primary shrink-0">
                        進行中
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>

            {/* Quick shortcut to jump into piece dictionary anytime */}
            <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={onOpenPieceGuide}
                className="text-left font-label text-caption text-primary hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">grid_on</span>
                <span>想先單獨查某顆棋子怎麼走？點此開逐子圖鑑</span>
              </button>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
