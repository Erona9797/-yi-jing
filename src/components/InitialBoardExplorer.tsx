import { useEffect, useMemo, useState } from 'react';
import type { DemoHighlight, DemoPiece } from '../data/academyFullTypes';
import {
  BEGINNER_BOARD_GUIDES,
  type BeginnerPieceGuide,
} from '../data/beginnerBoardGuide';
import {
  applyCheckersMove,
  createInitialCheckersBoard,
  getAllLegalCheckersMoves,
  getCapturesForPiece as getCheckersCaptures,
  getQuietMovesForPiece as getCheckersQuietMoves,
  type CheckersBoard,
  type CheckersMove,
} from '../games/checkersEngine';
import {
  applyChessMove,
  createInitialChessState,
  getAllLegalChessMoves,
  getLegalChessMovesForSquare,
  isChessKingInCheck,
  type ChessBoard,
  type ChessMove,
  type ChessState,
} from '../games/chessEngine';
import {
  cloneDcBoard,
  createInitialDarkChessBoard,
  getDcLegalTargets,
  type DcBoard,
} from '../games/darkChessEngine';
import {
  createInitialGoBoard,
  tryPlaceGoStone,
  type GoBoard,
} from '../games/goEngine';
import {
  cloneGomokuBoard,
  createInitialGomokuBoard,
  findGomokuWinLine,
  type GomokuBoard,
  type GomokuPos,
} from '../games/gomokuEngine';
import {
  applyOthelloMove,
  countOthelloDiscs,
  createInitialOthelloBoard,
  getLegalOthelloMoves,
  type OthelloBoard,
} from '../games/othelloEngine';
import {
  applyShogiMove,
  canPromotePiece,
  createInitialShogiBoard,
  createInitialShogiHands,
  findShogiKing,
  getAllLegalShogiMoves,
  getLegalShogiMovesFrom,
  getShogiPieceLabel,
  isShogiKingInCheck,
  mustPromotePiece,
  type ShogiBoard,
  type ShogiHands,
} from '../games/shogiEngine';
import {
  applyXqMove,
  createInitialXiangqiBoard,
  getAllLegalMoves as getAllXqLegalMoves,
  getLegalMovesForPiece as getXqLegalMoves,
  isFlyingGeneralExposed,
  isKingInCheck as isXqKingInCheck,
  XQ_LABELS,
  type XqBoard,
  type XqType,
} from '../games/xiangqiEngine';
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

interface InitialBoardExplorerProps {
  gameType: GameType;
  settings: UserSettings;
  onStartPractice: (gameType: GameType) => void;
  defaultBoardMode?: BoardMode;
  defaultGuideTab?: 'overview' | 'first-piece';
  externalSelectPiece?: { id: string; nonce: number } | null;
}

type GuideTab = 'overview' | 'win' | string; // string = piece.id
type BoardMode = 'sandbox' | 'open-demo' | 'win-demo';

interface BoardSpec {
  rows: number;
  cols: number;
  svgW: number;
  svgH: number;
  padX: number;
  padY: number;
  isIntersection: boolean;
}

interface SandboxState {
  xqBoard: XqBoard;
  xqTurn: 'red' | 'black';
  chessState: ChessState;
  shogiBoard: ShogiBoard;
  shogiHands: ShogiHands;
  shogiTurn: 'sente' | 'gote';
  checkersBoard: CheckersBoard;
  checkersTurn: 'white' | 'black';
  checkersJumpPos: { r: number; c: number } | null;
  dcBoard: DcBoard;
  dcTurn: 'red' | 'black' | null;
  othelloBoard: OthelloBoard;
  othelloTurn: 'black' | 'white';
  goBoard: GoBoard;
  goTurn: 'black' | 'white';
  goKoHash: string | null;
  gomokuBoard: GomokuBoard;
  gomokuTurn: 'black' | 'white';
  gomokuWinLine: GomokuPos[] | null;
  moveCount: number;
}

