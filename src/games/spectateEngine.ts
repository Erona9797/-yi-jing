import type { DemoPiece } from '../data/academyFullTypes';
import { IMAGES } from '../data/initialData';
import { resolveRankByElo } from '../utils/eloRanking';
import {
  applyCheckersMove,
  countCheckersPieces,
  createInitialCheckersBoard,
  formatCheckersNotation,
  getAllLegalCheckersMoves,
  getCapturesForPiece as getCheckersCaptures,
  type CheckersBoard,
  type CheckersMove,
} from './checkersEngine';
import {
  applyChessMove,
  createInitialChessState,
  formatChessAlgebraic,
  getAllLegalChessMoves,
  getChessCheckingAttackers,
  isChessKingInCheck,
  isInsufficientChessMaterial,
  type ChessMove,
  type ChessPieceType,
  type ChessState,
} from './chessEngine';
import {
  cloneDcBoard,
  countDcSidePieces,
  createInitialDarkChessBoard,
  pickSmartDcAction,
  type DcBoard,
} from './darkChessEngine';
import {
  computeGoScore,
  createInitialGoBoard,
  formatGoCoord,
  getGroupAndLiberties,
  tryPlaceGoStone,
  type GoBoard,
  type GoPos,
} from './goEngine';
import {
  cloneGomokuBoard,
  createInitialGomokuBoard,
  findGomokuImmediateWinPoints,
  findGomokuWinLine,
  formatGomokuCoord,
  isGomokuBoardFull,
  type GomokuBoard,
  type GomokuPos,
} from './gomokuEngine';
import {
  applyOthelloMove,
  countOthelloDiscs,
  createInitialOthelloBoard,
  formatOthelloCoord,
  getLegalOthelloMoves,
  isOthelloCorner,
  type OthelloBoard,
} from './othelloEngine';
import {
  applyShogiMove,
  createInitialShogiBoard,
  createInitialShogiHands,
  findShogiKing,
  formatShogiNotation,
  getAllLegalShogiMoves,
  getPseudoTargets as getShogiPseudoTargets,
  getShogiCheckingAttackers,
  getShogiPieceLabel,
  isShogiKingInCheck,
  type ShogiBoard,
  type ShogiHands,
  type ShogiMove,
  type ShogiPieceType,
} from './shogiEngine';
import {
  applyXqMove,
  createInitialXiangqiBoard,
  formatXqNotation,
  getAllLegalMoves as getAllXqLegalMoves,
  getXiangqiCheckingAttackers,
  isKingInCheck as isXqKingInCheck,
  XQ_LABELS,
  type XqBoard,
  type XqMove,
  type XqType,
} from './xiangqiEngine';
import type { GameType } from '../types';

export interface SpectatePlayerInfo {
  name: string;
  rank: string;
  elo: number;
  avatar: string;
  sideLabel: string;
}

export interface SpectateRoom {
  id: string;
  tableName: string;
  tag: string;
  viewers: number;
  initialPlies: number;
  topPlayer: SpectatePlayerInfo; // Second mover / Top side
  bottomPlayer: SpectatePlayerInfo; // First mover / Bottom side
}

export interface SpectateLogEntry {
  ply: number;
  side: 'first' | 'second';
  sideLabel: string;
  notation: string;
  note?: string;
}

export interface SpectateTrail {
  kind: 'move' | 'capture' | 'place' | 'flip' | 'drop';
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  isCapture?: boolean;
  /** Newly flipped disc coordinates (Othello) or captured stone coordinates (Go). */
  affectedCoords?: { r: number; c: number }[];
  /** Captured piece position when distinct from destination (Checkers jump, Chess en passant). */
  capturedPos?: { r: number; c: number };
}

export interface SpectateSealEvent {
  title: string;
  tone: 'capture' | 'check' | 'jade' | 'royal';
}

export interface SpectateMatchState {
  gameType: GameType;
  ply: number;
  turn: 'first' | 'second'; // 'first' = bottom/starter (red/white/sente/black), 'second' = top
  finished: boolean;
  winner: 'first' | 'second' | 'draw' | null;
  statusText: string;
  lastTrail: SpectateTrail | null;
  lastSeal: SpectateSealEvent | null;
  lastSfx: 'move' | 'capture' | 'check' | 'royalFlip' | 'win';
  logs: SpectateLogEntry[];
  /** Recent move signatures used internally to prevent unrealistic piece oscillation. */
  recentMoveKeys: string[];
  // Per-game live engine states
  xqBoard: XqBoard;
  chessState: ChessState;
  shogiBoard: ShogiBoard;
  shogiHands: ShogiHands;
  checkersBoard: CheckersBoard;
  checkersJumpPos: { r: number; c: number } | null;
  dcBoard: DcBoard;
  dcFirstSide: 'red' | 'black' | null;
  othelloBoard: OthelloBoard;
  goBoard: GoBoard;
  goKoHash: string | null;
  goConsecutivePasses: number;
  gomokuBoard: GomokuBoard;
  gomokuWinLine: GomokuPos[] | null;
}

const CHESS_SYMBOL_MAP: Record<ChessPieceType, { white: string; black: string }> = {
  k: { white: '♔', black: '♚' },
  q: { white: '♕', black: '♛' },
  r: { white: '♖', black: '♜' },
  b: { white: '♗', black: '♝' },
  n: { white: '♘', black: '♞' },
  p: { white: '♙', black: '♟' },
};

export function getSpectateRoomsForGame(gameType: GameType): SpectateRoom[] {
  const sideLabels: Record<GameType, { first: string; second: string }> = {
    xiangqi: { first: '紅方先行', second: '黑方後行' },
    'dark-chess': { first: '先手方', second: '後手方' },
    go: { first: '黑棋先行', second: '白棋貼目' },
    chess: { first: '白方先行', second: '黑方後行' },
    shogi: { first: '先手（下方）', second: '後手（上方）' },
    checkers: { first: '白棋先行', second: '黑棋後行' },
    othello: { first: '黑棋先行', second: '白棋後行' },
    gomoku: { first: '黑棋先行', second: '白棋後行' },
  };
  const labels = sideLabels[gameType];

  return [
    {
      id: `${gameType}-room-1`,
      tableName: '1 號桌・段位焦點戰',
      tag: '實況對弈',
      viewers: 128,
      initialPlies: 6,
      bottomPlayer: {
        name: '林逸凡',
        rank: resolveRankByElo(1940).title,
        elo: 1940,
        avatar: IMAGES.avatar_lin,
        sideLabel: labels.first,
      },
      topPlayer: {
        name: '王柏翰',
        rank: resolveRankByElo(1915).title,
        elo: 1915,
        avatar: IMAGES.avatar_wang,
        sideLabel: labels.second,
      },
    },
    {
      id: `${gameType}-room-2`,
      tableName: '2 號桌・名師交流局',
      tag: '名家表演',
      viewers: 84,
      initialPlies: 4,
      bottomPlayer: {
        name: '張子軒',
        rank: resolveRankByElo(2180).title,
        elo: 2180,
        avatar: IMAGES.avatar_zhang,
        sideLabel: labels.first,
      },
      topPlayer: {
        name: '陳志明',
        rank: resolveRankByElo(1880).title,
        elo: 1880,
        avatar: IMAGES.avatar_zhiming,
        sideLabel: labels.second,
      },
    },
    {
      id: `${gameType}-room-3`,
      tableName: '3 號桌・快棋攻防戰',
      tag: '快棋對決',
      viewers: 63,
      initialPlies: 0,
      bottomPlayer: {
        name: 'David Chen',
        rank: resolveRankByElo(2050).title,
        elo: 2050,
        avatar: IMAGES.avatar_david,
        sideLabel: labels.first,
      },
      topPlayer: {
        name: '林逸凡',
        rank: resolveRankByElo(1940).title,
        elo: 1940,
        avatar: IMAGES.avatar_lin,
        sideLabel: labels.second,
      },
    },
  ];
}

function pickFromTopScored<T>(items: { item: T; score: number }[], topK = 3): T {
  items.sort((a, b) => b.score - a.score);
  const bestScore = items[0].score;
  const pool = items
    .slice(0, topK)
    .filter((entry) => entry.score >= bestScore - Math.max(12, Math.abs(bestScore) * 0.08));
  return pool[Math.floor(Math.random() * pool.length)].item;
}

// =========================================================================
// FAST TWO-SIDED TACTICAL MOVE PICKERS (100% REAL ENGINE LEGAL MOVES)
// =========================================================================

const XQ_VAL: Record<XqType, number> = {
  king: 10000,
  rook: 900,
  cannon: 470,
  horse: 420,
  elephant: 210,
  advisor: 210,
  pawn: 120,
};

function isShogiSquareAttackedBy(
  board: ShogiBoard,
  targetR: number,
  targetC: number,
  attackerSide: 'sente' | 'gote'
): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p || p.side !== attackerSide) continue;
      if (getShogiPseudoTargets(board, r, c).some((t) => t.r === targetR && t.c === targetC)) {
        return true;
      }
    }
  }
  return false;
}

