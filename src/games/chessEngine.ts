import {
  pickMoveWithSkill,
  resolveRankBandByElo,
  type BotRankBand,
  type BotSkillProfile,
} from '../utils/botBehavior';

export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'p' | 'r' | 'n' | 'b' | 'q' | 'k';

export interface ChessPiece {
  color: ChessColor;
  type: ChessPieceType;
}

export type ChessBoard = (ChessPiece | null)[][]; // 8x8, row 0 is rank 8 (Black)

export interface ChessPos {
  r: number;
  c: number;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessState {
  board: ChessBoard;
  turn: ChessColor;
  castling: CastlingRights;
  enPassant: ChessPos | null;
}

export interface ChessMove {
  from: ChessPos;
  to: ChessPos;
  captured?: ChessPiece | null;
  isCastle?: 'K' | 'Q';
  isEnPassant?: boolean;
  promotion?: ChessPieceType;
}

const PIECE_VALUES: Record<ChessPieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

export function createInitialChessState(): ChessState {
  const back: ChessPieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: ChessBoard = Array.from({ length: 8 }, () => Array(8).fill(null));
  back.forEach((type, c) => {
    board[0][c] = { color: 'b', type };
    board[7][c] = { color: 'w', type };
  });
  for (let c = 0; c < 8; c++) {
    board[1][c] = { color: 'b', type: 'p' };
    board[6][c] = { color: 'w', type: 'p' };
  }
  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
  };
}

function cloneBoard(board: ChessBoard): ChessBoard {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function inBounds(r: number, c: number) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function isSquareAttacked(
  board: ChessBoard,
  targetR: number,
  targetC: number,
  byColor: ChessColor
): boolean {
  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = targetR + pawnDir;
    const pc = targetC + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === 'p') return true;
    }
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1],
    [-2, 1],
    [2, -1],
    [2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = targetR + dr;
    const nc = targetC + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = targetR + dr;
      const kc = targetC + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Orthogonal rays (rook/queen)
  const ortho = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const [dr, dc] of ortho) {
    let nr = targetR + dr;
    let nc = targetC + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // Diagonal rays (bishop/queen)
  const diag = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  for (const [dr, dc] of diag) {
    let nr = targetR + dr;
    let nc = targetC + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

export function isChessKingInCheck(board: ChessBoard, color: ChessColor): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') {
        return isSquareAttacked(board, r, c, color === 'w' ? 'b' : 'w');
      }
    }
  }
  return true;
}

export function getChessCheckingAttackers(state: ChessState, color: ChessColor): ChessPos[] {
  let kr = -1;
  let kc = -1;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (p && p.color === color && p.type === 'k') {
        kr = r;
        kc = c;
        break;
      }
    }
  }
  if (kr === -1) return [];
  const opp: ChessColor = color === 'w' ? 'b' : 'w';
  const attackers: ChessPos[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (p && p.color === opp) {
        const moves = getPseudoMovesForPiece(state, r, c);
        if (moves.some((m) => m.to.r === kr && m.to.c === kc)) {
          attackers.push({ r, c });
        }
      }
    }
  }
  return attackers;
}

