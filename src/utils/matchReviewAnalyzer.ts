import type { DemoPiece } from '../data/academyFullTypes';
import type { GameType, MatchRecord, ReviewMove } from '../types';
import {
  applyCheckersMove,
  countCheckersPieces,
  createInitialCheckersBoard,
  evaluateCheckersBotAdvantage,
  formatCheckersNotation,
  getAllLegalCheckersMoves,
  type CheckersBoard,
  type CheckersSide,
} from '../games/checkersEngine';
import {
  applyChessMove,
  createInitialChessState,
  evaluateChessBotAdvantage,
  formatChessAlgebraic,
  getAllLegalChessMoves,
  isChessKingInCheck,
  isSquareAttacked,
  type ChessPieceType,
  type ChessState,
} from '../games/chessEngine';
import {
  evaluateDarkChessBotAdvantage,
  type DcBoard,
  type DcSide,
  type DcType,
} from '../games/darkChessEngine';
import {
  computeGoScore,
  createInitialGoBoard,
  evaluateGoBotAdvantage,
  GO_SIZE,
  tryPlaceGoStone,
  type GoBoard,
  type GoSide,
} from '../games/goEngine';
import {
  createInitialGomokuBoard,
  evaluateGomokuBotAdvantage,
  findGomokuImmediateWinPoints,
  findGomokuWinLine,
  GOMOKU_SIZE,
  type GomokuBoard,
  type GomokuPos,
  type GomokuSide,
} from '../games/gomokuEngine';
import {
  applyOthelloMove,
  countOthelloDiscs,
  createInitialOthelloBoard,
  evaluateOthelloBotAdvantage,
  isOthelloCorner,
  type OthelloBoard,
  type OthelloSide,
} from '../games/othelloEngine';
import {
  applyShogiMove,
  createInitialShogiBoard,
  createInitialShogiHands,
  evaluateShogiBotAdvantage,
  findShogiKing,
  formatShogiNotation,
  getAllLegalShogiMoves,
  getShogiPieceLabel,
  isShogiKingInCheck,
  SHOGI_KANJI,
  type ShogiBoard,
  type ShogiHands,
  type ShogiPieceType,
  type ShogiSide,
} from '../games/shogiEngine';
import {
  applyXqMove,
  createInitialXiangqiBoard,
  evaluateXiangqiBotAdvantage,
  formatXqNotation,
  getAllLegalMoves as getAllXqLegalMoves,
  isKingInCheck as isXqKingInCheck,
  XQ_LABELS,
  type XqBoard,
  type XqSide,
  type XqType,
} from '../games/xiangqiEngine';

export type MoveQuality =
  | 'brilliant'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface BestMoveHint {
  notation: string;
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
}

export interface ReviewTrail {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  isCapture?: boolean;
}

export interface ReviewCheckRing {
  r: number;
  c: number;
  label: string;
}

export interface LocalizedMessage {
  key: string;
  params?: Record<string, string | number>;
}

export interface ReviewFrame {
  ply: number;
  move: ReviewMove | null;
  pieces: DemoPiece[];
  trail: ReviewTrail | null;
  /** Optional engine-recommended stronger move on this ply (for coach arrow & retry). */
  bestMove: BestMoveHint | null;
  checkRings: ReviewCheckRing[];
  winLine: GomokuPos[] | null;
  /** Player win probability (0..100). */
  playerWinPct: number;
  /** Signed centipawn-style advantage score from player perspective (e.g., +90, -140). */
  evalScoreCp: number;
  /** Change in playerWinPct from previous ply (positive favors player). */
  winPctDelta: number;
  /** 7-tier quality classification for this ply's move (from the mover's perspective). */
  quality: MoveQuality | null;
  /** Compact score / material summary for this board state. */
  scoreSummaryKey: LocalizedMessage;
  /** Tactical explanation of what happened on this ply. */
  commentary: LocalizedMessage;
  /** Optional captured high-value piece label (internal tag). */
  capturedHeavy?: string;
  /** Tactical tags observed on this move for post-game root-cause diagnosis. */
  tags: string[];
  reconstructed: boolean;
}

export interface KeyTurningMoment {
  ply: number;
  notation: string;
  actor: 'player' | 'opponent';
  quality: MoveQuality;
  winPctBefore: number;
  winPctAfter: number;
  swing: number;
  summary: LocalizedMessage;
}

export interface DiagnosisReason {
  severity: 'critical' | 'warning' | 'positive' | 'info';
  message: LocalizedMessage;
  jumpToPly?: number;
}

export interface MatchReviewAnalysis {
  frames: ReviewFrame[];
  reconstructedCount: number;
  totalMoves: number;
  playerAccuracyPct: number;
  opponentAccuracyPct: number;
  qualityCounts: Record<MoveQuality, number>;
  opponentQualityCounts: Record<MoveQuality, number>;
  /** Plies where the player committed a mistake or blunder (for coach walkthrough & badge count). */
  reviewableMistakePlies: number[];
  /** Overall headline explaining why the match ended this way. */
  headline: LocalizedMessage;
  /** Concrete, board-derived reasons explaining why the player lost / won / drew. */
  reasons: DiagnosisReason[];
  /** Actionable improvement tip tailored to the mistakes found in this match. */
  improvementTip: LocalizedMessage;
  /** Up to 4 most decisive turning points / blunders / brilliant moves (clickable). */
  keyMoments: KeyTurningMoment[];
  /** Biggest turning point ply (for quick-jump button). */
  primaryTurningPly: number | null;
}

const CHESS_SYMBOL_MAP: Record<ChessPieceType, { white: string; black: string }> = {
  k: { white: '♔', black: '♚' },
  q: { white: '♕', black: '♛' },
  r: { white: '♖', black: '♜' },
  b: { white: '♗', black: '♝' },
  n: { white: '♘', black: '♞' },
  p: { white: '♙', black: '♟' },
};

const CHESS_PIECE_VALUE: Record<ChessPieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100,
};

const XQ_PIECE_VALUE: Record<XqType, number> = {
  pawn: 2,
  advisor: 2,
  elephant: 2,
  horse: 4,
  cannon: 4.5,
  rook: 9,
  king: 100,
};

const SHOGI_PIECE_VALUE: Record<ShogiPieceType, number> = {
  P: 1,
  L: 3,
  N: 3,
  S: 5,
  G: 6,
  B: 8,
  R: 10,
  K: 100,
};

function advantageToWinPct(playerAdvantage: number, scale = 1.15): number {
  const clamped = Math.max(-6, Math.min(6, playerAdvantage));
  const raw = 100 / (1 + Math.exp(-clamped / scale));
  return Math.max(4, Math.min(96, Math.round(raw)));
}

function winPctToEvalCp(winPct: number): number {
  const p = Math.max(2, Math.min(98, winPct)) / 100;
  const logit = Math.log(p / (1 - p));
  return Math.round(logit * 145);
}