function pushMoveKey(keys: string[], key: string): string[] {
  const next = [...keys, key];
  return next.length > 10 ? next.slice(next.length - 10) : next;
}

function pickSpectateXqMove(
  board: XqBoard,
  side: 'red' | 'black',
  ply: number,
  recentKeys: string[]
): XqMove | null {
  const moves = getAllXqLegalMoves(board, side);
  if (moves.length === 0) return null;
  const opp: 'red' | 'black' = side === 'red' ? 'black' : 'red';

  const scored = moves.map((m) => {
    let score = (Math.random() - 0.5) * 14;
    if (m.captured) score += XQ_VAL[m.captured.type] * 1.18;
    const next = applyXqMove(board, m);
    const oppMoves = getAllXqLegalMoves(next, opp);
    if (isXqKingInCheck(next, opp)) {
      score += oppMoves.length === 0 ? 50000 : 125;
    }

    const mover = board[m.from.r][m.from.c];
    if (mover) {
      // Natural Xiangqi opening development (central cannon, screen horses, pawn push, rook out)
      if (ply < 12) {
        if (mover.type === 'cannon' && m.to.c === 4 && m.from.c !== 4) score += 72;
        if (mover.type === 'horse' && (m.to.c === 2 || m.to.c === 6)) score += 62;
        if (mover.type === 'pawn' && (m.from.c === 2 || m.from.c === 6)) score += 42;
        if (mover.type === 'rook' && (m.from.c === 0 || m.from.c === 8)) score += 38;
        if (mover.type === 'king') score -= 85;
      }
      if (mover.type === 'pawn') {
        const crossed = side === 'red' ? m.to.r <= 4 : m.to.r >= 5;
        if (crossed) score += 45;
      }
      if (mover.type === 'horse' || mover.type === 'rook' || mover.type === 'cannon') {
        const centerDist = Math.abs(m.to.c - 4);
        score += (4 - centerDist) * 7;
      }

      // Check immediate opponent recapture safety
      const recaptures = oppMoves.filter((om) => om.to.r === m.to.r && om.to.c === m.to.c);
      if (recaptures.length > 0) {
        score -= XQ_VAL[mover.type] * 0.85;
      }

      // Avoid pointless piece shuffling / reverse loops
      const reverseKey = `${side}:${m.to.r},${m.to.c}->${m.from.r},${m.from.c}`;
      const repeatKey = `${side}:${m.from.r},${m.from.c}->${m.to.r},${m.to.c}`;
      if (recentKeys.includes(reverseKey)) score -= 140;
      if (recentKeys.includes(repeatKey)) score -= 95;
    }
    return { item: m, score };
  });

  return pickFromTopScored(scored, 3);
}

const CHESS_VAL: Record<ChessPieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 10000,
};

function pickSpectateChessMove(
  state: ChessState,
  ply: number,
  recentKeys: string[]
): ChessMove | null {
  const moves = getAllLegalChessMoves(state);
  if (moves.length === 0) return null;
  const opp = state.turn === 'w' ? 'b' : 'w';

  const scored = moves.map((m) => {
    let score = (Math.random() - 0.5) * 14;
    if (m.captured) score += CHESS_VAL[m.captured.type] * 1.18;
    if (m.promotion) score += m.promotion === 'q' ? 840 : 200;
    if (m.isCastle) score += 95;

    const next = applyChessMove(state, m);
    const oppReplies = getAllLegalChessMoves(next);
    if (isChessKingInCheck(next.board, opp)) {
      score += oppReplies.length === 0 ? 50000 : 90;
    }
    const centerBonus = (3.5 - Math.abs(m.to.r - 3.5)) * 7 + (3.5 - Math.abs(m.to.c - 3.5)) * 7;
    score += centerBonus;

    const mover = state.board[m.from.r][m.from.c];
    if (mover) {
      // Natural classical opening discipline
      if (ply < 14) {
        const homeRow = state.turn === 'w' ? 7 : 0;
        if ((mover.type === 'n' || mover.type === 'b') && m.from.r === homeRow) {
          score += 54;
        }
        if (mover.type === 'p' && (m.from.c === 3 || m.from.c === 4)) {
          score += 42;
        }
        if (mover.type === 'q' && ply < 8 && !m.captured) {
          score -= 75;
        }
        if (mover.type === 'k' && !m.isCastle) {
          score -= 80;
        }
      }

      if (oppReplies.some((om) => om.to.r === m.to.r && om.to.c === m.to.c)) {
        score -= CHESS_VAL[mover.type] * 0.85;
      }

      const reverseKey = `${state.turn}:${m.to.r},${m.to.c}->${m.from.r},${m.from.c}`;
      const repeatKey = `${state.turn}:${m.from.r},${m.from.c}->${m.to.r},${m.to.c}`;
      if (recentKeys.includes(reverseKey)) score -= 145;
      if (recentKeys.includes(repeatKey)) score -= 95;
    }
    return { item: m, score };
  });

  return pickFromTopScored(scored, 3);
}

const SHOGI_VAL: Record<ShogiPieceType, number> = {
  K: 10000,
  R: 900,
  B: 820,
  G: 500,
  S: 460,
  N: 340,
  L: 310,
  P: 100,
};

function pickSpectateShogiMove(
  board: ShogiBoard,
  hands: ShogiHands,
  side: 'sente' | 'gote',
  ply: number,
  recentKeys: string[]
): ShogiMove | null {
  const allMoves = getAllLegalShogiMoves(board, hands, side);
  if (allMoves.length === 0) return null;
  const opp: 'sente' | 'gote' = side === 'sente' ? 'gote' : 'sente';
  const boardMoves = allMoves.filter((m) => m.from !== undefined);
  const dropMoves = allMoves.filter((m) => m.dropType !== undefined);
  const candidates =
    allMoves.length > 75
      ? [...boardMoves, ...dropMoves.slice(0, 24)]
      : allMoves;

  const scored = candidates.map((m) => {
    let score = (Math.random() - 0.5) * 14;
    if (m.captured) score += SHOGI_VAL[m.captured] * 1.18;
    if (m.promote) score += 175;
    const movingPiece = m.from ? board[m.from.r][m.from.c] : null;
    const pieceType: ShogiPieceType = m.dropType ?? movingPiece?.type ?? 'P';
    const pieceVal = SHOGI_VAL[pieceType] + (movingPiece?.promoted || m.promote ? 140 : 0);

    const applied = applyShogiMove(board, hands, side, m);
    if (isShogiKingInCheck(applied.board, opp)) {
      const replies = getAllLegalShogiMoves(applied.board, applied.hands, opp);
      score += replies.length === 0 ? 50000 : 130;
    }

    // Critical 2-ply tactical safety: avoid hanging Rooks, Bishops, Golds, Silvers for free
    const attackedAfter = isShogiSquareAttackedBy(applied.board, m.to.r, m.to.c, opp);
    const defendedAfter = isShogiSquareAttackedBy(applied.board, m.to.r, m.to.c, side);
    if (attackedAfter) {
      score -= defendedAfter ? pieceVal * 0.42 : pieceVal * 0.9;
    }

    // Natural Shogi opening principles (bishop diagonal, rook pawn, silver/gold castle)
    if (ply < 14 && m.from) {
      if (pieceType === 'P' && (m.from.c === 2 || m.from.c === 6 || m.from.c === 7 || m.from.c === 1)) {
        score += 44;
      }
      if (pieceType === 'S' || pieceType === 'G') {
        score += 28;
      }
      if (pieceType === 'K' && !isShogiKingInCheck(board, side)) {
        score += 18;
      }
    }

    // Encourage active drops near enemy camp / center when safe
    if (m.dropType && !attackedAfter) {
      score += 36;
    }

    const advance = side === 'sente' ? 8 - m.to.r : m.to.r;
    score += advance * 5;

    if (m.from) {
      const reverseKey = `${side}:${m.to.r},${m.to.c}->${m.from.r},${m.from.c}`;
      const repeatKey = `${side}:${m.from.r},${m.from.c}->${m.to.r},${m.to.c}`;
      if (recentKeys.includes(reverseKey)) score -= 145;
      if (recentKeys.includes(repeatKey)) score -= 90;
    }
    return { item: m, score };
  });

  return pickFromTopScored(scored, 3);
}