export function getPseudoMovesForPiece(state: ChessState, r: number, c: number): ChessMove[] {
  const { board, castling, enPassant } = state;
  const piece = board[r][c];
  if (!piece) return [];
  const { color, type } = piece;
  const opp: ChessColor = color === 'w' ? 'b' : 'w';
  const moves: ChessMove[] = [];

  if (type === 'p') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const promoRow = color === 'w' ? 0 : 7;

    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push({
        from: { r, c },
        to: { r: r + dir, c },
        promotion: r + dir === promoRow ? 'q' : undefined,
      });
      if (r === startRow && !board[r + dir * 2][c]) {
        moves.push({ from: { r, c }, to: { r: r + dir * 2, c } });
      }
    }

    for (const dc of [-1, 1]) {
      const nr = r + dir;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = board[nr][nc];
      if (target && target.color === opp) {
        moves.push({
          from: { r, c },
          to: { r: nr, c: nc },
          captured: target,
          promotion: nr === promoRow ? 'q' : undefined,
        });
      } else if (enPassant && enPassant.r === nr && enPassant.c === nc) {
        moves.push({
          from: { r, c },
          to: { r: nr, c: nc },
          captured: board[r][nc],
          isEnPassant: true,
        });
      }
    }
  } else if (type === 'n') {
    const jumps = [
      [-2, -1],
      [-2, 1],
      [2, -1],
      [2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
    ];
    for (const [dr, dc] of jumps) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = board[nr][nc];
      if (!target || target.color === opp) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target });
      }
    }
  } else if (type === 'b' || type === 'r' || type === 'q') {
    const dirs: number[][] = [];
    if (type === 'b' || type === 'q') dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
    if (type === 'r' || type === 'q') dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc } });
        } else {
          if (target.color === opp) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  } else if (type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || target.color === opp) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target });
        }
      }
    }
    // Castling
    const homeRow = color === 'w' ? 7 : 0;
    if (r === homeRow && c === 4 && !isSquareAttacked(board, homeRow, 4, opp)) {
      const canK = color === 'w' ? castling.wK : castling.bK;
      const canQ = color === 'w' ? castling.wQ : castling.bQ;
      if (
        canK &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        board[homeRow][7]?.type === 'r' &&
        board[homeRow][7]?.color === color &&
        !isSquareAttacked(board, homeRow, 5, opp) &&
        !isSquareAttacked(board, homeRow, 6, opp)
      ) {
        moves.push({ from: { r, c }, to: { r: homeRow, c: 6 }, isCastle: 'K' });
      }
      if (
        canQ &&
        !board[homeRow][3] &&
        !board[homeRow][2] &&
        !board[homeRow][1] &&
        board[homeRow][0]?.type === 'r' &&
        board[homeRow][0]?.color === color &&
        !isSquareAttacked(board, homeRow, 3, opp) &&
        !isSquareAttacked(board, homeRow, 2, opp)
      ) {
        moves.push({ from: { r, c }, to: { r: homeRow, c: 2 }, isCastle: 'Q' });
      }
    }
  }

  return moves;
}

export function applyChessMove(state: ChessState, move: ChessMove): ChessState {
  const board = cloneBoard(state.board);
  const piece = board[move.from.r][move.from.c]!;
  board[move.from.r][move.from.c] = null;

  if (move.isEnPassant) {
    board[move.from.r][move.to.c] = null;
  }

  if (move.isCastle === 'K') {
    board[move.from.r][5] = board[move.from.r][7];
    board[move.from.r][7] = null;
  } else if (move.isCastle === 'Q') {
    board[move.from.r][3] = board[move.from.r][0];
    board[move.from.r][0] = null;
  }

  board[move.to.r][move.to.c] = move.promotion
    ? { color: piece.color, type: move.promotion }
    : piece;

  const castling: CastlingRights = { ...state.castling };
  if (piece.type === 'k') {
    if (piece.color === 'w') {
      castling.wK = false;
      castling.wQ = false;
    } else {
      castling.bK = false;
      castling.bQ = false;
    }
  }
  if (piece.type === 'r') {
    if (move.from.r === 7 && move.from.c === 0) castling.wQ = false;
    if (move.from.r === 7 && move.from.c === 7) castling.wK = false;
    if (move.from.r === 0 && move.from.c === 0) castling.bQ = false;
    if (move.from.r === 0 && move.from.c === 7) castling.bK = false;
  }
  if (move.to.r === 7 && move.to.c === 0) castling.wQ = false;
  if (move.to.r === 7 && move.to.c === 7) castling.wK = false;
  if (move.to.r === 0 && move.to.c === 0) castling.bQ = false;
  if (move.to.r === 0 && move.to.c === 7) castling.bK = false;

  let enPassant: ChessPos | null = null;
  if (piece.type === 'p' && Math.abs(move.to.r - move.from.r) === 2) {
    enPassant = { r: (move.from.r + move.to.r) / 2, c: move.from.c };
  }

  return {
    board,
    turn: state.turn === 'w' ? 'b' : 'w',
    castling,
    enPassant,
  };
}

export function getLegalChessMovesForSquare(state: ChessState, r: number, c: number): ChessMove[] {
  const piece = state.board[r][c];
  if (!piece || piece.color !== state.turn) return [];
  return getPseudoMovesForPiece(state, r, c).filter((m) => {
    const next = applyChessMove(state, m);
    return !isChessKingInCheck(next.board, piece.color);
  });
}

export function getAllLegalChessMoves(state: ChessState): ChessMove[] {
  const all: ChessMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (p && p.color === state.turn) {
        all.push(...getLegalChessMovesForSquare(state, r, c));
      }
    }
  }
  return all;
}

