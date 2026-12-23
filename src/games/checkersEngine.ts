import {
  pickMoveWithSkill,
  resolveRankBandByElo,
  type BotRankBand,
  type BotSkillProfile,
} from '../utils/botBehavior';

export type CheckersSide = 'white' | 'black'; // white = player (bottom, moves up), black = AI (top, moves down)

export interface CheckersPiece {
  side: CheckersSide;
  king: boolean;
}

export type CheckersBoard = (CheckersPiece | null)[][];

export interface CheckersPos {
  r: number;
  c: number;
}

export interface CheckersMove {
  from: CheckersPos;
  to: CheckersPos;
  captured?: CheckersPos;
  promoted?: boolean;
}

export const CHECKERS_SIZE = 8;

export function createInitialCheckersBoard(): CheckersBoard {
  const b: CheckersBoard = Array.from({ length: CHECKERS_SIZE }, () =>
    Array.from({ length: CHECKERS_SIZE }, () => null)
  );
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < CHECKERS_SIZE; c++) {
      if ((r + c) % 2 === 1) {
        b[r][c] = { side: 'black', king: false };
      }
    }
  }
  for (let r = 5; r < 8; r++) {
    for (let c = 0; c < CHECKERS_SIZE; c++) {
      if ((r + c) % 2 === 1) {
        b[r][c] = { side: 'white', king: false };
      }
    }
  }
  return b;
}

export function cloneCheckersBoard(board: CheckersBoard): CheckersBoard {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < CHECKERS_SIZE && c >= 0 && c < CHECKERS_SIZE;
}

function getMoveDirs(piece: CheckersPiece): [number, number][] {
  if (piece.king) {
    return [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
  }
  return piece.side === 'white'
    ? [
        [-1, -1],
        [-1, 1],
      ]
    : [
        [1, -1],
        [1, 1],
      ];
}

export function getCapturesForPiece(
  board: CheckersBoard,
  r: number,
  c: number
): CheckersMove[] {
  const piece = board[r][c];
  if (!piece) return [];
  const moves: CheckersMove[] = [];
  const dirs = getMoveDirs(piece);

  for (const [dr, dc] of dirs) {
    const mr = r + dr;
    const mc = c + dc;
    const lr = r + dr * 2;
    const lc = c + dc * 2;
    if (!inBounds(lr, lc)) continue;
    const mid = board[mr][mc];
    if (mid && mid.side !== piece.side && board[lr][lc] === null) {
      const promoted =
        !piece.king &&
        ((piece.side === 'white' && lr === 0) || (piece.side === 'black' && lr === 7));
      moves.push({
        from: { r, c },
        to: { r: lr, c: lc },
        captured: { r: mr, c: mc },
        promoted,
      });
    }
  }

  return moves;
}

export function getQuietMovesForPiece(
  board: CheckersBoard,
  r: number,
  c: number
): CheckersMove[] {
  const piece = board[r][c];
  if (!piece) return [];
  const moves: CheckersMove[] = [];
  const dirs = getMoveDirs(piece);

  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (!inBounds(nr, nc) || board[nr][nc] !== null) continue;
    const promoted =
      !piece.king &&
      ((piece.side === 'white' && nr === 0) || (piece.side === 'black' && nr === 7));
    moves.push({
      from: { r, c },
      to: { r: nr, c: nc },
      promoted,
    });
  }

  return moves;
}

/**
 * Standard mandatory-capture rule: if any capture exists for `side`
 * (or for `lockedPos` during a multi-jump chain), only captures are legal.
 */
export function getAllLegalCheckersMoves(
  board: CheckersBoard,
  side: CheckersSide,
  lockedPos?: CheckersPos | null
): CheckersMove[] {
  if (lockedPos) {
    return getCapturesForPiece(board, lockedPos.r, lockedPos.c);
  }

  const captures: CheckersMove[] = [];
  const quiet: CheckersMove[] = [];

  for (let r = 0; r < CHECKERS_SIZE; r++) {
    for (let c = 0; c < CHECKERS_SIZE; c++) {
      const p = board[r][c];
      if (!p || p.side !== side) continue;
      captures.push(...getCapturesForPiece(board, r, c));
      quiet.push(...getQuietMovesForPiece(board, r, c));
    }
  }

  return captures.length > 0 ? captures : quiet;
}