function pickSpectateCheckersMove(
  board: CheckersBoard,
  side: 'white' | 'black',
  forcedPos: { r: number; c: number } | null,
  recentKeys: string[]
): CheckersMove | null {
  const moves = forcedPos
    ? getCheckersCaptures(board, forcedPos.r, forcedPos.c)
    : getAllLegalCheckersMoves(board, side);
  if (moves.length === 0) return null;
  const opp: 'white' | 'black' = side === 'white' ? 'black' : 'white';

  const scored = moves.map((m) => {
    let score = (Math.random() - 0.5) * 10;
    if (m.captured) score += 260;
    const applied = applyCheckersMove(board, m);
    if (applied.crowned) score += 230;
    if (applied.canContinueJump) score += 190;

    // 1-ply safety: avoid stepping directly into an enemy jump capture
    if (!applied.canContinueJump) {
      const oppReplies = getAllLegalCheckersMoves(applied.board, opp);
      const oppCanCaptureMoved = oppReplies.some(
        (om) => om.captured && om.captured.r === m.to.r && om.captured.c === m.to.c
      );
      if (oppCanCaptureMoved) score -= 220;
      else if (oppReplies.some((om) => om.captured)) score -= 95;
    }

    const advance = side === 'white' ? 7 - m.to.r : m.to.r;
    const center = 3.5 - Math.abs(m.to.c - 3.5);
    score += advance * 6 + center * 4;

    const reverseKey = `${side}:${m.to.r},${m.to.c}->${m.from.r},${m.from.c}`;
    if (recentKeys.includes(reverseKey)) score -= 110;
    return { item: m, score };
  });

  return pickFromTopScored(scored, 2);
}

function pickSpectateOthelloMove(board: OthelloBoard, side: 'black' | 'white') {
  const moves = getLegalOthelloMoves(board, side);
  if (moves.length === 0) return null;
  const opp: 'black' | 'white' = side === 'black' ? 'white' : 'black';

  const scored = moves.map((m) => {
    let score = m.flips.length * 4 + (Math.random() - 0.5) * 6;
    if (isOthelloCorner(m.r, m.c)) score += 350;
    else if ((m.r === 1 || m.r === 6) && (m.c === 1 || m.c === 6)) score -= 110;
    else if (m.r === 0 || m.r === 7 || m.c === 0 || m.c === 7) score += 38;

    const applied = applyOthelloMove(board, m.r, m.c, side);
    if (applied) {
      const oppMoves = getLegalOthelloMoves(applied.board, opp);
      if (oppMoves.some((om) => isOthelloCorner(om.r, om.c))) score -= 210;
      score -= oppMoves.length * 3;
    }
    return { item: m, score };
  });

  return pickFromTopScored(scored, 2);
}

function pickSpectateGoMove(
  board: GoBoard,
  color: 'black' | 'white',
  koHash: string | null,
  ply: number
): GoPos | null {
  const starPoints: GoPos[] = [
    { r: 3, c: 3 },
    { r: 3, c: 9 },
    { r: 9, c: 3 },
    { r: 9, c: 9 },
    { r: 3, c: 6 },
    { r: 6, c: 3 },
    { r: 6, c: 9 },
    { r: 9, c: 6 },
    { r: 6, c: 6 },
  ];
  if (ply < 8) {
    const openCorners = starPoints.slice(0, 4).filter((p) => board[p.r][p.c] === null);
    const openPool = openCorners.length > 0 ? openCorners : starPoints.filter((p) => board[p.r][p.c] === null);
    if (openPool.length > 0) {
      const pick = openPool[Math.floor(Math.random() * openPool.length)];
      if (tryPlaceGoStone(board, pick.r, pick.c, color, koHash).valid) {
        return pick;
      }
    }
  }

  const opp: 'black' | 'white' = color === 'black' ? 'white' : 'black';
  const candidates: { item: GoPos; score: number }[] = [];
  for (let r = 0; r < 13; r++) {
    for (let c = 0; c < 13; c++) {
      if (board[r][c] !== null) continue;
      if (ply < 42 && (r === 0 || r === 12 || c === 0 || c === 12)) continue;
      let near = false;
      let adjOpp = 0;
      let adjOwn = 0;
      let savesAtari = false;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= 13 || nc < 0 || nc >= 13) continue;
          const st = board[nr][nc];
          if (st !== null) {
            near = true;
            if (Math.abs(dr) + Math.abs(dc) === 1) {
              if (st === opp) adjOpp++;
              else {
                adjOwn++;
                if (getGroupAndLiberties(board, nr, nc).liberties === 1) {
                  savesAtari = true;
                }
              }
            }
          }
        }
      }
      if (!near && ply > 4) continue;
      const res = tryPlaceGoStone(board, r, c, color, koHash);
      if (!res.valid) continue;

      const ownGrp = getGroupAndLiberties(res.board, r, c);
      let score = (Math.random() - 0.5) * 14 + res.capturedCount * 220;

      // Avoid suicidal self-atari stones unless capturing
      if (ownGrp.liberties === 1 && res.capturedCount === 0) {
        score -= 260;
      } else if (savesAtari && ownGrp.liberties >= 2) {
        score += 210;
      }

      // Check if move puts an adjacent opponent group in atari
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 13 && nc >= 0 && nc < 13 && res.board[nr][nc] === opp) {
          if (getGroupAndLiberties(res.board, nr, nc).liberties === 1) {
            score += 120;
          }
        }
      }

      // Avoid filling own solid single-point eye
      if (adjOwn === 4 && adjOpp === 0 && res.capturedCount === 0) {
        score -= 320;
      }

      score += adjOpp * 24 + (adjOwn === 1 || adjOwn === 2 ? 18 : adjOwn >= 3 ? -28 : 0);
      const distCenter = Math.abs(r - 6) + Math.abs(c - 6);
      score += Math.max(0, 8 - distCenter) * 3;
      candidates.push({ item: { r, c }, score });
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  // If best remaining moves are all detrimental eye-fills/self-atari late in the game, pass naturally
  if (ply >= 60 && candidates[0].score < -120) return null;
  return pickFromTopScored(candidates, 4);
}

function scoreGomokuPoint(board: GomokuBoard, r: number, c: number, side: 'black' | 'white'): number {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  let total = 0;
  for (const [dr, dc] of dirs) {
    let count = 1;
    let openEnds = 0;
    for (const sign of [1, -1]) {
      let nr = r + dr * sign;
      let nc = c + dc * sign;
      while (nr >= 0 && nr < 15 && nc >= 0 && nc < 15 && board[nr][nc] === side) {
        count++;
        nr += dr * sign;
        nc += dc * sign;
      }
      if (nr >= 0 && nr < 15 && nc >= 0 && nc < 15 && board[nr][nc] === null) {
        openEnds++;
      }
    }
    if (count >= 5) total += 100000;
    else if (count === 4 && openEnds === 2) total += 14000;
    else if (count === 4 && openEnds === 1) total += 2400;
    else if (count === 3 && openEnds === 2) total += 1900;
    else if (count === 3 && openEnds === 1) total += 260;
    else if (count === 2 && openEnds === 2) total += 160;
    else if (count === 2 && openEnds === 1) total += 35;
  }
  return total;
}

function pickSpectateGomokuMove(board: GomokuBoard, side: 'black' | 'white'): GomokuPos | null {
  const opp: 'black' | 'white' = side === 'black' ? 'white' : 'black';
  const myWins = findGomokuImmediateWinPoints(board, side);
  if (myWins.length > 0) return myWins[0];
  const oppWins = findGomokuImmediateWinPoints(board, opp);
  if (oppWins.length > 0) return oppWins[0];

  const candidates: { item: GomokuPos; score: number }[] = [];
  let hasStone = false;
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      if (board[r][c] !== null) {
        hasStone = true;
        continue;
      }
      let near = false;
      for (let dr = -2; dr <= 2 && !near; dr++) {
        for (let dc = -2; dc <= 2 && !near; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < 15 && nc >= 0 && nc < 15 && board[nr][nc] !== null) {
            near = true;
          }
        }
      }
      if (!near) continue;
      const atk = scoreGomokuPoint(board, r, c, side);
      const def = scoreGomokuPoint(board, r, c, opp);
      const center = 14 - (Math.abs(r - 7) + Math.abs(c - 7));
      candidates.push({
        item: { r, c },
        score: atk * 1.05 + def * 0.96 + center * 3 + (Math.random() - 0.5) * 18,
      });
    }
  }

  if (!hasStone) return { r: 7, c: 7 };
  if (candidates.length === 0) return null;
  return pickFromTopScored(candidates, 2);
}

// =========================================================================
// PUBLIC LIFECYCLE: CREATE & STEP SPECTATE MATCH
// =========================================================================

function buildFreshSpectateMatchState(gameType: GameType): SpectateMatchState {
  return {
    gameType,
    ply: 0,
    turn: 'first',
    finished: false,
    winner: null,
    statusText: '對局即將開始，雙方棋手已就座。',
    lastTrail: null,
    lastSeal: null,
    lastSfx: 'move',
    logs: [],
    recentMoveKeys: [],
    xqBoard: createInitialXiangqiBoard(),
    chessState: createInitialChessState(),
    shogiBoard: createInitialShogiBoard(),
    shogiHands: createInitialShogiHands(),
    checkersBoard: createInitialCheckersBoard(),
    checkersJumpPos: null,
    dcBoard: createInitialDarkChessBoard(),
    dcFirstSide: null,
    othelloBoard: createInitialOthelloBoard(),
    goBoard: createInitialGoBoard(),
    goKoHash: null,
    goConsecutivePasses: 0,
    gomokuBoard: createInitialGomokuBoard(),
    gomokuWinLine: null,
  };
}