/**
 * FIDE dead-position / insufficient mating material check:
 * K vs K, K+B vs K, K+N vs K, or K+B vs K+B with bishops on same square color.
 */
export function isInsufficientChessMaterial(board: ChessBoard): boolean {
  const minors: { color: ChessColor; type: ChessPieceType; sqColor: number }[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.type === 'k') continue;
      if (p.type === 'p' || p.type === 'r' || p.type === 'q') return false;
      minors.push({ color: p.color, type: p.type, sqColor: (r + c) % 2 });
    }
  }
  if (minors.length <= 1) return true;
  if (
    minors.length === 2 &&
    minors[0].type === 'b' &&
    minors[1].type === 'b' &&
    minors[0].color !== minors[1].color &&
    minors[0].sqColor === minors[1].sqColor
  ) {
    return true;
  }
  return false;
}

// Piece-Square Tables from Black's perspective (row 0 = rank 8, row 7 = rank 1)
const CHESS_PAWN_PST: number[][] = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [0, 0, 0, 24, 24, 0, 0, 0],
  [5, 5, 12, 28, 28, 12, 5, 5],
  [12, 12, 22, 34, 34, 22, 12, 12],
  [50, 50, 50, 55, 55, 50, 50, 50],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const CHESS_KNIGHT_PST: number[][] = [
  [-45, -35, -25, -25, -25, -25, -35, -45],
  [-35, -15, 0, 5, 5, 0, -15, -35],
  [-25, 5, 14, 18, 18, 14, 5, -25],
  [-25, 4, 18, 24, 24, 18, 4, -25],
  [-25, 8, 18, 24, 24, 18, 8, -25],
  [-25, 6, 14, 18, 18, 14, 6, -25],
  [-35, -15, 0, 4, 4, 0, -15, -35],
  [-45, -35, -25, -25, -25, -25, -35, -45],
];

const CHESS_BISHOP_PST: number[][] = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-10, 10, 12, 12, 12, 12, 10, -10],
  [-10, 4, 12, 16, 16, 12, 4, -10],
  [-10, 8, 8, 16, 16, 8, 8, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 4, 0, 0, 0, 0, 4, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const CHESS_ROOK_PST: number[][] = [
  [0, 0, 4, 10, 10, 4, 0, 0],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [8, 14, 14, 14, 14, 14, 14, 8],
  [0, 0, 0, 6, 6, 0, 0, 0],
];

const CHESS_KING_MID_PST: number[][] = [
  [20, 32, 12, 0, 0, 12, 32, 20],
  [16, 18, 0, -5, -5, 0, 18, 16],
  [-12, -20, -20, -22, -22, -20, -20, -12],
  [-22, -30, -30, -38, -38, -30, -30, -22],
  [-30, -38, -38, -46, -46, -38, -38, -30],
  [-30, -38, -38, -46, -46, -38, -38, -30],
  [-30, -38, -38, -46, -46, -38, -38, -30],
  [-30, -38, -38, -46, -46, -38, -38, -30],
];

function evaluateChessBoard(board: ChessBoard): number {
  let score = 0;
  let blackBishops = 0;
  let whiteBishops = 0;
  let nonPawnMaterial = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== 'p' && p.type !== 'k') {
        nonPawnMaterial += PIECE_VALUES[p.type];
      }
    }
  }
  const isEndgame = nonPawnMaterial <= 2600;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const rr = p.color === 'b' ? r : 7 - r;
      let val = PIECE_VALUES[p.type];

      if (p.type === 'p') val += CHESS_PAWN_PST[rr][c];
      else if (p.type === 'n') val += CHESS_KNIGHT_PST[rr][c];
      else if (p.type === 'b') {
        val += CHESS_BISHOP_PST[rr][c];
        if (p.color === 'b') blackBishops++;
        else whiteBishops++;
      } else if (p.type === 'r') val += CHESS_ROOK_PST[rr][c];
      else if (p.type === 'q') {
        // Gentle center presence without reckless early queen sallies
        const dist = Math.abs(3.5 - r) + Math.abs(3.5 - c);
        val += Math.round((7 - dist) * 2.5);
      } else if (p.type === 'k') {
        if (isEndgame) {
          const centerDist = Math.abs(3.5 - r) + Math.abs(3.5 - c);
          val += Math.round((7 - centerDist) * 8);
        } else {
          val += CHESS_KING_MID_PST[rr][c];
        }
      }

      score += p.color === 'b' ? val : -val;
    }
  }

  if (blackBishops >= 2) score += 25;
  if (whiteBishops >= 2) score -= 25;

  return score;
}

