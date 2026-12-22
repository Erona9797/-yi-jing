import {
  pickMoveWithSkill,
  resolveRankBandByElo,
  type BotRankBand,
  type BotSkillProfile,
} from '../utils/botBehavior';

export type OthelloSide = 'black' | 'white'; // black = player (moves first), white = AI
export type OthelloBoard = (OthelloSide | null)[][];

export interface OthelloPos {
  r: number;
  c: number;
}

export interface OthelloMoveOption {
  r: number;
  c: number;
  flips: OthelloPos[];
}

export const OTHELLO_SIZE = 8;

const DIRS: [number, number][] = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

// Classic Othello positional weights (corners = gold, X-squares = danger)
const POS_WEIGHTS: number[][] = [
  [120, -25, 22, 8, 8, 22, -25, 120],
  [-25, -45, -4, -3, -3, -4, -45, -25],
  [22, -4, 15, 4, 4, 15, -4, 22],
  [8, -3, 4, 2, 2, 4, -3, 8],
  [8, -3, 4, 2, 2, 4, -3, 8],
  [22, -4, 15, 4, 4, 15, -4, 22],
  [-25, -45, -4, -3, -3, -4, -45, -25],
  [120, -25, 22, 8, 8, 22, -25, 120],
];

export function createInitialOthelloBoard(): OthelloBoard {
  const b: OthelloBoard = Array.from({ length: OTHELLO_SIZE }, () =>
    Array.from({ length: OTHELLO_SIZE }, () => null)
  );
  b[3][3] = 'white';
  b[3][4] = 'black';
  b[4][3] = 'black';
  b[4][4] = 'white';
  return b;
}

export function cloneOthelloBoard(board: OthelloBoard): OthelloBoard {
  return board.map((row) => [...row]);
}

