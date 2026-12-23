import {
  pickMoveWithSkill,
  resolveRankBandByElo,
  type BotRankBand,
  type BotSkillProfile,
} from '../utils/botBehavior';

export type XqSide = 'red' | 'black';
export type XqType = 'king' | 'advisor' | 'elephant' | 'horse' | 'rook' | 'cannon' | 'pawn';

export interface XqPiece {
  side: XqSide;
  type: XqType;
}

export type XqBoard = (XqPiece | null)[][]; // 10 rows x 9 cols

export interface XqPos {
  r: number;
  c: number;
}

export interface XqMove {
  from: XqPos;
  to: XqPos;
  captured?: XqPiece | null;
}

export const XQ_LABELS: Record<XqSide, Record<XqType, string>> = {
  red: {
    king: '帥',
    advisor: '仕',
    elephant: '相',
    horse: '傌',
    rook: '俥',
    cannon: '炮',
    pawn: '兵',
  },
  black: {
    king: '將',
    advisor: '士',
    elephant: '象',
    horse: '馬',
    rook: '車',
    cannon: '砲',
    pawn: '卒',
  },
};

const PIECE_VALUES: Record<XqType, number> = {
  king: 10000,
  rook: 900,
  cannon: 450,
  horse: 400,
  elephant: 200,
  advisor: 200,
  pawn: 100,
};

export function createInitialXiangqiBoard(): XqBoard {
  const b: XqBoard = Array.from({ length: 10 }, () => Array(9).fill(null));

  const backRank: XqType[] = [
    'rook',
    'horse',
    'elephant',
    'advisor',
    'king',
    'advisor',
    'elephant',
    'horse',
    'rook',
  ];

  backRank.forEach((type, c) => {
    b[0][c] = { side: 'black', type };
    b[9][c] = { side: 'red', type };
  });

  b[2][1] = { side: 'black', type: 'cannon' };
  b[2][7] = { side: 'black', type: 'cannon' };
  b[7][1] = { side: 'red', type: 'cannon' };
  b[7][7] = { side: 'red', type: 'cannon' };

  [0, 2, 4, 6, 8].forEach((c) => {
    b[3][c] = { side: 'black', type: 'pawn' };
    b[6][c] = { side: 'red', type: 'pawn' };
  });

  return b;
}

export function cloneXqBoard(board: XqBoard): XqBoard {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function inBounds(r: number, c: number) {
  return r >= 0 && r < 10 && c >= 0 && c < 9;
}

function inPalace(r: number, c: number, side: XqSide) {
  if (c < 3 || c > 5) return false;
  return side === 'red' ? r >= 7 && r <= 9 : r >= 0 && r <= 2;
}

export function getPseudoMovesForPiece(board: XqBoard, r: number, c: number): XqPos[] {
  const piece = board[r][c];
  if (!piece) return [];
  const { side, type } = piece;
  const targets: XqPos[] = [];

  const pushIfValid = (nr: number, nc: number) => {
    if (!inBounds(nr, nc)) return;
    const target = board[nr][nc];
    if (!target || target.side !== side) {
      targets.push({ r: nr, c: nc });
    }
  };

  if (type === 'king') {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (inPalace(nr, nc, side)) pushIfValid(nr, nc);
    }
    // Flying general rule: direct capture of enemy king along clear column
    const step = side === 'red' ? -1 : 1;
    for (let nr = r + step; nr >= 0 && nr < 10; nr += step) {
      const p = board[nr][c];
      if (p) {
        if (p.side !== side && p.type === 'king') {
          targets.push({ r: nr, c });
        }
        break;
      }
    }
  } else if (type === 'advisor') {
    const dirs = [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (inPalace(nr, nc, side)) pushIfValid(nr, nc);
    }
  } else if (type === 'elephant') {
    const dirs = [
      [2, 2],
      [2, -2],
      [-2, 2],
      [-2, -2],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      const er = r + dr / 2;
      const ec = c + dc / 2;
      if (!inBounds(nr, nc)) continue;
      if (side === 'red' && nr < 5) continue;
      if (side === 'black' && nr > 4) continue;
      if (!board[er][ec]) pushIfValid(nr, nc);
    }
  } else if (type === 'horse') {
    const jumps: [number, number, number, number][] = [
      [-2, -1, -1, 0],
      [-2, 1, -1, 0],
      [2, -1, 1, 0],
      [2, 1, 1, 0],
      [-1, -2, 0, -1],
      [1, -2, 0, -1],
      [-1, 2, 0, 1],
      [1, 2, 0, 1],
    ];
    for (const [dr, dc, lr, lc] of jumps) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      if (!board[r + lr][c + lc]) pushIfValid(nr, nc);
    }
  } else if (type === 'rook') {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const occ = board[nr][nc];
        if (!occ) {
          targets.push({ r: nr, c: nc });
        } else {
          if (occ.side !== side) targets.push({ r: nr, c: nc });
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  } else if (type === 'cannon') {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      let jumped = false;
      while (inBounds(nr, nc)) {
        const occ = board[nr][nc];
        if (!jumped) {
          if (!occ) {
            targets.push({ r: nr, c: nc });
          } else {
            jumped = true;
          }
        } else {
          if (occ) {
            if (occ.side !== side) targets.push({ r: nr, c: nc });
            break;
          }
        }
        nr += dr;
        nc += dc;
      }
    }
  } else if (type === 'pawn') {
    const forward = side === 'red' ? -1 : 1;
    pushIfValid(r + forward, c);
    const crossedRiver = side === 'red' ? r <= 4 : r >= 5;
    if (crossedRiver) {
      pushIfValid(r, c - 1);
      pushIfValid(r, c + 1);
    }
  }

  return targets;
}