/**
 * Generates a live mid-game state on demand (typically 10-25 plies) without
 * pre-finishing the game so spectators always enter an active ongoing duel.
 */
export function createSpectateMatchState(
  gameType: GameType,
  initialPlies = 0
): SpectateMatchState {
  const maxAttempts = initialPlies > 0 ? 4 : 1;
  let bestState = buildFreshSpectateMatchState(gameType);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let state = buildFreshSpectateMatchState(gameType);
    let lastUnfinished = state;

    for (let i = 0; i < initialPlies; i++) {
      const next = stepSpectateMatch(state);
      if (next.finished) {
        // Keep the move right before termination so spectators can watch the climax unfold live
        state = lastUnfinished;
        break;
      }
      state = next;
      lastUnfinished = next;
    }

    if (!state.finished && state.ply >= Math.min(initialPlies, 10)) {
      return state;
    }
    if (state.ply > bestState.ply && !state.finished) {
      bestState = state;
    }
  }

  return bestState;
}

/**
 * Generates an ongoing live match together with its complete ply-by-ply snapshot history (0..ply),
 * enabling spectators to locally inspect earlier moves without pausing or altering the live match.
 */
export function createSpectateMatchWithHistory(
  gameType: GameType,
  initialPlies = 0
): { match: SpectateMatchState; history: SpectateMatchState[] } {
  const maxAttempts = initialPlies > 0 ? 4 : 1;
  let bestHistory: SpectateMatchState[] = [buildFreshSpectateMatchState(gameType)];

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let state = buildFreshSpectateMatchState(gameType);
    const trail: SpectateMatchState[] = [state];

    for (let i = 0; i < initialPlies; i++) {
      const next = stepSpectateMatch(state);
      if (next.finished) {
        break;
      }
      state = next;
      trail.push(state);
    }

    if (!state.finished && state.ply >= Math.min(initialPlies, 10)) {
      return { match: state, history: trail };
    }
    if (trail.length > bestHistory.length && !state.finished) {
      bestHistory = trail;
    }
  }

  return { match: bestHistory[bestHistory.length - 1], history: bestHistory };
}

/** Natural human-like thinking interval for Bot vs. Bot exhibition play (2 to 5 seconds). */
export function getHumanSpectateStepDelayMs(): number {
  return 2000 + Math.floor(Math.random() * 3001);
}