function classifyMoveDelta(
  moverGainPct: number,
  isOpeningBook: boolean,
  matchedBestMove: boolean,
  hadCaptureOrCheck: boolean
): MoveQuality {
  if (moverGainPct <= -17) return 'blunder';
  if (moverGainPct <= -9) return 'mistake';
  if (moverGainPct <= -4) return 'inaccuracy';
  if (moverGainPct >= 14) return 'brilliant';
  if (matchedBestMove || moverGainPct >= 6) return 'best';
  if (moverGainPct >= 2 || (isOpeningBook && moverGainPct >= -1) || hadCaptureOrCheck) {
    return 'excellent';
  }
  return 'good';
}

// =========================================================================
// BOARD-TO-DEMO-PIECE PROJECTIONS
// =========================================================================

function chessBoardToPieces(state: ChessState): DemoPiece[] {
  const out: DemoPiece[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      const side = p.color === 'w' ? 'white' : 'black';
      out.push({
        id: `rv-ch-${r}-${c}`,
        r,
        c,
        label: CHESS_SYMBOL_MAP[p.type][side],
        side,
        chessType: p.type,
      });
    }
  }
  return out;
}

function chessMaterialDiff(state: ChessState): number {
  let diff = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p || p.type === 'k') continue;
      diff += (p.color === 'w' ? 1 : -1) * CHESS_PIECE_VALUE[p.type];
    }
  }
  return diff;
}

function xqBoardToPieces(board: XqBoard): DemoPiece[] {
  const out: DemoPiece[] = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p) continue;
      out.push({
        id: `rv-xq-${r}-${c}`,
        r,
        c,
        label: XQ_LABELS[p.side][p.type],
        side: p.side,
      });
    }
  }
  return out;
}

function xqMaterialDiff(board: XqBoard): number {
  let diff = 0;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p || p.type === 'king') continue;
      diff += (p.side === 'red' ? 1 : -1) * XQ_PIECE_VALUE[p.type];
    }
  }
  return Math.round(diff * 10) / 10;
}

function shogiBoardToPieces(board: ShogiBoard): DemoPiece[] {
  const out: DemoPiece[] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p) continue;
      out.push({
        id: `rv-sg-${r}-${c}`,
        r,
        c,
        label: getShogiPieceLabel(p),
        side: p.side === 'sente' ? 'red' : 'black',
        promoted: p.promoted,
      });
    }
  }
  return out;
}

function checkersBoardToPieces(board: CheckersBoard): DemoPiece[] {
  const out: DemoPiece[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      out.push({ id: `rv-ck-${r}-${c}`, r, c, label: '', side: p.side, king: p.king });
    }
  }
  return out;
}

function othelloBoardToPieces(board: OthelloBoard): DemoPiece[] {
  const out: DemoPiece[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const s = board[r][c];
      if (!s) continue;
      out.push({ id: `rv-ot-${r}-${c}`, r, c, label: '', side: s });
    }
  }
  return out;
}

function goBoardToPieces(board: GoBoard): DemoPiece[] {
  const out: DemoPiece[] = [];
  for (let r = 0; r < GO_SIZE; r++) {
    for (let c = 0; c < GO_SIZE; c++) {
      const s = board[r][c];
      if (!s) continue;
      out.push({ id: `rv-go-${r}-${c}`, r, c, label: '', side: s });
    }
  }
  return out;
}

function gomokuBoardToPieces(board: GomokuBoard): DemoPiece[] {
  const out: DemoPiece[] = [];
  for (let r = 0; r < GOMOKU_SIZE; r++) {
    for (let c = 0; c < GOMOKU_SIZE; c++) {
      const s = board[r][c];
      if (!s) continue;
      out.push({ id: `rv-gm-${r}-${c}`, r, c, label: '', side: s });
    }
  }
  return out;
}

function dcBoardToPieces(board: DcBoard): DemoPiece[] {
  const out: DemoPiece[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (!p.revealed) {
        out.push({ id: p.id, r, c, label: '', side: 'black', hidden: true });
      } else {
        out.push({ id: p.id, r, c, label: p.label, side: p.side, hidden: false });
      }
    }
  }
  return out;
}

function getChessCheckRings(state: ChessState): ReviewCheckRing[] {
  const rings: ReviewCheckRing[] = [];
  for (const color of ['w', 'b'] as const) {
    if (isChessKingInCheck(state.board, color)) {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = state.board[r][c];
          if (p && p.color === color && p.type === 'k') {
            rings.push({ r, c, label: '!' });
          }
        }
      }
    }
  }
  return rings;
}

function getXqCheckRings(board: XqBoard): ReviewCheckRing[] {
  const rings: ReviewCheckRing[] = [];
  for (const side of ['red', 'black'] as const) {
    if (isXqKingInCheck(board, side)) {
      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 9; c++) {
          const p = board[r][c];
          if (p && p.side === side && p.type === 'king') {
            rings.push({ r, c, label: '!' });
          }
        }
      }
    }
  }
  return rings;
}

function getShogiCheckRings(board: ShogiBoard): ReviewCheckRing[] {
  const rings: ReviewCheckRing[] = [];
  for (const side of ['sente', 'gote'] as const) {
    if (isShogiKingInCheck(board, side)) {
      const kp = findShogiKing(board, side);
      if (kp) rings.push({ r: kp.r, c: kp.c, label: '!' });
    }
  }
  return rings;
}

const DC_LABEL_LOOKUP: Record<string, { side: DcSide; type: DcType; rank: number }> = {
  帥: { side: 'red', type: 'king', rank: 7 },
  仕: { side: 'red', type: 'advisor', rank: 6 },
  相: { side: 'red', type: 'elephant', rank: 5 },
  俥: { side: 'red', type: 'rook', rank: 4 },
  傌: { side: 'red', type: 'horse', rank: 3 },
  炮: { side: 'red', type: 'cannon', rank: 2 },
  兵: { side: 'red', type: 'pawn', rank: 1 },
  將: { side: 'black', type: 'king', rank: 7 },
  士: { side: 'black', type: 'advisor', rank: 6 },
  象: { side: 'black', type: 'elephant', rank: 5 },
  車: { side: 'black', type: 'rook', rank: 4 },
  馬: { side: 'black', type: 'horse', rank: 3 },
  包: { side: 'black', type: 'cannon', rank: 2 },
  卒: { side: 'black', type: 'pawn', rank: 1 },
};

function createHiddenDarkChessBoard(): DcBoard {
  const board: DcBoard = [];
  let idx = 0;
  for (let r = 0; r < 4; r++) {
    const row = [];
    for (let c = 0; c < 8; c++) {
      row.push({
        id: `rv-dc-${idx++}`,
        side: 'black' as DcSide,
        type: 'pawn' as DcType,
        rank: 1,
        label: '',
        revealed: false,
      });
    }
    board.push(row);
  }
  return board;
}

// =========================================================================
// MAIN REPLAY & TACTICAL ANALYSIS ENGINE
// =========================================================================