interface SandboxTarget {
  r: number;
  c: number;
  isCapture: boolean;
  chessMove?: ChessMove;
  checkersMove?: CheckersMove;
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

const CHESS_NAME_MAP: Record<NonNullable<DemoPiece['chessType']>, string> = {
  k: '國王',
  q: '皇后',
  r: '城堡',
  b: '主教',
  n: '騎士',
  p: '士兵',
};

const XQ_LABEL_TO_TYPE: Record<string, XqType> = {
  帥: 'king',
  將: 'king',
  仕: 'advisor',
  士: 'advisor',
  相: 'elephant',
  象: 'elephant',
  傌: 'horse',
  馬: 'horse',
  俥: 'rook',
  車: 'rook',
  炮: 'cannon',
  砲: 'cannon',
  兵: 'pawn',
  卒: 'pawn',
};

function createFreshSandboxState(): SandboxState {
  return {
    xqBoard: createInitialXiangqiBoard(),
    xqTurn: 'red',
    chessState: createInitialChessState(),
    shogiBoard: createInitialShogiBoard(),
    shogiHands: createInitialShogiHands(),
    shogiTurn: 'sente',
    checkersBoard: createInitialCheckersBoard(),
    checkersTurn: 'white',
    checkersJumpPos: null,
    dcBoard: createInitialDarkChessBoard(),
    dcTurn: null,
    othelloBoard: createInitialOthelloBoard(),
    othelloTurn: 'black',
    goBoard: createInitialGoBoard(),
    goTurn: 'black',
    goKoHash: null,
    gomokuBoard: createInitialGomokuBoard(),
    gomokuTurn: 'black',
    gomokuWinLine: null,
    moveCount: 0,
  };
}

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

function getDefaultSandboxPrompt(gameType: GameType): string {
  switch (gameType) {
    case 'xiangqi':
      return '自由試走（紅先黑後輪流下）：現在輪到紅方，點紅方任意棋子即可查看合法落點並移動！';
    case 'chess':
      return '自由試走（白先黑後輪流下）：現在輪到白方，點白方任意棋子即可查看合法落點並移動！';
    case 'shogi':
      return '自由試走（先手先行輪流下）：現在輪到先手（下方），點先手任意棋子即可試走！';
    case 'checkers':
      return '自由試走（白先黑後輪流下）：現在輪到白棋，點白棋任意棋子即可查看斜向落點！';
    case 'dark-chess':
      return '自由試走（雙方輪流行動）：先翻開任一暗子決定雙方顏色，之後紅黑輪流翻子或走棋！';
    case 'othello':
      return '自由試走（黑先白後輪流下）：目前輪到黑棋，點任一綠色圓點即可夾翻白棋！';
    case 'go':
      return '自由試走（黑先白後輪流下）：直接點棋盤上任意交叉點落子，體驗圍棋氣數與提吃！';
    case 'gomoku':
      return '自由試走（黑先白後輪流下）：直接點棋盤上任意交叉點落子，試試率先連成五子！';
  }
}

function getSandboxTurnBadge(
  gameType: GameType,
  sb: SandboxState
): { label: string; isFirstSide: boolean } {
  switch (gameType) {
    case 'xiangqi':
      return {
        label: sb.xqTurn === 'red' ? '輪到：紅方' : '輪到：黑方',
        isFirstSide: sb.xqTurn === 'red',
      };
    case 'chess':
      return {
        label: sb.chessState.turn === 'w' ? '輪到：白方' : '輪到：黑方',
        isFirstSide: sb.chessState.turn === 'w',
      };
    case 'shogi':
      return {
        label: sb.shogiTurn === 'sente' ? '輪到：先手' : '輪到：後手',
        isFirstSide: sb.shogiTurn === 'sente',
      };
    case 'checkers':
      return {
        label: sb.checkersTurn === 'white' ? '輪到：白棋' : '輪到：黑棋',
        isFirstSide: sb.checkersTurn === 'white',
      };
    case 'dark-chess':
      return {
        label:
          sb.dcTurn === null
            ? '首手：翻暗子'
            : sb.dcTurn === 'red'
            ? '輪到：紅方'
            : '輪到：黑方',
        isFirstSide: sb.dcTurn !== 'black',
      };
    case 'othello':
      return {
        label: sb.othelloTurn === 'black' ? '輪到：黑棋' : '輪到：白棋',
        isFirstSide: sb.othelloTurn === 'black',
      };
    case 'go':
      return {
        label: sb.goTurn === 'black' ? '輪到：黑棋' : '輪到：白棋',
        isFirstSide: sb.goTurn === 'black',
      };
    case 'gomoku':
      return {
        label: sb.gomokuTurn === 'black' ? '輪到：黑棋' : '輪到：白棋',
        isFirstSide: sb.gomokuTurn === 'black',
      };
  }
}

function buildSandboxPieces(gameType: GameType, sb: SandboxState): DemoPiece[] {
  if (gameType === 'xiangqi') {
    const list: DemoPiece[] = [];
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = sb.xqBoard[r][c];
        if (p) {
          list.push({
            id: `xq-${r}-${c}`,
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
    const list: DemoPiece[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = sb.chessState.board[r][c];
        if (p) {
          const side = p.color === 'w' ? 'white' : 'black';
          list.push({
            id: `ch-${r}-${c}`,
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
    const list: DemoPiece[] = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const p = sb.shogiBoard[r][c];
        if (p) {
          list.push({
            id: `sg-${r}-${c}`,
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
    const list: DemoPiece[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = sb.checkersBoard[r][c];
        if (p) {
          list.push({
            id: `ck-${r}-${c}`,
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

  if (gameType === 'dark-chess') {
    const list: DemoPiece[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 8; c++) {
        const p = sb.dcBoard[r][c];
        if (p) {
          list.push({
            id: p.id,
            r,
            c,
            label: XQ_LABELS[p.side][p.type],
            side: p.side,
            hidden: !p.revealed,
          });
        }
      }
    }
    return list;
  }

  if (gameType === 'othello') {
    const list: DemoPiece[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const s = sb.othelloBoard[r][c];
        if (s) {
          list.push({ id: `ot-${r}-${c}`, r, c, label: '', side: s });
        }
      }
    }
    return list;
  }

  if (gameType === 'go') {
    const list: DemoPiece[] = [];
    for (let r = 0; r < 13; r++) {
      for (let c = 0; c < 13; c++) {
        const s = sb.goBoard[r][c];
        if (s) {
          list.push({ id: `go-${r}-${c}`, r, c, label: '', side: s });
        }
      }
    }
    return list;
  }

  // Gomoku
  const list: DemoPiece[] = [];
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const s = sb.gomokuBoard[r][c];
      if (s) {
        list.push({ id: `gm-${r}-${c}`, r, c, label: '', side: s });
      }
    }
  }
  return list;
}

function getSandboxTargetsForSelection(
  gameType: GameType,
  sb: SandboxState,
  selected: { r: number; c: number } | null
): SandboxTarget[] {
  if (gameType === 'othello') {
    return getLegalOthelloMoves(sb.othelloBoard, sb.othelloTurn).map((m) => ({
      r: m.r,
      c: m.c,
      isCapture: false,
    }));
  }

  if (!selected) return [];

  if (gameType === 'xiangqi') {
    const piece = sb.xqBoard[selected.r]?.[selected.c];
    if (!piece) return [];
    return getXqLegalMoves(sb.xqBoard, selected.r, selected.c).map((m) => ({
      r: m.r,
      c: m.c,
      isCapture: Boolean(sb.xqBoard[m.r][m.c]),
    }));
  }

  if (gameType === 'chess') {
    const piece = sb.chessState.board[selected.r]?.[selected.c];
    if (!piece) return [];
    const queryState: ChessState = { ...sb.chessState, turn: piece.color };
    const moves = getLegalChessMovesForSquare(queryState, selected.r, selected.c);
    const byDest = new Map<string, SandboxTarget>();
    for (const m of moves) {
      const key = `${m.to.r}-${m.to.c}`;
      const existing = byDest.get(key);
      // Prefer queen promotion when multiple promotion targets share the same destination square
      if (!existing || m.promotion === 'q') {
        byDest.set(key, {
          r: m.to.r,
          c: m.to.c,
          isCapture: Boolean(m.captured || m.isEnPassant),
          chessMove: m,
        });
      }
    }
    return Array.from(byDest.values());
  }

  if (gameType === 'shogi') {
    const piece = sb.shogiBoard[selected.r]?.[selected.c];
    if (!piece) return [];
    const moves = getLegalShogiMovesFrom(sb.shogiBoard, sb.shogiHands, selected.r, selected.c);
    const seen = new Set<string>();
    const out: SandboxTarget[] = [];
    for (const m of moves) {
      const key = `${m.r}-${m.c}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        r: m.r,
        c: m.c,
        isCapture: Boolean(sb.shogiBoard[m.r][m.c]),
      });
    }
    return out;
  }

  if (gameType === 'checkers') {
    const piece = sb.checkersBoard[selected.r]?.[selected.c];
    if (!piece) return [];
    const caps = getCheckersCaptures(sb.checkersBoard, selected.r, selected.c);
    const list = caps.length > 0 ? caps : getCheckersQuietMoves(sb.checkersBoard, selected.r, selected.c);
    return list.map((m) => ({
      r: m.to.r,
      c: m.to.c,
      isCapture: Boolean(m.captured),
      checkersMove: m,
    }));
  }

  if (gameType === 'dark-chess') {
    const piece = sb.dcBoard[selected.r]?.[selected.c];
    if (!piece || !piece.revealed) return [];
    return getDcLegalTargets(sb.dcBoard, selected.r, selected.c).map((t) => ({
      r: t.r,
      c: t.c,
      isCapture: Boolean(sb.dcBoard[t.r][t.c]),
    }));
  }

  return [];
}

function getSandboxCheckRings(
  gameType: GameType,
  sb: SandboxState
): { r: number; c: number; label?: string }[] {
  const rings: { r: number; c: number; label?: string }[] = [];

  if (gameType === 'xiangqi') {
    for (const side of ['red', 'black'] as const) {
      if (isXqKingInCheck(sb.xqBoard, side)) {
        for (let r = 0; r < 10; r++) {
          for (let c = 0; c < 9; c++) {
            const p = sb.xqBoard[r][c];
            if (p && p.side === side && p.type === 'king') {
              rings.push({ r, c, label: '將軍!' });
            }
          }
        }
      }
    }
  }

  if (gameType === 'chess') {
    for (const color of ['w', 'b'] as const) {
      if (isChessKingInCheck(sb.chessState.board, color)) {
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = sb.chessState.board[r][c];
            if (p && p.color === color && p.type === 'k') {
              rings.push({ r, c, label: '將軍!' });
            }
          }
        }
      }
    }
  }

  if (gameType === 'shogi') {
    for (const side of ['sente', 'gote'] as const) {
      if (isShogiKingInCheck(sb.shogiBoard, side)) {
        const kingPos = findShogiKing(sb.shogiBoard, side);
        if (kingPos) {
          rings.push({ r: kingPos.r, c: kingPos.c, label: '王手!' });
        }
      }
    }
  }

  return rings;
}

/** Real-engine sanity check so no open-board demo move can violate Flying General or self-check */
function checkOpenDemoMoveViolation(gameType: GameType, nextPieces: DemoPiece[]): string | null {
  if (gameType === 'xiangqi') {
    const b: XqBoard = Array.from({ length: 10 }, () => Array(9).fill(null));
    for (const p of nextPieces) {
      const t = XQ_LABEL_TO_TYPE[p.label];
      if (t && (p.side === 'red' || p.side === 'black')) {
        b[p.r][p.c] = { side: p.side, type: t };
      }
    }
    if (isFlyingGeneralExposed(b)) {
      return '此步違反「王不見王」（紅帥與黑將直接面對面），禁止移動！';
    }
    if (isXqKingInCheck(b, 'red')) {
      return '此步會使紅帥暴露在敵方將軍火力下，禁止移動！';
    }
  }
  if (gameType === 'chess') {
    const b: ChessBoard = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (const p of nextPieces) {
      if (p.chessType && (p.side === 'white' || p.side === 'black')) {
        b[p.r][p.c] = { color: p.side === 'white' ? 'w' : 'b', type: p.chessType };
      }
    }
    if (isChessKingInCheck(b, 'w')) {
      return '此步會使白王陷入被將軍狀態，依西洋棋規則禁止移動！';
    }
  }
  return null;
}

export function InitialBoardExplorer({
  gameType,
  settings,
  onStartPractice,
  defaultBoardMode = 'sandbox',
  defaultGuideTab = 'overview',
  externalSelectPiece = null,
}: InitialBoardExplorerProps) {
  const guide = BEGINNER_BOARD_GUIDES[gameType];
  const wood = getBoardWoodColors(settings.boardTheme);
  const spec = useMemo(() => getFullBoardSpec(gameType), [gameType]);

  // =========================================================================
  // 100% DECOUPLED STATE:
  //   - Left Panel: `boardMode` + live `sandbox` state (NEVER locked or dimmed!)
  //   - Right Panel: `guideTab` (student reads freely without affecting board!)
  // =========================================================================
  const [boardMode, setBoardMode] = useState<BoardMode>(defaultBoardMode);
  const [sandbox, setSandbox] = useState<SandboxState>(() => createFreshSandboxState());
  const [sandboxSelected, setSandboxSelected] = useState<{ r: number; c: number } | null>(null);
  const [sandboxTrail, setSandboxTrail] = useState<{
    fromR: number;
    fromC: number;
    toR: number;
    toC: number;
    isCapture?: boolean;
  } | null>(null);
  const [sandboxStatus, setSandboxStatus] = useState<string>(() =>
    getDefaultSandboxPrompt(gameType)
  );
  const [sandboxStatusTone, setSandboxStatusTone] = useState<'neutral' | 'success' | 'warn'>(
    'neutral'
  );

  // Right-panel guide reading tab
  const [guideTab, setGuideTab] = useState<GuideTab>(() =>
    defaultGuideTab === 'first-piece' ? (guide.pieces[0]?.id ?? 'overview') : 'overview'
  );
  // Remember which piece is used when the student explicitly opens 'open-demo' on the left
  const [openDemoPieceId, setOpenDemoPieceId] = useState<string>(guide.pieces[0]?.id ?? '');
  const [openTrialPieces, setOpenTrialPieces] = useState<DemoPiece[] | null>(null);
  const [openTrialTrail, setOpenTrialTrail] = useState<{
    fromR: number;
    fromC: number;
    toR: number;
    toC: number;
    isCapture?: boolean;
  } | null>(null);
  const [openTrialNote, setOpenTrialNote] = useState<string | null>(null);

  // Win demo animation state (only used when left board is in 'win-demo' mode)
  const [winPhase, setWinPhase] = useState<'before' | 'after'>('after');
  const [winSeal, setWinSeal] = useState<BattleSeal | null>(null);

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

  // Reset both panes cleanly when switching games
  useEffect(() => {
    const firstPieceId = BEGINNER_BOARD_GUIDES[gameType].pieces[0]?.id ?? '';
    setBoardMode(defaultBoardMode);
    setSandbox(createFreshSandboxState());
    setSandboxSelected(null);
    setSandboxTrail(null);
    setSandboxStatus(getDefaultSandboxPrompt(gameType));
    setSandboxStatusTone('neutral');

    setGuideTab(defaultGuideTab === 'first-piece' ? (firstPieceId || 'overview') : 'overview');
    setOpenDemoPieceId(firstPieceId);
    setOpenTrialPieces(null);
    setOpenTrialTrail(null);
    setOpenTrialNote(null);
    setWinPhase('after');
    setWinSeal(null);
  }, [gameType, defaultBoardMode, defaultGuideTab]);

  // Jump straight to a piece's open-board demo when triggered from the written handbook below
  useEffect(() => {
    if (!externalSelectPiece?.id) return;
    const exists = BEGINNER_BOARD_GUIDES[gameType].pieces.some(
      (p) => p.id === externalSelectPiece.id
    );
    if (!exists) return;
    setGuideTab(externalSelectPiece.id);
    setOpenDemoPieceId(externalSelectPiece.id);
    setOpenTrialPieces(null);
    setOpenTrialTrail(null);
    setOpenTrialNote(null);
    setBoardMode('open-demo');
  }, [externalSelectPiece, gameType]);

  // Auto-clear win seal after 1.6s
  useEffect(() => {
    if (!winSeal) return;
    const t = window.setTimeout(() => setWinSeal(null), 1600);
    return () => window.clearTimeout(t);
  }, [winSeal]);

  const activeGuidePiece: BeginnerPieceGuide | null = useMemo(() => {
    if (guideTab === 'overview' || guideTab === 'win') return null;
    return guide.pieces.find((p) => p.id === guideTab) ?? null;
  }, [guideTab, guide.pieces]);

  const openDemoPiece: BeginnerPieceGuide | null = useMemo(() => {
    return (
      guide.pieces.find((p) => p.id === openDemoPieceId) ??
      guide.pieces[0] ??
      null
    );
  }, [openDemoPieceId, guide.pieces]);

  const playSfx = (
    kind: 'click' | 'move' | 'capture' | 'check' | 'royalFlip' | 'win',
    maxVol = 65
  ) => {
    soundEngine.play(kind, {
      enabled: settings.soundEnabled,
      volume: Math.min(settings.volume, maxVol),
      style: settings.soundStyle,
      gameType,
      boardTheme: settings.boardTheme,
    });
  };

  // Reset only the left sandbox board
  const resetSandbox = () => {
    setSandbox(createFreshSandboxState());
    setSandboxSelected(null);
    setSandboxTrail(null);
    setSandboxStatus(getDefaultSandboxPrompt(gameType));
    setSandboxStatusTone('neutral');
    playSfx('click', 52);
  };

  // Switch the right-side teaching guide (and keep open-demo synced when browsing pieces)
  const selectGuideTab = (nextTab: GuideTab) => {
    setGuideTab(nextTab);
    if (nextTab !== 'overview' && nextTab !== 'win') {
      setOpenDemoPieceId(nextTab);
      if (boardMode === 'open-demo' || boardMode === 'win-demo') {
        setBoardMode('open-demo');
        setOpenTrialPieces(null);
        setOpenTrialTrail(null);
        setOpenTrialNote(null);
      }
    } else if (nextTab === 'overview' && boardMode === 'win-demo') {
      setBoardMode('sandbox');
    }
    playSfx('click', 52);
  };

  // Explicit helper to open Win Demo on the left board when the student requests it
  const openWinDemoOnLeft = () => {
    setBoardMode('win-demo');
    setWinPhase('before');
    setWinSeal(null);
    window.setTimeout(() => {
      setWinPhase('after');
      setWinSeal({
        id: Date.now(),
        title: guide.winGuide.sealText,
        tone: 'royal',
      });
      playSfx('win', 68);
    }, 550);
  };

  // Explicit helper to open a specific piece's open-board demo on the left
  const openPieceDemoOnLeft = (pieceId: string) => {
    setOpenDemoPieceId(pieceId);
    setOpenTrialPieces(null);
    setOpenTrialTrail(null);
    setOpenTrialNote(null);
    setBoardMode('open-demo');
    playSfx('click', 56);
  };

  // Computed live sandbox data
  const sandboxPieces = useMemo(
    () => buildSandboxPieces(gameType, sandbox),
    [gameType, sandbox]
  );

  const sandboxTargets = useMemo(
    () =>
      boardMode === 'sandbox'
        ? getSandboxTargetsForSelection(gameType, sandbox, sandboxSelected)
        : [],
    [boardMode, gameType, sandbox, sandboxSelected]
  );

  const sandboxCheckRings = useMemo(
    () => (boardMode === 'sandbox' ? getSandboxCheckRings(gameType, sandbox) : []),
    [boardMode, gameType, sandbox]
  );

  // Unified rendering derivations based on `boardMode`
  const displayPieces: DemoPiece[] = useMemo(() => {
    if (boardMode === 'sandbox') return sandboxPieces;
    if (boardMode === 'win-demo') {
      return winPhase === 'before' ? guide.winGuide.beforePieces : guide.winGuide.afterPieces;
    }
    if (openTrialPieces) return openTrialPieces;
    return openDemoPiece?.openDemo.pieces ?? sandboxPieces;
  }, [
    boardMode,
    sandboxPieces,
    winPhase,
    guide.winGuide,
    openTrialPieces,
    openDemoPiece,
  ]);

  const displayHighlights: DemoHighlight[] = useMemo(() => {
    if (boardMode === 'sandbox') {
      return sandboxTargets.map((t) => ({
        r: t.r,
        c: t.c,
        tone: t.isCapture ? 'capture' : 'legal',
        label: t.isCapture ? '可吃' : undefined,
      }));
    }
    if (boardMode === 'win-demo') {
      return winPhase === 'after' ? guide.winGuide.highlights ?? [] : [];
    }
    if (openTrialPieces) return [];
    return openDemoPiece?.openDemo.highlights ?? [];
  }, [boardMode, sandboxTargets, winPhase, guide.winGuide, openTrialPieces, openDemoPiece]);

  const activeCheckRings = useMemo(() => {
    if (boardMode === 'sandbox') return sandboxCheckRings;
    if (boardMode === 'win-demo' && winPhase === 'after') {
      return guide.winGuide.checkRings ?? [];
    }
    if (boardMode === 'open-demo' && !openTrialPieces) {
      return openDemoPiece?.openDemo.checkRings ?? [];
    }
    return [];
  }, [boardMode, sandboxCheckRings, winPhase, guide.winGuide, openTrialPieces, openDemoPiece]);

  const activeThreatLines = useMemo(() => {
    if (boardMode === 'win-demo' && winPhase === 'after') {
      return guide.winGuide.threatLines ?? [];
    }
    if (boardMode === 'open-demo' && !openTrialPieces) {
      return openDemoPiece?.openDemo.threatLines ?? [];
    }
    return [];
  }, [boardMode, winPhase, guide.winGuide, openTrialPieces, openDemoPiece]);

  const activeWinLine = useMemo(() => {
    if (boardMode === 'sandbox' && gameType === 'gomoku' && sandbox.gomokuWinLine) {
      const line = sandbox.gomokuWinLine;
      return [line[0], line[line.length - 1]];
    }
    if (boardMode === 'win-demo' && winPhase === 'after') {
      return guide.winGuide.winLine;
    }
    return undefined;
  }, [boardMode, gameType, sandbox.gomokuWinLine, winPhase, guide.winGuide]);

  const activeTrail =
    boardMode === 'sandbox'
      ? sandboxTrail
      : boardMode === 'open-demo'
      ? openTrialTrail
      : null;

  const focusRingPos =
    boardMode === 'sandbox'
      ? sandboxSelected ?? undefined
      : boardMode === 'open-demo' && !openTrialPieces
      ? openDemoPiece?.openDemo.focusPos
      : undefined;

  // =========================================================================
  // FREE-PLAY SANDBOX CLICK HANDLER (ALL 8 GAMES, NEVER LOCKS OR DIMS!)
  // =========================================================================
  const handleSandboxClick = (r: number, c: number) => {
    // --- 1. OTHELLO ---
    if (gameType === 'othello') {
      const applied = applyOthelloMove(sandbox.othelloBoard, r, c, sandbox.othelloTurn);
      if (!applied) {
        setSandboxStatus(
          `目前輪到${sandbox.othelloTurn === 'black' ? '黑棋' : '白棋'}，請點有綠色圓點的位置才能夾翻對方棋子！`
        );
        setSandboxStatusTone('warn');
        playSfx('click', 45);
        return;
      }
      const nextSide: 'black' | 'white' = sandbox.othelloTurn === 'black' ? 'white' : 'black';
      const nextLegal = getLegalOthelloMoves(applied.board, nextSide);
      const curLegal = getLegalOthelloMoves(applied.board, sandbox.othelloTurn);
      let resolvedTurn = nextSide;
      const counts = countOthelloDiscs(applied.board);
      let msg = `${sandbox.othelloTurn === 'black' ? '黑棋' : '白棋'}落子並夾翻 ${applied.flips.length} 顆！現在黑 ${counts.black}：白 ${counts.white}，輪到${nextSide === 'black' ? '黑棋' : '白棋'}。`;

      if (nextLegal.length === 0 && curLegal.length > 0) {
        resolvedTurn = sandbox.othelloTurn;
        msg = `夾翻 ${applied.flips.length} 顆！${nextSide === 'black' ? '黑棋' : '白棋'}無合法落點，依規則自動讓子，繼續由${sandbox.othelloTurn === 'black' ? '黑棋' : '白棋'}下！`;
      } else if (nextLegal.length === 0 && curLegal.length === 0) {
        const winner =
          counts.black > counts.white
            ? '黑棋獲勝！'
            : counts.white > counts.black
            ? '白棋獲勝！'
            : '雙方平手！';
        msg = `雙方均無步可走，終局黑 ${counts.black}：白 ${counts.white}，${winner}點「重設開局」可重新試玩。`;
      }

      setSandbox((prev) => ({
        ...prev,
        othelloBoard: applied.board,
        othelloTurn: resolvedTurn,
        moveCount: prev.moveCount + 1,
      }));
      setSandboxTrail(null);
      setSandboxStatus(msg);
      setSandboxStatusTone('success');
      playSfx('capture', 64);
      return;
    }

    // --- 2. GO ---
    if (gameType === 'go') {
      const res = tryPlaceGoStone(
        sandbox.goBoard,
        r,
        c,
        sandbox.goTurn,
        sandbox.goKoHash
      );
      if (!res.valid) {
        setSandboxStatus(res.reason ?? '此交叉點不能落子，請換一個空交叉點試試！');
        setSandboxStatusTone('warn');
        playSfx('check', 55);
        return;
      }
      const nextTurn: 'black' | 'white' = sandbox.goTurn === 'black' ? 'white' : 'black';
      const captureMsg =
        res.capturedCount > 0 ? `並提吃 ${res.capturedCount} 顆敵子！` : '！';
      setSandbox((prev) => ({
        ...prev,
        goBoard: res.board,
        goTurn: nextTurn,
        goKoHash: res.capturedCount === 1 ? res.boardHash : null,
        moveCount: prev.moveCount + 1,
      }));
      setSandboxTrail(null);
      setSandboxStatus(
        `${sandbox.goTurn === 'black' ? '黑棋' : '白棋'}落子成功${captureMsg}下一手輪到${nextTurn === 'black' ? '黑棋' : '白棋'}，可繼續自由擺棋。`
      );
      setSandboxStatusTone('success');
      playSfx(res.capturedCount > 0 ? 'capture' : 'move', 64);
      return;
    }

    // --- 3. GOMOKU ---
    if (gameType === 'gomoku') {
      if (sandbox.gomokuBoard[r][c] !== null) {
        setSandboxStatus('這個交叉點已經有棋子了，請點其他空交叉點試試！');
        setSandboxStatusTone('warn');
        playSfx('click', 45);
        return;
      }
      const nextBoard = cloneGomokuBoard(sandbox.gomokuBoard);
      nextBoard[r][c] = sandbox.gomokuTurn;
      const winLine = findGomokuWinLine(nextBoard, r, c, sandbox.gomokuTurn);
      const nextTurn: 'black' | 'white' = sandbox.gomokuTurn === 'black' ? 'white' : 'black';

      setSandbox((prev) => ({
        ...prev,
        gomokuBoard: nextBoard,
        gomokuTurn: nextTurn,
        gomokuWinLine: winLine ?? prev.gomokuWinLine,
        moveCount: prev.moveCount + 1,
      }));
      setSandboxTrail(null);
      if (winLine) {
        setSandboxStatus(
          `${sandbox.gomokuTurn === 'black' ? '黑棋' : '白棋'}成功連成五子獲勝！你可以繼續試擺，或點「重設開局」再來一盤。`
        );
        setSandboxStatusTone('success');
        playSfx('win', 66);
      } else {
        setSandboxStatus(
          `${sandbox.gomokuTurn === 'black' ? '黑棋' : '白棋'}落子成功！下一手輪到${nextTurn === 'black' ? '黑棋' : '白棋'}，試著連成橫、直或斜 5 顆！`
        );
        setSandboxStatusTone('success');
        playSfx('move', 64);
      }
      return;
    }

    // --- 4. DARK CHESS (STRICT TURN ALTERNATION) ---
    if (gameType === 'dark-chess') {
      const clicked = sandbox.dcBoard[r][c];

      // Flip any face-down piece immediately — consumes current turn and switches to opponent!
      if (clicked && !clicked.revealed) {
        const nextBoard = cloneDcBoard(sandbox.dcBoard);
        nextBoard[r][c] = { ...clicked, revealed: true };
        const label = XQ_LABELS[clicked.side][clicked.type];
        const nextTurn: 'red' | 'black' =
          sandbox.dcTurn === null
            ? clicked.side === 'red'
              ? 'black'
              : 'red'
            : sandbox.dcTurn === 'red'
            ? 'black'
            : 'red';
        const firstNote =
          sandbox.dcTurn === null
            ? `首手翻出${clicked.side === 'red' ? '紅方' : '黑方'}「${label}」，先手執${clicked.side === 'red' ? '紅棋' : '黑棋'}！現在輪到${nextTurn === 'red' ? '紅方' : '黑方'}行動。`
            : `翻開了${clicked.side === 'red' ? '紅方' : '黑方'}「${label}」！現在換${nextTurn === 'red' ? '紅方' : '黑方'}行動（可翻暗子或移動己方明子）。`;
        setSandbox((prev) => ({
          ...prev,
          dcBoard: nextBoard,
          dcTurn: nextTurn,
          moveCount: prev.moveCount + 1,
        }));
        setSandboxSelected(null);
        setSandboxTrail(null);
        setSandboxStatus(firstNote);
        setSandboxStatusTone('success');
        playSfx('royalFlip', 65);
        return;
      }

      // If a revealed piece of the active side is selected and destination is legal -> execute & switch turn!
      if (sandboxSelected) {
        const matchedTarget = sandboxTargets.find((t) => t.r === r && t.c === c);
        if (matchedTarget) {
          const mover = sandbox.dcBoard[sandboxSelected.r][sandboxSelected.c];
          if (mover) {
            const nextBoard = cloneDcBoard(sandbox.dcBoard);
            const victim = nextBoard[r][c];
            nextBoard[r][c] = mover;
            nextBoard[sandboxSelected.r][sandboxSelected.c] = null;
            const nextTurn: 'red' | 'black' = mover.side === 'red' ? 'black' : 'red';
            const moverName = `${mover.side === 'red' ? '紅方' : '黑方'}「${XQ_LABELS[mover.side][mover.type]}」`;
            setSandbox((prev) => ({
              ...prev,
              dcBoard: nextBoard,
              dcTurn: nextTurn,
              moveCount: prev.moveCount + 1,
            }));
            setSandboxSelected(null);
            setSandboxTrail({
              fromR: sandboxSelected.r,
              fromC: sandboxSelected.c,
              toR: r,
              toC: c,
              isCapture: Boolean(victim),
            });
            setSandboxStatus(
              victim
                ? `${moverName}吃掉「${XQ_LABELS[victim.side][victim.type]}」！現在輪到${nextTurn === 'red' ? '紅方' : '黑方'}行動。`
                : `${moverName}移動成功！現在輪到${nextTurn === 'red' ? '紅方' : '黑方'}行動。`
            );
            setSandboxStatusTone('success');
            playSfx(victim ? 'capture' : 'move', 65);
            return;
          }
        }
      }

      // Toggle off if clicking the exact same selected piece
      if (sandboxSelected && sandboxSelected.r === r && sandboxSelected.c === c) {
        setSandboxSelected(null);
        setSandboxStatus(
          sandbox.dcTurn
            ? `目前輪到${sandbox.dcTurn === 'red' ? '紅方' : '黑方'}，可翻開任一暗子或點選${sandbox.dcTurn === 'red' ? '紅方' : '黑方'}明子！`
            : getDefaultSandboxPrompt(gameType)
        );
        setSandboxStatusTone('neutral');
        playSfx('click', 48);
        return;
      }

      // Select any revealed piece of the CURRENT turn's side!
      if (clicked && clicked.revealed) {
        if (sandbox.dcTurn && clicked.side !== sandbox.dcTurn) {
          setSandboxStatus(
            `現在輪到${sandbox.dcTurn === 'red' ? '紅方' : '黑方'}行動，不能移動${clicked.side === 'red' ? '紅方' : '黑方'}棋子喔！`
          );
          setSandboxStatusTone('warn');
          playSfx('click', 45);
          return;
        }
        const targets = getDcLegalTargets(sandbox.dcBoard, r, c);
        const label = XQ_LABELS[clicked.side][clicked.type];
        setSandboxSelected({ r, c });
        setSandboxStatus(
          targets.length > 0
            ? `已選中${clicked.side === 'red' ? '紅方' : '黑方'}「${label}」（${targets.length} 個合法落點）。點綠點／紅框移動，或改點己方其他明子／暗子！`
            : `已選中${clicked.side === 'red' ? '紅方' : '黑方'}「${label}」，周圍暫無空位或可吃敵子，可改點其他己方明子或翻開暗子！`
        );
        setSandboxStatusTone(targets.length > 0 ? 'neutral' : 'warn');
        playSfx('click', 55);
        return;
      }

      setSandboxSelected(null);
      return;
    }

    // --- 5. XIANGQI (STRICT RED <-> BLACK TURN ALTERNATION) ---
    if (gameType === 'xiangqi') {
      // Check if clicking a legal destination of currently selected piece
      if (sandboxSelected) {
        const matched = sandboxTargets.find((t) => t.r === r && t.c === c);
        if (matched) {
          const mover = sandbox.xqBoard[sandboxSelected.r][sandboxSelected.c]!;
          const victim = sandbox.xqBoard[r][c];
          const nextBoard = applyXqMove(sandbox.xqBoard, {
            from: sandboxSelected,
            to: { r, c },
          });
          const nextTurn: 'red' | 'black' = sandbox.xqTurn === 'red' ? 'black' : 'red';
          const nextInCheck = isXqKingInCheck(nextBoard, nextTurn);
          const nextMovesCount = getAllXqLegalMoves(nextBoard, nextTurn).length;
          const moverName = `${mover.side === 'red' ? '紅方' : '黑方'}「${XQ_LABELS[mover.side][mover.type]}」`;
          const nextSideLabel = nextTurn === 'red' ? '紅方' : '黑方';
          setSandbox((prev) => ({
            ...prev,
            xqBoard: nextBoard,
            xqTurn: nextTurn,
            moveCount: prev.moveCount + 1,
          }));
          setSandboxSelected(null);
          setSandboxTrail({
            fromR: sandboxSelected.r,
            fromC: sandboxSelected.c,
            toR: r,
            toC: c,
            isCapture: Boolean(victim),
          });
          if (nextMovesCount === 0) {
            setSandboxStatus(
              `${moverName}${nextInCheck ? '絕殺將死' : '困斃'}${nextSideLabel}，${mover.side === 'red' ? '紅方' : '黑方'}獲勝！點「重設開局」可重新試走。`
            );
            playSfx('win', 68);
          } else if (nextInCheck) {
            setSandboxStatus(
              `${moverName}${victim ? `吃掉「${XQ_LABELS[victim.side][victim.type]}」並` : ''}將軍！現在輪到${nextSideLabel}應將。`
            );
            playSfx('check', 68);
          } else {
            setSandboxStatus(
              victim
                ? `${moverName}吃掉「${XQ_LABELS[victim.side][victim.type]}」！現在輪到${nextSideLabel}走。`
                : `${moverName}移動成功！現在輪到${nextSideLabel}走。`
            );
            playSfx(victim ? 'capture' : 'move', 65);
          }
          setSandboxStatusTone('success');
          return;
        }
      }

      if (sandboxSelected && sandboxSelected.r === r && sandboxSelected.c === c) {
        setSandboxSelected(null);
        setSandboxStatus(
          `目前輪到${sandbox.xqTurn === 'red' ? '紅方' : '黑方'}，請點選${sandbox.xqTurn === 'red' ? '紅方' : '黑方'}任意棋子查看走法！`
        );
        setSandboxStatusTone('neutral');
        playSfx('click', 48);
        return;
      }

      // Click ANY piece of the CURRENT turn's side -> immediately switch selection!
      const clicked = sandbox.xqBoard[r][c];
      if (clicked) {
        if (clicked.side !== sandbox.xqTurn) {
          setSandboxStatus(
            `現在輪到${sandbox.xqTurn === 'red' ? '紅方' : '黑方'}走，不能連續走${clicked.side === 'red' ? '紅方' : '黑方'}的棋子喔！`
          );
          setSandboxStatusTone('warn');
          playSfx('click', 45);
          return;
        }
        const moves = getXqLegalMoves(sandbox.xqBoard, r, c);
        const name = `${clicked.side === 'red' ? '紅方' : '黑方'}「${XQ_LABELS[clicked.side][clicked.type]}」`;
        setSandboxSelected({ r, c });
        setSandboxStatus(
          moves.length > 0
            ? `已選中${name}（目前有 ${moves.length} 個合法落點）。點綠點／紅框試走，或改點己方其他任意棋子！`
            : `已選中${name}，目前被周圍棋子擋路（或移動會導致被將軍／王見王）暫不能走，可改點己方其他棋子！`
        );
        setSandboxStatusTone(moves.length > 0 ? 'neutral' : 'warn');
        playSfx('click', 55);
        return;
      }

      setSandboxSelected(null);
      return;
    }

    // --- 6. CHESS (STRICT WHITE <-> BLACK TURN ALTERNATION) ---
    if (gameType === 'chess') {
      if (sandboxSelected) {
        const matched = sandboxTargets.find((t) => t.r === r && t.c === c);
        if (matched && matched.chessMove) {
          const mover = sandbox.chessState.board[sandboxSelected.r][sandboxSelected.c]!;
          const nextState = applyChessMove(sandbox.chessState, matched.chessMove);
          const nextTurnLabel = nextState.turn === 'w' ? '白方' : '黑方';
          const nextInCheck = isChessKingInCheck(nextState.board, nextState.turn);
          const nextLegalCount = getAllLegalChessMoves(nextState).length;
          const moverName = `${mover.color === 'w' ? '白方' : '黑方'}「${CHESS_NAME_MAP[mover.type]}」`;
          const promoText = matched.chessMove.promotion ? '並升變為皇后' : '';
          setSandbox((prev) => ({
            ...prev,
            chessState: nextState,
            moveCount: prev.moveCount + 1,
          }));
          setSandboxSelected(null);
          setSandboxTrail({
            fromR: sandboxSelected.r,
            fromC: sandboxSelected.c,
            toR: r,
            toC: c,
            isCapture: matched.isCapture,
          });
          if (nextLegalCount === 0) {
            setSandboxStatus(
              nextInCheck
                ? `${moverName}將死${nextTurnLabel}，${mover.color === 'w' ? '白方' : '黑方'}獲勝！點「重設開局」可重新試走。`
                : `${nextTurnLabel}無步可走（逼和）！點「重設開局」可重新試走。`
            );
            playSfx('win', 68);
          } else if (nextInCheck) {
            setSandboxStatus(
              `${moverName}移動${promoText}將軍！現在輪到${nextTurnLabel}解將。`
            );
            playSfx('check', 68);
          } else {
            setSandboxStatus(
              `${moverName}${matched.isCapture ? '吃子' : '移動'}成功${promoText}！現在輪到${nextTurnLabel}走。`
            );
            playSfx(matched.isCapture ? 'capture' : 'move', 65);
          }
          setSandboxStatusTone('success');
          return;
        }
      }

      if (sandboxSelected && sandboxSelected.r === r && sandboxSelected.c === c) {
        setSandboxSelected(null);
        setSandboxStatus(
          `目前輪到${sandbox.chessState.turn === 'w' ? '白方' : '黑方'}，請點選${sandbox.chessState.turn === 'w' ? '白方' : '黑方'}任意棋子試走！`
        );
        setSandboxStatusTone('neutral');
        playSfx('click', 48);
        return;
      }

      const clicked = sandbox.chessState.board[r][c];
      if (clicked) {
        if (clicked.color !== sandbox.chessState.turn) {
          setSandboxStatus(
            `現在輪到${sandbox.chessState.turn === 'w' ? '白方' : '黑方'}走，不能連續走${clicked.color === 'w' ? '白方' : '黑方'}的棋子喔！`
          );
          setSandboxStatusTone('warn');
          playSfx('click', 45);
          return;
        }
        const moves = getLegalChessMovesForSquare(sandbox.chessState, r, c);
        const name = `${clicked.color === 'w' ? '白方' : '黑方'}「${CHESS_NAME_MAP[clicked.type]}」`;
        setSandboxSelected({ r, c });
        setSandboxStatus(
          moves.length > 0
            ? `已選中${name}（目前有 ${moves.length} 個合法落點）。點綠點／紅框試走，或改點己方其他棋子！`
            : `已選中${name}，目前被前方棋子擋住（或移動會讓國王被將軍），可先移動己方其他棋子！`
        );
        setSandboxStatusTone(moves.length > 0 ? 'neutral' : 'warn');
        playSfx('click', 55);
        return;
      }

      setSandboxSelected(null);
      return;
    }

    // --- 7. SHOGI (STRICT SENTE <-> GOTE TURN ALTERNATION) ---
    if (gameType === 'shogi') {
      if (sandboxSelected) {
        const matched = sandboxTargets.find((t) => t.r === r && t.c === c);
        if (matched) {
          const mover = sandbox.shogiBoard[sandboxSelected.r][sandboxSelected.c]!;
          const promote =
            mustPromotePiece(mover, r) ||
            canPromotePiece(mover, sandboxSelected.r, r);
          const applied = applyShogiMove(
            sandbox.shogiBoard,
            sandbox.shogiHands,
            mover.side,
            {
              from: sandboxSelected,
              to: { r, c },
              promote,
            }
          );
          const nextTurn: 'sente' | 'gote' = sandbox.shogiTurn === 'sente' ? 'gote' : 'sente';
          const nextInCheck = isShogiKingInCheck(applied.board, nextTurn);
          const nextMovesCount = getAllLegalShogiMoves(
            applied.board,
            applied.hands,
            nextTurn
          ).length;
          const moverName = `${mover.side === 'sente' ? '先手' : '後手'}「${getShogiPieceLabel(mover)}」`;
          const nextSideLabel = nextTurn === 'sente' ? '先手（下方）' : '後手（上方）';
          const promoNote = promote ? '並進入敵陣升變' : '';
          setSandbox((prev) => ({
            ...prev,
            shogiBoard: applied.board,
            shogiHands: applied.hands,
            shogiTurn: nextTurn,
            moveCount: prev.moveCount + 1,
          }));
          setSandboxSelected(null);
          setSandboxTrail({
            fromR: sandboxSelected.r,
            fromC: sandboxSelected.c,
            toR: r,
            toC: c,
            isCapture: matched.isCapture,
          });
          if (nextMovesCount === 0) {
            setSandboxStatus(
              `${moverName}完成詰み（將死）！${mover.side === 'sente' ? '先手' : '後手'}獲勝！點「重設開局」可重新試走。`
            );
            playSfx('win', 68);
          } else if (nextInCheck) {
            setSandboxStatus(
              `${moverName}移動${promoNote}形成王手（將軍）！現在輪到${nextSideLabel}應對。`
            );
            playSfx('check', 68);
          } else {
            setSandboxStatus(
              `${moverName}${matched.isCapture ? '吃子' : '移動'}成功${promoNote}！現在輪到${nextSideLabel}走。`
            );
            playSfx(matched.isCapture ? 'capture' : 'move', 65);
          }
          setSandboxStatusTone('success');
          return;
        }
      }

      if (sandboxSelected && sandboxSelected.r === r && sandboxSelected.c === c) {
        setSandboxSelected(null);
        setSandboxStatus(
          `目前輪到${sandbox.shogiTurn === 'sente' ? '先手（下方）' : '後手（上方）'}，請點選己方任意棋子試走！`
        );
        setSandboxStatusTone('neutral');
        playSfx('click', 48);
        return;
      }

      const clicked = sandbox.shogiBoard[r][c];
      if (clicked) {
        if (clicked.side !== sandbox.shogiTurn) {
          setSandboxStatus(
            `現在輪到${sandbox.shogiTurn === 'sente' ? '先手（下方）' : '後手（上方）'}走，不能連續走${clicked.side === 'sente' ? '先手' : '後手'}的棋子喔！`
          );
          setSandboxStatusTone('warn');
          playSfx('click', 45);
          return;
        }
        const moves = getLegalShogiMovesFrom(
          sandbox.shogiBoard,
          sandbox.shogiHands,
          r,
          c
        );
        const name = `${clicked.side === 'sente' ? '先手' : '後手'}「${getShogiPieceLabel(clicked)}」`;
        setSandboxSelected({ r, c });
        setSandboxStatus(
          moves.length > 0
            ? `已選中${name}（目前有 ${moves.length} 個合法落點）。點綠點／紅框試走，或改點己方其他棋子！`
            : `已選中${name}，目前被己方棋子擋路暫不能走，可先推進前面的步兵或改點其他棋子！`
        );
        setSandboxStatusTone(moves.length > 0 ? 'neutral' : 'warn');
        playSfx('click', 55);
        return;
      }

      setSandboxSelected(null);
      return;
    }

    // --- 8. CHECKERS (STRICT WHITE <-> BLACK TURN ALTERNATION + MULTI-JUMP) ---
    if (gameType === 'checkers') {
      if (sandboxSelected) {
        const matched = sandboxTargets.find((t) => t.r === r && t.c === c);
        if (matched && matched.checkersMove) {
          const mover = sandbox.checkersBoard[sandboxSelected.r][sandboxSelected.c]!;
          const applied = applyCheckersMove(
            sandbox.checkersBoard,
            matched.checkersMove
          );
          const sideName = mover.side === 'white' ? '白棋' : '黑棋';
          const nextTurn: 'white' | 'black' = applied.canContinueJump
            ? sandbox.checkersTurn
            : sandbox.checkersTurn === 'white'
            ? 'black'
            : 'white';
          const nextSideName = nextTurn === 'white' ? '白棋' : '黑棋';
          const nextLegalCount = applied.canContinueJump
            ? 1
            : getAllLegalCheckersMoves(applied.board, nextTurn).length;

          setSandbox((prev) => ({
            ...prev,
            checkersBoard: applied.board,
            checkersTurn: nextTurn,
            checkersJumpPos: applied.canContinueJump ? { r, c } : null,
            moveCount: prev.moveCount + 1,
          }));
          setSandboxTrail({
            fromR: sandboxSelected.r,
            fromC: sandboxSelected.c,
            toR: r,
            toC: c,
            isCapture: matched.isCapture,
          });
          if (applied.canContinueJump) {
            setSandboxSelected({ r, c });
            setSandboxStatus(
              `${sideName}跳吃成功且必須繼續連跳！請點紅色虛框完成連跳，接著才換對方。`
            );
            playSfx('capture', 65);
          } else if (nextLegalCount === 0) {
            setSandboxSelected(null);
            setSandboxStatus(
              `${nextSideName}已無棋可走，${sideName}獲勝！點「重設開局」可重新試走。`
            );
            playSfx('win', 68);
          } else {
            setSandboxSelected(null);
            setSandboxStatus(
              applied.crowned
                ? `${sideName}抵達底線升變為王棋（♛）！現在輪到${nextSideName}走。`
                : matched.isCapture
                ? `${sideName}斜線跳吃成功！現在輪到${nextSideName}走。`
                : `${sideName}斜走一格成功！現在輪到${nextSideName}走。`
            );
            playSfx(matched.isCapture ? 'capture' : 'move', 65);
          }
          setSandboxStatusTone('success');
          return;
        }
      }

      // If mid multi-jump chain, remind student to finish the jump chain first
      if (sandbox.checkersJumpPos) {
        setSandboxStatus('這顆棋子還在連跳中，請先點紅色虛框完成連跳！');
        setSandboxStatusTone('warn');
        playSfx('click', 45);
        return;
      }

      if (sandboxSelected && sandboxSelected.r === r && sandboxSelected.c === c) {
        setSandboxSelected(null);
        setSandboxStatus(
          `目前輪到${sandbox.checkersTurn === 'white' ? '白棋' : '黑棋'}，請點選${sandbox.checkersTurn === 'white' ? '白棋' : '黑棋'}任意棋子！`
        );
        setSandboxStatusTone('neutral');
        playSfx('click', 48);
        return;
      }

      const clicked = sandbox.checkersBoard[r][c];
      if (clicked) {
        if (clicked.side !== sandbox.checkersTurn) {
          setSandboxStatus(
            `現在輪到${sandbox.checkersTurn === 'white' ? '白棋' : '黑棋'}走，不能連續走${clicked.side === 'white' ? '白棋' : '黑棋'}的棋子喔！`
          );
          setSandboxStatusTone('warn');
          playSfx('click', 45);
          return;
        }
        const caps = getCheckersCaptures(sandbox.checkersBoard, r, c);
        const moves = caps.length > 0 ? caps : getCheckersQuietMoves(sandbox.checkersBoard, r, c);
        const name = `${clicked.side === 'white' ? '白方' : '黑方'}${clicked.king ? '王棋' : '普通棋'}`;
        setSandboxSelected({ r, c });
        setSandboxStatus(
          caps.length > 0
            ? `已選中${name}，目前可以斜線跳吃（紅色虛框）！也可改點己方其他棋子。`
            : moves.length > 0
            ? `已選中${name}（目前有 ${moves.length} 個斜向落點）。點綠點試走，或改點己方其他棋子！`
            : `已選中${name}，目前前方斜格都被擋住，可先移動前排己方棋子！`
        );
        setSandboxStatusTone(moves.length > 0 ? 'neutral' : 'warn');
        playSfx('click', 55);
        return;
      }

      setSandboxSelected(null);
    }
  };

  // =========================================================================
  // OPEN-DEMO INTERACTIVE CLICK HANDLER (only when student switches to 'open-demo')
  // =========================================================================
  const handleOpenDemoClick = (r: number, c: number) => {
    if (!openDemoPiece) return;
    if (openTrialPieces) {
      // Clicking again after a demo trial resets it smoothly so they can try another green dot right away
      setOpenTrialPieces(null);
      setOpenTrialTrail(null);
      setOpenTrialNote(null);
      playSfx('click', 48);
      return;
    }

    const inter = openDemoPiece.openDemo.interactive;
    if (!inter) return;
    const target = inter.allowedTargets.find((t) => t.r === r && t.c === c);
    if (!target) return;

    if (inter.kind === 'flip') {
      setOpenTrialPieces(
        openDemoPiece.openDemo.pieces.map((p) =>
          p.r === r && p.c === c ? { ...p, hidden: false, label: '帥', side: 'red' } : { ...p }
        )
      );
      setOpenTrialNote(`${inter.successTip}（再點棋盤或按「重設示範」可再試一次）`);
      playSfx('royalFlip', 65);
      return;
    }

    if (inter.kind === 'place') {
      const rmSet = new Set((target.remove ?? []).map((pt) => `${pt.r}-${pt.c}`));
      const flipMap = new Map((target.flipToSide ?? []).map((f) => [`${f.r}-${f.c}`, f.side]));
      const next = openDemoPiece.openDemo.pieces
        .filter((p) => !rmSet.has(`${p.r}-${p.c}`))
        .map((p) => {
          const ns = flipMap.get(`${p.r}-${p.c}`);
          return ns ? { ...p, side: ns } : { ...p };
        });
      next.push({
        id: `open-placed-${Date.now()}`,
        r,
        c,
        label: inter.placePiece?.label ?? '',
        side: inter.placePiece?.side ?? 'black',
      });
      setOpenTrialPieces(next);
      setOpenTrialNote(`${inter.successTip}（再點棋盤或按「重設示範」可再試一次）`);
      playSfx(target.isCapture || target.flipToSide?.length ? 'capture' : 'move', 65);
      return;
    }

    if (inter.kind === 'move' && inter.from) {
      const rmSet = new Set((target.remove ?? []).map((pt) => `${pt.r}-${pt.c}`));
      const next = openDemoPiece.openDemo.pieces
        .filter((p) => !(p.r === r && p.c === c) && !rmSet.has(`${p.r}-${p.c}`))
        .map((p) => {
          if (p.r === inter.from!.r && p.c === inter.from!.c) {
            return {
              ...p,
              r,
              c,
              label: target.promoteTo?.label ?? p.label,
              promoted: target.promoteTo?.promoted ?? p.promoted,
              king: target.promoteTo?.king ?? p.king,
            };
          }
          return { ...p };
        });
      const violation = checkOpenDemoMoveViolation(gameType, next);
      if (violation) {
        setOpenTrialNote(violation);
        playSfx('check', 65);
        return;
      }
      setOpenTrialPieces(next);
      setOpenTrialTrail({
        fromR: inter.from.r,
        fromC: inter.from.c,
        toR: r,
        toC: c,
        isCapture: target.isCapture,
      });
      setOpenTrialNote(`${inter.successTip}（再點棋盤或按「重設示範」可試其他落點）`);
      playSfx(target.isCapture ? 'capture' : 'move', 65);
    }
  };

  const handleCellClick = (r: number, c: number) => {
    if (boardMode === 'sandbox') {
      handleSandboxClick(r, c);
      return;
    }
    if (boardMode === 'open-demo') {
      handleOpenDemoClick(r, c);
    }
  };

  // Ordered sequence for right-side guide Prev / Next navigation
  const tourOrder: GuideTab[] = useMemo(
    () => ['overview', ...guide.pieces.map((p) => p.id), 'win'],
    [guide.pieces]
  );
  const currentTourIdx = tourOrder.indexOf(guideTab);

  // Banner narration text strictly reflecting the LEFT board mode
  const boardBannerText = useMemo(() => {
    if (boardMode === 'sandbox') return sandboxStatus;
    if (boardMode === 'win-demo') {
      return winPhase === 'before' ? guide.winGuide.beforeCaption : guide.winGuide.afterCaption;
    }
    if (openTrialNote) return openTrialNote;
    return openDemoPiece?.openDemo.caption ?? guide.setupSummary;
  }, [boardMode, sandboxStatus, winPhase, guide, openTrialNote, openDemoPiece]);

  const canResetLeftBoard =
    (boardMode === 'sandbox' && (sandbox.moveCount > 0 || sandboxSelected !== null)) ||
    (boardMode === 'open-demo' && openTrialPieces !== null);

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
              <line key={`xq-h-${r}`} x1={left} y1={top + r * cellH} x2={right} y2={top + r * cellH} />
            ))}
            {Array.from({ length: 9 }, (_, c) => {
              const x = left + c * cellW;
              if (c === 0 || c === 8) {
                return <line key={`xq-v-${c}`} x1={x} y1={top} x2={x} y2={bottom} />;
              }
              return (
                <g key={`xq-v-${c}`}>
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
                key={`sq-${r}-${c}`}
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
            <g key={`coord-${i}`} fill="#E8C988" fontSize="9.5" fontWeight="600" opacity="0.88">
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
              <g key={`ot-l-${i}`}>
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
            <circle key={`ot-d-${r}-${c}`} cx={spec.padX + c * cellW} cy={spec.padY + r * cellH} r="2.4" fill="#E5C075" />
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
              <g key={`sg-l-${i}`}>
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
            <circle key={`sg-d-${r}-${c}`} cx={spec.padX + c * cellW} cy={spec.padY + r * cellH} r="2.4" fill="#4E3416" />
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
              <g key={`gg-l-${i}`}>
                <line x1={spec.padX} y1={spec.padY + i * cellH} x2={spec.svgW - spec.padX} y2={spec.padY + i * cellH} />
                <line x1={spec.padX + i * cellW} y1={spec.padY} x2={spec.padX + i * cellW} y2={spec.svgH - spec.padY} />
              </g>
            ))}
          </g>
          {stars.map(([r, c]) => (
            <circle key={`gg-s-${r}-${c}`} cx={spec.padX + c * cellW} cy={spec.padY + r * cellH} r="2.8" fill="#4E381C" />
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
            <line key={`dc-h-${r}`} x1={spec.padX} y1={spec.padY + r * cellH} x2={spec.padX + cellW * 8} y2={spec.padY + r * cellH} />
          ))}
          {Array.from({ length: 9 }, (_, c) => (
            <line key={`dc-v-${c}`} x1={spec.padX + c * cellW} y1={spec.padY} x2={spec.padX + c * cellW} y2={spec.padY + cellH * 4} />
          ))}
        </g>
      </>
    );
  };

  // Every piece ALWAYS renders at full clarity (opacity = 1) — never dimmed or locked!
  const renderPiece = (p: DemoPiece, idx: number) => {
    const { x, y } = getCoord(p.r, p.c);
    const r = pieceRadius;
    const isFocused = Boolean(
      focusRingPos && focusRingPos.r === p.r && focusRingPos.c === p.c
    );

    if (gameType === 'go' || gameType === 'gomoku' || gameType === 'othello') {
      const sr = gameType === 'othello' ? r * 0.88 : r * 0.96;
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`} pointerEvents="none">
          <circle cx="1.2" cy="2" r={sr} fill="#140B04" opacity="0.38" />
          <circle
            cx="0"
            cy="0"
            r={sr}
            fill={p.side === 'black' ? 'url(#ib-stone-black)' : 'url(#ib-stone-white)'}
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
        <g key={p.id || idx} transform={`translate(${x}, ${isFocused ? y - 2.5 : y})`} pointerEvents="none">
          <ChessPieceG
            type={pieceType}
            color={pieceColor}
            cx={0}
            cy={0}
            size={Math.min(cellW, cellH) * 0.92}
            prefix="ib"
          />
        </g>
      );
    }

    if (gameType === 'checkers') {
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${isFocused ? y - 2.5 : y})`} pointerEvents="none">
          <ellipse cx="1.2" cy="3.4" rx={r * 0.92} ry={r * 0.84} fill="#120904" opacity="0.45" />
          <circle
            cx="0"
            cy="0"
            r={r * 0.9}
            fill={p.side === 'white' ? 'url(#ib-ivory)' : 'url(#ib-ebony)'}
            stroke={p.king || isFocused ? '#F3C767' : p.side === 'white' ? '#B59360' : '#856542'}
            strokeWidth={p.king || isFocused ? '2.2' : '1.4'}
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
        <g key={p.id || idx} transform={`translate(${x}, ${isFocused ? y - 2.5 : y}) rotate(${rot})`} pointerEvents="none">
          <polygon points="0,-16 12,-11 14,15 -14,15 -12,-11" fill="#1D1106" opacity="0.34" transform="translate(1, 2.2)" />
          <polygon
            points="0,-16 12,-11 14,15 -14,15 -12,-11"
            fill="url(#ib-wood-disc)"
            stroke={isFocused ? '#2563EB' : p.promoted ? '#A62520' : '#7D572A'}
            strokeWidth={isFocused ? '2' : '1.2'}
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
          <ellipse cx="0" cy="0" rx={r} ry={r * 0.92} fill="url(#ib-back-disc)" />
          <ellipse cx="0" cy="0" rx={r * 0.76} ry={r * 0.7} fill="none" stroke="#F1CF86" strokeWidth="1.1" opacity="0.82" />
          <path d="M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2 Z" fill="#F3D186" opacity="0.88" />
        </g>
      );
    }

    return (
      <g key={p.id || idx} transform={`translate(${x}, ${isFocused ? y - 2.5 : y})`} pointerEvents="none">
        <ellipse cx="1.5" cy="3.2" rx={r} ry={r * 0.92} fill="#1A0E04" opacity="0.4" />
        <ellipse cx="0" cy="0" rx={r} ry={r * 0.92} fill="url(#ib-wood-disc)" />
        <ellipse
          cx="0"
          cy="0"
          rx={r * 0.8}
          ry={r * 0.74}
          fill="none"
          stroke={isFocused ? '#2563EB' : p.side === 'red' ? '#9E2B25' : '#25180B'}
          strokeWidth={isFocused ? '2.1' : '1.35'}
          opacity="0.92"
        />
        <text y="0.5" textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontWeight="700" fontSize={r * 1.08} fill={p.side === 'red' ? '#9E2B25' : '#1E140A'}>
          {p.label}
        </text>
      </g>
    );
  };

  const renderHighlight = (h: DemoHighlight, idx: number) => {
    const { x, y } = getCoord(h.r, h.c);
    const hr = pieceRadius * 0.88;
    if (h.tone === 'legal') {
      return (
        <g key={`ib-hl-${idx}`} pointerEvents="none">
          <g transform={`translate(${x}, ${y})`}>
            <circle cx="0" cy="0" r={hr * 0.92} fill="#2E8B57" fillOpacity="0.26" stroke="#2E8B57" strokeWidth="1.7" />
            <circle cx="0" cy="0" r={Math.max(4, hr * 0.36)} fill="#2E8B57" stroke="#FFF8E2" strokeWidth="1.2" />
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
              fontSize={8.8}
              boardWidth={spec.svgW}
              boardHeight={spec.svgH}
            />
          )}
        </g>
      );
    }
    if (h.tone === 'capture') {
      return (
        <g key={`ib-hl-${idx}`} pointerEvents="none">
          <g transform={`translate(${x}, ${y})`}>
            <circle cx="0" cy="0" r={hr * 1.12} fill="#D93829" fillOpacity="0.22" stroke="#E04338" strokeWidth="2" strokeDasharray="4 2" />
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
              fontSize={8.8}
              boardWidth={spec.svgW}
              boardHeight={spec.svgH}
            />
          )}
        </g>
      );
    }
    if (h.tone === 'blocked') {
      return (
        <g key={`ib-hl-${idx}`} pointerEvents="none">
          <g transform={`translate(${x}, ${y})`}>
            <circle cx="0" cy="0" r={hr * 0.82} fill="#A62520" fillOpacity="0.88" stroke="#FFF4DA" strokeWidth="1.3" />
            <text y="0.5" textAnchor="middle" dominantBaseline="central" fontSize="9.5" fontWeight="700" fill="#FFF6DE">
              ✕
            </text>
          </g>
          {h.label && (
            <SvgSmartBadge
              x={x}
              y={y}
              label={h.label}
              offsetY={hr + 11}
              preferBelow
              fill="#991B1B"
              stroke="#FFFFFF"
              textColor="#FFFFFF"
              fontSize={8.6}
              boardWidth={spec.svgW}
              boardHeight={spec.svgH}
            />
          )}
        </g>
      );
    }
    if (h.tone === 'zone') {
      return (
        <g key={`ib-hl-${idx}`} pointerEvents="none">
          <g transform={`translate(${x}, ${y})`}>
            <circle cx="0" cy="0" r={hr * 1.04} fill="#10B981" fillOpacity="0.24" stroke="#059669" strokeWidth="2.1" strokeDasharray="4 3" />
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
      <g key={`ib-hl-${idx}`} transform={`translate(${x}, ${y})`} pointerEvents="none">
        <circle cx="0" cy="0" r={hr * 1.15} fill="#38BDF8" fillOpacity="0.22" stroke="#2563EB" strokeWidth="2.5" />
      </g>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Compact Header Card */}
      <section className="rounded-card bg-surface border border-line px-5 py-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline text-title-lg text-ink">{guide.boardTitle}</h3>
          <p className="font-body text-body-md text-ink-2 mt-0.5">{guide.firstMoveNote}</p>
        </div>
        <span className="font-label text-caption text-ink-2">
          左側棋盤可隨時自由試走 · 右側教導語自由翻閱不互相鎖定
        </span>
      </section>

      {/* DECOUPLED TWO-COLUMN WORKSPACE:
          LEFT  = Completely Free Interactive Sandbox Board (never locked by right panel)
          RIGHT = Independent Reading Guide (never resets or dims the left sandbox) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: INDEPENDENT INTERACTIVE BOARD STAGE */}
        <div className="lg:col-span-7 rounded-card bg-surface border border-line p-4 sm:p-5 flex flex-col gap-3.5">
          {/* Board Mode Controls + Reset (fixed min-height prevents vertical jump) */}
          <div className="flex flex-wrap items-center justify-between gap-2 min-h-[42px]">
            <div className="inline-flex flex-wrap p-1 rounded-xl bg-surface-2 border border-line gap-1">
              <button
                type="button"
                onClick={() => {
                  setBoardMode('sandbox');
                  playSfx('click', 52);
                }}
                className={`px-3 py-1.5 rounded-lg font-label text-label-md transition-all cursor-pointer whitespace-nowrap ${
                  boardMode === 'sandbox'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                自由試走棋盤
              </button>
              {openDemoPiece && (
                <button
                  type="button"
                  onClick={() => openPieceDemoOnLeft(openDemoPiece.id)}
                  className={`px-3 py-1.5 rounded-lg font-label text-label-md transition-all cursor-pointer whitespace-nowrap ${
                    boardMode === 'open-demo'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  空盤走法示範
                </button>
              )}
              <button
                type="button"
                onClick={openWinDemoOnLeft}
                className={`px-3 py-1.5 rounded-lg font-label text-label-md transition-all cursor-pointer whitespace-nowrap ${
                  boardMode === 'win-demo'
                    ? 'bg-[#8F5B14] text-[#FFF9EC] shadow-sm'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                勝負示範
              </button>
            </div>

            {boardMode === 'win-demo' ? (
              <div className="inline-flex p-1 rounded-xl bg-surface-2 border border-line gap-1">
                <button
                  type="button"
                  onClick={() => setWinPhase('before')}
                  className={`px-2.5 py-1 rounded-lg font-label text-caption transition-all cursor-pointer whitespace-nowrap ${
                    winPhase === 'before'
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  獲勝前
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWinPhase('after');
                    setWinSeal({
                      id: Date.now(),
                      title: guide.winGuide.sealText,
                      tone: 'royal',
                    });
                  }}
                  className={`px-2.5 py-1 rounded-lg font-label text-caption transition-all cursor-pointer whitespace-nowrap ${
                    winPhase === 'after'
                      ? 'bg-[#8F5B14] text-[#FFF9EC] shadow-sm'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  獲勝瞬間
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2">
                {boardMode === 'sandbox' && (() => {
                  const turnBadge = getSandboxTurnBadge(gameType, sandbox);
                  return (
                    <span
                      className={`px-3 py-1.5 rounded-xl border font-label text-caption whitespace-nowrap ${
                        turnBadge.isFirstSide
                          ? 'bg-[#FDF1ED] border-[#DCA59A] text-[#8E241C]'
                          : 'bg-surface-2 border-line text-ink'
                      }`}
                    >
                      {turnBadge.label}
                    </span>
                  );
                })()}
                <button
                  type="button"
                  disabled={!canResetLeftBoard}
                  onClick={() => {
                    if (boardMode === 'sandbox') {
                      resetSandbox();
                    } else {
                      setOpenTrialPieces(null);
                      setOpenTrialTrail(null);
                      setOpenTrialNote(null);
                      playSfx('click', 50);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 font-label text-label-md inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    canResetLeftBoard ? '' : 'invisible pointer-events-none'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">replay</span>
                  <span>{boardMode === 'sandbox' ? '重設開局' : '重設示範'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Live plain-language feedback strip (fixed height so board never slides) */}
          <div
            role="status"
            className={`h-[64px] sm:h-[70px] overflow-y-auto overscroll-contain rounded-xl border px-3.5 pt-2 pb-3.5 flex items-start font-body text-body-sm sm:text-body-md leading-snug ${
              boardMode === 'win-demo'
                ? 'bg-[#FBF3E0] border-[#D7B26A] text-[#5B3607]'
                : boardMode === 'open-demo' && openTrialNote
                ? 'bg-[#E7F4EC] border-[#6FA783] text-[#1D4E31]'
                : boardMode === 'sandbox' && sandboxStatusTone === 'success'
                ? 'bg-[#E7F4EC] border-[#6FA783] text-[#1D4E31]'
                : boardMode === 'sandbox' && sandboxStatusTone === 'warn'
                ? 'bg-[#FBF3E0] border-[#D7B26A] text-[#5B3607]'
                : 'bg-primary-soft/55 border-line text-ink'
            }`}
          >
            <span className="my-auto">{boardBannerText}</span>
          </div>

          {/* Real Full-Size Interactive Board (viewport-fit for desktop & mobile) */}
          <div className={getBoardFitClass(gameType, 'academy')}>
            <OrnateBoardFrame
              ariaLabel={`${guide.boardTitle}互動試走棋盤`}
              seal={boardMode === 'win-demo' ? winSeal : null}
            >
              <svg
                viewBox={`0 0 ${spec.svgW} ${spec.svgH}`}
                className="w-full h-auto block rounded-xl"
                role="img"
                aria-label={guide.boardTitle}
              >
                <defs>
                  <SharedVfxDefs prefix="ib" />
                  <ChessPieceDefs prefix="ib" />
                  <radialGradient id="ib-wood-disc" cx="32%" cy="28%" r="72%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="38%" stopColor="#FAF0DF" />
                    <stop offset="80%" stopColor="#DEC6A2" />
                    <stop offset="100%" stopColor="#B8976B" />
                  </radialGradient>
                  <radialGradient id="ib-back-disc" cx="32%" cy="28%" r="72%">
                    <stop offset="0%" stopColor="#C49357" />
                    <stop offset="45%" stopColor="#8A5E30" />
                    <stop offset="100%" stopColor="#3D260E" />
                  </radialGradient>
                  <radialGradient id="ib-stone-black" cx="32%" cy="28%" r="68%">
                    <stop offset="0%" stopColor="#776552" />
                    <stop offset="32%" stopColor="#32271B" />
                    <stop offset="100%" stopColor="#0C0804" />
                  </radialGradient>
                  <radialGradient id="ib-stone-white" cx="32%" cy="28%" r="68%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="56%" stopColor="#F5EFE5" />
                    <stop offset="100%" stopColor="#B9A78E" />
                  </radialGradient>
                  <radialGradient id="ib-ivory" cx="32%" cy="28%" r="72%">
                    <stop offset="0%" stopColor="#FFFDF8" />
                    <stop offset="65%" stopColor="#EDE0C9" />
                    <stop offset="100%" stopColor="#BDA682" />
                  </radialGradient>
                  <radialGradient id="ib-ebony" cx="32%" cy="28%" r="72%">
                    <stop offset="0%" stopColor="#5D6472" />
                    <stop offset="55%" stopColor="#272C36" />
                    <stop offset="100%" stopColor="#12141A" />
                  </radialGradient>
                </defs>

                {renderBoardSurface()}

                {/* Royal Selection Halo on focused piece */}
                {focusRingPos && (
                  <RoyalSelectionHaloSvg
                    x={getCoord(focusRingPos.r, focusRingPos.c).x}
                    y={getCoord(focusRingPos.r, focusRingPos.c).y}
                    prefix="ib"
                    radius={pieceRadius + 4}
                  />
                )}

                {/* Highlights (green legal dots, red captures, red ✕ blockers) */}
                {displayHighlights.map((h, i) => renderHighlight(h, i))}

                {/* Move Arc Trail */}
                {activeTrail && (
                  <MoveArcTrailSvg
                    fromX={getCoord(activeTrail.fromR, activeTrail.fromC).x}
                    fromY={getCoord(activeTrail.fromR, activeTrail.fromC).y}
                    toX={getCoord(activeTrail.toR, activeTrail.toC).x}
                    toY={getCoord(activeTrail.toR, activeTrail.toC).y}
                    prefix="ib"
                    isCapture={Boolean(activeTrail.isCapture)}
                  />
                )}
                {boardMode === 'win-demo' && winPhase === 'after' && guide.winGuide.moveArrow && (
                  <MoveArcTrailSvg
                    fromX={getCoord(guide.winGuide.moveArrow.from.r, guide.winGuide.moveArrow.from.c).x}
                    fromY={getCoord(guide.winGuide.moveArrow.from.r, guide.winGuide.moveArrow.from.c).y}
                    toX={getCoord(guide.winGuide.moveArrow.to.r, guide.winGuide.moveArrow.to.c).x}
                    toY={getCoord(guide.winGuide.moveArrow.to.r, guide.winGuide.moveArrow.to.c).y}
                    prefix="ib"
                    isCapture
                  />
                )}

                {/* All Pieces (always full clarity) */}
                {displayPieces.map((p, idx) => renderPiece(p, idx))}

                {/* Threat beams & check rings */}
                {activeThreatLines.map((line, i) => (
                  <ThreatBeamSvg
                    key={`ib-tb-${i}`}
                    fromX={getCoord(line.from.r, line.from.c).x}
                    fromY={getCoord(line.from.r, line.from.c).y}
                    toX={getCoord(line.to.r, line.to.c).x}
                    toY={getCoord(line.to.r, line.to.c).y}
                  />
                ))}
                {activeCheckRings.map((ring, i) => (
                  <CheckThreatHaloSvg
                    key={`ib-cr-${i}`}
                    x={getCoord(ring.r, ring.c).x}
                    y={getCoord(ring.r, ring.c).y}
                    prefix="ib"
                    radius={pieceRadius + 2.5}
                    label={ring.label ?? '將軍!'}
                    boardWidth={spec.svgW}
                    boardHeight={spec.svgH}
                  />
                ))}

                {/* Gomoku 5-in-a-row Golden Beam */}
                {activeWinLine && activeWinLine.length >= 2 && (
                  <g pointerEvents="none">
                    <line
                      x1={getCoord(activeWinLine[0].r, activeWinLine[0].c).x}
                      y1={getCoord(activeWinLine[0].r, activeWinLine[0].c).y}
                      x2={getCoord(activeWinLine[1].r, activeWinLine[1].c).x}
                      y2={getCoord(activeWinLine[1].r, activeWinLine[1].c).y}
                      stroke="#2563EB"
                      strokeWidth="7"
                      strokeLinecap="round"
                      opacity="0.75"
                    />
                    <line
                      x1={getCoord(activeWinLine[0].r, activeWinLine[0].c).x}
                      y1={getCoord(activeWinLine[0].r, activeWinLine[0].c).y}
                      x2={getCoord(activeWinLine[1].r, activeWinLine[1].c).x}
                      y2={getCoord(activeWinLine[1].r, activeWinLine[1].c).y}
                      stroke="#EFF6FF"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {/* Transparent Click Grid for Direct Interactive Exploration */}
                {Array.from({ length: spec.rows }, (_, r) =>
                  Array.from({ length: spec.cols }, (__, c) => {
                    const pt = getCoord(r, c);
                    return (
                      <rect
                        key={`hit-${r}-${c}`}
                        x={pt.x - cellW / 2}
                        y={pt.y - cellH / 2}
                        width={cellW}
                        height={cellH}
                        fill="transparent"
                        className="cursor-pointer"
                        onClick={() => handleCellClick(r, c)}
                      />
                    );
                  })
                )}
              </svg>
            </OrnateBoardFrame>
          </div>

          {/* Visual Legend under the board */}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-caption font-label text-ink-2 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#2E8B57] inline-block" />
              <span>綠色圓點：可以走到（可直接點試走）</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full border-2 border-dashed border-[#D93829] inline-block" />
              <span>紅色虛框：可以吃子／重點落點</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-[#A62520] text-[#FFF6DE] text-[9px] inline-flex items-center justify-center font-bold">
                ✕
              </span>
              <span>紅叉：被擋住或禁止走</span>
            </span>
          </div>
        </div>

        {/* RIGHT: INDEPENDENT TEACHING GUIDE PANEL (NEVER LOCKS OR RESETS LEFT SANDBOX) */}
        <aside className="lg:col-span-5 rounded-card bg-surface border border-line p-5 flex flex-col gap-4">
          {/* Right-Panel Own Selector Strip */}
          <div className="pb-3 border-b border-line flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-ink">教導語與棋子規則</span>
              <span className="font-label text-caption text-ink-2">自由翻閱・不鎖定棋盤</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="教導語目錄">
              <button
                type="button"
                role="tab"
                aria-selected={guideTab === 'overview'}
                onClick={() => selectGuideTab('overview')}
                className={`px-3 py-1.5 rounded-xl border font-label text-caption inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                  guideTab === 'overview'
                    ? 'bg-primary text-on-primary border-primary shadow-sm'
                    : 'bg-surface-2/70 border-line text-ink hover:bg-surface-2'
                }`}
              >
                <span>總覽</span>
              </button>

              {guide.pieces.map((p) => {
                const isActive = guideTab === p.id;
                const showSymbolPrefix = !p.name.includes(p.symbol);
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectGuideTab(p.id)}
                    className={`px-3 py-1.5 rounded-xl border font-label text-caption inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-primary text-on-primary border-primary shadow-sm'
                        : 'bg-surface border-line text-ink hover:bg-primary-soft/60'
                    }`}
                  >
                    {showSymbolPrefix && <span className="font-headline">{p.symbol}</span>}
                    <span>{p.name}</span>
                  </button>
                );
              })}

              <button
                type="button"
                role="tab"
                aria-selected={guideTab === 'win'}
                onClick={() => selectGuideTab('win')}
                className={`px-3 py-1.5 rounded-xl border font-label text-caption inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                  guideTab === 'win'
                    ? 'bg-[#8F5B14] text-[#FFF9EC] border-[#8F5B14] shadow-sm'
                    : 'bg-[#FBF3E0] border-[#D7B26A] text-[#6B4109] hover:bg-[#F5E6C3]'
                }`}
              >
                <span className="material-symbols-outlined material-symbols-filled text-[15px]">
                  emoji_events
                </span>
                <span>怎樣算贏</span>
              </button>
            </div>
          </div>

          {/* Right-Panel Body Content */}
          {guideTab === 'overview' && (
            <>
              <div>
                <div className="font-label text-caption text-primary">新手入門 · 認識開局與規則</div>
                <h4 className="font-headline text-headline-md text-ink mt-1">
                  先看懂初始局面怎麼擺
                </h4>
                <p className="font-body text-body-md text-ink-2 mt-1.5 leading-relaxed">
                  {guide.setupSummary}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <div className="font-label text-label-md text-ink">
                  點下面任一顆棋子看規則說明（左側棋盤可繼續自由試走）：
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                  {guide.pieces.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => selectGuideTab(p.id)}
                      className="text-left px-3.5 py-2.5 rounded-xl bg-surface-2/60 hover:bg-primary-soft/65 border border-line transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-primary-soft text-primary font-headline text-title-md flex items-center justify-center shrink-0">
                          {p.symbol}
                        </span>
                        <div className="min-w-0">
                          <div className="font-label text-label-lg text-ink leading-tight">
                            {p.name}
                          </div>
                          <div className="font-body text-caption text-ink-2 truncate mt-0.5">
                            {p.countLabel}
                          </div>
                        </div>
                      </div>
                      <span className="material-symbols-outlined text-[18px] text-primary shrink-0">
                        arrow_forward
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => selectGuideTab('win')}
                className="w-full py-3 px-4 rounded-xl bg-[#8F5B14] text-[#FFF9EC] hover:opacity-95 transition-opacity font-label text-label-lg inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined material-symbols-filled text-[20px]">
                  emoji_events
                </span>
                <span>看「怎樣算贏」規則</span>
              </button>
            </>
          )}

          {activeGuidePiece && (
            <>
              <div className="pb-3 border-b border-line">
                <div className="flex items-center gap-3">
                  <span className="w-12 h-12 rounded-xl bg-primary text-on-primary font-headline text-headline-md flex items-center justify-center shrink-0">
                    {activeGuidePiece.symbol}
                  </span>
                  <div className="min-w-0">
                    <div className="font-label text-caption text-primary">
                      {activeGuidePiece.countLabel}
                    </div>
                    <h4 className="font-headline text-headline-md text-ink leading-snug">
                      {activeGuidePiece.name}
                    </h4>
                  </div>
                </div>
                <p className="font-body text-body-lg text-ink font-medium mt-3 leading-relaxed">
                  {activeGuidePiece.oneLiner}
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="rounded-xl bg-surface-2/60 border border-line p-3.5">
                  <div className="font-label text-label-md text-primary">1. 怎麼走？</div>
                  <p className="font-body text-body-md text-ink mt-1 leading-relaxed">
                    {activeGuidePiece.moveRule}
                  </p>
                </div>

                <div className="rounded-xl bg-surface-2/60 border border-line p-3.5">
                  <div className="font-label text-label-md text-primary">2. 怎麼吃子／得分？</div>
                  <p className="font-body text-body-md text-ink mt-1 leading-relaxed">
                    {activeGuidePiece.captureRule}
                  </p>
                </div>

                <div className="rounded-xl bg-surface-2/60 border border-line p-3.5">
                  <div className="font-label text-label-md text-primary">3. 開局站哪裡？</div>
                  <p className="font-body text-body-md text-ink mt-1 leading-relaxed">
                    {activeGuidePiece.initialStatusText}
                  </p>
                </div>

                <div className="rounded-xl bg-surface-2/60 border border-line p-3.5">
                  <div className="font-label text-label-md text-primary">4. 新手必記重點</div>
                  <p className="font-body text-body-md text-ink mt-1 leading-relaxed">
                    {activeGuidePiece.specialNote}
                  </p>
                </div>
              </div>

              {/* Optional on-demand shortcut to show this piece's open-board diagram on the left */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {boardMode === 'open-demo' && openDemoPieceId === activeGuidePiece.id ? (
                  <button
                    type="button"
                    onClick={() => {
                      setBoardMode('sandbox');
                      playSfx('click', 52);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 font-label text-label-md inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">arrow_back</span>
                    <span>切回左側「自由試走棋盤」</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openPieceDemoOnLeft(activeGuidePiece.id)}
                    className="px-3.5 py-2 rounded-xl bg-primary-soft/75 border border-line text-primary hover:bg-primary-soft font-label text-label-md inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">visibility</span>
                    <span>在左側看「{activeGuidePiece.name}」空盤完整示範</span>
                  </button>
                )}
              </div>
            </>
          )}

          {guideTab === 'win' && (
            <>
              <div className="pb-3 border-b border-line">
                <div className="font-label text-caption text-[#8F5B14]">終極目標 · 勝負判定</div>
                <h4 className="font-headline text-headline-md text-ink mt-1 leading-snug">
                  {guide.winGuide.headline}
                </h4>
                <p className="font-body text-body-md text-ink-2 mt-1.5 leading-relaxed">
                  {guide.winGuide.oneLiner}
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                {guide.winGuide.winConditions.map((wc, idx) => (
                  <div key={idx} className="rounded-xl bg-[#FBF3E0]/75 border border-[#D7B26A]/70 p-3.5">
                    <div className="font-label text-label-md text-[#6B4109]">{wc.title}</div>
                    <p className="font-body text-body-md text-ink mt-1 leading-relaxed">
                      {wc.detail}
                    </p>
                  </div>
                ))}

                <div className="rounded-xl bg-surface-2/60 border border-line p-3.5">
                  <div className="font-label text-label-md text-ink">什麼情況算「和局」？</div>
                  <p className="font-body text-body-md text-ink-2 mt-1 leading-relaxed">
                    {guide.winGuide.drawConditions}
                  </p>
                </div>

                <div className="rounded-xl bg-primary-soft/55 border border-line p-3.5">
                  <div className="font-label text-label-md text-primary">新手一句致勝心法</div>
                  <p className="font-body text-body-md text-ink mt-1 leading-relaxed">
                    {guide.winGuide.beginnerTip}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={openWinDemoOnLeft}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#FBF3E0] border border-[#D7B26A] text-[#6B4109] hover:bg-[#F5E6C3] transition-colors font-label text-label-md inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">play_circle</span>
                  <span>在左側棋盤播放「勝負瞬間示範」</span>
                </button>

                <button
                  type="button"
                  onClick={() => onStartPractice(gameType)}
                  className="w-full py-3 px-4 rounded-xl bg-primary text-on-primary hover:opacity-95 transition-opacity font-label text-label-lg inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                  <span>看懂了！馬上跟機器人實戰一盤</span>
                </button>
              </div>
            </>
          )}

          {/* Right-Panel Only Prev / Next Navigation */}
          <div className="mt-auto pt-3 border-t border-line flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={currentTourIdx <= 0}
              onClick={() => {
                if (currentTourIdx > 0) selectGuideTab(tourOrder[currentTourIdx - 1]);
              }}
              className="px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-ink disabled:opacity-40 font-label text-label-md inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[17px]">chevron_left</span>
              <span>上一個</span>
            </button>

            <span className="font-label text-caption text-ink-2 tabular-nums">
              {currentTourIdx + 1} / {tourOrder.length}
            </span>

            {currentTourIdx < tourOrder.length - 1 ? (
              <button
                type="button"
                onClick={() => selectGuideTab(tourOrder[currentTourIdx + 1])}
                className="px-3.5 py-2 rounded-xl bg-primary text-on-primary font-label text-label-md inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>
                  {tourOrder[currentTourIdx + 1] === 'win' ? '看怎樣算贏' : '下一個棋子'}
                </span>
                <span className="material-symbols-outlined text-[17px]">chevron_right</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => selectGuideTab('overview')}
                className="px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-md inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[17px]">replay</span>
                <span>回總覽</span>
              </button>
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}