function orderChessMoves(state: ChessState, moves: ChessMove[]): ChessMove[] {
  return moves.sort((a, b) => {
    const pa = state.board[a.from.r][a.from.c];
    const pb = state.board[b.from.r][b.from.c];
    const sa =
      (a.captured ? PIECE_VALUES[a.captured.type] * 10 - (pa ? PIECE_VALUES[pa.type] : 0) : 0) +
      (a.promotion ? 8500 : 0) +
      (a.isCastle ? 450 : 0);
    const sb =
      (b.captured ? PIECE_VALUES[b.captured.type] * 10 - (pb ? PIECE_VALUES[pb.type] : 0) : 0) +
      (b.promotion ? 8500 : 0) +
      (b.isCastle ? 450 : 0);
    return sb - sa;
  });
}

function getLegalChessCaptures(state: ChessState): ChessMove[] {
  const caps: ChessMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p || p.color !== state.turn) continue;
      const pseudo = getPseudoMovesForPiece(state, r, c);
      for (const m of pseudo) {
        if (!m.captured && !m.promotion) continue;
        const next = applyChessMove(state, m);
        if (!isChessKingInCheck(next.board, p.color)) {
          caps.push(m);
        }
      }
    }
  }
  return caps;
}

function chessQuiescence(
  state: ChessState,
  alpha: number,
  beta: number,
  qDepth: number,
  deadline: number
): number {
  const standPat = evaluateChessBoard(state.board);
  if (qDepth <= 0 || Date.now() >= deadline) return standPat;
  const maximizing = state.turn === 'b';

  if (maximizing) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    const caps = orderChessMoves(state, getLegalChessCaptures(state)).slice(0, 6);
    for (const mv of caps) {
      if (Date.now() >= deadline) break;
      const val = chessQuiescence(applyChessMove(state, mv), alpha, beta, qDepth - 1, deadline);
      if (val > alpha) alpha = val;
      if (alpha >= beta) break;
    }
    return alpha;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
    const caps = orderChessMoves(state, getLegalChessCaptures(state)).slice(0, 6);
    for (const mv of caps) {
      if (Date.now() >= deadline) break;
      const val = chessQuiescence(applyChessMove(state, mv), alpha, beta, qDepth - 1, deadline);
      if (val < beta) beta = val;
      if (alpha >= beta) break;
    }
    return beta;
  }
}

function chessAlphaBeta(
  state: ChessState,
  depth: number,
  alpha: number,
  beta: number,
  qDepth: number = 2,
  deadline: number = Infinity
): number {
  if (depth === 0 || Date.now() >= deadline) {
    return chessQuiescence(state, alpha, beta, qDepth, deadline);
  }
  const moves = getAllLegalChessMoves(state);
  const maximizing = state.turn === 'b';

  if (moves.length === 0) {
    if (isChessKingInCheck(state.board, state.turn)) {
      return maximizing ? -40000 - depth * 100 : 40000 + depth * 100;
    }
    return 0; // Stalemate
  }

  const ordered = orderChessMoves(state, moves);
  const capCount = ordered.filter((m) => m.captured || m.promotion || m.isCastle).length;
  const baseLimit = depth >= 3 ? 9 : depth >= 2 ? 16 : 13;
  const pruned = ordered.slice(0, Math.max(capCount + (depth >= 3 ? 4 : 7), baseLimit));

  if (maximizing) {
    let best = -Infinity;
    for (const mv of pruned) {
      const val = chessAlphaBeta(applyChessMove(state, mv), depth - 1, alpha, beta, qDepth, deadline);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta || Date.now() >= deadline) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const mv of pruned) {
      const val = chessAlphaBeta(applyChessMove(state, mv), depth - 1, alpha, beta, qDepth, deadline);
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (alpha >= beta || Date.now() >= deadline) break;
    }
    return best;
  }
}