export function analyzeMatchRecord(record: MatchRecord): MatchReviewAnalysis {
  const { gameType, moves, result } = record;
  const frames: ReviewFrame[] = [];
  let reconstructedCount = 0;

  // Game-specific mutable state during replay
  let chessState: ChessState | null = gameType === 'chess' ? createInitialChessState() : null;
  let xqBoard: XqBoard | null = gameType === 'xiangqi' ? createInitialXiangqiBoard() : null;
  let shogiBoard: ShogiBoard | null = gameType === 'shogi' ? createInitialShogiBoard() : null;
  let shogiHands: ShogiHands | null = gameType === 'shogi' ? createInitialShogiHands() : null;
  let checkersBoard: CheckersBoard | null =
    gameType === 'checkers' ? createInitialCheckersBoard() : null;
  let othelloBoard: OthelloBoard | null =
    gameType === 'othello' ? createInitialOthelloBoard() : null;
  let goBoard: GoBoard | null = gameType === 'go' ? createInitialGoBoard() : null;
  let gomokuBoard: GomokuBoard | null = gameType === 'gomoku' ? createInitialGomokuBoard() : null;
  let dcBoard: DcBoard | null = gameType === 'dark-chess' ? createHiddenDarkChessBoard() : null;
  let dcPlayerSide: DcSide | null = null;

  const projectCurrent = (): {
    pieces: DemoPiece[];
    checkRings: ReviewCheckRing[];
    winLine: GomokuPos[] | null;
    playerWinPct: number;
    scoreSummaryKey: LocalizedMessage;
  } => {
    if (gameType === 'chess' && chessState) {
      const adv = -evaluateChessBotAdvantage(chessState);
      const mat = chessMaterialDiff(chessState);
      return {
        pieces: chessBoardToPieces(chessState),
        checkRings: getChessCheckRings(chessState),
        winLine: null,
        playerWinPct: advantageToWinPct(adv, 1.35),
        scoreSummaryKey:
          mat === 0
            ? { key: 'review.summaryMaterialEven' }
            : mat > 0
            ? { key: 'review.summaryMaterialAhead', params: { val: mat } }
            : { key: 'review.summaryMaterialBehind', params: { val: Math.abs(mat) } },
      };
    }
    if (gameType === 'xiangqi' && xqBoard) {
      const adv = -evaluateXiangqiBotAdvantage(xqBoard);
      const mat = xqMaterialDiff(xqBoard);
      return {
        pieces: xqBoardToPieces(xqBoard),
        checkRings: getXqCheckRings(xqBoard),
        winLine: null,
        playerWinPct: advantageToWinPct(adv, 1.35),
        scoreSummaryKey:
          mat === 0
            ? { key: 'review.summaryMaterialEven' }
            : mat > 0
            ? { key: 'review.summaryMaterialAhead', params: { val: mat } }
            : { key: 'review.summaryMaterialBehind', params: { val: Math.abs(mat) } },
      };
    }
    if (gameType === 'shogi' && shogiBoard && shogiHands) {
      const adv = -evaluateShogiBotAdvantage(shogiBoard, shogiHands);
      return {
        pieces: shogiBoardToPieces(shogiBoard),
        checkRings: getShogiCheckRings(shogiBoard),
        winLine: null,
        playerWinPct: advantageToWinPct(adv, 1.25),
        scoreSummaryKey: { key: 'review.summaryPly', params: { ply: frames.length } },
      };
    }
    if (gameType === 'checkers' && checkersBoard) {
      const adv = -evaluateCheckersBotAdvantage(checkersBoard);
      const cnt = countCheckersPieces(checkersBoard);
      return {
        pieces: checkersBoardToPieces(checkersBoard),
        checkRings: [],
        winLine: null,
        playerWinPct: advantageToWinPct(adv, 1.15),
        scoreSummaryKey: {
          key: 'review.summaryPieceCount',
          params: { mine: cnt.white, opp: cnt.black },
        },
      };
    }
    if (gameType === 'othello' && othelloBoard) {
      const adv = -evaluateOthelloBotAdvantage(othelloBoard);
      const cnt = countOthelloDiscs(othelloBoard);
      return {
        pieces: othelloBoardToPieces(othelloBoard),
        checkRings: [],
        winLine: null,
        playerWinPct: advantageToWinPct(adv, 1.05),
        scoreSummaryKey: {
          key: 'review.summaryPieceCount',
          params: { mine: cnt.black, opp: cnt.white },
        },
      };
    }
    if (gameType === 'go' && goBoard) {
      const adv = -evaluateGoBotAdvantage(goBoard);
      const sc = computeGoScore(goBoard);
      return {
        pieces: goBoardToPieces(goBoard),
        checkRings: [],
        winLine: null,
        playerWinPct: advantageToWinPct(adv, 1.0),
        scoreSummaryKey: {
          key: 'review.summaryGoScore',
          params: { mine: sc.blackTotal.toFixed(1), opp: sc.whiteTotal.toFixed(1) },
        },
      };
    }
    if (gameType === 'gomoku' && gomokuBoard) {
      const adv = -evaluateGomokuBotAdvantage(gomokuBoard);
      return {
        pieces: gomokuBoardToPieces(gomokuBoard),
        checkRings: [],
        winLine: null,
        playerWinPct: advantageToWinPct(adv, 1.15),
        scoreSummaryKey: { key: 'review.summaryPly', params: { ply: frames.length } },
      };
    }
    if (gameType === 'dark-chess' && dcBoard) {
      const evalRes = dcPlayerSide
        ? evaluateDarkChessBotAdvantage(dcBoard, dcPlayerSide)
        : { advantage: 0, hiddenCount: 32 };
      return {
        pieces: dcBoardToPieces(dcBoard),
        checkRings: [],
        winLine: null,
        playerWinPct: advantageToWinPct(evalRes.advantage, 1.1),
        scoreSummaryKey: {
          key: 'review.summaryDarkChess',
          params: { hidden: evalRes.hiddenCount },
        },
      };
    }
    return {
      pieces: [],
      checkRings: [],
      winLine: null,
      playerWinPct: 50,
      scoreSummaryKey: { key: 'review.summaryPly', params: { ply: 0 } },
    };
  };

  // Frame 0: Initial board
  const initialProj = projectCurrent();
  frames.push({
    ply: 0,
    move: null,
    pieces: initialProj.pieces,
    trail: null,
    bestMove: null,
    checkRings: initialProj.checkRings,
    winLine: null,
    playerWinPct: 50,
    evalScoreCp: 0,
    winPctDelta: 0,
    quality: null,
    scoreSummaryKey: initialProj.scoreSummaryKey,
    commentary: { key: 'review.coachIntro' },
    tags: [],
    reconstructed: true,
  });

  // Replay moves 1..N
  for (let i = 0; i < moves.length; i++) {
    const mv = moves[i];
    const prevFrame = frames[frames.length - 1];
    let trail: ReviewTrail | null = null;
    let bestMove: BestMoveHint | null = null;
    let matchedBestMove = false;
    let reconstructed = false;
    let winLine: GomokuPos[] | null = null;
    let capturedHeavy: string | undefined;
    const tags: string[] = [];

    if (gameType === 'chess' && chessState) {
      const clean = mv.notation.replace(/[+#!?]+$/g, '').trim();
      const legal = getAllLegalChessMoves(chessState);
      // Fast 1-ply best candidate lookup for coach arrow & "正著" detection
      if (legal.length > 0) {
        const isWhiteTurn = chessState.turn === 'w';
        let bestScore = -Infinity;
        let topCand = legal[0];
        const sample = legal.length > 36 ? legal.slice(0, 36) : legal;
        for (const cand of sample) {
          const nextSt = applyChessMove(chessState, cand);
          const botAdv = evaluateChessBotAdvantage(nextSt);
          const moverAdv = isWhiteTurn ? -botAdv : botAdv;
          const capBonus = cand.captured ? CHESS_PIECE_VALUE[cand.captured.type] * 0.15 : 0;
          const moverP = chessState.board[cand.from.r][cand.from.c];
          const hangPenalty =
            moverP &&
            CHESS_PIECE_VALUE[moverP.type] >= 5 &&
            isSquareAttacked(nextSt.board, cand.to.r, cand.to.c, isWhiteTurn ? 'b' : 'w')
              ? -3.5
              : 0;
          const sc = moverAdv + capBonus + hangPenalty;
          if (sc > bestScore) {
            bestScore = sc;
            topCand = cand;
          }
        }
        const topPiece = chessState.board[topCand.from.r][topCand.from.c];
        if (topPiece) {
          bestMove = {
            notation: formatChessAlgebraic(topPiece, topCand),
            fromR: topCand.from.r,
            fromC: topCand.from.c,
            toR: topCand.to.r,
            toC: topCand.to.c,
          };
        }
      }
      let chosen = legal.find((cand) => {
        const piece = chessState!.board[cand.from.r][cand.from.c];
        if (!piece) return false;
        return formatChessAlgebraic(piece, cand) === clean;
      });
      // Fallback: match destination square + piece type if disambiguated
      if (!chosen) {
        const matchDest = clean.match(/^([KQRBN])?[a-h]?[1-8]?x?([a-h])([1-8])(?:=([QRBN]))?$/);
        if (matchDest) {
          const wantType = (matchDest[1]?.toLowerCase() || 'p') as ChessPieceType;
          const destC = matchDest[2].charCodeAt(0) - 97;
          const destR = 8 - Number(matchDest[3]);
          const promo = matchDest[4]?.toLowerCase() as ChessPieceType | undefined;
          chosen = legal.find((cand) => {
            const piece = chessState!.board[cand.from.r][cand.from.c];
            return (
              piece &&
              piece.type === wantType &&
              cand.to.r === destR &&
              cand.to.c === destC &&
              (!promo || cand.promotion === promo)
            );
          });
        }
      }
      if (chosen) {
        const moverPiece = chessState.board[chosen.from.r][chosen.from.c];
        const prevCastled = chosen.isCastle;
        if (moverPiece?.type === 'k' && !prevCastled && i < 18 && mv.actor === 'player') {
          tags.push('early_king_move');
        }
        if (prevCastled) tags.push('castled');
        if (chosen.captured) {
          tags.push('capture');
          if (CHESS_PIECE_VALUE[chosen.captured.type] >= 5) {
            capturedHeavy = chosen.captured.type;
            tags.push(mv.actor === 'opponent' ? 'player_lost_major' : 'player_won_major');
          }
        }
        if (chosen.promotion) tags.push('promotion');

        chessState = applyChessMove(chessState, chosen);
        reconstructed = true;
        trail = {
          fromR: chosen.from.r,
          fromC: chosen.from.c,
          toR: chosen.to.r,
          toC: chosen.to.c,
          isCapture: Boolean(chosen.captured),
        };

        // Detect if player just placed a high-value piece onto an attacked square
        if (
          mv.actor === 'player' &&
          moverPiece &&
          CHESS_PIECE_VALUE[moverPiece.type] >= 5 &&
          isSquareAttacked(chessState.board, chosen.to.r, chosen.to.c, 'b')
        ) {
          tags.push('hung_major_piece');
        }
        if (isChessKingInCheck(chessState.board, chessState.turn)) {
          tags.push('check');
        }
      }
    } else if (gameType === 'xiangqi' && xqBoard) {
      const side: XqSide = mv.actor === 'player' ? 'red' : 'black';
      const legal = getAllXqLegalMoves(xqBoard, side);
      if (legal.length > 0) {
        let bestScore = -Infinity;
        let topCand = legal[0];
        const sample = legal.length > 36 ? legal.slice(0, 36) : legal;
        for (const cand of sample) {
          const nextB = applyXqMove(xqBoard, cand);
          const botAdv = evaluateXiangqiBotAdvantage(nextB);
          const moverAdv = side === 'red' ? -botAdv : botAdv;
          if (moverAdv > bestScore) {
            bestScore = moverAdv;
            topCand = cand;
          }
        }
        bestMove = {
          notation: formatXqNotation(xqBoard, topCand),
          fromR: topCand.from.r,
          fromC: topCand.from.c,
          toR: topCand.to.r,
          toC: topCand.to.c,
        };
      }
      const chosen = legal.find((cand) => formatXqNotation(xqBoard!, cand) === mv.notation.trim());
      if (chosen) {
        if (chosen.captured) {
          tags.push('capture');
          if (XQ_PIECE_VALUE[chosen.captured.type] >= 4) {
            capturedHeavy = XQ_LABELS[chosen.captured.side][chosen.captured.type];
            tags.push(mv.actor === 'opponent' ? 'player_lost_major' : 'player_won_major');
          }
        }
        xqBoard = applyXqMove(xqBoard, chosen);
        reconstructed = true;
        trail = {
          fromR: chosen.from.r,
          fromC: chosen.from.c,
          toR: chosen.to.r,
          toC: chosen.to.c,
          isCapture: Boolean(chosen.captured),
        };
        if (isXqKingInCheck(xqBoard, side === 'red' ? 'black' : 'red')) {
          tags.push('check');
        }
      }
    } else if (gameType === 'shogi' && shogiBoard && shogiHands) {
      const side: ShogiSide = mv.actor === 'player' ? 'sente' : 'gote';
      const legal = getAllLegalShogiMoves(shogiBoard, shogiHands, side);
      const chosen = legal.find((cand) => {
        if (cand.dropType) {
          return formatShogiNotation(side, cand.dropType, false, cand.to, false, true) === mv.notation.trim();
        }
        const piece = cand.from ? shogiBoard![cand.from.r][cand.from.c] : null;
        if (!piece) return false;
        return (
          formatShogiNotation(
            side,
            piece.type,
            piece.promoted,
            cand.to,
            Boolean(cand.promote),
            false
          ) === mv.notation.trim()
        );
      });
      if (chosen) {
        const cap = shogiBoard[chosen.to.r][chosen.to.c];
        if (cap) {
          tags.push('capture');
          if (SHOGI_PIECE_VALUE[cap.type] >= 6) {
            capturedHeavy = SHOGI_KANJI[cap.type].normal;
            tags.push(mv.actor === 'opponent' ? 'player_lost_major' : 'player_won_major');
          }
        }
        if (chosen.promote) tags.push('promotion');
        const next = applyShogiMove(shogiBoard, shogiHands, side, chosen);
        shogiBoard = next.board;
        shogiHands = next.hands;
        reconstructed = true;
        trail = chosen.from
          ? {
              fromR: chosen.from.r,
              fromC: chosen.from.c,
              toR: chosen.to.r,
              toC: chosen.to.c,
              isCapture: Boolean(cap),
            }
          : {
              fromR: chosen.to.r,
              fromC: chosen.to.c,
              toR: chosen.to.r,
              toC: chosen.to.c,
              isCapture: false,
            };
        if (isShogiKingInCheck(shogiBoard, side === 'sente' ? 'gote' : 'sente')) {
          tags.push('check');
        }
      }
    } else if (gameType === 'checkers' && checkersBoard) {
      const side: CheckersSide = mv.actor === 'player' ? 'white' : 'black';
      const legal = getAllLegalCheckersMoves(checkersBoard, side);
      const chosen = legal.find((cand) => formatCheckersNotation(cand) === mv.notation.trim());
      if (chosen) {
        if (chosen.captured) {
          tags.push('capture');
          tags.push(mv.actor === 'opponent' ? 'player_lost_major' : 'player_won_major');
        }
        const appliedCheckers = applyCheckersMove(checkersBoard, chosen);
        if (appliedCheckers.crowned) tags.push('promotion');
        checkersBoard = appliedCheckers.board;
        reconstructed = true;
        trail = {
          fromR: chosen.from.r,
          fromC: chosen.from.c,
          toR: chosen.to.r,
          toC: chosen.to.c,
          isCapture: Boolean(chosen.captured),
        };
      }
    } else if (gameType === 'othello' && othelloBoard) {
      const side: OthelloSide = mv.actor === 'player' ? 'black' : 'white';
      const mCoord = mv.notation.match(/([A-H])([1-8])/i);
      if (mCoord) {
        const c = mCoord[1].toUpperCase().charCodeAt(0) - 65;
        const r = Number(mCoord[2]) - 1;
        const applied = applyOthelloMove(othelloBoard, r, c, side);
        if (applied) {
          if (isOthelloCorner(r, c)) {
            tags.push(mv.actor === 'player' ? 'corner_gain' : 'corner_lost');
          } else if (
            mv.actor === 'player' &&
            ((r === 1 && c === 1 && !othelloBoard[0][0]) ||
              (r === 1 && c === 6 && !othelloBoard[0][7]) ||
              (r === 6 && c === 1 && !othelloBoard[7][0]) ||
              (r === 6 && c === 6 && !othelloBoard[7][7]))
          ) {
            tags.push('othello_x_square');
          }
          othelloBoard = applied.board;
          reconstructed = true;
          trail = { fromR: r, fromC: c, toR: r, toC: c, isCapture: applied.flips.length >= 3 };
        }
      }
    } else if (gameType === 'go' && goBoard) {
      const side: GoSide = mv.actor === 'player' ? 'black' : 'white';
      if (/虛手|pass/i.test(mv.notation)) {
        reconstructed = true;
        tags.push('pass');
      } else {
        const mCoord = mv.notation.match(/([A-HJ-N])(\d{1,2})/i);
        if (mCoord) {
          const letters = 'ABCDEFGHJKLMN';
          const c = letters.indexOf(mCoord[1].toUpperCase());
          const r = GO_SIZE - Number(mCoord[2]);
          if (r >= 0 && r < GO_SIZE && c >= 0 && c < GO_SIZE) {
            const placed = tryPlaceGoStone(goBoard, r, c, side, null);
            if (placed.valid) {
              if (placed.capturedCount > 0) tags.push('capture');
              goBoard = placed.board;
              reconstructed = true;
              trail = { fromR: r, fromC: c, toR: r, toC: c, isCapture: placed.capturedCount > 0 };
            }
          }
        }
      }
    } else if (gameType === 'gomoku' && gomokuBoard) {
      const side: GomokuSide = mv.actor === 'player' ? 'black' : 'white';
      const oppSide: GomokuSide = side === 'black' ? 'white' : 'black';
      const mCoord = mv.notation.match(/([A-O])(\d{1,2})/i);
      if (mCoord) {
        const c = mCoord[1].toUpperCase().charCodeAt(0) - 65;
        const r = GOMOKU_SIZE - Number(mCoord[2]);
        if (r >= 0 && r < GOMOKU_SIZE && c >= 0 && c < GOMOKU_SIZE && !gomokuBoard[r][c]) {
          // Check before placing if player missed an urgent block or immediate win!
          if (mv.actor === 'player') {
            const myWins = findGomokuImmediateWinPoints(gomokuBoard, side);
            const oppWins = findGomokuImmediateWinPoints(gomokuBoard, oppSide);
            if (myWins.length > 0) {
              const bestPt = myWins[0];
              bestMove = {
                notation: `${String.fromCharCode(65 + bestPt.c)}${GOMOKU_SIZE - bestPt.r}`,
                fromR: bestPt.r,
                fromC: bestPt.c,
                toR: bestPt.r,
                toC: bestPt.c,
              };
            } else if (oppWins.length > 0) {
              const bestPt = oppWins[0];
              bestMove = {
                notation: `${String.fromCharCode(65 + bestPt.c)}${GOMOKU_SIZE - bestPt.r}`,
                fromR: bestPt.r,
                fromC: bestPt.c,
                toR: bestPt.r,
                toC: bestPt.c,
              };
            }
            if (myWins.length > 0 && !myWins.some((p) => p.r === r && p.c === c)) {
              tags.push('missed_win');
            } else if (oppWins.length > 0 && !oppWins.some((p) => p.r === r && p.c === c)) {
              tags.push('missed_block');
            }
          }
          gomokuBoard = gomokuBoard.map((row) => [...row]);
          gomokuBoard[r][c] = side;
          winLine = findGomokuWinLine(gomokuBoard, r, c, side);
          reconstructed = true;
          trail = { fromR: r, fromC: c, toR: r, toC: c, isCapture: false };
        }
      }
    } else if (gameType === 'dark-chess' && dcBoard) {
      const flipMatch = mv.notation.match(/翻開\s*([紅黑])(\S)\s*\((\d+),(\d+)\)/);
      const moveMatch = mv.notation.match(/^(\S)(吃(\S)|移至)\s*\((\d+),(\d+)\)/);
      if (flipMatch) {
        const side: DcSide = flipMatch[1] === '紅' ? 'red' : 'black';
        const label = flipMatch[2];
        const r = Number(flipMatch[3]) - 1;
        const c = Number(flipMatch[4]) - 1;
        const meta = DC_LABEL_LOOKUP[label];
        if (!dcPlayerSide) {
          dcPlayerSide = mv.actor === 'player' ? side : side === 'red' ? 'black' : 'red';
        }
        if (r >= 0 && r < 4 && c >= 0 && c < 8 && meta) {
          dcBoard = dcBoard.map((row) => row.map((p) => (p ? { ...p } : null)));
          dcBoard[r][c] = {
            id: dcBoard[r][c]?.id || `rv-dc-${r}-${c}`,
            side,
            type: meta.type,
            rank: meta.rank,
            label,
            revealed: true,
          };
          reconstructed = true;
          trail = { fromR: r, fromC: c, toR: r, toC: c, isCapture: false };
        }
      } else if (moveMatch) {
        const moverLabel = moveMatch[1];
        const capLabel = moveMatch[3];
        const toR = Number(moveMatch[4]) - 1;
        const toC = Number(moveMatch[5]) - 1;
        const moverMeta = DC_LABEL_LOOKUP[moverLabel];
        if (moverMeta && toR >= 0 && toR < 4 && toC >= 0 && toC < 8) {
          // Find matching revealed source piece (prefer adjacent, or same row/col for cannon)
          let fromPos: { r: number; c: number } | null = null;
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 8; c++) {
              const p = dcBoard[r][c];
              if (!p || !p.revealed || p.label !== moverLabel) continue;
              const dist = Math.abs(r - toR) + Math.abs(c - toC);
              if (dist === 1) {
                fromPos = { r, c };
                break;
              }
              if (moverMeta.type === 'cannon' && (r === toR || c === toC) && dist > 1) {
                fromPos = { r, c };
              }
            }
            if (fromPos && Math.abs(fromPos.r - toR) + Math.abs(fromPos.c - toC) === 1) break;
          }
          dcBoard = dcBoard.map((row) => row.map((p) => (p ? { ...p } : null)));
          if (fromPos) {
            const moverPiece = dcBoard[fromPos.r][fromPos.c]!;
            dcBoard[fromPos.r][fromPos.c] = null;
            dcBoard[toR][toC] = moverPiece;
            trail = {
              fromR: fromPos.r,
              fromC: fromPos.c,
              toR,
              toC,
              isCapture: Boolean(capLabel),
            };
            reconstructed = true;
          }
          if (capLabel) {
            tags.push('capture');
            const capMeta = DC_LABEL_LOOKUP[capLabel];
            if (capMeta && capMeta.rank >= 5) {
              capturedHeavy = capLabel;
              tags.push(mv.actor === 'opponent' ? 'player_lost_major' : 'player_won_major');
            }
          }
        }
      }
    }

    if (reconstructed) reconstructedCount++;

    const proj = projectCurrent();
    const isFinalPly = i === moves.length - 1;
    let playerWinPct = proj.playerWinPct;
    if (isFinalPly) {
      if (result === 'win') playerWinPct = 100;
      else if (result === 'loss') playerWinPct = 0;
      else playerWinPct = 50;
    }

    const winPctDelta = playerWinPct - prevFrame.playerWinPct;
    const moverGain = mv.actor === 'player' ? winPctDelta : -winPctDelta;
    if (bestMove && trail && bestMove.toR === trail.toR && bestMove.toC === trail.toC && bestMove.fromR === trail.fromR && bestMove.fromC === trail.fromC) {
      matchedBestMove = true;
    }
    const hadCaptureOrCheck = tags.includes('capture') || tags.includes('check') || tags.includes('castled') || tags.includes('corner_gain');
    let quality = classifyMoveDelta(moverGain, i < 6, matchedBestMove, hadCaptureOrCheck);
    if (tags.includes('missed_block') || tags.includes('missed_win') || tags.includes('hung_major_piece')) {
      quality = 'blunder';
    } else if (tags.includes('othello_x_square') && (quality === 'good' || quality === 'excellent' || quality === 'best')) {
      quality = 'mistake';
    } else if (tags.includes('early_king_move') && (quality === 'good' || quality === 'excellent' || quality === 'best')) {
      quality = 'inaccuracy';
    }

    // Only expose bestMove hint when it differs from played move and move wasn't already best/brilliant
    const exposedBestMove =
      bestMove &&
      !matchedBestMove &&
      (quality === 'blunder' || quality === 'mistake' || quality === 'inaccuracy')
        ? bestMove
        : null;

    // Build per-ply commentary
    let commentary: LocalizedMessage;
    if (mv.note) {
      commentary = { key: 'review.rawNote', params: { note: mv.note } };
    } else if (tags.includes('missed_block')) {
      commentary = { key: 'review.noteMissedBlock', params: { notation: mv.notation } };
    } else if (tags.includes('missed_win')) {
      commentary = { key: 'review.noteMissedWin', params: { notation: mv.notation } };
    } else if (tags.includes('hung_major_piece')) {
      commentary = { key: 'review.noteHungPiece', params: { notation: mv.notation } };
    } else if (tags.includes('player_lost_major') && capturedHeavy) {
      commentary = {
        key: 'review.noteLostMajor',
        params: { notation: mv.notation, drop: Math.abs(winPctDelta) },
      };
    } else if (tags.includes('player_won_major')) {
      commentary = {
        key: 'review.noteWonMajor',
        params: { notation: mv.notation, gain: Math.max(0, winPctDelta) },
      };
    } else if (tags.includes('othello_x_square')) {
      commentary = { key: 'review.noteOthelloXSquare', params: { notation: mv.notation } };
    } else if (tags.includes('corner_gain')) {
      commentary = { key: 'review.noteCornerGain', params: { notation: mv.notation } };
    } else if (tags.includes('corner_lost')) {
      commentary = { key: 'review.noteCornerLost', params: { notation: mv.notation } };
    } else if (tags.includes('early_king_move')) {
      commentary = { key: 'review.noteEarlyKing', params: { notation: mv.notation } };
    } else if (tags.includes('castled')) {
      commentary = { key: 'review.noteCastled', params: { notation: mv.notation } };
    } else if (tags.includes('check')) {
      commentary = { key: 'review.noteCheck', params: { notation: mv.notation } };
    } else if (quality === 'blunder') {
      commentary = {
        key: mv.actor === 'player' ? 'review.notePlayerBlunder' : 'review.noteOppBlunder',
        params: { notation: mv.notation, swing: Math.abs(winPctDelta) },
      };
    } else if (quality === 'mistake') {
      commentary = {
        key: mv.actor === 'player' ? 'review.notePlayerMistake' : 'review.noteOppMistake',
        params: { notation: mv.notation, swing: Math.abs(winPctDelta) },
      };
    } else if (quality === 'brilliant' || quality === 'best') {
      commentary = {
        key: mv.actor === 'player' ? 'review.notePlayerGood' : 'review.noteOppGood',
        params: { notation: mv.notation, swing: Math.max(1, Math.abs(winPctDelta)) },
      };
    } else if (tags.includes('capture')) {
      commentary = { key: 'review.noteCapture', params: { notation: mv.notation } };
    } else {
      commentary = { key: 'review.noteSteady', params: { notation: mv.notation } };
    }

    frames.push({
      ply: mv.ply,
      move: mv,
      pieces: proj.pieces,
      trail,
      bestMove: exposedBestMove,
      checkRings: proj.checkRings,
      winLine,
      playerWinPct,
      evalScoreCp: winPctToEvalCp(playerWinPct),
      winPctDelta,
      quality,
      scoreSummaryKey: proj.scoreSummaryKey,
      commentary,
      capturedHeavy,
      tags,
      reconstructed,
    });
  }

  // =========================================================================
  // AGGREGATE POST-GAME DIAGNOSIS (WHY DID THE PLAYER LOSE / WIN / DRAW?)
  // =========================================================================

  const makeEmptyCounts = (): Record<MoveQuality, number> => ({
    brilliant: 0,
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  });

  const qualityCounts = makeEmptyCounts();
  const opponentQualityCounts = makeEmptyCounts();
  const reviewableMistakePlies: number[] = [];

  let playerMoveCount = 0;
  let totalWinPctLoss = 0;
  let oppMoveCount = 0;
  let oppTotalWinPctLoss = 0;
  const playerBadMoments: KeyTurningMoment[] = [];
  const allDramaticMoments: KeyTurningMoment[] = [];

  let biggestDropFrame: ReviewFrame | null = null;
  let biggestDropAmount = 0;
  let biggestGainFrame: ReviewFrame | null = null;
  let biggestGainAmount = 0;
  let hadEarlyKingMove: number | null = null;
  let hadHungPiece: number | null = null;
  let hadMissedBlock: number | null = null;
  let hadOthelloXSquare: number | null = null;
  let lostMajorPly: number | null = null;
  let maxPlayerLeadPct = 50;
  let maxLeadPly = 0;

  for (let idx = 1; idx < frames.length; idx++) {
    const fr = frames[idx];
    const prev = frames[idx - 1];
    if (!fr.move || !fr.quality) continue;

    if (fr.playerWinPct > maxPlayerLeadPct) {
      maxPlayerLeadPct = fr.playerWinPct;
      maxLeadPly = fr.ply;
    }

    if (fr.tags.includes('early_king_move') && hadEarlyKingMove === null) {
      hadEarlyKingMove = fr.ply;
    }
    if (fr.tags.includes('hung_major_piece') && hadHungPiece === null) {
      hadHungPiece = fr.ply;
    }
    if (fr.tags.includes('missed_block') && hadMissedBlock === null) {
      hadMissedBlock = fr.ply;
    }
    if (fr.tags.includes('othello_x_square') && hadOthelloXSquare === null) {
      hadOthelloXSquare = fr.ply;
    }
    if (fr.tags.includes('player_lost_major') && lostMajorPly === null) {
      lostMajorPly = fr.ply;
    }

    if (fr.move.actor === 'player') {
      playerMoveCount++;
      qualityCounts[fr.quality]++;
      let loss = Math.max(0, -fr.winPctDelta);
      if (fr.quality === 'blunder') loss = Math.max(loss, 26);
      else if (fr.quality === 'mistake') loss = Math.max(loss, 12);
      else if (fr.quality === 'inaccuracy') loss = Math.max(loss, 6);
      if (fr.tags.includes('early_king_move')) loss += 8;
      totalWinPctLoss += loss;

      if (fr.quality === 'blunder' || fr.quality === 'mistake') {
        reviewableMistakePlies.push(fr.ply);
        playerBadMoments.push({
          ply: fr.ply,
          notation: fr.move.notation,
          actor: 'player',
          quality: fr.quality,
          winPctBefore: prev.playerWinPct,
          winPctAfter: fr.playerWinPct,
          swing: fr.winPctDelta,
          summary: fr.commentary,
        });
      }
    } else {
      oppMoveCount++;
      opponentQualityCounts[fr.quality]++;
      let oppLoss = Math.max(0, fr.winPctDelta);
      if (fr.quality === 'blunder') oppLoss = Math.max(oppLoss, 26);
      else if (fr.quality === 'mistake') oppLoss = Math.max(oppLoss, 12);
      else if (fr.quality === 'inaccuracy') oppLoss = Math.max(oppLoss, 6);
      oppTotalWinPctLoss += oppLoss;
    }

    // Track biggest negative & positive swings across the entire match (ignore final forced 0/100 pin if > 1 ply earlier had real swing)
    const isTerminalPin = idx === frames.length - 1 && frames.length > 3;
    const effectiveDrop = -fr.winPctDelta;
    if (effectiveDrop > biggestDropAmount && (!isTerminalPin || biggestDropAmount === 0)) {
      biggestDropAmount = effectiveDrop;
      biggestDropFrame = fr;
    }
    if (fr.winPctDelta > biggestGainAmount && (!isTerminalPin || biggestGainAmount === 0)) {
      biggestGainAmount = fr.winPctDelta;
      biggestGainFrame = fr;
    }

    if (Math.abs(fr.winPctDelta) >= 12 || fr.quality === 'blunder' || fr.quality === 'brilliant') {
      allDramaticMoments.push({
        ply: fr.ply,
        notation: fr.move.notation,
        actor: fr.move.actor,
        quality: fr.quality,
        winPctBefore: prev.playerWinPct,
        winPctAfter: fr.playerWinPct,
        swing: fr.winPctDelta,
        summary: fr.commentary,
      });
    }
  }

  // Smooth accuracy estimate (100% minus penalty for average win-pct drop per move)
  const avgLoss = playerMoveCount > 0 ? totalWinPctLoss / playerMoveCount : 0;
  const rawAcc = Math.round(100 * Math.exp(-avgLoss / 22));
  const playerAccuracyPct =
    playerMoveCount === 0 ? 0 : Math.max(22, Math.min(99, rawAcc));

  const oppAvgLoss = oppMoveCount > 0 ? oppTotalWinPctLoss / oppMoveCount : 0;
  const oppRawAcc = Math.round(100 * Math.exp(-oppAvgLoss / 22));
  const opponentAccuracyPct =
    oppMoveCount === 0 ? playerAccuracyPct : Math.max(22, Math.min(99, oppRawAcc));

  // Build key turning moments list (prioritize player blunders on loss, big surges on win)
  const sortedMoments = [...(result === 'loss' && playerBadMoments.length > 0 ? playerBadMoments : allDramaticMoments)]
    .sort((a, b) => Math.abs(b.swing) - Math.abs(a.swing))
    .slice(0, 4)
    .sort((a, b) => a.ply - b.ply);

  // If loss had opponent's devastating capture right after a player mistake, include it too
  if (result === 'loss' && biggestDropFrame && !sortedMoments.some((m) => m.ply === biggestDropFrame!.ply)) {
    const prev = frames[Math.max(0, biggestDropFrame.ply - 1)];
    if (biggestDropFrame.move) {
      sortedMoments.push({
        ply: biggestDropFrame.ply,
        notation: biggestDropFrame.move.notation,
        actor: biggestDropFrame.move.actor,
        quality: biggestDropFrame.quality ?? 'blunder',
        winPctBefore: prev?.playerWinPct ?? 50,
        winPctAfter: biggestDropFrame.playerWinPct,
        swing: biggestDropFrame.winPctDelta,
        summary: biggestDropFrame.commentary,
      });
      sortedMoments.sort((a, b) => a.ply - b.ply);
    }
  }

  const primaryTurningPly =
    result === 'loss'
      ? hadHungPiece ?? hadMissedBlock ?? biggestDropFrame?.ply ?? sortedMoments[0]?.ply ?? null
      : biggestGainFrame?.ply ?? sortedMoments[0]?.ply ?? null;

  // Build Diagnosis Headline & Concrete Root Causes
  const reasons: DiagnosisReason[] = [];
  let headline: LocalizedMessage;
  let improvementTip: LocalizedMessage;

  if (moves.length === 0) {
    headline = { key: 'review.diagEmptyHeadline' };
    improvementTip = { key: 'review.tipGeneral' };
  } else if (result === 'loss') {
    if (hadMissedBlock !== null) {
      headline = { key: 'review.diagLossMissedBlockHeadline', params: { ply: hadMissedBlock } };
    } else if (hadHungPiece !== null || lostMajorPly !== null) {
      headline = {
        key: 'review.diagLossMaterialHeadline',
        params: { ply: hadHungPiece ?? lostMajorPly ?? 1 },
      };
    } else if (maxPlayerLeadPct >= 66) {
      headline = {
        key: 'review.diagLossThrownLeadHeadline',
        params: { peak: maxPlayerLeadPct, ply: biggestDropFrame?.ply ?? maxLeadPly },
      };
    } else if (qualityCounts.blunder > 0) {
      headline = {
        key: 'review.diagLossBlunderHeadline',
        params: { count: qualityCounts.blunder },
      };
    } else {
      headline = { key: 'review.diagLossGradualHeadline' };
    }

    if (hadHungPiece !== null) {
      const f = frames[hadHungPiece];
      reasons.push({
        severity: 'critical',
        jumpToPly: hadHungPiece,
        message: {
          key: 'review.reasonHungMajor',
          params: { ply: hadHungPiece, notation: f?.move?.notation ?? '' },
        },
      });
    }

    if (lostMajorPly !== null && lostMajorPly !== hadHungPiece) {
      const f = frames[lostMajorPly];
      const prev = frames[Math.max(0, lostMajorPly - 1)];
      reasons.push({
        severity: 'critical',
        jumpToPly: lostMajorPly,
        message: {
          key: 'review.reasonLostMajor',
          params: {
            ply: lostMajorPly,
            notation: f?.move?.notation ?? '',
            before: prev?.playerWinPct ?? 50,
            after: f?.playerWinPct ?? 20,
          },
        },
      });
    }

    if (hadMissedBlock !== null) {
      const f = frames[hadMissedBlock];
      reasons.push({
        severity: 'critical',
        jumpToPly: hadMissedBlock,
        message: {
          key: 'review.reasonMissedBlock',
          params: { ply: hadMissedBlock, notation: f?.move?.notation ?? '' },
        },
      });
    }

    if (hadEarlyKingMove !== null) {
      const f = frames[hadEarlyKingMove];
      reasons.push({
        severity: 'warning',
        jumpToPly: hadEarlyKingMove,
        message: {
          key: 'review.reasonEarlyKing',
          params: { ply: hadEarlyKingMove, notation: f?.move?.notation ?? '' },
        },
      });
    }

    if (hadOthelloXSquare !== null) {
      const f = frames[hadOthelloXSquare];
      reasons.push({
        severity: 'warning',
        jumpToPly: hadOthelloXSquare,
        message: {
          key: 'review.reasonOthelloXSquare',
          params: { ply: hadOthelloXSquare, notation: f?.move?.notation ?? '' },
        },
      });
    }

    if (
      biggestDropFrame &&
      biggestDropAmount >= 12 &&
      !reasons.some((r) => r.jumpToPly === biggestDropFrame!.ply)
    ) {
      const prev = frames[Math.max(0, biggestDropFrame.ply - 1)];
      reasons.push({
        severity: 'critical',
        jumpToPly: biggestDropFrame.ply,
        message: {
          key: 'review.reasonTurningDrop',
          params: {
            ply: biggestDropFrame.ply,
            notation: biggestDropFrame.move?.notation ?? '',
            before: prev?.playerWinPct ?? 50,
            after: biggestDropFrame.playerWinPct,
          },
        },
      });
    }

    if (maxPlayerLeadPct >= 66 && maxLeadPly > 0) {
      reasons.push({
        severity: 'info',
        jumpToPly: maxLeadPly,
        message: {
          key: 'review.reasonHadLead',
          params: { ply: maxLeadPly, peak: maxPlayerLeadPct },
        },
      });
    }

    if (reasons.length === 0) {
      reasons.push({
        severity: 'warning',
        jumpToPly: primaryTurningPly ?? Math.max(1, Math.floor(moves.length / 2)),
        message: {
          key: 'review.reasonGradualPressure',
          params: { accuracy: playerAccuracyPct },
        },
      });
    }

    // Specific improvement tip
    if (hadHungPiece !== null || lostMajorPly !== null) {
      improvementTip = { key: 'review.tipCheckCaptures' };
    } else if (hadEarlyKingMove !== null) {
      improvementTip = { key: 'review.tipKingSafety' };
    } else if (hadMissedBlock !== null) {
      improvementTip = { key: 'review.tipScanThreats' };
    } else if (hadOthelloXSquare !== null) {
      improvementTip = { key: 'review.tipOthelloCorners' };
    } else {
      improvementTip = { key: 'review.tipGeneral' };
    }
  } else if (result === 'win') {
    headline = {
      key: 'review.diagWinHeadline',
      params: { accuracy: playerAccuracyPct },
    };
    if (biggestGainFrame && biggestGainAmount >= 10) {
      const prev = frames[Math.max(0, biggestGainFrame.ply - 1)];
      reasons.push({
        severity: 'positive',
        jumpToPly: biggestGainFrame.ply,
        message: {
          key: 'review.reasonWinSurge',
          params: {
            ply: biggestGainFrame.ply,
            notation: biggestGainFrame.move?.notation ?? '',
            before: prev?.playerWinPct ?? 50,
            after: biggestGainFrame.playerWinPct,
          },
        },
      });
    }
    if (qualityCounts.blunder > 0 || qualityCounts.mistake > 0) {
      const warnMoment = playerBadMoments[0];
      reasons.push({
        severity: 'warning',
        jumpToPly: warnMoment?.ply,
        message: {
          key: 'review.reasonWinMinorErrors',
          params: {
            count: qualityCounts.blunder + qualityCounts.mistake,
            ply: warnMoment?.ply ?? 1,
          },
        },
      });
    } else {
      reasons.push({
        severity: 'positive',
        message: { key: 'review.reasonCleanGame' },
      });
    }
    improvementTip = { key: 'review.tipKeepSharp' };
  } else {
    headline = {
      key: 'review.diagDrawHeadline',
      params: { accuracy: playerAccuracyPct },
    };
    if (maxPlayerLeadPct >= 66) {
      reasons.push({
        severity: 'info',
        jumpToPly: maxLeadPly,
        message: {
          key: 'review.reasonDrawMissedWin',
          params: { ply: maxLeadPly, peak: maxPlayerLeadPct },
        },
      });
    } else {
      reasons.push({
        severity: 'info',
        message: { key: 'review.reasonBalancedDraw' },
      });
    }
    improvementTip = { key: 'review.tipEndgameConvert' };
  }

  return {
    frames,
    reconstructedCount,
    totalMoves: moves.length,
    playerAccuracyPct,
    opponentAccuracyPct,
    qualityCounts,
    opponentQualityCounts,
    reviewableMistakePlies,
    headline,
    reasons: reasons.slice(0, 4),
    improvementTip,
    keyMoments: sortedMoments,
    primaryTurningPly,
  };
}