export function stepSpectateMatch(prev: SpectateMatchState): SpectateMatchState {
  if (prev.finished) return prev;
  const nextPly = prev.ply + 1;
  const gameType = prev.gameType;

  // --- 1. XIANGQI ---
  if (gameType === 'xiangqi') {
    const side: 'red' | 'black' = prev.turn === 'first' ? 'red' : 'black';
    const opp: 'red' | 'black' = side === 'red' ? 'black' : 'red';
    const move = pickSpectateXqMove(prev.xqBoard, side, prev.ply, prev.recentMoveKeys);
    if (!move) {
      return {
        ...prev,
        finished: true,
        winner: prev.turn === 'first' ? 'second' : 'first',
        statusText: `${side === 'red' ? '紅方' : '黑方'}無棋可走，${opp === 'red' ? '紅方' : '黑方'}勝出！`,
        lastSeal: { title: '絕殺', tone: 'royal' },
        lastSfx: 'win',
      };
    }
    const notation = formatXqNotation(prev.xqBoard, move);
    const nextBoard = applyXqMove(prev.xqBoard, move);
    const oppCheck = isXqKingInCheck(nextBoard, opp);
    const oppMoves = getAllXqLegalMoves(nextBoard, opp).length;
    const reachedMax = nextPly >= 120;
    const isWin = oppMoves === 0;
    const sideLabel = side === 'red' ? '紅方' : '黑方';
    const majorCapture =
      move.captured && (move.captured.type === 'rook' || move.captured.type === 'cannon' || move.captured.type === 'horse');
    const moveKey = `${side}:${move.from.r},${move.from.c}->${move.to.r},${move.to.c}`;

    return {
      ...prev,
      ply: nextPly,
      turn: prev.turn === 'first' ? 'second' : 'first',
      xqBoard: nextBoard,
      finished: isWin || reachedMax,
      winner: isWin ? prev.turn : reachedMax ? 'draw' : null,
      recentMoveKeys: pushMoveKey(prev.recentMoveKeys, moveKey),
      lastTrail: {
        kind: move.captured ? 'capture' : 'move',
        fromR: move.from.r,
        fromC: move.from.c,
        toR: move.to.r,
        toC: move.to.c,
        isCapture: Boolean(move.captured),
      },
      lastSeal: isWin
        ? { title: '絕殺', tone: 'royal' }
        : oppCheck
        ? { title: '將軍', tone: 'check' }
        : majorCapture
        ? { title: '吃子', tone: 'capture' }
        : null,
      lastSfx: isWin ? 'win' : oppCheck ? 'check' : move.captured ? 'capture' : 'move',
      statusText: isWin
        ? `${sideLabel}走出「${notation}」絕殺將死，精彩奪勝！`
        : reachedMax
        ? '雙方激戰 120 回合難分勝負，協議和局。'
        : oppCheck
        ? `${sideLabel}走出「${notation}」——將軍！${opp === 'red' ? '紅方' : '黑方'}思考應將中。`
        : `${sideLabel}走出「${notation}」${move.captured ? `，吃掉「${XQ_LABELS[move.captured.side][move.captured.type]}」` : ''}。`,
      logs: [
        ...prev.logs,
        {
          ply: nextPly,
          side: prev.turn,
          sideLabel,
          notation,
          note: isWin ? '絕殺' : oppCheck ? '將軍' : undefined,
        },
      ],
    };
  }

  // --- 2. CHESS ---
  if (gameType === 'chess') {
    const move = pickSpectateChessMove(prev.chessState, prev.ply, prev.recentMoveKeys);
    if (!move) {
      const inCheck = isChessKingInCheck(prev.chessState.board, prev.chessState.turn);
      return {
        ...prev,
        finished: true,
        winner: inCheck ? (prev.turn === 'first' ? 'second' : 'first') : 'draw',
        statusText: inCheck ? '將死分出勝負！' : '無子可動，雙方逼和。',
        lastSeal: { title: inCheck ? '將死' : '和局', tone: 'royal' },
        lastSfx: 'win',
      };
    }
    const piece = prev.chessState.board[move.from.r][move.from.c]!;
    const notation = formatChessAlgebraic(piece, move);
    const nextState = applyChessMove(prev.chessState, move);
    const oppCheck = isChessKingInCheck(nextState.board, nextState.turn);
    const oppMoves = getAllLegalChessMoves(nextState).length;
    const isInsuff = isInsufficientChessMaterial(nextState.board);
    const reachedMax = nextPly >= 120;
    const isWin = oppMoves === 0 && oppCheck;
    const isDraw = (oppMoves === 0 && !oppCheck) || isInsuff || reachedMax;
    const sideLabel = prev.turn === 'first' ? '白方' : '黑方';
    const isCapture = Boolean(move.captured || move.isEnPassant);
    const capturedPos = move.isEnPassant ? { r: move.from.r, c: move.to.c } : undefined;
    const majorCapture = move.captured && (move.captured.type === 'q' || move.captured.type === 'r');
    const moveKey = `${prev.chessState.turn}:${move.from.r},${move.from.c}->${move.to.r},${move.to.c}`;

    return {
      ...prev,
      ply: nextPly,
      turn: nextState.turn === 'w' ? 'first' : 'second',
      chessState: nextState,
      finished: isWin || isDraw,
      winner: isWin ? prev.turn : isDraw ? 'draw' : null,
      recentMoveKeys: pushMoveKey(prev.recentMoveKeys, moveKey),
      lastTrail: {
        kind: isCapture ? 'capture' : 'move',
        fromR: move.from.r,
        fromC: move.from.c,
        toR: move.to.r,
        toC: move.to.c,
        isCapture,
        capturedPos,
      },
      lastSeal: isWin
        ? { title: '將死', tone: 'royal' }
        : oppCheck
        ? { title: '將軍', tone: 'check' }
        : move.promotion
        ? { title: '升變', tone: 'capture' }
        : majorCapture
        ? { title: '吃子', tone: 'capture' }
        : null,
      lastSfx: isWin ? 'win' : oppCheck ? 'check' : isCapture ? 'capture' : 'move',
      statusText: isWin
        ? `${sideLabel}走出 ${notation}#，將死獲勝！`
        : isDraw
        ? '雙方勢均力敵，本局以和棋作收。'
        : oppCheck
        ? `${sideLabel}走出 ${notation}+，向對方國王發起將軍！`
        : `${sideLabel}走出 ${notation}${move.isCastle ? '（王車易位）' : ''}。`,
      logs: [
        ...prev.logs,
        {
          ply: nextPly,
          side: prev.turn,
          sideLabel,
          notation: `${notation}${isWin ? '#' : oppCheck ? '+' : ''}`,
          note: isWin ? '將死' : oppCheck ? '將軍' : undefined,
        },
      ],
    };
  }

  // --- 3. SHOGI ---
  if (gameType === 'shogi') {
    const side: 'sente' | 'gote' = prev.turn === 'first' ? 'sente' : 'gote';
    const opp: 'sente' | 'gote' = side === 'sente' ? 'gote' : 'sente';
    const move = pickSpectateShogiMove(prev.shogiBoard, prev.shogiHands, side, prev.ply, prev.recentMoveKeys);
    if (!move) {
      return {
        ...prev,
        finished: true,
        winner: prev.turn === 'first' ? 'second' : 'first',
        statusText: `${side === 'sente' ? '先手' : '後手'}投了（詰み），對手獲勝！`,
        lastSeal: { title: '詰み', tone: 'royal' },
        lastSfx: 'win',
      };
    }
    const movingPiece = move.from ? prev.shogiBoard[move.from.r][move.from.c] : null;
    const pieceType: ShogiPieceType = move.dropType ?? movingPiece?.type ?? 'P';
    const notation = formatShogiNotation(
      side,
      pieceType,
      Boolean(movingPiece?.promoted),
      move.to,
      Boolean(move.promote),
      Boolean(move.dropType)
    );
    const applied = applyShogiMove(prev.shogiBoard, prev.shogiHands, side, move);
    const oppCheck = isShogiKingInCheck(applied.board, opp);
    const oppMoves = getAllLegalShogiMoves(applied.board, applied.hands, opp).length;
    const isWin = oppMoves === 0;
    const reachedMax = nextPly >= 120;
    const sideLabel = side === 'sente' ? '先手' : '後手';
    const moveKey = move.from
      ? `${side}:${move.from.r},${move.from.c}->${move.to.r},${move.to.c}`
      : `${side}:drop:${pieceType}->${move.to.r},${move.to.c}`;

    return {
      ...prev,
      ply: nextPly,
      turn: prev.turn === 'first' ? 'second' : 'first',
      shogiBoard: applied.board,
      shogiHands: applied.hands,
      finished: isWin || reachedMax,
      winner: isWin ? prev.turn : reachedMax ? 'draw' : null,
      recentMoveKeys: pushMoveKey(prev.recentMoveKeys, moveKey),
      lastTrail: move.from
        ? {
            kind: move.captured ? 'capture' : 'move',
            fromR: move.from.r,
            fromC: move.from.c,
            toR: move.to.r,
            toC: move.to.c,
            isCapture: Boolean(move.captured),
          }
        : {
            kind: 'drop',
            fromR: move.to.r,
            fromC: move.to.c,
            toR: move.to.r,
            toC: move.to.c,
            isCapture: false,
          },
      lastSeal: isWin
        ? { title: '詰み', tone: 'royal' }
        : oppCheck
        ? { title: '王手', tone: 'check' }
        : move.promote
        ? { title: '成駒', tone: 'capture' }
        : null,
      lastSfx: isWin ? 'win' : oppCheck ? 'check' : move.captured ? 'capture' : 'move',
      statusText: isWin
        ? `${sideLabel}走出「${notation}」詰み將死，精彩勝出！`
        : reachedMax
        ? '雙方苦戰 120 手，裁定平局。'
        : oppCheck
        ? `${sideLabel}走出「${notation}」——王手！`
        : `${sideLabel}走出「${notation}」${move.promote ? '（升變成駒）' : move.dropType ? '（打入）' : ''}。`,
      logs: [
        ...prev.logs,
        {
          ply: nextPly,
          side: prev.turn,
          sideLabel,
          notation,
          note: isWin ? '詰み' : oppCheck ? '王手' : move.dropType ? '打入' : undefined,
        },
      ],
    };
  }

  // --- 4. CHECKERS ---
  if (gameType === 'checkers') {
    const side: 'white' | 'black' = prev.turn === 'first' ? 'white' : 'black';
    const opp: 'white' | 'black' = side === 'white' ? 'black' : 'white';
    const move = pickSpectateCheckersMove(
      prev.checkersBoard,
      side,
      prev.checkersJumpPos,
      prev.recentMoveKeys
    );
    if (!move) {
      return {
        ...prev,
        finished: true,
        winner: prev.turn === 'first' ? 'second' : 'first',
        statusText: `${side === 'white' ? '白棋' : '黑棋'}無棋可走，對手勝出！`,
        lastSeal: { title: '勝負已分', tone: 'royal' },
        lastSfx: 'win',
      };
    }
    const notation = formatCheckersNotation(move);
    const applied = applyCheckersMove(prev.checkersBoard, move);
    const nextTurn = applied.canContinueJump
      ? prev.turn
      : prev.turn === 'first'
      ? 'second'
      : 'first';
    const oppMoves = applied.canContinueJump
      ? 1
      : getAllLegalCheckersMoves(applied.board, opp).length;
    const isWin = oppMoves === 0;
    const reachedMax = nextPly >= 120;
    const sideLabel = side === 'white' ? '白棋' : '黑棋';
    const moveKey = `${side}:${move.from.r},${move.from.c}->${move.to.r},${move.to.c}`;

    return {
      ...prev,
      ply: nextPly,
      turn: nextTurn,
      checkersBoard: applied.board,
      checkersJumpPos: applied.canContinueJump ? move.to : null,
      finished: isWin || reachedMax,
      winner: isWin ? prev.turn : reachedMax ? 'draw' : null,
      recentMoveKeys: pushMoveKey(prev.recentMoveKeys, moveKey),
      lastTrail: {
        kind: move.captured ? 'capture' : 'move',
        fromR: move.from.r,
        fromC: move.from.c,
        toR: move.to.r,
        toC: move.to.c,
        isCapture: Boolean(move.captured),
        capturedPos: move.captured ? { r: move.captured.r, c: move.captured.c } : undefined,
      },
      lastSeal: isWin
        ? { title: '全殲', tone: 'royal' }
        : applied.crowned
        ? { title: '加冕', tone: 'capture' }
        : applied.canContinueJump
        ? { title: '連跳', tone: 'check' }
        : null,
      lastSfx: isWin ? 'win' : move.captured ? 'capture' : 'move',
      statusText: isWin
        ? `${sideLabel}全殲敵軍（${notation}），奪下勝利！`
        : applied.canContinueJump
        ? `${sideLabel}跳吃（${notation}），準備發動連續跳吃！`
        : applied.crowned
        ? `${sideLabel}抵達底線（${notation}），成功加冕為王棋！`
        : `${sideLabel}走出 ${notation}${move.captured ? '（跳吃）' : ''}。`,
      logs: [
        ...prev.logs,
        {
          ply: nextPly,
          side: prev.turn,
          sideLabel,
          notation,
          note: applied.crowned ? '加冕' : move.captured ? '跳吃' : undefined,
        },
      ],
    };
  }

  // --- 5. DARK CHESS ---
  if (gameType === 'dark-chess') {
    const nextBoard = cloneDcBoard(prev.dcBoard);
    // First turn flips a random unrevealed tile to assign colors
    if (prev.dcFirstSide === null) {
      const r = Math.floor(Math.random() * 4);
      const c = Math.floor(Math.random() * 8);
      const piece = nextBoard[r][c]!;
      piece.revealed = true;
      const label = XQ_LABELS[piece.side][piece.type];
      return {
        ...prev,
        ply: nextPly,
        turn: 'second',
        dcBoard: nextBoard,
        dcFirstSide: piece.side,
        lastTrail: {
          kind: 'flip',
          fromR: r,
          fromC: c,
          toR: r,
          toC: c,
          isCapture: false,
        },
        lastSeal: null,
        lastSfx: 'royalFlip',
        statusText: `首手翻出${piece.side === 'red' ? '紅方' : '黑方'}「${label}」，確定雙方陣營！`,
        logs: [
          ...prev.logs,
          {
            ply: nextPly,
            side: 'first',
            sideLabel: piece.side === 'red' ? '紅方' : '黑方',
            notation: `翻開「${label}」`,
            note: '定色',
          },
        ],
      };
    }

    const activeSide: 'red' | 'black' =
      prev.turn === 'first'
        ? prev.dcFirstSide
        : prev.dcFirstSide === 'red'
        ? 'black'
        : 'red';
    const oppSide: 'red' | 'black' = activeSide === 'red' ? 'black' : 'red';
    const action = pickSmartDcAction(nextBoard, activeSide);
    if (!action) {
      return {
        ...prev,
        finished: true,
        winner: prev.turn === 'first' ? 'second' : 'first',
        statusText: `${activeSide === 'red' ? '紅方' : '黑方'}無子可動，對手獲勝！`,
        lastSeal: { title: '勝負已分', tone: 'royal' },
        lastSfx: 'win',
      };
    }

    const sideLabel = activeSide === 'red' ? '紅方' : '黑方';
    let notation = '';
    let sfx: SpectateMatchState['lastSfx'] = 'move';
    let trail: SpectateTrail | null = null;
    let sealEvent: SpectateSealEvent | null = null;
    if (action.kind === 'flip') {
      const p = nextBoard[action.from.r][action.from.c]!;
      p.revealed = true;
      notation = `翻開${p.side === 'red' ? '紅' : '黑'}「${XQ_LABELS[p.side][p.type]}」`;
      sfx = 'royalFlip';
      trail = {
        kind: 'flip',
        fromR: action.from.r,
        fromC: action.from.c,
        toR: action.from.r,
        toC: action.from.c,
        isCapture: false,
      };
    } else if (action.to) {
      const mover = nextBoard[action.from.r][action.from.c]!;
      const victim = nextBoard[action.to.r][action.to.c];
      nextBoard[action.to.r][action.to.c] = mover;
      nextBoard[action.from.r][action.from.c] = null;
      notation = victim
        ? `「${XQ_LABELS[mover.side][mover.type]}」吃「${XQ_LABELS[victim.side][victim.type]}」`
        : `「${XQ_LABELS[mover.side][mover.type]}」移位`;
      sfx = victim ? 'capture' : 'move';
      trail = {
        kind: victim ? 'capture' : 'move',
        fromR: action.from.r,
        fromC: action.from.c,
        toR: action.to.r,
        toC: action.to.c,
        isCapture: Boolean(victim),
      };
      if (victim && (victim.type === 'king' || victim.type === 'advisor' || victim.type === 'cannon')) {
        sealEvent = { title: '奇襲', tone: 'check' };
      }
    }

    const oppRemaining = countDcSidePieces(nextBoard, oppSide);
    const isWin = oppRemaining === 0;
    const reachedMax = nextPly >= 120;

    return {
      ...prev,
      ply: nextPly,
      turn: prev.turn === 'first' ? 'second' : 'first',
      dcBoard: nextBoard,
      finished: isWin || reachedMax,
      winner: isWin ? prev.turn : reachedMax ? 'draw' : null,
      lastTrail: trail,
      lastSeal: isWin ? { title: '全殲', tone: 'royal' } : sealEvent,
      lastSfx: isWin ? 'win' : sfx,
      statusText: isWin
        ? `${sideLabel}${notation}，全殲敵軍獲勝！`
        : `${sideLabel}${notation}。`,
      logs: [
        ...prev.logs,
        {
          ply: nextPly,
          side: prev.turn,
          sideLabel,
          notation,
          note: action.kind === 'flip' ? '翻牌' : undefined,
        },
      ],
    };
  }

  // --- 6. OTHELLO ---
  if (gameType === 'othello') {
    const side: 'black' | 'white' = prev.turn === 'first' ? 'black' : 'white';
    const opp: 'black' | 'white' = side === 'black' ? 'white' : 'black';
    const sideLabel = side === 'black' ? '黑棋' : '白棋';
    const move = pickSpectateOthelloMove(prev.othelloBoard, side);

    if (!move) {
      const oppHasMove = getLegalOthelloMoves(prev.othelloBoard, opp).length > 0;
      if (!oppHasMove) {
        const counts = countOthelloDiscs(prev.othelloBoard);
        const winner =
          counts.black > counts.white
            ? 'first'
            : counts.white > counts.black
            ? 'second'
            : 'draw';
        return {
          ...prev,
          finished: true,
          winner,
          lastSeal: { title: winner === 'draw' ? '和局' : '終局', tone: 'royal' },
          statusText: `終局結算！黑 ${counts.black}：白 ${counts.white}，${
            winner === 'first' ? '黑棋獲勝！' : winner === 'second' ? '白棋獲勝！' : '雙方平手！'
          }`,
          lastSfx: 'win',
        };
      }
      return {
        ...prev,
        ply: nextPly,
        turn: prev.turn === 'first' ? 'second' : 'first',
        lastTrail: null,
        lastSeal: null,
        statusText: `${sideLabel}無合法落點，依規則讓子給${opp === 'black' ? '黑棋' : '白棋'}。`,
        lastSfx: 'move',
        logs: [
          ...prev.logs,
          { ply: nextPly, side: prev.turn, sideLabel, notation: 'Pass（讓子）' },
        ],
      };
    }

    const applied = applyOthelloMove(prev.othelloBoard, move.r, move.c, side)!;
    const counts = countOthelloDiscs(applied.board);
    const nextOppHas = getLegalOthelloMoves(applied.board, opp).length > 0;
    const nextSelfHas = getLegalOthelloMoves(applied.board, side).length > 0;
    const isFinished = !nextOppHas && !nextSelfHas;
    const winner = isFinished
      ? counts.black > counts.white
        ? 'first'
        : counts.white > counts.black
        ? 'second'
        : 'draw'
      : null;
    const coord = formatOthelloCoord(move.r, move.c);
    const cornerHit = isOthelloCorner(move.r, move.c);

    return {
      ...prev,
      ply: nextPly,
      turn: nextOppHas ? (prev.turn === 'first' ? 'second' : 'first') : prev.turn,
      othelloBoard: applied.board,
      finished: isFinished,
      winner,
      lastTrail: {
        kind: 'place',
        fromR: move.r,
        fromC: move.c,
        toR: move.r,
        toC: move.c,
        isCapture: cornerHit || applied.flips.length >= 4,
        affectedCoords: applied.flips,
      },
      lastSeal: isFinished
        ? { title: winner === 'draw' ? '和局' : '終局', tone: 'royal' }
        : cornerHit
        ? { title: '搶角', tone: 'capture' }
        : applied.flips.length >= 4
        ? { title: '大翻轉', tone: 'capture' }
        : null,
      lastSfx: isFinished ? 'win' : 'capture',
      statusText: isFinished
        ? `終局結算！黑 ${counts.black}：白 ${counts.white}，${
            winner === 'first' ? '黑棋勝出！' : winner === 'second' ? '白棋勝出！' : '平手！'
          }`
        : `${sideLabel}落子 ${coord}，夾翻 ${applied.flips.length} 顆（黑 ${counts.black}：白 ${counts.white}）${
            !nextOppHas ? '，對方無步自動連下！' : '。'
          }`,
      logs: [
        ...prev.logs,
        {
          ply: nextPly,
          side: prev.turn,
          sideLabel,
          notation: `${coord}（翻 ${applied.flips.length}）`,
          note: cornerHit ? '搶角' : undefined,
        },
      ],
    };
  }

  // --- 7. GO ---
  if (gameType === 'go') {
    const color: 'black' | 'white' = prev.turn === 'first' ? 'black' : 'white';
    const sideLabel = color === 'black' ? '黑棋' : '白棋';
    const move = nextPly >= 110 ? null : pickSpectateGoMove(prev.goBoard, color, prev.goKoHash, prev.ply);

    if (!move) {
      const passes = prev.goConsecutivePasses + 1;
      if (passes >= 2 || nextPly >= 110) {
        const sc = computeGoScore(prev.goBoard);
        const blackWins = sc.blackTotal > sc.whiteTotal;
        const winner = blackWins ? 'first' : 'second';
        return {
          ...prev,
          finished: true,
          winner,
          lastSeal: { title: '終局數地', tone: 'royal' },
          statusText: `終局數地！黑 ${sc.blackTotal.toFixed(1)} 目 vs 白 ${sc.whiteTotal.toFixed(1)} 目（含貼目），${
            blackWins ? '黑棋勝！' : '白棋勝！'
          }`,
          lastSfx: 'win',
        };
      }
      return {
        ...prev,
        ply: nextPly,
        turn: prev.turn === 'first' ? 'second' : 'first',
        goConsecutivePasses: passes,
        lastTrail: null,
        lastSeal: null,
        statusText: `${sideLabel}選擇停一手（Pass）。`,
        lastSfx: 'move',
        logs: [...prev.logs, { ply: nextPly, side: prev.turn, sideLabel, notation: '停一手' }],
      };
    }

    const res = tryPlaceGoStone(prev.goBoard, move.r, move.c, color, prev.goKoHash);
    const coord = formatGoCoord(move.r, move.c);
    return {
      ...prev,
      ply: nextPly,
      turn: prev.turn === 'first' ? 'second' : 'first',
      goBoard: res.board,
      goKoHash: res.capturedCount === 1 ? res.boardHash : null,
      goConsecutivePasses: 0,
      lastTrail: {
        kind: 'place',
        fromR: move.r,
        fromC: move.c,
        toR: move.r,
        toC: move.c,
        isCapture: res.capturedCount > 0,
        affectedCoords: res.capturedPositions,
      },
      lastSeal: res.capturedCount >= 2 ? { title: '提子', tone: 'capture' } : null,
      lastSfx: res.capturedCount > 0 ? 'capture' : 'move',
      statusText:
        res.capturedCount > 0
          ? `${sideLabel}落子 ${coord}，提吃 ${res.capturedCount} 顆敵子！`
          : `${sideLabel}落子 ${coord}。`,
      logs: [
        ...prev.logs,
        {
          ply: nextPly,
          side: prev.turn,
          sideLabel,
          notation: coord,
          note: res.capturedCount > 0 ? `提 ${res.capturedCount} 子` : undefined,
        },
      ],
    };
  }

  // --- 8. GOMOKU ---
  const side: 'black' | 'white' = prev.turn === 'first' ? 'black' : 'white';
  const sideLabel = side === 'black' ? '黑棋' : '白棋';
  const move = pickSpectateGomokuMove(prev.gomokuBoard, side);
  if (!move) {
    return {
      ...prev,
      finished: true,
      winner: 'draw',
      lastSeal: { title: '和局', tone: 'royal' },
      statusText: '棋盤已滿，雙方平手！',
      lastSfx: 'win',
    };
  }
  const nextBoard = cloneGomokuBoard(prev.gomokuBoard);
  nextBoard[move.r][move.c] = side;
  const winLine = findGomokuWinLine(nextBoard, move.r, move.c, side);
  const full = isGomokuBoardFull(nextBoard);
  const coord = formatGomokuCoord(move.r, move.c);

  return {
    ...prev,
    ply: nextPly,
    turn: prev.turn === 'first' ? 'second' : 'first',
    gomokuBoard: nextBoard,
    gomokuWinLine: winLine,
    finished: Boolean(winLine) || full,
    winner: winLine ? prev.turn : full ? 'draw' : null,
    lastTrail: {
      kind: 'place',
      fromR: move.r,
      fromC: move.c,
      toR: move.r,
      toC: move.c,
      isCapture: false,
    },
    lastSeal: winLine ? { title: '五連珠', tone: 'royal' } : null,
    lastSfx: winLine ? 'win' : 'move',
    statusText: winLine
      ? `${sideLabel}落子 ${coord}，率先連成五子獲勝！`
      : full
      ? '棋盤已滿，和局收場。'
      : `${sideLabel}落子 ${coord}。`,
    logs: [
      ...prev.logs,
      {
        ply: nextPly,
        side: prev.turn,
        sideLabel,
        notation: coord,
        note: winLine ? '五連珠' : undefined,
      },
    ],
  };
}