function pickChessOpeningBookMove(
  state: ChessState,
  legal: ChessMove[],
  aiColor: ChessColor = state.turn
): ChessMove | null {
  const b = state.board;
  const findLegal = (fr: number, fc: number, tr: number, tc: number) =>
    legal.find((m) => m.from.r === fr && m.from.c === fc && m.to.r === tr && m.to.c === tc) ?? null;

  const sign = aiColor === 'b' ? 1 : -1;
  const isSafeBookMove = (mv: ChessMove): boolean => {
    const next = applyChessMove(state, mv);
    const val = chessAlphaBeta(next, 1, -Infinity, Infinity, 1) * sign;
    return val > evaluateChessBoard(state.board) * sign - 85;
  };

  type ChessPlan = [number, number, number, number][];

  if (aiColor === 'w') {
    let developed = 0;
    if (!b[7][1] || b[7][1]?.type !== 'n') developed++;
    if (!b[7][6] || b[7][6]?.type !== 'n') developed++;
    if (!b[7][2] || b[7][2]?.type !== 'b') developed++;
    if (!b[7][5] || b[7][5]?.type !== 'b') developed++;
    if (developed >= 3 && !state.castling.wK) return null;

    const hasWhiteE4 = b[4][4]?.color === 'w' && b[4][4]?.type === 'p';
    const hasWhiteD4 = b[4][3]?.color === 'w' && b[4][3]?.type === 'p';
    const hasWhiteC4 = b[4][2]?.color === 'w' && b[4][2]?.type === 'p';

    const italianGame: ChessPlan = [
      [6, 4, 4, 4], // e4
      [7, 6, 5, 5], // Nf3
      [7, 5, 4, 2], // Bc4
      [6, 3, 5, 3], // d3
      [7, 4, 7, 6], // O-O
      [7, 1, 5, 2], // Nc3
    ];
    const ruyLopez: ChessPlan = [
      [6, 4, 4, 4], // e4
      [7, 6, 5, 5], // Nf3
      [7, 5, 3, 1], // Bb5
      [7, 4, 7, 6], // O-O
      [6, 3, 5, 3], // d3
      [7, 1, 5, 2], // Nc3
    ];
    const queensGambit: ChessPlan = [
      [6, 3, 4, 3], // d4
      [6, 2, 4, 2], // c4
      [7, 1, 5, 2], // Nc3
      [7, 6, 5, 5], // Nf3
      [6, 4, 5, 4], // e3
      [7, 5, 5, 3], // Bd3
      [7, 4, 7, 6], // O-O
    ];
    const londonSystem: ChessPlan = [
      [6, 3, 4, 3], // d4
      [7, 2, 4, 5], // Bf4
      [6, 4, 5, 4], // e3
      [7, 6, 5, 5], // Nf3
      [7, 5, 5, 3], // Bd3
      [7, 4, 7, 6], // O-O
    ];
    const englishOpening: ChessPlan = [
      [6, 2, 4, 2], // c4
      [7, 1, 5, 2], // Nc3
      [6, 6, 5, 6], // g3
      [7, 5, 6, 6], // Bg2
      [7, 6, 5, 5], // Nf3
      [7, 4, 7, 6], // O-O
    ];

    let plans: ChessPlan[];
    if (hasWhiteE4) plans = [italianGame, ruyLopez];
    else if (hasWhiteD4) plans = [queensGambit, londonSystem];
    else if (hasWhiteC4) plans = [englishOpening];
    else plans = [italianGame, ruyLopez, queensGambit, londonSystem, englishOpening];

    const shuffled = [...plans].sort(() => Math.random() - 0.5);
    for (const plan of shuffled) {
      for (const [fr, fc, tr, tc] of plan) {
        const mv = findLegal(fr, fc, tr, tc);
        if (mv && isSafeBookMove(mv)) return mv;
      }
    }
    return null;
  }

  // Count developed black pieces (knights/bishops moved off row 0)
  let developed = 0;
  if (!b[0][1] || b[0][1]?.type !== 'n') developed++;
  if (!b[0][6] || b[0][6]?.type !== 'n') developed++;
  if (!b[0][2] || b[0][2]?.type !== 'b') developed++;
  if (!b[0][5] || b[0][5]?.type !== 'b') developed++;
  if (developed >= 3 && !state.castling.bK) return null;

  const whiteE4 = b[4][4]?.color === 'w' && b[4][4]?.type === 'p';
  const whiteD4 = b[4][3]?.color === 'w' && b[4][3]?.type === 'p';

  const hasBlackC5 = b[3][2]?.color === 'b' && b[3][2]?.type === 'p';
  const hasBlackE6 = b[2][4]?.color === 'b' && b[2][4]?.type === 'p';
  const hasBlackC6 = b[2][2]?.color === 'b' && b[2][2]?.type === 'p';
  const hasBlackE5 = b[3][4]?.color === 'b' && b[3][4]?.type === 'p';
  const hasBlackD5 = b[3][3]?.color === 'b' && b[3][3]?.type === 'p';
  const hasBlackG6 = b[2][6]?.color === 'b' && b[2][6]?.type === 'p';
  const hasBlackB6 = b[2][1]?.color === 'b' && b[2][1]?.type === 'p';

  let plans: ChessPlan[] = [];

  if (whiteE4) {
    const sicilianDragon: ChessPlan = [
      [1, 2, 3, 2],
      [1, 3, 2, 3],
      [0, 6, 2, 5],
      [0, 1, 2, 2],
      [1, 6, 2, 6],
      [0, 5, 1, 6],
      [0, 4, 0, 6],
    ];
    const sicilianClassical: ChessPlan = [
      [1, 2, 3, 2],
      [0, 1, 2, 2],
      [1, 4, 2, 4],
      [0, 6, 2, 5],
      [0, 5, 1, 4],
      [0, 4, 0, 6],
    ];
    const frenchDefense: ChessPlan = [
      [1, 4, 2, 4],
      [1, 3, 3, 3],
      [0, 6, 2, 5],
      [1, 2, 3, 2],
      [0, 1, 2, 2],
      [0, 5, 1, 4],
      [0, 4, 0, 6],
    ];
    const caroKann: ChessPlan = [
      [1, 2, 2, 2],
      [1, 3, 3, 3],
      [1, 4, 2, 4],
      [0, 6, 2, 5],
      [0, 5, 1, 4],
      [0, 4, 0, 6],
    ];
    const openItalian: ChessPlan = [
      [1, 4, 3, 4],
      [0, 1, 2, 2],
      [0, 5, 3, 2],
      [0, 6, 2, 5],
      [0, 4, 0, 6],
    ];
    const openTwoKnights: ChessPlan = [
      [1, 4, 3, 4],
      [0, 1, 2, 2],
      [0, 6, 2, 5],
      [0, 5, 1, 4],
      [0, 4, 0, 6],
    ];
    const pircModern: ChessPlan = [
      [1, 3, 2, 3],
      [0, 6, 2, 5],
      [1, 6, 2, 6],
      [0, 5, 1, 6],
      [0, 4, 0, 6],
    ];

    if (hasBlackC5) plans = [sicilianDragon, sicilianClassical];
    else if (hasBlackE6) plans = [frenchDefense];
    else if (hasBlackC6) plans = [caroKann];
    else if (hasBlackE5) plans = [openItalian, openTwoKnights];
    else if (hasBlackG6) plans = [pircModern];
    else plans = [sicilianDragon, sicilianClassical, frenchDefense, caroKann, openItalian, openTwoKnights, pircModern];
  } else if (whiteD4) {
    const qgd: ChessPlan = [
      [1, 3, 3, 3],
      [1, 4, 2, 4],
      [0, 6, 2, 5],
      [0, 5, 1, 4],
      [0, 4, 0, 6],
      [1, 2, 3, 2],
    ];
    const kingsIndian: ChessPlan = [
      [0, 6, 2, 5],
      [1, 6, 2, 6],
      [0, 5, 1, 6],
      [1, 3, 2, 3],
      [0, 4, 0, 6],
      [1, 4, 3, 4],
    ];
    const slavDefense: ChessPlan = [
      [1, 3, 3, 3],
      [1, 2, 2, 2],
      [0, 6, 2, 5],
      [1, 4, 2, 4],
      [0, 5, 2, 3],
      [0, 4, 0, 6],
    ];
    const queensIndian: ChessPlan = [
      [0, 6, 2, 5],
      [1, 4, 2, 4],
      [1, 1, 2, 1],
      [0, 2, 1, 1],
      [0, 5, 1, 4],
      [0, 4, 0, 6],
    ];

    if (hasBlackG6) plans = [kingsIndian];
    else if (hasBlackB6) plans = [queensIndian];
    else if (hasBlackC6) plans = [slavDefense];
    else if (hasBlackD5) plans = [qgd, slavDefense];
    else plans = [qgd, kingsIndian, slavDefense, queensIndian];
  } else {
    const reversedSicilian: ChessPlan = [
      [1, 4, 3, 4],
      [0, 1, 2, 2],
      [0, 6, 2, 5],
      [0, 5, 3, 2],
      [0, 4, 0, 6],
    ];
    const indianFlank: ChessPlan = [
      [0, 6, 2, 5],
      [1, 6, 2, 6],
      [0, 5, 1, 6],
      [0, 4, 0, 6],
      [1, 3, 2, 3],
    ];
    const classicalCenter: ChessPlan = [
      [1, 3, 3, 3],
      [0, 6, 2, 5],
      [1, 4, 2, 4],
      [0, 5, 1, 4],
      [0, 4, 0, 6],
    ];
    if (hasBlackE5) plans = [reversedSicilian];
    else if (hasBlackG6) plans = [indianFlank];
    else if (hasBlackD5) plans = [classicalCenter];
    else plans = [reversedSicilian, indianFlank, classicalCenter];
  }

  const shuffled = [...plans].sort(() => Math.random() - 0.5);
  for (const plan of shuffled) {
    for (const [fr, fc, tr, tc] of plan) {
      const mv = findLegal(fr, fc, tr, tc);
      if (mv && isSafeBookMove(mv)) {
        return mv;
      }
    }
  }
  return null;
}