export function applyCheckersMove(
  board: CheckersBoard,
  move: CheckersMove
): {
  board: CheckersBoard;
  canContinueJump: boolean;
  crowned: boolean;
} {
  const next = cloneCheckersBoard(board);
  const piece = next[move.from.r][move.from.c];
  if (!piece) return { board: next, canContinueJump: false, crowned: false };

  next[move.from.r][move.from.c] = null;
  if (move.captured) {
    next[move.captured.r][move.captured.c] = null;
  }

  const crowned =
    !piece.king &&
    ((piece.side === 'white' && move.to.r === 0) ||
      (piece.side === 'black' && move.to.r === 7));

  next[move.to.r][move.to.c] = {
    side: piece.side,
    king: piece.king || crowned,
  };

  // Multi-jump continues only if a capture occurred AND piece was not just crowned
  const canContinueJump =
    Boolean(move.captured) &&
    !crowned &&
    getCapturesForPiece(next, move.to.r, move.to.c).length > 0;

  return { board: next, canContinueJump, crowned };
}

export function countCheckersPieces(board: CheckersBoard): {
  white: number;
  black: number;
  whiteKings: number;
  blackKings: number;
} {
  let white = 0;
  let black = 0;
  let whiteKings = 0;
  let blackKings = 0;
  for (let r = 0; r < CHECKERS_SIZE; r++) {
    for (let c = 0; c < CHECKERS_SIZE; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (p.side === 'white') {
        white++;
        if (p.king) whiteKings++;
      } else {
        black++;
        if (p.king) blackKings++;
      }
    }
  }
  return { white, black, whiteKings, blackKings };
}

export function formatCheckersNotation(move: CheckersMove): string {
  const cols = 'abcdefgh';
  const fromStr = `${cols[move.from.c]}${8 - move.from.r}`;
  const toStr = `${cols[move.to.c]}${8 - move.to.r}`;
  const sep = move.captured ? '×' : '→';
  return `${fromStr}${sep}${toStr}${move.promoted ? '👑' : ''}`;
}

function evaluateCheckersBoard(board: CheckersBoard): number {
  let score = 0; // positive favors black (AI)
  let blackCount = 0;
  let whiteCount = 0;

  for (let r = 0; r < CHECKERS_SIZE; r++) {
    for (let c = 0; c < CHECKERS_SIZE; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (p.side === 'black') blackCount++;
      else whiteCount++;

      const base = p.king ? 235 : 100;
      const adv = p.king ? 0 : p.side === 'black' ? r * 8 : (7 - r) * 8;
      // Central 4x4 box control is critical in Checkers
      const inCenterBox = r >= 2 && r <= 5 && c >= 2 && c <= 5;
      const center = inCenterBox ? 16 : (3.5 - Math.abs(3.5 - c)) * 4;
      const edgeSafe = c === 0 || c === 7 ? 9 : 0;
      // Keep back row guarded to block opponent from crowning Kings!
      const backRowGuard =
        !p.king && ((p.side === 'black' && r === 0) || (p.side === 'white' && r === 7))
          ? 22
          : 0;
      // Kings should stay active near center, not stuck in corners
      const kingCenter = p.king ? (3.5 - Math.abs(3.5 - r)) * 6 + (3.5 - Math.abs(3.5 - c)) * 6 : 0;

      const val = base + adv + center + edgeSafe + backRowGuard + kingCenter;
      score += p.side === 'black' ? val : -val;
    }
  }

  if (whiteCount === 0) return 50000;
  if (blackCount === 0) return -50000;

  return score;
}