// =========================================================================
// RENDERING PROJECTIONS
// =========================================================================

export function getSpectatePieces(state: SpectateMatchState): DemoPiece[] {
  const { gameType } = state;
  if (gameType === 'xiangqi') {
    const out: DemoPiece[] = [];
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = state.xqBoard[r][c];
        if (p) out.push({ id: `sp-xq-${r}-${c}`, r, c, label: XQ_LABELS[p.side][p.type], side: p.side });
      }
    }
    return out;
  }
  if (gameType === 'chess') {
    const out: DemoPiece[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.chessState.board[r][c];
        if (p) {
          const side = p.color === 'w' ? 'white' : 'black';
          out.push({
            id: `sp-ch-${r}-${c}`,
            r,
            c,
            label: CHESS_SYMBOL_MAP[p.type][side],
            side,
            chessType: p.type,
          });
        }
      }
    }
    return out;
  }
  if (gameType === 'shogi') {
    const out: DemoPiece[] = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const p = state.shogiBoard[r][c];
        if (p) {
          out.push({
            id: `sp-sg-${r}-${c}`,
            r,
            c,
            label: getShogiPieceLabel(p),
            side: p.side === 'sente' ? 'red' : 'black',
            promoted: p.promoted,
          });
        }
      }
    }
    return out;
  }
  if (gameType === 'checkers') {
    const out: DemoPiece[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.checkersBoard[r][c];
        if (p) out.push({ id: `sp-ck-${r}-${c}`, r, c, label: '', side: p.side, king: p.king });
      }
    }
    return out;
  }
  if (gameType === 'dark-chess') {
    const out: DemoPiece[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.dcBoard[r][c];
        if (p) {
          if (!p.revealed) {
            // Strict anti-cheat: never expose unrevealed Dark Chess identity or side to spectator render layer
            out.push({
              id: p.id,
              r,
              c,
              label: '',
              side: 'black',
              hidden: true,
            });
          } else {
            out.push({
              id: p.id,
              r,
              c,
              label: XQ_LABELS[p.side][p.type],
              side: p.side,
              hidden: false,
            });
          }
        }
      }
    }
    return out;
  }
  if (gameType === 'othello') {
    const out: DemoPiece[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const s = state.othelloBoard[r][c];
        if (s) out.push({ id: `sp-ot-${r}-${c}`, r, c, label: '', side: s });
      }
    }
    return out;
  }
  if (gameType === 'go') {
    const out: DemoPiece[] = [];
    for (let r = 0; r < 13; r++) {
      for (let c = 0; c < 13; c++) {
        const s = state.goBoard[r][c];
        if (s) out.push({ id: `sp-go-${r}-${c}`, r, c, label: '', side: s });
      }
    }
    return out;
  }
  const out: DemoPiece[] = [];
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const s = state.gomokuBoard[r][c];
      if (s) out.push({ id: `sp-gm-${r}-${c}`, r, c, label: '', side: s });
    }
  }
  return out;
}