export function isKingInCheck(board: XqBoard, side: XqSide): boolean {
  let kr = -1;
  let kc = -1;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (p && p.side === side && p.type === 'king') {
        kr = r;
        kc = c;
        break;
      }
    }
  }
  if (kr === -1) return true;
  const opp: XqSide = side === 'red' ? 'black' : 'red';
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (p && p.side === opp) {
        const moves = getPseudoMovesForPiece(board, r, c);
        if (moves.some((m) => m.r === kr && m.c === kc)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function getXiangqiCheckingAttackers(board: XqBoard, side: XqSide): XqPos[] {
  let kr = -1;
  let kc = -1;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (p && p.side === side && p.type === 'king') {
        kr = r;
        kc = c;
        break;
      }
    }
  }
  if (kr === -1) return [];
  const opp: XqSide = side === 'red' ? 'black' : 'red';
  const attackers: XqPos[] = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (p && p.side === opp) {
        const moves = getPseudoMovesForPiece(board, r, c);
        if (moves.some((m) => m.r === kr && m.c === kc)) {
          attackers.push({ r, c });
        }
      }
    }
  }
  return attackers;
}

export function isFlyingGeneralExposed(board: XqBoard): boolean {
  let redK: XqPos | null = null;
  let blackK: XqPos | null = null;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (p?.type === 'king') {
        if (p.side === 'red') redK = { r, c };
        else blackK = { r, c };
      }
    }
  }
  if (!redK || !blackK || redK.c !== blackK.c) return false;
  for (let r = blackK.r + 1; r < redK.r; r++) {
    if (board[r][redK.c]) return false;
  }
  return true;
}

export function getLegalMovesForPiece(board: XqBoard, r: number, c: number): XqPos[] {
  const piece = board[r][c];
  if (!piece) return [];
  const pseudo = getPseudoMovesForPiece(board, r, c);
  return pseudo.filter((to) => {
    const next = cloneXqBoard(board);
    next[to.r][to.c] = piece;
    next[r][c] = null;
    return !isKingInCheck(next, piece.side);
  });
}

export function getAllLegalMoves(board: XqBoard, side: XqSide): XqMove[] {
  const moves: XqMove[] = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (p && p.side === side) {
        const legal = getLegalMovesForPiece(board, r, c);
        for (const to of legal) {
          moves.push({
            from: { r, c },
            to,
            captured: board[to.r][to.c],
          });
        }
      }
    }
  }
  return moves;
}

export function applyXqMove(board: XqBoard, move: XqMove): XqBoard {
  const next = cloneXqBoard(board);
  next[move.to.r][move.to.c] = next[move.from.r][move.from.c];
  next[move.from.r][move.from.c] = null;
  return next;
}