function checkersAlphaBeta(
  board: CheckersBoard,
  depth: number,
  side: CheckersSide,
  alpha: number,
  beta: number,
  lockedPos: CheckersPos | null,
  deadline: number
): number {
  const moves = getAllLegalCheckersMoves(board, side, lockedPos);
  if (moves.length === 0) {
    return side === 'black' ? -40000 - depth * 100 : 40000 + depth * 100;
  }
  if (depth === 0 || Date.now() >= deadline) {
    return evaluateCheckersBoard(board);
  }

  const opp: CheckersSide = side === 'black' ? 'white' : 'black';

  if (side === 'black') {
    let best = -Infinity;
    for (const mv of moves) {
      const res = applyCheckersMove(board, mv);
      const nextSide = res.canContinueJump ? 'black' : opp;
      const nextLocked = res.canContinueJump ? mv.to : null;
      const nextDepth = res.canContinueJump ? depth : depth - 1;
      const val = checkersAlphaBeta(res.board, nextDepth, nextSide, alpha, beta, nextLocked, deadline);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta || Date.now() >= deadline) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const mv of moves) {
      const res = applyCheckersMove(board, mv);
      const nextSide = res.canContinueJump ? 'white' : opp;
      const nextLocked = res.canContinueJump ? mv.to : null;
      const nextDepth = res.canContinueJump ? depth : depth - 1;
      const val = checkersAlphaBeta(res.board, nextDepth, nextSide, alpha, beta, nextLocked, deadline);
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (alpha >= beta || Date.now() >= deadline) break;
    }
    return best;
  }
}

export function evaluateCheckersBotAdvantage(
  board: CheckersBoard,
  aiSide: CheckersSide = 'black'
): number {
  let wPower = 0;
  let bPower = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const w = p.king ? 2.2 : 1;
      if (p.side === 'white') wPower += w;
      else bPower += w;
    }
  }
  const diff = aiSide === 'black' ? bPower - wPower : wPower - bPower;
  return Math.max(-3, Math.min(3, diff * 0.45));
}

export function isCheckersBotSeverelyLost(
  board: CheckersBoard,
  aiSide: CheckersSide = 'black'
): boolean {
  let aiPower = 0;
  let oppPower = 0;
  let aiCount = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const w = p.king ? 2 : 1;
      if (p.side === aiSide) {
        aiPower += w;
        aiCount++;
      } else {
        oppPower += w;
      }
    }
  }
  return aiCount <= 1 && oppPower - aiPower >= 7;
}

export function pickAiCheckersMove(
  board: CheckersBoard,
  lockedPos?: CheckersPos | null,
  skill?: BotSkillProfile,
  aiSide: CheckersSide = 'black'
): CheckersMove | null {
  const oppSide: CheckersSide = aiSide === 'black' ? 'white' : 'black';
  const moves = getAllLegalCheckersMoves(board, aiSide, lockedPos ?? null);
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  const counts = countCheckersPieces(board);
  const totalPieces = counts.white + counts.black;
  const band: BotRankBand = skill?.rankBand ?? resolveRankBandByElo(skill?.elo ?? 1500);
  const searchDepth =
    band === 'chukui'
      ? 3
      : band === 'buwang'
      ? 4
      : band === 'suoju'
      ? 5
      : band === 'pozhen'
      ? 6
      : band === 'duoshuai'
      ? totalPieces <= 14
        ? 7
        : 6
      : band === 'guicai'
      ? 7
      : band === 'zhonghu'
      ? totalPieces <= 14
        ? 8
        : 7
      : totalPieces <= 16
      ? 8
      : 7;

  const deadline = Date.now() + (band === 'chukui' || band === 'buwang' ? 95 : 215);
  const ranked: { move: CheckersMove; score: number }[] = [];
  const isOpeningPhase = totalPieces === 24 && !moves[0].captured;
  const sign = aiSide === 'black' ? 1 : -1;

  for (const mv of moves) {
    const res = applyCheckersMove(board, mv);
    const nextSide: CheckersSide = res.canContinueJump ? aiSide : oppSide;
    const nextLocked = res.canContinueJump ? mv.to : null;
    const scBlackPerspective = checkersAlphaBeta(
      res.board,
      searchDepth,
      nextSide,
      -Infinity,
      Infinity,
      nextLocked,
      deadline
    );
    const sc = scBlackPerspective * sign;
    const variety =
      Math.abs(sc) < 20000
        ? (Math.random() - 0.5) * (isOpeningPhase ? 12 : 4)
        : 0;
    ranked.push({ move: mv, score: sc + variety });
  }

  ranked.sort((a, b) => b.score - a.score);
  return pickMoveWithSkill(ranked, skill, 45) ?? moves[0];
}