/**
 * Normalized advantage from `aiColor` perspective for draw-offer evaluation:
 *   +1.0 ≈ ahead by ~1 minor piece (300 cp), negative = behind.
 */
export function evaluateChessBotAdvantage(state: ChessState, aiColor: ChessColor = 'b'): number {
  const oppColor: ChessColor = aiColor === 'b' ? 'w' : 'b';
  const aiMoves = getAllLegalChessMoves(state);
  if (state.turn === aiColor) {
    if (aiMoves.length === 0) return isChessKingInCheck(state.board, aiColor) ? -10 : 0;
    for (const mv of aiMoves) {
      const after = applyChessMove(state, mv);
      if (getAllLegalChessMoves(after).length === 0 && isChessKingInCheck(after.board, oppColor)) {
        return 5;
      }
    }
  }
  const sign = aiColor === 'b' ? 1 : -1;
  return (evaluateChessBoard(state.board) * sign) / 300;
}

export function isChessBotSeverelyLost(state: ChessState, aiColor: ChessColor = 'b'): boolean {
  const oppColor: ChessColor = aiColor === 'b' ? 'w' : 'b';
  const aiMoves = getAllLegalChessMoves(state);
  if (aiMoves.length === 0) return false;
  if (state.turn === aiColor) {
    for (const mv of aiMoves) {
      const after = applyChessMove(state, mv);
      if (getAllLegalChessMoves(after).length === 0 && isChessKingInCheck(after.board, oppColor)) {
        return false;
      }
    }
  }
  const sign = aiColor === 'b' ? 1 : -1;
  return evaluateChessBoard(state.board) * sign <= -1450;
}