// Positional bonus tables from Black's perspective (row 0 = Black back rank, row 9 = Red back rank)
const XQ_PAWN_PST: number[][] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [4, 0, 12, 0, 16, 0, 12, 0, 4],
  [10, 0, 20, 0, 26, 0, 20, 0, 10],
  [55, 70, 88, 102, 110, 102, 88, 70, 55],
  [68, 92, 112, 126, 134, 126, 112, 92, 68],
  [78, 105, 124, 140, 148, 140, 124, 105, 78],
  [75, 100, 116, 132, 138, 132, 116, 100, 75],
  [40, 55, 65, 70, 72, 70, 65, 55, 40],
];

const XQ_HORSE_PST: number[][] = [
  [-12, -4, 4, 8, 4, 8, 4, -4, -12],
  [-6, 8, 16, 18, 14, 18, 16, 8, -6],
  [4, 16, 32, 30, 26, 30, 32, 16, 4],
  [6, 22, 34, 38, 36, 38, 34, 22, 6],
  [8, 24, 38, 42, 42, 42, 38, 24, 8],
  [10, 28, 44, 48, 46, 48, 44, 28, 10],
  [12, 30, 48, 52, 50, 52, 48, 30, 12],
  [10, 26, 44, 54, 52, 54, 44, 26, 10],
  [4, 18, 32, 40, 38, 40, 32, 18, 4],
  [-8, 6, 14, 20, 16, 20, 14, 6, -8],
];

const XQ_CANNON_PST: number[][] = [
  [0, 4, 8, 12, 18, 12, 8, 4, 0],
  [4, 8, 12, 16, 22, 16, 12, 8, 4],
  [6, 14, 18, 24, 38, 24, 18, 14, 6],
  [4, 10, 14, 22, 32, 22, 14, 10, 4],
  [4, 12, 18, 24, 36, 24, 18, 12, 4],
  [8, 16, 22, 28, 36, 28, 22, 16, 8],
  [10, 18, 26, 32, 40, 32, 26, 18, 10],
  [14, 22, 30, 38, 44, 38, 30, 22, 14],
  [12, 18, 24, 30, 32, 30, 24, 18, 12],
  [8, 12, 18, 22, 24, 22, 18, 12, 8],
];

const XQ_ROOK_PST: number[][] = [
  [-6, 6, 10, 18, 12, 18, 10, 6, -6],
  [4, 18, 18, 26, 20, 26, 18, 18, 4],
  [10, 22, 24, 32, 26, 32, 24, 22, 10],
  [14, 26, 28, 36, 32, 36, 28, 26, 14],
  [18, 30, 34, 42, 40, 42, 34, 30, 18],
  [22, 34, 38, 46, 44, 46, 38, 34, 22],
  [24, 36, 40, 48, 46, 48, 40, 36, 24],
  [26, 38, 44, 52, 52, 52, 44, 38, 26],
  [24, 34, 40, 46, 48, 46, 40, 34, 24],
  [16, 24, 28, 34, 34, 34, 28, 24, 16],
];

function evaluateBoard(board: XqBoard): number {
  let score = 0;
  let blackAdvisors = 0;
  let redAdvisors = 0;
  let blackElephants = 0;
  let redElephants = 0;

  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p) continue;
      const rr = p.side === 'black' ? r : 9 - r;
      let val = PIECE_VALUES[p.type];

      if (p.type === 'pawn') {
        val += XQ_PAWN_PST[rr][c];
      } else if (p.type === 'horse') {
        val += XQ_HORSE_PST[rr][c];
      } else if (p.type === 'cannon') {
        val += XQ_CANNON_PST[rr][c];
      } else if (p.type === 'rook') {
        val += XQ_ROOK_PST[rr][c];
      } else if (p.type === 'advisor') {
        if (rr === 1 && c === 4) val += 18; // Guard center of palace
        if (p.side === 'black') blackAdvisors++;
        else redAdvisors++;
      } else if (p.type === 'elephant') {
        if (rr === 2 && (c === 4 || c === 0 || c === 8)) val += 12;
        if (p.side === 'black') blackElephants++;
        else redElephants++;
      } else if (p.type === 'king') {
        if (rr === 0 && c === 4) val += 12;
      }

      score += p.side === 'black' ? val : -val;
    }
  }

  // Pair synergy for complete palace defense (仕相全)
  if (blackAdvisors === 2 && blackElephants === 2) score += 28;
  if (redAdvisors === 2 && redElephants === 2) score -= 28;

  return score;
}