export function getFlipsForMove(
  board: OthelloBoard,
  r: number,
  c: number,
  side: OthelloSide
): OthelloPos[] {
  if (board[r][c] !== null) return [];
  const opp: OthelloSide = side === 'black' ? 'white' : 'black';
  const allFlips: OthelloPos[] = [];

  for (const [dr, dc] of DIRS) {
    const line: OthelloPos[] = [];
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < OTHELLO_SIZE && nc >= 0 && nc < OTHELLO_SIZE) {
      const cell = board[nr][nc];
      if (cell === opp) {
        line.push({ r: nr, c: nc });
      } else if (cell === side) {
        if (line.length > 0) {
          allFlips.push(...line);
        }
        break;
      } else {
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return allFlips;
}

export function getLegalOthelloMoves(
  board: OthelloBoard,
  side: OthelloSide
): OthelloMoveOption[] {
  const moves: OthelloMoveOption[] = [];
  for (let r = 0; r < OTHELLO_SIZE; r++) {
    for (let c = 0; c < OTHELLO_SIZE; c++) {
      if (board[r][c] !== null) continue;
      const flips = getFlipsForMove(board, r, c, side);
      if (flips.length > 0) {
        moves.push({ r, c, flips });
      }
    }
  }
  return moves;
}

export function applyOthelloMove(
  board: OthelloBoard,
  r: number,
  c: number,
  side: OthelloSide
): { board: OthelloBoard; flips: OthelloPos[] } | null {
  const flips = getFlipsForMove(board, r, c, side);
  if (flips.length === 0) return null;
  const next = cloneOthelloBoard(board);
  next[r][c] = side;
  for (const pt of flips) {
    next[pt.r][pt.c] = side;
  }
  return { board: next, flips };
}

export function countOthelloDiscs(board: OthelloBoard): {
  black: number;
  white: number;
  empty: number;
} {
  let black = 0;
  let white = 0;
  let empty = 0;
  for (let r = 0; r < OTHELLO_SIZE; r++) {
    for (let c = 0; c < OTHELLO_SIZE; c++) {
      if (board[r][c] === 'black') black++;
      else if (board[r][c] === 'white') white++;
      else empty++;
    }
  }
  return { black, white, empty };
}

export function isOthelloCorner(r: number, c: number): boolean {
  return (r === 0 || r === 7) && (c === 0 || c === 7);
}

export function formatOthelloCoord(r: number, c: number): string {
  const cols = 'ABCDEFGH';
  return `${cols[c]}${r + 1}`;
}

function evaluateOthelloBoard(board: OthelloBoard): number {
  const counts = countOthelloDiscs(board);
  const whiteMoves = getLegalOthelloMoves(board, 'white');
  const blackMoves = getLegalOthelloMoves(board, 'black');

  // Terminal state check
  if (counts.empty === 0 || (whiteMoves.length === 0 && blackMoves.length === 0)) {
    const diff = counts.white - counts.black;
    return diff > 0 ? 10000 + diff * 50 : diff < 0 ? -10000 + diff * 50 : 0;
  }

  // Late endgame: pure disc count + corner dominance
  if (counts.empty <= 10) {
    let sc = (counts.white - counts.black) * 35;
    for (const [cr, cc] of [
      [0, 0],
      [0, 7],
      [7, 0],
      [7, 7],
    ]) {
      if (board[cr][cc] === 'white') sc += 90;
      else if (board[cr][cc] === 'black') sc -= 90;
    }
    return sc;
  }

  // Dynamic positional score + frontier disc penalty
  let posScore = 0;
  let whiteFrontier = 0;
  let blackFrontier = 0;

  for (let r = 0; r < OTHELLO_SIZE; r++) {
    for (let c = 0; c < OTHELLO_SIZE; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      let w = POS_WEIGHTS[r][c];

      // Once a corner is owned, adjacent C/X squares for that corner flip from danger to strong stability!
      if ((r <= 1 && c <= 1) && !(r === 0 && c === 0) && board[0][0] === cell) w = 22;
      if ((r <= 1 && c >= 6) && !(r === 0 && c === 7) && board[0][7] === cell) w = 22;
      if ((r >= 6 && c <= 1) && !(r === 7 && c === 0) && board[7][0] === cell) w = 22;
      if ((r >= 6 && c >= 6) && !(r === 7 && c === 7) && board[7][7] === cell) w = 22;

      posScore += cell === 'white' ? w : -w;

      // Frontier check: discs touching empty squares are easy for opponent to flip
      let isFrontier = false;
      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < OTHELLO_SIZE && nc >= 0 && nc < OTHELLO_SIZE && board[nr][nc] === null) {
          isFrontier = true;
          break;
        }
      }
      if (isFrontier) {
        if (cell === 'white') whiteFrontier++;
        else blackFrontier++;
      }
    }
  }

  // Mobility differential is king in Othello opening/midgame
  const mobilityScore = (whiteMoves.length - blackMoves.length) * 14;
  const frontierScore = (blackFrontier - whiteFrontier) * 7;

  // Immediate corner access threats
  let cornerAccess = 0;
  if (whiteMoves.some((m) => isOthelloCorner(m.r, m.c))) cornerAccess += 60;
  if (blackMoves.some((m) => isOthelloCorner(m.r, m.c))) cornerAccess -= 70;

  return posScore + mobilityScore + frontierScore + cornerAccess;
}

function othelloAlphaBeta(
  board: OthelloBoard,
  depth: number,
  side: OthelloSide,
  alpha: number,
  beta: number,
  passedLast: boolean,
  deadline: number
): number {
  if (depth === 0 || Date.now() >= deadline) {
    return evaluateOthelloBoard(board);
  }

  const moves = getLegalOthelloMoves(board, side);
  const opp: OthelloSide = side === 'white' ? 'black' : 'white';

  if (moves.length === 0) {
    if (passedLast) {
      return evaluateOthelloBoard(board);
    }
    return othelloAlphaBeta(board, depth - 1, opp, alpha, beta, true, deadline);
  }

  // Order corners first for sharp alpha-beta cutoffs
  moves.sort((a, b) => POS_WEIGHTS[b.r][b.c] - POS_WEIGHTS[a.r][a.c]);

  if (side === 'white') {
    let best = -Infinity;
    for (const mv of moves) {
      const res = applyOthelloMove(board, mv.r, mv.c, 'white');
      if (!res) continue;
      const val = othelloAlphaBeta(res.board, depth - 1, 'black', alpha, beta, false, deadline);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta || Date.now() >= deadline) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const mv of moves) {
      const res = applyOthelloMove(board, mv.r, mv.c, 'black');
      if (!res) continue;
      const val = othelloAlphaBeta(res.board, depth - 1, 'white', alpha, beta, false, deadline);
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (alpha >= beta || Date.now() >= deadline) break;
    }
    return best;
  }
}