function getChessSearchConfig(
  band: BotRankBand,
  totalPieces: number
): {
  baseDepth: number;
  qDepth: number;
  maxCandidates: number;
  deepTopCount: number;
  budgetMs: number;
} {
  const isEndgame = totalPieces <= 16;
  switch (band) {
    case 'chukui':
      return { baseDepth: 1, qDepth: 1, maxCandidates: 16, deepTopCount: 0, budgetMs: 70 };
    case 'buwang':
      return { baseDepth: 2, qDepth: 1, maxCandidates: 22, deepTopCount: 0, budgetMs: 105 };
    case 'suoju':
      return {
        baseDepth: 2,
        qDepth: 2,
        maxCandidates: 28,
        deepTopCount: isEndgame ? 4 : 2,
        budgetMs: 145,
      };
    case 'pozhen':
      return {
        baseDepth: 2,
        qDepth: 2,
        maxCandidates: 36,
        deepTopCount: isEndgame ? 7 : 4,
        budgetMs: 185,
      };
    case 'duoshuai':
      return {
        baseDepth: 2,
        qDepth: 3,
        maxCandidates: 40,
        deepTopCount: isEndgame ? 8 : 6,
        budgetMs: 215,
      };
    case 'guicai':
      return {
        baseDepth: 2,
        qDepth: 3,
        maxCandidates: 44,
        deepTopCount: isEndgame ? 9 : 7,
        budgetMs: 235,
      };
    case 'zhonghu':
      return {
        baseDepth: 2,
        qDepth: 3,
        maxCandidates: 48,
        deepTopCount: isEndgame ? 10 : 8,
        budgetMs: 250,
      };
    case 'zhiqizhe':
    default:
      return {
        baseDepth: 2,
        qDepth: 3,
        maxCandidates: 52,
        deepTopCount: isEndgame ? 12 : 9,
        budgetMs: 265,
      };
  }
}