function orderXqMoves(board: XqBoard, moves: XqMove[]): XqMove[] {
  return moves.sort((a, b) => {
    const pieceA = board[a.from.r][a.from.c];
    const pieceB = board[b.from.r][b.from.c];
    const capA = a.captured
      ? PIECE_VALUES[a.captured.type] * 10 - (pieceA ? PIECE_VALUES[pieceA.type] : 0)
      : 0;
    const capB = b.captured
      ? PIECE_VALUES[b.captured.type] * 10 - (pieceB ? PIECE_VALUES[pieceB.type] : 0)
      : 0;
    if (capB !== capA) return capB - capA;
    // Favor developing horses/rooks/cannons toward center
    const devA =
      pieceA && (pieceA.type === 'rook' || pieceA.type === 'horse' || pieceA.type === 'cannon')
        ? 4 - Math.abs(4 - a.to.c)
        : 0;
    const devB =
      pieceB && (pieceB.type === 'rook' || pieceB.type === 'horse' || pieceB.type === 'cannon')
        ? 4 - Math.abs(4 - b.to.c)
        : 0;
    return devB - devA;
  });
}

function getAllLegalCaptures(board: XqBoard, side: XqSide): XqMove[] {
  const captures: XqMove[] = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p || p.side !== side) continue;
      const pseudo = getPseudoMovesForPiece(board, r, c);
      for (const to of pseudo) {
        const target = board[to.r][to.c];
        if (!target) continue;
        const next = cloneXqBoard(board);
        next[to.r][to.c] = p;
        next[r][c] = null;
        if (!isKingInCheck(next, side)) {
          captures.push({ from: { r, c }, to, captured: target });
        }
      }
    }
  }
  return captures;
}

function xqQuiescence(
  board: XqBoard,
  maximizing: boolean,
  alpha: number,
  beta: number,
  qDepth: number,
  deadline: number
): number {
  const standPat = evaluateBoard(board);
  if (qDepth <= 0 || Date.now() >= deadline) return standPat;

  if (maximizing) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    const captures = orderXqMoves(board, getAllLegalCaptures(board, 'black')).slice(0, 6);
    for (const mv of captures) {
      if (Date.now() >= deadline) break;
      const next = applyXqMove(board, mv);
      const val = xqQuiescence(next, false, alpha, beta, qDepth - 1, deadline);
      if (val > alpha) alpha = val;
      if (alpha >= beta) break;
    }
    return alpha;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
    const captures = orderXqMoves(board, getAllLegalCaptures(board, 'red')).slice(0, 6);
    for (const mv of captures) {
      if (Date.now() >= deadline) break;
      const next = applyXqMove(board, mv);
      const val = xqQuiescence(next, true, alpha, beta, qDepth - 1, deadline);
      if (val < beta) beta = val;
      if (alpha >= beta) break;
    }
    return beta;
  }
}

function xqAlphaBeta(
  board: XqBoard,
  depth: number,
  maximizing: boolean,
  alpha: number,
  beta: number,
  qDepth: number = 2,
  deadline: number = Infinity
): number {
  if (depth === 0 || Date.now() >= deadline) {
    return xqQuiescence(board, maximizing, alpha, beta, qDepth, deadline);
  }
  const side: XqSide = maximizing ? 'black' : 'red';
  const moves = getAllLegalMoves(board, side);
  if (moves.length === 0) {
    return maximizing ? -50000 - depth * 100 : 50000 + depth * 100;
  }

  const ordered = orderXqMoves(board, moves);
  // Keep all captures + top positional moves so tactical threats are never dropped
  const capCount = ordered.filter((m) => m.captured).length;
  const baseLimit = depth >= 3 ? 9 : depth >= 2 ? 15 : 12;
  const limit = Math.max(capCount + (depth >= 3 ? 4 : 6), baseLimit);
  const pruned = ordered.slice(0, limit);

  if (maximizing) {
    let value = -Infinity;
    for (const mv of pruned) {
      const next = applyXqMove(board, mv);
      const sc = xqAlphaBeta(next, depth - 1, false, alpha, beta, qDepth, deadline);
      if (sc > value) value = sc;
      if (value > alpha) alpha = value;
      if (alpha >= beta || Date.now() >= deadline) break;
    }
    return value;
  } else {
    let value = Infinity;
    for (const mv of pruned) {
      const next = applyXqMove(board, mv);
      const sc = xqAlphaBeta(next, depth - 1, true, alpha, beta, qDepth, deadline);
      if (sc < value) value = sc;
      if (value < beta) beta = value;
      if (alpha >= beta || Date.now() >= deadline) break;
    }
    return value;
  }
}