export interface SpectateThreatMarker {
  r: number;
  c: number;
  label: string;
  attackers: { r: number; c: number }[];
  groupStones?: { r: number; c: number }[];
}

export function getSpectateCheckRings(
  state: SpectateMatchState
): SpectateThreatMarker[] {
  const rings: SpectateThreatMarker[] = [];
  if (state.gameType === 'xiangqi') {
    for (const side of ['red', 'black'] as const) {
      if (isXqKingInCheck(state.xqBoard, side)) {
        const attackers = getXiangqiCheckingAttackers(state.xqBoard, side);
        for (let r = 0; r < 10; r++) {
          for (let c = 0; c < 9; c++) {
            const p = state.xqBoard[r][c];
            if (p && p.side === side && p.type === 'king') {
              rings.push({ r, c, label: '將軍!', attackers });
            }
          }
        }
      }
    }
  } else if (state.gameType === 'chess') {
    for (const color of ['w', 'b'] as const) {
      if (isChessKingInCheck(state.chessState.board, color)) {
        const attackers = getChessCheckingAttackers(state.chessState, color);
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = state.chessState.board[r][c];
            if (p && p.color === color && p.type === 'k') {
              rings.push({ r, c, label: '將軍!', attackers });
            }
          }
        }
      }
    }
  } else if (state.gameType === 'shogi') {
    for (const side of ['sente', 'gote'] as const) {
      if (isShogiKingInCheck(state.shogiBoard, side)) {
        const kp = findShogiKing(state.shogiBoard, side);
        const attackers = getShogiCheckingAttackers(state.shogiBoard, side);
        if (kp) rings.push({ r: kp.r, c: kp.c, label: '王手!', attackers });
      }
    }
  } else if (state.gameType === 'go' && !state.finished) {
    // Highlight endangered 1-liberty groups for the side to move (Atari / 叫吃)
    const activeColor: 'black' | 'white' = state.turn === 'first' ? 'black' : 'white';
    const visited = new Set<string>();
    for (let r = 0; r < 13 && rings.length < 3; r++) {
      for (let c = 0; c < 13 && rings.length < 3; c++) {
        if (state.goBoard[r][c] !== activeColor) continue;
        const key = `${r},${c}`;
        if (visited.has(key)) continue;
        const grp = getGroupAndLiberties(state.goBoard, r, c);
        for (const s of grp.stones) visited.add(`${s.r},${s.c}`);
        if (grp.liberties === 1 && grp.stones.length >= 2) {
          rings.push({
            r: grp.stones[0].r,
            c: grp.stones[0].c,
            label: '叫吃!',
            attackers: [],
            groupStones: grp.stones.map((s) => ({ r: s.r, c: s.c })),
          });
        }
      }
    }
  } else if (state.gameType === 'gomoku' && !state.finished) {
    // Highlight immediate 5-in-a-row threat points of the side that just moved
    const prevMover: 'black' | 'white' = state.turn === 'first' ? 'white' : 'black';
    const lethal = findGomokuImmediateWinPoints(state.gomokuBoard, prevMover).slice(0, 2);
    for (const pt of lethal) {
      rings.push({ r: pt.r, c: pt.c, label: '必擋!', attackers: [] });
    }
  }
  return rings;
}

export function getSpectateScoreSummary(state: SpectateMatchState): string {
  if (state.gameType === 'othello') {
    const c = countOthelloDiscs(state.othelloBoard);
    return `黑 ${c.black} 子 · 白 ${c.white} 子`;
  }
  if (state.gameType === 'checkers') {
    const c = countCheckersPieces(state.checkersBoard);
    return `白棋剩 ${c.white} 顆 · 黑棋剩 ${c.black} 顆`;
  }
  if (state.gameType === 'dark-chess') {
    // Public board counts only — never leak hidden piece colors
    let revealed = 0;
    let hidden = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.dcBoard[r][c];
        if (!p) continue;
        if (p.revealed) revealed++;
        else hidden++;
      }
    }
    return `明子 ${revealed} 顆 · 蓋牌 ${hidden} 顆`;
  }
  if (state.gameType === 'go') {
    const sc = computeGoScore(state.goBoard);
    return `形勢估算：黑 ${sc.blackTotal.toFixed(1)} 目 · 白 ${sc.whiteTotal.toFixed(1)} 目`;
  }
  return `已進行 ${state.ply} 手`;
}