export function pickAiChessMove(
  state: ChessState,
  skill?: BotSkillProfile,
  aiColor: ChessColor = state.turn
): ChessMove | null {
  const oppColor: ChessColor = aiColor === 'b' ? 'w' : 'b';
  const aiState: ChessState = state.turn === aiColor ? state : { ...state, turn: aiColor };
  const aiMoves = getAllLegalChessMoves(aiState);
  if (aiMoves.length === 0) return null;

  // Immediate checkmate
  for (const mv of aiMoves) {
    const after = applyChessMove(aiState, mv);
    if (getAllLegalChessMoves(after).length === 0 && isChessKingInCheck(after.board, oppColor)) {
      return mv;
    }
  }

  // Opening book when no immediate winning capture or check and skill permits
  const hasTacticalCapture = aiMoves.some((m) => m.captured);
  if ((!skill || skill.useOpeningBook) && !hasTacticalCapture && !isChessKingInCheck(aiState.board, aiColor)) {
    const book = pickChessOpeningBookMove(aiState, aiMoves, aiColor);
    if (book) return book;
  }

  let totalPieces = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (aiState.board[r][c]) totalPieces++;
    }
  }

  const band: BotRankBand = skill?.rankBand ?? resolveRankBandByElo(skill?.elo ?? 1500);
  const cfg = getChessSearchConfig(band, totalPieces);
  const startTime = Date.now();
  const baseDeadline = startTime + Math.round(cfg.budgetMs * 0.62);
  const deepDeadline = startTime + cfg.budgetMs;
  const sign = aiColor === 'b' ? 1 : -1;

  const ordered = orderChessMoves(aiState, aiMoves);
  const candidates = ordered.slice(0, Math.min(ordered.length, cfg.maxCandidates));
  const ranked: { move: ChessMove; score: number; afterAi: ChessState; bonus: number }[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const move = candidates[i];
    const afterAi = applyChessMove(aiState, move);
    const rawBlackPerspective =
      i === 0 || Date.now() < baseDeadline
        ? chessAlphaBeta(afterAi, cfg.baseDepth, -Infinity, Infinity, cfg.qDepth, baseDeadline)
        : chessAlphaBeta(afterAi, 1, -Infinity, Infinity, 1, deepDeadline);
    const val = rawBlackPerspective * sign;
    const bonus = (move.isCastle ? 22 : 0) + (move.promotion ? 25 : 0);
    ranked.push({ move, score: val + bonus, afterAi, bonus });
  }

  ranked.sort((a, b) => b.score - a.score);

  if (cfg.deepTopCount > 0 && ranked.length > 1 && Date.now() < deepDeadline - 20) {
    const deepCount = Math.min(cfg.deepTopCount, ranked.length);
    for (let i = 0; i < deepCount; i++) {
      if (Date.now() >= deepDeadline) break;
      const item = ranked[i];
      const deepVal =
        chessAlphaBeta(item.afterAi, 3, -Infinity, Infinity, cfg.qDepth, deepDeadline) * sign;
      item.score = deepVal + item.bonus;
    }
    ranked.sort((a, b) => b.score - a.score);
  }

  return pickMoveWithSkill(ranked, skill, 100) || aiMoves[0];
}

export function formatChessAlgebraic(piece: ChessPiece, move: ChessMove): string {
  if (move.isCastle === 'K') return 'O-O';
  if (move.isCastle === 'Q') return 'O-O-O';
  const files = 'abcdefgh';
  const target = `${files[move.to.c]}${8 - move.to.r}`;
  const prefix =
    piece.type === 'p'
      ? move.captured
        ? files[move.from.c]
        : ''
      : piece.type.toUpperCase();
  const cap = move.captured ? 'x' : '';
  const promo = move.promotion ? `=${move.promotion.toUpperCase()}` : '';
  return `${prefix}${cap}${target}${promo}`;
}