function pickXiangqiOpeningBookMove(
  board: XqBoard,
  legal: XqMove[],
  aiSide: XqSide = 'black'
): XqMove | null {
  const findLegal = (fr: number, fc: number, tr: number, tc: number) =>
    legal.find((m) => m.from.r === fr && m.from.c === fc && m.to.r === tr && m.to.c === tc) ?? null;

  const sign = aiSide === 'black' ? 1 : -1;
  const isSafeBookMove = (mv: XqMove): boolean => {
    const after = applyXqMove(board, mv);
    if (isKingInCheck(after, aiSide)) return false;
    const score =
      xqAlphaBeta(after, 1, aiSide === 'red', -Infinity, Infinity, 1) * sign;
    return score > evaluateBoard(board) * sign - 110;
  };

  type BookLine = [number, number, number, number][];

  if (aiSide === 'red') {
    // Count how many Red pieces have left their starting squares
    let redMoved = 0;
    if (!board[9][1] || board[9][1]?.type !== 'horse') redMoved++;
    if (!board[9][7] || board[9][7]?.type !== 'horse') redMoved++;
    if (!board[7][1] || board[7][1]?.type !== 'cannon') redMoved++;
    if (!board[7][7] || board[7][7]?.type !== 'cannon') redMoved++;
    if (!board[9][0] || board[9][0]?.type !== 'rook') redMoved++;
    if (!board[9][8] || board[9][8]?.type !== 'rook') redMoved++;
    if (redMoved >= 5) return null;

    const redCenterCannon = board[7][4]?.side === 'red' && board[7][4]?.type === 'cannon';
    const redElephant = board[7][4]?.side === 'red' && board[7][4]?.type === 'elephant';
    const redPawn7 = board[5][2]?.side === 'red' && board[5][2]?.type === 'pawn';
    const redPawn3 = board[5][6]?.side === 'red' && board[5][6]?.type === 'pawn';

    // Classical Red First-Mover Openings (先手布局)
    const centralCannonRight: BookLine = [
      [7, 7, 7, 4], // 炮二平五
      [9, 7, 7, 6], // 馬二進三
      [9, 8, 9, 7], // 車一平二
      [9, 1, 7, 2], // 馬八進七
      [6, 6, 5, 6], // 兵三進一
      [6, 2, 5, 2], // 兵七進一
    ];
    const centralCannonLeft: BookLine = [
      [7, 1, 7, 4], // 炮八平五
      [9, 1, 7, 2], // 馬八進七
      [9, 0, 9, 1], // 車九平八
      [9, 7, 7, 6], // 馬二進三
      [6, 2, 5, 2], // 兵七進一
    ];
    const immortalGuide7: BookLine = [
      [6, 2, 5, 2], // 兵七進一 (仙人指路)
      [7, 7, 7, 4], // 炮二平五
      [9, 7, 7, 6], // 馬二進三
      [9, 8, 9, 7], // 車一平二
      [9, 1, 7, 2], // 馬八進七
    ];
    const flyingElephant: BookLine = [
      [9, 6, 7, 4], // 相三進五 (飛相局)
      [9, 1, 7, 2], // 馬八進七
      [7, 7, 7, 5], // 炮二平四 (士角炮)
      [9, 7, 7, 6], // 馬二進三
      [9, 8, 9, 7], // 車一平二
    ];
    const knightOpening: BookLine = [
      [9, 7, 7, 6], // 馬二進三 (起馬局)
      [6, 6, 5, 6], // 兵三進一
      [7, 1, 7, 4], // 炮八平五
      [9, 1, 7, 2], // 馬八進七
      [9, 0, 9, 1], // 車九平八
    ];

    let lines: BookLine[];
    if (redCenterCannon) lines = [centralCannonRight, centralCannonLeft];
    else if (redElephant) lines = [flyingElephant];
    else if (redPawn7) lines = [immortalGuide7, centralCannonRight];
    else if (redPawn3) lines = [knightOpening, centralCannonRight];
    else lines = [centralCannonRight, centralCannonLeft, immortalGuide7, flyingElephant, knightOpening];

    const shuffled = [...lines].sort(() => Math.random() - 0.5);
    for (const line of shuffled) {
      for (const [fr, fc, tr, tc] of line) {
        const mv = findLegal(fr, fc, tr, tc);
        if (mv && isSafeBookMove(mv)) return mv;
      }
    }
    return null;
  }

  // Count how many black pieces have left their starting squares
  let blackMoved = 0;
  if (!board[0][1] || board[0][1]?.type !== 'horse') blackMoved++;
  if (!board[0][7] || board[0][7]?.type !== 'horse') blackMoved++;
  if (!board[2][1] || board[2][1]?.type !== 'cannon') blackMoved++;
  if (!board[2][7] || board[2][7]?.type !== 'cannon') blackMoved++;
  if (!board[0][0] || board[0][0]?.type !== 'rook') blackMoved++;
  if (!board[0][8] || board[0][8]?.type !== 'rook') blackMoved++;
  if (blackMoved >= 5) return null;

  // Detect Red's opening structure
  const redCenterCannon = [5, 6, 7, 8, 9].some(
    (r) => board[r][4]?.side === 'red' && board[r][4]?.type === 'cannon'
  );
  const redCannonFromRight = redCenterCannon && !board[7][7]; // 炮二平五
  const redCannonFromLeft = redCenterCannon && !board[7][1]; // 炮八平五

  // Detect which repertoire Black has already started so follow-up moves stay coherent
  const blackCenterCannon = board[2][4]?.side === 'black' && board[2][4]?.type === 'cannon';
  const blackSandwichCannon =
    (board[2][5]?.side === 'black' && board[2][5]?.type === 'cannon') ||
    (board[2][3]?.side === 'black' && board[2][3]?.type === 'cannon');
  const blackEdgeHorse =
    (board[2][8]?.side === 'black' && board[2][8]?.type === 'horse') ||
    (board[2][0]?.side === 'black' && board[2][0]?.type === 'horse');
  const blackPawn3Pushed = board[4][2]?.side === 'black' && board[4][2]?.type === 'pawn';
  const blackPawn7Pushed = board[4][6]?.side === 'black' && board[4][6]?.type === 'pawn';

  let candidateLines: BookLine[] = [];

  if (redCenterCannon) {
    const screenHorse7: BookLine = [
      [0, 7, 2, 6],
      [0, 1, 2, 2],
      [3, 6, 4, 6],
      [0, 8, 0, 7],
      [0, 3, 1, 4],
      [0, 2, 2, 4],
    ];
    const screenHorse3: BookLine = [
      [0, 1, 2, 2],
      [0, 7, 2, 6],
      [3, 2, 4, 2],
      [0, 0, 0, 1],
      [0, 5, 1, 4],
      [0, 6, 2, 4],
    ];
    const sameDirCannon: BookLine = redCannonFromLeft
      ? [
          [2, 1, 2, 4],
          [0, 1, 2, 2],
          [0, 0, 0, 1],
          [0, 7, 2, 6],
          [0, 8, 1, 8],
        ]
      : [
          [2, 7, 2, 4],
          [0, 7, 2, 6],
          [0, 8, 0, 7],
          [0, 1, 2, 2],
          [0, 0, 1, 0],
        ];
    const oppDirCannon: BookLine = redCannonFromRight
      ? [
          [2, 1, 2, 4],
          [0, 1, 2, 2],
          [0, 7, 2, 6],
          [0, 0, 0, 1],
          [0, 5, 1, 4],
        ]
      : [
          [2, 7, 2, 4],
          [0, 7, 2, 6],
          [0, 1, 2, 2],
          [0, 8, 0, 7],
          [0, 3, 1, 4],
        ];
    const sandwichHorse: BookLine = [
      [0, 1, 2, 2],
      [2, 7, 2, 5],
      [0, 7, 2, 6],
      [3, 2, 4, 2],
      [0, 0, 0, 1],
      [0, 5, 1, 4],
    ];
    const singleHorse: BookLine = [
      [0, 1, 2, 2],
      [0, 7, 2, 8],
      [0, 8, 0, 7],
      [2, 7, 2, 5],
      [0, 3, 1, 4],
      [0, 6, 2, 4],
    ];

    if (blackCenterCannon) {
      candidateLines = [sameDirCannon, oppDirCannon];
    } else if (blackEdgeHorse) {
      candidateLines = [singleHorse];
    } else if (blackSandwichCannon) {
      candidateLines = [sandwichHorse, singleHorse];
    } else if (blackPawn3Pushed) {
      candidateLines = [screenHorse3, sandwichHorse];
    } else if (blackPawn7Pushed) {
      candidateLines = [screenHorse7];
    } else {
      candidateLines = [
        screenHorse7,
        screenHorse3,
        sameDirCannon,
        oppDirCannon,
        sandwichHorse,
        singleHorse,
      ];
    }
  } else {
    const centralCounterRight: BookLine = [
      [2, 7, 2, 4],
      [0, 7, 2, 6],
      [0, 1, 2, 2],
      [0, 8, 0, 7],
      [3, 6, 4, 6],
    ];
    const centralCounterLeft: BookLine = [
      [2, 1, 2, 4],
      [0, 1, 2, 2],
      [0, 7, 2, 6],
      [0, 0, 0, 1],
      [3, 2, 4, 2],
    ];
    const pawnBottomCannon: BookLine = [
      [3, 6, 4, 6],
      [2, 1, 2, 2],
      [0, 1, 2, 0],
      [0, 7, 2, 6],
      [0, 6, 2, 4],
    ];
    const palaceCannon: BookLine = [
      [2, 1, 2, 5],
      [0, 1, 2, 2],
      [0, 0, 0, 1],
      [0, 7, 2, 6],
      [0, 3, 1, 4],
    ];
    const elephantSolid: BookLine = [
      [0, 2, 2, 4],
      [0, 1, 2, 2],
      [0, 7, 2, 6],
      [3, 6, 4, 6],
      [0, 8, 0, 7],
    ];

    if (blackCenterCannon) {
      candidateLines = [centralCounterRight, centralCounterLeft];
    } else if (blackSandwichCannon) {
      candidateLines = [palaceCannon];
    } else {
      candidateLines = [
        centralCounterRight,
        centralCounterLeft,
        pawnBottomCannon,
        palaceCannon,
        elephantSolid,
      ];
    }
  }

  const shuffled = [...candidateLines].sort(() => Math.random() - 0.5);
  for (const line of shuffled) {
    for (const [fr, fc, tr, tc] of line) {
      const mv = findLegal(fr, fc, tr, tc);
      if (mv && isSafeBookMove(mv)) {
        return mv;
      }
    }
  }

  return null;
}