export interface SpectateAdvantage {
  /** Win probability for the bottom / first-mover player (0..100). */
  firstWinPct: number;
  /** Win probability for the top / second-mover player (0..100). */
  secondWinPct: number;
  /** Compact Traditional Chinese evaluation descriptor. */
  label: string;
  leadingSide: 'first' | 'second' | 'even';
}

function scoreToAdvantage(
  diff: number,
  scale: number,
  firstName: string,
  secondName: string
): SpectateAdvantage {
  const rawPct = 100 / (1 + Math.exp(-diff / scale));
  const firstWinPct = Math.max(6, Math.min(94, Math.round(rawPct)));
  const secondWinPct = 100 - firstWinPct;

  if (Math.abs(firstWinPct - 50) <= 3) {
    return { firstWinPct, secondWinPct, label: '勢均力敵', leadingSide: 'even' };
  }
  const leadFirst = firstWinPct > 50;
  const leadName = leadFirst ? firstName : secondName;
  const margin = Math.abs(firstWinPct - 50);
  const tier = margin >= 24 ? '大優' : margin >= 12 ? '優勢' : '微優';
  return {
    firstWinPct,
    secondWinPct,
    label: `${leadName}${tier}`,
    leadingSide: leadFirst ? 'first' : 'second',
  };
}

const DC_PUBLIC_VAL: Record<XqType, number> = {
  king: 650,
  advisor: 430,
  elephant: 310,
  rook: 240,
  horse: 175,
  cannon: 270,
  pawn: 115,
};

/**
 * Computes a live position-aware advantage bar (first-mover vs second-mover win probability).
 * For Dark Chess, strictly evaluates ONLY revealed pieces on the board (zero peeking).
 */
export function evaluateSpectateAdvantage(state: SpectateMatchState): SpectateAdvantage {
  const sideNames: Record<GameType, [string, string]> = {
    xiangqi: ['紅方', '黑方'],
    chess: ['白方', '黑方'],
    shogi: ['先手', '後手'],
    checkers: ['白棋', '黑棋'],
    othello: ['黑棋', '白棋'],
    go: ['黑棋', '白棋'],
    gomoku: ['黑棋', '白棋'],
    'dark-chess':
      state.dcFirstSide === 'black'
        ? ['黑方', '紅方']
        : state.dcFirstSide === 'red'
        ? ['紅方', '黑方']
        : ['先手', '後手'],
  };
  const [firstName, secondName] = sideNames[state.gameType];

  if (state.finished) {
    if (state.winner === 'first') {
      return { firstWinPct: 100, secondWinPct: 0, label: `${firstName}勝局`, leadingSide: 'first' };
    }
    if (state.winner === 'second') {
      return { firstWinPct: 0, secondWinPct: 100, label: `${secondName}勝局`, leadingSide: 'second' };
    }
    return { firstWinPct: 50, secondWinPct: 50, label: '和局收場', leadingSide: 'even' };
  }

  if (state.gameType === 'xiangqi') {
    let diff = 18; // Slight first-mover tempo
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = state.xqBoard[r][c];
        if (!p || p.type === 'king') continue;
        let val = XQ_VAL[p.type];
        if (p.type === 'pawn') {
          const crossed = p.side === 'red' ? r <= 4 : r >= 5;
          if (crossed) val += 55;
        }
        val += (4 - Math.abs(c - 4)) * 5;
        diff += p.side === 'red' ? val : -val;
      }
    }
    if (isXqKingInCheck(state.xqBoard, 'black')) diff += 140;
    if (isXqKingInCheck(state.xqBoard, 'red')) diff -= 140;
    return scoreToAdvantage(diff, 520, firstName, secondName);
  }

  if (state.gameType === 'chess') {
    let diff = 22;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.chessState.board[r][c];
        if (!p || p.type === 'k') continue;
        const centerBonus = (3.5 - Math.abs(r - 3.5)) * 6 + (3.5 - Math.abs(c - 3.5)) * 6;
        const val = CHESS_VAL[p.type] + centerBonus;
        diff += p.color === 'w' ? val : -val;
      }
    }
    if (isChessKingInCheck(state.chessState.board, 'b')) diff += 110;
    if (isChessKingInCheck(state.chessState.board, 'w')) diff -= 110;
    return scoreToAdvantage(diff, 460, firstName, secondName);
  }

  if (state.gameType === 'shogi') {
    let diff = 20;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const p = state.shogiBoard[r][c];
        if (!p || p.type === 'K') continue;
        const val = SHOGI_VAL[p.type] + (p.promoted ? 180 : 0);
        diff += p.side === 'sente' ? val : -val;
      }
    }
    (Object.keys(state.shogiHands.sente) as Exclude<ShogiPieceType, 'K'>[]).forEach((k) => {
      diff += (state.shogiHands.sente[k] ?? 0) * (SHOGI_VAL[k] * 1.05);
    });
    (Object.keys(state.shogiHands.gote) as Exclude<ShogiPieceType, 'K'>[]).forEach((k) => {
      diff -= (state.shogiHands.gote[k] ?? 0) * (SHOGI_VAL[k] * 1.05);
    });
    if (isShogiKingInCheck(state.shogiBoard, 'gote')) diff += 150;
    if (isShogiKingInCheck(state.shogiBoard, 'sente')) diff -= 150;
    return scoreToAdvantage(diff, 620, firstName, secondName);
  }

  if (state.gameType === 'checkers') {
    let diff = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.checkersBoard[r][c];
        if (!p) continue;
        const advance = p.side === 'white' ? 7 - r : r;
        const val = (p.king ? 195 : 100) + advance * 5;
        diff += p.side === 'white' ? val : -val;
      }
    }
    return scoreToAdvantage(diff, 220, firstName, secondName);
  }

  if (state.gameType === 'othello') {
    const counts = countOthelloDiscs(state.othelloBoard);
    const blackMobility = getLegalOthelloMoves(state.othelloBoard, 'black').length;
    const whiteMobility = getLegalOthelloMoves(state.othelloBoard, 'white').length;
    let corners = 0;
    for (const [r, c] of [
      [0, 0],
      [0, 7],
      [7, 0],
      [7, 7],
    ]) {
      if (state.othelloBoard[r][c] === 'black') corners += 18;
      else if (state.othelloBoard[r][c] === 'white') corners -= 18;
    }
    const diff = (counts.black - counts.white) * 2.2 + (blackMobility - whiteMobility) * 4 + corners;
    return scoreToAdvantage(diff, 26, firstName, secondName);
  }

  if (state.gameType === 'go') {
    const sc = computeGoScore(state.goBoard);
    const diff = sc.blackTotal - sc.whiteTotal;
    return scoreToAdvantage(diff, 14, firstName, secondName);
  }

  if (state.gameType === 'dark-chess') {
    // STRICT ANTI-CHEAT: only inspect already-revealed pieces!
    if (!state.dcFirstSide) {
      return { firstWinPct: 50, secondWinPct: 50, label: '開局未明', leadingSide: 'even' };
    }
    let redScore = 0;
    let blackScore = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.dcBoard[r][c];
        if (!p || !p.revealed) continue;
        const v = DC_PUBLIC_VAL[p.type];
        if (p.side === 'red') redScore += v;
        else blackScore += v;
      }
    }
    const diff = state.dcFirstSide === 'red' ? redScore - blackScore : blackScore - redScore;
    return scoreToAdvantage(diff, 420, firstName, secondName);
  }

  // Gomoku: evaluate highest tactical threat potential on open intersections
  let blackBest = 0;
  let whiteBest = 0;
  let blackSum = 0;
  let whiteSum = 0;
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      if (state.gomokuBoard[r][c] !== null) continue;
      let near = false;
      for (let dr = -1; dr <= 1 && !near; dr++) {
        for (let dc = -1; dc <= 1 && !near; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < 15 && nc >= 0 && nc < 15 && state.gomokuBoard[nr][nc] !== null) {
            near = true;
          }
        }
      }
      if (!near) continue;
      const bs = scoreGomokuPoint(state.gomokuBoard, r, c, 'black');
      const ws = scoreGomokuPoint(state.gomokuBoard, r, c, 'white');
      if (bs > blackBest) blackBest = bs;
      if (ws > whiteBest) whiteBest = ws;
      blackSum += Math.min(bs, 3000);
      whiteSum += Math.min(ws, 3000);
    }
  }
  const tempo = state.turn === 'first' ? 180 : -180;
  const diff = (blackBest - whiteBest) * 0.45 + (blackSum - whiteSum) * 0.12 + tempo;
  return scoreToAdvantage(diff, 1400, firstName, secondName);
}