export function evaluateOthelloBotAdvantage(board: OthelloBoard, aiSide: OthelloSide = 'white'): number {
  const { black, white, empty } = countOthelloDiscs(board);
  const oppSide: OthelloSide = aiSide === 'white' ? 'black' : 'white';
  const corners = [
    board[0][0],
    board[0][7],
    board[7][0],
    board[7][7],
  ];
  let cornerDiff = 0;
  for (const c of corners) {
    if (c === aiSide) cornerDiff += 1;
    else if (c === oppSide) cornerDiff -= 1;
  }
  const discDiff = aiSide === 'white' ? white - black : black - white;
  const discWeight = empty <= 16 ? 0.12 : 0.05;
  const raw = discDiff * discWeight + cornerDiff * 0.65;
  return Math.max(-3, Math.min(3, raw));
}

export function isOthelloBotSeverelyLost(board: OthelloBoard, aiSide: OthelloSide = 'white'): boolean {
  const { black, white, empty } = countOthelloDiscs(board);
  const moves = getLegalOthelloMoves(board, aiSide);
  const deficit = aiSide === 'white' ? black - white : white - black;
  return empty <= 10 && deficit >= 26 && moves.length <= 2;
}

export function pickAiOthelloMove(
  board: OthelloBoard,
  skill?: BotSkillProfile,
  aiSide: OthelloSide = 'white'
): OthelloMoveOption | null {
  const oppSide: OthelloSide = aiSide === 'white' ? 'black' : 'white';
  const moves = getLegalOthelloMoves(board, aiSide);
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  const { empty } = countOthelloDiscs(board);
  const band: BotRankBand = skill?.rankBand ?? resolveRankBandByElo(skill?.elo ?? 1500);

  // Classical Othello opening variety on the first 2 turns (Diagonal / Perpendicular / Parallel openings)
  if (empty >= 57 && moves.length >= 2 && (!skill || skill.useOpeningBook || Math.random() < 0.7)) {
    const safeOpenings = moves.filter((m) => POS_WEIGHTS[m.r][m.c] >= -4);
    if (safeOpenings.length >= 2) {
      return safeOpenings[Math.floor(Math.random() * safeOpenings.length)];
    }
  }

  const searchDepth =
    band === 'chukui'
      ? 2
      : band === 'buwang'
      ? 3
      : band === 'suoju'
      ? empty <= 10
        ? 5
        : 4
      : band === 'pozhen'
      ? empty <= 11
        ? 6
        : 5
      : band === 'duoshuai'
      ? empty <= 12
        ? 7
        : 5
      : band === 'guicai'
      ? empty <= 12
        ? 8
        : 5
      : band === 'zhonghu'
      ? empty <= 12
        ? 9
        : 6
      : empty <= 12
      ? 10
      : 6;

  const deadline = Date.now() + (band === 'chukui' || band === 'buwang' ? 90 : 210);
  moves.sort((a, b) => POS_WEIGHTS[b.r][b.c] - POS_WEIGHTS[a.r][a.c]);

  const ranked: { move: OthelloMoveOption; score: number }[] = [];
  const sign = aiSide === 'white' ? 1 : -1;

  for (const mv of moves) {
    const res = applyOthelloMove(board, mv.r, mv.c, aiSide);
    if (!res) continue;
    const rawWhitePerspective = othelloAlphaBeta(
      res.board,
      searchDepth,
      oppSide,
      -Infinity,
      Infinity,
      false,
      deadline
    );
    const raw = rawWhitePerspective * sign;
    const variety = empty > 14 && Math.abs(raw) < 5000 ? (Math.random() - 0.5) * 5 : 0;
    ranked.push({ move: mv, score: raw + variety });
  }

  ranked.sort((a, b) => b.score - a.score);
  return pickMoveWithSkill(ranked, skill, 45) ?? moves[0];
}