/**
 * Normalized advantage from `aiSide` perspective for draw-offer evaluation:
 *   +1.0 ≈ ahead by ~1 Horse/Cannon (~420 pts), +2.0 ≈ ahead by ~1 Rook (~900 pts),
 *   negative = behind. Returns +5 if AI has an immediate checkmate.
 */
export function evaluateXiangqiBotAdvantage(board: XqBoard, aiSide: XqSide = 'black'): number {
  const oppSide: XqSide = aiSide === 'black' ? 'red' : 'black';
  const aiMoves = getAllLegalMoves(board, aiSide);
  if (aiMoves.length === 0) return -10;
  for (const mv of aiMoves) {
    if (getAllLegalMoves(applyXqMove(board, mv), oppSide).length === 0) {
      return 5;
    }
  }
  const sign = aiSide === 'black' ? 1 : -1;
  return (evaluateBoard(board) * sign) / 420;
}

export function isXiangqiBotSeverelyLost(board: XqBoard, aiSide: XqSide = 'black'): boolean {
  const oppSide: XqSide = aiSide === 'black' ? 'red' : 'black';
  const aiMoves = getAllLegalMoves(board, aiSide);
  if (aiMoves.length === 0) return false;
  for (const mv of aiMoves) {
    if (getAllLegalMoves(applyXqMove(board, mv), oppSide).length === 0) return false;
  }
  const sign = aiSide === 'black' ? 1 : -1;
  const score = evaluateBoard(board) * sign;
  return score <= -1750;
}

function getXiangqiSearchConfig(
  band: BotRankBand,
  totalPieces: number
): {
  baseDepth: number;
  qDepth: number;
  maxCandidates: number;
  deepTopCount: number;
  budgetMs: number;
} {
  const isEndgame = totalPieces <= 18;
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

export function pickAiXiangqiMove(
  board: XqBoard,
  skill?: BotSkillProfile,
  aiSide: XqSide = 'black'
): XqMove | null {
  const oppSide: XqSide = aiSide === 'black' ? 'red' : 'black';
  const aiMoves = getAllLegalMoves(board, aiSide);
  if (aiMoves.length === 0) return null;

  // Immediate checkmate check first
  for (const mv of aiMoves) {
    const after = applyXqMove(board, mv);
    if (getAllLegalMoves(after, oppSide).length === 0) {
      return mv;
    }
  }

  // Opening book (only when no urgent free capture is on the board and skill permits)
  const hasBigCapture = aiMoves.some(
    (m) => m.captured && PIECE_VALUES[m.captured.type] >= 200
  );
  if ((!skill || skill.useOpeningBook) && !hasBigCapture && !isKingInCheck(board, aiSide)) {
    const bookMove = pickXiangqiOpeningBookMove(board, aiMoves, aiSide);
    if (bookMove) return bookMove;
  }

  let totalPieces = 0;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c]) totalPieces++;
    }
  }

  const band: BotRankBand = skill?.rankBand ?? resolveRankBandByElo(skill?.elo ?? 1500);
  const cfg = getXiangqiSearchConfig(band, totalPieces);
  const startTime = Date.now();
  const baseDeadline = startTime + Math.round(cfg.budgetMs * 0.62);
  const deepDeadline = startTime + cfg.budgetMs;

  const sign = aiSide === 'black' ? 1 : -1;
  const nextIsMaximizingBlack = oppSide === 'black';

  const ordered = orderXqMoves(board, aiMoves);
  const candidates = ordered.slice(0, Math.min(ordered.length, cfg.maxCandidates));
  const ranked: { move: XqMove; score: number; afterAi: XqBoard; bonus: number }[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const move = candidates[i];
    const afterAi = applyXqMove(board, move);
    const rawBlackPerspective =
      i === 0 || Date.now() < baseDeadline
        ? xqAlphaBeta(
            afterAi,
            cfg.baseDepth,
            nextIsMaximizingBlack,
            -Infinity,
            Infinity,
            cfg.qDepth,
            baseDeadline
          )
        : xqAlphaBeta(afterAi, 1, nextIsMaximizingBlack, -Infinity, Infinity, 1, deepDeadline);
    const val = rawBlackPerspective * sign;
    const bonus = isKingInCheck(afterAi, oppSide) ? 14 : 0;
    ranked.push({ move, score: val + bonus, afterAi, bonus });
  }

  ranked.sort((a, b) => b.score - a.score);

  // Two-stage deepening: verify top candidates at 4-ply + quiescence within strict time budget
  if (cfg.deepTopCount > 0 && ranked.length > 1 && Date.now() < deepDeadline - 20) {
    const deepCount = Math.min(cfg.deepTopCount, ranked.length);
    for (let i = 0; i < deepCount; i++) {
      if (Date.now() >= deepDeadline) break;
      const item = ranked[i];
      const deepVal =
        xqAlphaBeta(
          item.afterAi,
          3,
          nextIsMaximizingBlack,
          -Infinity,
          Infinity,
          cfg.qDepth,
          deepDeadline
        ) * sign;
      item.score = deepVal + item.bonus;
    }
    ranked.sort((a, b) => b.score - a.score);
  }

  return pickMoveWithSkill(ranked, skill, 100) || aiMoves[0];
}

export function formatXqNotation(boardBefore: XqBoard, move: XqMove): string {
  const piece = boardBefore[move.from.r][move.from.c];
  if (!piece) return '';
  const name = XQ_LABELS[piece.side][piece.type];
  const fromCol = piece.side === 'red' ? 9 - move.from.c : move.from.c + 1;
  const toCol = piece.side === 'red' ? 9 - move.to.c : move.to.c + 1;
  const zhNums = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const colLabel = (n: number) => (piece.side === 'red' ? zhNums[n - 1] : String(n));

  if (move.from.r === move.to.r) {
    return `${name}${colLabel(fromCol)}平${colLabel(toCol)}`;
  }
  const advancing = piece.side === 'red' ? move.to.r < move.from.r : move.to.r > move.from.r;
  const dir = advancing ? '進' : '退';
  if (move.from.c === move.to.c) {
    const dist = Math.abs(move.to.r - move.from.r);
    return `${name}${colLabel(fromCol)}${dir}${colLabel(dist)}`;
  }
  return `${name}${colLabel(fromCol)}${dir}${colLabel(toCol)}`;
}
