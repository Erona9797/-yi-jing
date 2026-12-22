import {
  pickMoveWithSkill,
  resolveRankBandByElo,
  type BotRankBand,
  type BotSkillProfile,
} from '../utils/botBehavior';

export type ShogiSide = 'sente' | 'gote'; // sente = player (bottom, moves up), gote = AI (top, moves down)

export type ShogiPieceType = 'K' | 'R' | 'B' | 'G' | 'S' | 'N' | 'L' | 'P';

export interface ShogiPiece {
  side: ShogiSide;
  type: ShogiPieceType;
  promoted: boolean;
}

export type ShogiBoard = (ShogiPiece | null)[][];

export type ShogiHand = Record<Exclude<ShogiPieceType, 'K'>, number>;

export interface ShogiHands {
  sente: ShogiHand;
  gote: ShogiHand;
}

export interface ShogiPos {
  r: number;
  c: number;
}

export interface ShogiMove {
  from?: ShogiPos; // undefined means drop from hand
  dropType?: Exclude<ShogiPieceType, 'K'>;
  to: ShogiPos;
  promote?: boolean;
  captured?: ShogiPieceType | null;
}

export const SHOGI_SIZE = 9;

export const SHOGI_HAND_ORDER: Exclude<ShogiPieceType, 'K'>[] = [
  'R',
  'B',
  'G',
  'S',
  'N',
  'L',
  'P',
];

export const SHOGI_KANJI: Record<
  ShogiPieceType,
  { normal: string; goteKing?: string; promoted?: string }
> = {
  K: { normal: '玉', goteKing: '王' },
  R: { normal: '飛', promoted: '龍' },
  B: { normal: '角', promoted: '馬' },
  G: { normal: '金' },
  S: { normal: '銀', promoted: '全' },
  N: { normal: '桂', promoted: '圭' },
  L: { normal: '香', promoted: '杏' },
  P: { normal: '步', promoted: 'と' },
};

const PIECE_VALUES: Record<ShogiPieceType, number> = {
  K: 15000,
  R: 1000,
  B: 900,
  G: 540,
  S: 480,
  N: 340,
  L: 320,
  P: 100,
};

export function getShogiPieceLabel(p: ShogiPiece): string {
  if (p.type === 'K') {
    return p.side === 'sente' ? '玉' : '王';
  }
  if (p.promoted && SHOGI_KANJI[p.type].promoted) {
    return SHOGI_KANJI[p.type].promoted!;
  }
  return SHOGI_KANJI[p.type].normal;
}

export function createEmptyShogiHand(): ShogiHand {
  return { R: 0, B: 0, G: 0, S: 0, N: 0, L: 0, P: 0 };
}

export function createInitialShogiHands(): ShogiHands {
  return {
    sente: createEmptyShogiHand(),
    gote: createEmptyShogiHand(),
  };
}

export function createInitialShogiBoard(): ShogiBoard {
  const b: ShogiBoard = Array.from({ length: SHOGI_SIZE }, () =>
    Array.from({ length: SHOGI_SIZE }, () => null)
  );

  const backRank: ShogiPieceType[] = ['L', 'N', 'S', 'G', 'K', 'G', 'S', 'N', 'L'];

  // Gote (top, rows 0..2)
  backRank.forEach((t, c) => {
    b[0][c] = { side: 'gote', type: t, promoted: false };
  });
  b[1][1] = { side: 'gote', type: 'R', promoted: false };
  b[1][7] = { side: 'gote', type: 'B', promoted: false };
  for (let c = 0; c < 9; c++) {
    b[2][c] = { side: 'gote', type: 'P', promoted: false };
  }

  // Sente (bottom, rows 6..8)
  for (let c = 0; c < 9; c++) {
    b[6][c] = { side: 'sente', type: 'P', promoted: false };
  }
  b[7][1] = { side: 'sente', type: 'B', promoted: false };
  b[7][7] = { side: 'sente', type: 'R', promoted: false };
  backRank.forEach((t, c) => {
    b[8][c] = { side: 'sente', type: t, promoted: false };
  });

  return b;
}

export function cloneShogiBoard(board: ShogiBoard): ShogiBoard {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function cloneShogiHands(hands: ShogiHands): ShogiHands {
  return {
    sente: { ...hands.sente },
    gote: { ...hands.gote },
  };
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < SHOGI_SIZE && c >= 0 && c < SHOGI_SIZE;
}

export function isInPromotionZone(side: ShogiSide, r: number): boolean {
  return side === 'sente' ? r <= 2 : r >= 6;
}

export function canPromotePiece(piece: ShogiPiece, fromR: number, toR: number): boolean {
  if (piece.promoted) return false;
  if (piece.type === 'K' || piece.type === 'G') return false;
  return isInPromotionZone(piece.side, fromR) || isInPromotionZone(piece.side, toR);
}

export function mustPromotePiece(piece: ShogiPiece, toR: number): boolean {
  if (piece.promoted) return false;
  if (piece.type === 'P' || piece.type === 'L') {
    return piece.side === 'sente' ? toR === 0 : toR === 8;
  }
  if (piece.type === 'N') {
    return piece.side === 'sente' ? toR <= 1 : toR >= 7;
  }
  return false;
}

export function getPseudoTargets(board: ShogiBoard, r: number, c: number): ShogiPos[] {
  const piece = board[r][c];
  if (!piece) return [];
  const f = piece.side === 'sente' ? -1 : 1; // forward row delta
  const targets: ShogiPos[] = [];

  const addStep = (dr: number, dc: number) => {
    const nr = r + dr;
    const nc = c + dc;
    if (!inBounds(nr, nc)) return;
    const dest = board[nr][nc];
    if (!dest || dest.side !== piece.side) {
      targets.push({ r: nr, c: nc });
    }
  };

  const addSlide = (dirs: [number, number][]) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const dest = board[nr][nc];
        if (!dest) {
          targets.push({ r: nr, c: nc });
        } else {
          if (dest.side !== piece.side) {
            targets.push({ r: nr, c: nc });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  };

  const goldSteps: [number, number][] = [
    [f, -1],
    [f, 0],
    [f, 1],
    [0, -1],
    [0, 1],
    [-f, 0],
  ];

  // Promoted S, N, L, P all move exactly like Gold
  if (piece.promoted && ['S', 'N', 'L', 'P'].includes(piece.type)) {
    goldSteps.forEach(([dr, dc]) => addStep(dr, dc));
    return targets;
  }

  switch (piece.type) {
    case 'K':
      [
        [-1, -1],
        [-1, 0],
        [-1, 1],
        [0, -1],
        [0, 1],
        [1, -1],
        [1, 0],
        [1, 1],
      ].forEach(([dr, dc]) => addStep(dr, dc));
      break;
    case 'G':
      goldSteps.forEach(([dr, dc]) => addStep(dr, dc));
      break;
    case 'S':
      [
        [f, -1],
        [f, 0],
        [f, 1],
        [-f, -1],
        [-f, 1],
      ].forEach(([dr, dc]) => addStep(dr, dc));
      break;
    case 'N':
      addStep(f * 2, -1);
      addStep(f * 2, 1);
      break;
    case 'L':
      addSlide([[f, 0]]);
      break;
    case 'P':
      addStep(f, 0);
      break;
    case 'R':
      addSlide([
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]);
      if (piece.promoted) {
        // Dragon King (龍): + 1 step diagonals
        [
          [-1, -1],
          [-1, 1],
          [1, -1],
          [1, 1],
        ].forEach(([dr, dc]) => addStep(dr, dc));
      }
      break;
    case 'B':
      addSlide([
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]);
      if (piece.promoted) {
        // Dragon Horse (馬): + 1 step orthogonals
        [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ].forEach(([dr, dc]) => addStep(dr, dc));
      }
      break;
  }

  return targets;
}

export function findShogiKing(board: ShogiBoard, side: ShogiSide): ShogiPos | null {
  for (let r = 0; r < SHOGI_SIZE; r++) {
    for (let c = 0; c < SHOGI_SIZE; c++) {
      const p = board[r][c];
      if (p && p.side === side && p.type === 'K') {
        return { r, c };
      }
    }
  }
  return null;
}

export function isShogiKingInCheck(board: ShogiBoard, side: ShogiSide): boolean {
  const king = findShogiKing(board, side);
  if (!king) return true;
  const opp: ShogiSide = side === 'sente' ? 'gote' : 'sente';
  for (let r = 0; r < SHOGI_SIZE; r++) {
    for (let c = 0; c < SHOGI_SIZE; c++) {
      const p = board[r][c];
      if (!p || p.side !== opp) continue;
      const targets = getPseudoTargets(board, r, c);
      if (targets.some((t) => t.r === king.r && t.c === king.c)) {
        return true;
      }
    }
  }
  return false;
}

export function getShogiCheckingAttackers(board: ShogiBoard, side: ShogiSide): ShogiPos[] {
  const king = findShogiKing(board, side);
  if (!king) return [];
  const opp: ShogiSide = side === 'sente' ? 'gote' : 'sente';
  const attackers: ShogiPos[] = [];
  for (let r = 0; r < SHOGI_SIZE; r++) {
    for (let c = 0; c < SHOGI_SIZE; c++) {
      const p = board[r][c];
      if (!p || p.side !== opp) continue;
      if (getPseudoTargets(board, r, c).some((t) => t.r === king.r && t.c === king.c)) {
        attackers.push({ r, c });
      }
    }
  }
  return attackers;
}

export function getPseudoShogiDrops(
  board: ShogiBoard,
  hands: ShogiHands,
  side: ShogiSide,
  dropType: Exclude<ShogiPieceType, 'K'>
): ShogiPos[] {
  if (hands[side][dropType] <= 0) return [];
  const res: ShogiPos[] = [];
  const pawnCols = new Set<number>();
  if (dropType === 'P') {
    for (let r = 0; r < SHOGI_SIZE; r++) {
      for (let c = 0; c < SHOGI_SIZE; c++) {
        const p = board[r][c];
        if (p && p.side === side && p.type === 'P' && !p.promoted) pawnCols.add(c);
      }
    }
  }
  for (let r = 0; r < SHOGI_SIZE; r++) {
    if (dropType === 'P' || dropType === 'L') {
      if ((side === 'sente' && r === 0) || (side === 'gote' && r === 8)) continue;
    }
    if (dropType === 'N') {
      if ((side === 'sente' && r <= 1) || (side === 'gote' && r >= 7)) continue;
    }
    for (let c = 0; c < SHOGI_SIZE; c++) {
      if (board[r][c] !== null) continue;
      if (dropType === 'P' && pawnCols.has(c)) continue;
      res.push({ r, c });
    }
  }
  return res;
}

export function applyShogiMove(
  board: ShogiBoard,
  hands: ShogiHands,
  side: ShogiSide,
  move: ShogiMove
): { board: ShogiBoard; hands: ShogiHands; captured: ShogiPieceType | null } {
  const nextBoard = cloneShogiBoard(board);
  const nextHands = cloneShogiHands(hands);
  let captured: ShogiPieceType | null = null;

  if (move.from) {
    const piece = nextBoard[move.from.r][move.from.c];
    if (!piece) return { board: nextBoard, hands: nextHands, captured: null };
    const dest = nextBoard[move.to.r][move.to.c];
    if (dest) {
      captured = dest.type;
      if (dest.type !== 'K') {
        nextHands[side][dest.type] += 1;
      }
    }
    nextBoard[move.from.r][move.from.c] = null;
    nextBoard[move.to.r][move.to.c] = {
      ...piece,
      promoted: piece.promoted || Boolean(move.promote),
    };
  } else if (move.dropType) {
    if (nextHands[side][move.dropType] > 0) {
      nextHands[side][move.dropType] -= 1;
      nextBoard[move.to.r][move.to.c] = {
        side,
        type: move.dropType,
        promoted: false,
      };
    }
  }

  return { board: nextBoard, hands: nextHands, captured };
}

export function getLegalShogiMovesFrom(
  board: ShogiBoard,
  hands: ShogiHands,
  r: number,
  c: number
): ShogiPos[] {
  const piece = board[r][c];
  if (!piece) return [];
  const targets = getPseudoTargets(board, r, c);
  return targets.filter((t) => {
    const res = applyShogiMove(board, hands, piece.side, {
      from: { r, c },
      to: t,
      promote: mustPromotePiece(piece, t.r),
    });
    return !isShogiKingInCheck(res.board, piece.side);
  });
}

/**
 * Official Shogi rule: Uchifuzume (打步詰 / Drop-Pawn-Mate) is forbidden.
 * Dropping an unpromoted Pawn directly in front of the opponent's King is illegal
 * if it immediately delivers checkmate (opponent has no legal board move to capture it or escape).
 * (Because a Pawn attacks from distance 1, interposing via drop is impossible.)
 */
export function isDropPawnMate(
  board: ShogiBoard,
  hands: ShogiHands,
  side: ShogiSide,
  r: number,
  c: number
): boolean {
  if (board[r][c] !== null) return false;
  const opp: ShogiSide = side === 'sente' ? 'gote' : 'sente';
  const oppKing = findShogiKing(board, opp);
  if (!oppKing) return false;
  const forward = side === 'sente' ? -1 : 1;
  // A dropped pawn only checks the opponent's king if placed directly in front of it
  if (r + forward !== oppKing.r || c !== oppKing.c) return false;

  const sim = applyShogiMove(board, hands, side, { dropType: 'P', to: { r, c } });
  // If opponent's king can escape or any opponent board piece can capture the dropped pawn, it's NOT mate
  for (let or = 0; or < SHOGI_SIZE; or++) {
    for (let oc = 0; oc < SHOGI_SIZE; oc++) {
      const p = sim.board[or][oc];
      if (!p || p.side !== opp) continue;
      if (getLegalShogiMovesFrom(sim.board, sim.hands, or, oc).length > 0) {
        return false;
      }
    }
  }
  return true;
}

export function getLegalShogiDrops(
  board: ShogiBoard,
  hands: ShogiHands,
  side: ShogiSide,
  dropType: Exclude<ShogiPieceType, 'K'>
): ShogiPos[] {
  if (hands[side][dropType] <= 0) return [];
  const res: ShogiPos[] = [];

  // Check Nifu (二步): cannot drop unpromoted pawn on a file that already has your unpromoted pawn
  const pawnCols = new Set<number>();
  if (dropType === 'P') {
    for (let r = 0; r < SHOGI_SIZE; r++) {
      for (let c = 0; c < SHOGI_SIZE; c++) {
        const p = board[r][c];
        if (p && p.side === side && p.type === 'P' && !p.promoted) {
          pawnCols.add(c);
        }
      }
    }
  }

  for (let r = 0; r < SHOGI_SIZE; r++) {
    // Cannot drop on dead ranks where piece could never move
    if (dropType === 'P' || dropType === 'L') {
      if ((side === 'sente' && r === 0) || (side === 'gote' && r === 8)) continue;
    }
    if (dropType === 'N') {
      if ((side === 'sente' && r <= 1) || (side === 'gote' && r >= 7)) continue;
    }
    for (let c = 0; c < SHOGI_SIZE; c++) {
      if (board[r][c] !== null) continue;
      if (dropType === 'P' && pawnCols.has(c)) continue;
      const sim = applyShogiMove(board, hands, side, { dropType, to: { r, c } });
      if (isShogiKingInCheck(sim.board, side)) continue;
      // Enforce Uchifuzume (打步詰)
      if (dropType === 'P' && isDropPawnMate(board, hands, side, r, c)) continue;
      res.push({ r, c });
    }
  }

  return res;
}

export function getAllLegalShogiMoves(
  board: ShogiBoard,
  hands: ShogiHands,
  side: ShogiSide
): ShogiMove[] {
  const all: ShogiMove[] = [];

  for (let r = 0; r < SHOGI_SIZE; r++) {
    for (let c = 0; c < SHOGI_SIZE; c++) {
      const p = board[r][c];
      if (!p || p.side !== side) continue;
      const targets = getLegalShogiMovesFrom(board, hands, r, c);
      for (const t of targets) {
        const canP = canPromotePiece(p, r, t.r);
        const mustP = mustPromotePiece(p, t.r);
        if (mustP) {
          all.push({ from: { r, c }, to: t, promote: true });
        } else if (canP) {
          all.push({ from: { r, c }, to: t, promote: true });
          // For Silver/Knight, non-promotion can occasionally matter, for R/B/P promoting is almost always better
          if (p.type === 'S' || p.type === 'N') {
            all.push({ from: { r, c }, to: t, promote: false });
          }
        } else {
          all.push({ from: { r, c }, to: t, promote: false });
        }
      }
    }
  }

  for (const dt of SHOGI_HAND_ORDER) {
    if (hands[side][dt] <= 0) continue;
    const dropTargets = getLegalShogiDrops(board, hands, side, dt);
    for (const t of dropTargets) {
      all.push({ dropType: dt, to: t });
    }
  }

  return all;
}

export function formatShogiNotation(
  side: ShogiSide,
  pieceType: ShogiPieceType,
  promotedBefore: boolean,
  to: ShogiPos,
  promotedNow: boolean,
  isDrop: boolean
): string {
  const files = ['9', '8', '7', '6', '5', '4', '3', '2', '1'];
  const ranks = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const prefix = side === 'sente' ? '▲' : '△';
  const label = promotedBefore
    ? SHOGI_KANJI[pieceType].promoted ?? SHOGI_KANJI[pieceType].normal
    : SHOGI_KANJI[pieceType].normal;
  const suffix = isDrop ? '打' : promotedNow ? '成' : '';
  return `${prefix}${files[to.c]}${ranks[to.r]}${label}${suffix}`;
}

function evaluateShogiPosition(board: ShogiBoard, hands: ShogiHands): number {
  let score = 0; // positive favors gote (AI)
  const goteKing = findShogiKing(board, 'gote');
  const senteKing = findShogiKing(board, 'sente');

  for (let r = 0; r < SHOGI_SIZE; r++) {
    for (let c = 0; c < SHOGI_SIZE; c++) {
      const p = board[r][c];
      if (!p) continue;
      let v = PIECE_VALUES[p.type];
      if (p.promoted) {
        v += p.type === 'R' || p.type === 'B' ? 320 : p.type === 'P' ? 420 : 140;
      }

      const advance = p.side === 'gote' ? r : 8 - r;
      const centerBonus = 4 - Math.abs(4 - c);
      if (p.type !== 'K') {
        v += advance * 11 + centerBonus * 6;
      }

      // King shelter bonus: Gold/Silver adjacent to own King
      if (p.type === 'G' || p.type === 'S') {
        const ownK = p.side === 'gote' ? goteKing : senteKing;
        if (ownK && Math.abs(ownK.r - r) <= 1 && Math.abs(ownK.c - c) <= 1) {
          v += 45;
        }
      }

      // Enemy king proximity attack bonus for promoted/major pieces
      const oppK = p.side === 'gote' ? senteKing : goteKing;
      if (oppK && (p.type === 'R' || p.type === 'B' || p.type === 'G' || p.promoted)) {
        const dist = Math.abs(oppK.r - r) + Math.abs(oppK.c - c);
        if (dist <= 3) v += (4 - dist) * 24;
      }

      score += p.side === 'gote' ? v : -v;
    }
  }

  for (const dt of SHOGI_HAND_ORDER) {
    score += hands.gote[dt] * (PIECE_VALUES[dt] * 1.04);
    score -= hands.sente[dt] * (PIECE_VALUES[dt] * 1.04);
  }
  return score;
}

function scoreShogiMoveForOrdering(board: ShogiBoard, mv: ShogiMove): number {
  let sc = 0;
  const target = board[mv.to.r][mv.to.c];
  if (target) {
    sc += PIECE_VALUES[target.type] * 12 + (target.promoted ? 300 : 0);
  }
  if (mv.promote) sc += 500;
  if (mv.dropType) {
    // Prefer tactical drops near center or opponent camp
    sc += PIECE_VALUES[mv.dropType] * 0.4 + mv.to.r * 15;
  }
  return sc;
}

function isSquareAttackedBy(board: ShogiBoard, r: number, c: number, attackerSide: ShogiSide): boolean {
  for (let rr = 0; rr < SHOGI_SIZE; rr++) {
    for (let cc = 0; cc < SHOGI_SIZE; cc++) {
      const p = board[rr][cc];
      if (p && p.side === attackerSide) {
        const targets = getPseudoTargets(board, rr, cc);
        if (targets.some((t) => t.r === r && t.c === c)) return true;
      }
    }
  }
  return false;
}

function pickShogiOpeningBookMove(
  board: ShogiBoard,
  hands: ShogiHands,
  legal: ShogiMove[]
): ShogiMove | null {
  // Only apply during quiet opening when neither side has pieces in hand
  const hasHand =
    SHOGI_HAND_ORDER.some((t) => hands.gote[t] > 0 || hands.sente[t] > 0);
  if (hasHand || isShogiKingInCheck(board, 'gote')) return null;

  // Detect already-chosen Gote Rook file so follow-up castle/formation stays coherent
  const rookOn5 = board[1][4]?.side === 'gote' && board[1][4]?.type === 'R'; // 中飛車
  const rookOn4 = board[1][5]?.side === 'gote' && board[1][5]?.type === 'R'; // 四間飛車
  const rookOn3 = board[1][6]?.side === 'gote' && board[1][6]?.type === 'R'; // 三間飛車
  const pawn8Pushed = board[3][1]?.side === 'gote' && board[3][1]?.type === 'P'; // 居飛車

  type ShogiPlan = [number, number, number, number][];

  // 1. 居飛車・矢倉 (Static Rook Yagura)
  const staticYagura: ShogiPlan = [
    [2, 6, 3, 6], // △3四歩 (open bishop diagonal)
    [2, 1, 3, 1], // △8四歩 (advance rook pawn)
    [0, 5, 1, 5], // △4二金 / 守衛
    [3, 1, 4, 1], // △8五歩 (press rook file)
    [0, 6, 1, 6], // △3二銀 (protect bishop head)
    [0, 2, 1, 2], // △7二銀 (develop left silver)
    [0, 4, 1, 3], // △6二玉 (shelter king)
  ];

  // 2. 四間飛車・美濃囲い (Fourth-File Ranging Rook + Mino Castle)
  const fourthFileRook: ShogiPlan = [
    [2, 6, 3, 6], // △3四歩
    [2, 5, 3, 5], // △4四歩 (close bishop diagonal)
    [1, 1, 1, 5], // △4二飛 (swing rook to 4th file!)
    [0, 4, 1, 3], // △6二玉 (walk king toward Mino)
    [1, 3, 1, 2], // △7二玉
    [0, 2, 1, 1], // △8二銀 / wait: king to 8二 or silver to 7二
    [0, 6, 1, 6], // △3二銀
  ];

  // 3. 中飛車 (Central Rook — sharp center breakthrough!)
  const centralRook: ShogiPlan = [
    [2, 6, 3, 6], // △3四歩
    [2, 4, 3, 4], // △5四歩 (open central file)
    [1, 1, 1, 4], // △5二飛 (Central Rook!)
    [0, 4, 1, 3], // △6二玉
    [1, 3, 1, 2], // △7二玉
    [3, 4, 4, 4], // △5五歩 (seize central vanguard)
    [0, 6, 1, 6], // △3二銀
  ];

  // 4. 三間飛車 (Third-File Ranging Rook)
  const thirdFileRook: ShogiPlan = [
    [2, 6, 3, 6], // △3四歩
    [1, 1, 1, 6], // △3二飛 (swing rook to 3rd file!)
    [0, 4, 1, 3], // △6二玉
    [1, 3, 1, 2], // △7二玉
    [2, 5, 3, 5], // △4四歩
    [0, 5, 1, 4], // △5二金
  ];

  // 5. 急戰居飛車 (Fast Static Rook Push)
  const fastStaticRook: ShogiPlan = [
    [2, 1, 3, 1], // △8四歩 (immediate rook pawn!)
    [3, 1, 4, 1], // △8五歩
    [2, 6, 3, 6], // △3四歩
    [0, 6, 1, 6], // △3二銀
    [0, 5, 1, 5], // △4二金
    [0, 2, 1, 2], // △7二銀
  ];

  let plans: ShogiPlan[];
  if (rookOn5) plans = [centralRook];
  else if (rookOn4) plans = [fourthFileRook];
  else if (rookOn3) plans = [thirdFileRook];
  else if (pawn8Pushed) plans = [staticYagura, fastStaticRook];
  else plans = [staticYagura, fourthFileRook, centralRook, thirdFileRook, fastStaticRook];

  const shuffled = [...plans].sort(() => Math.random() - 0.5);
  for (const bookPlan of shuffled) {
    for (const [fr, fc, tr, tc] of bookPlan) {
      const mv = legal.find(
        (m) => m.from && m.from.r === fr && m.from.c === fc && m.to.r === tr && m.to.c === tc
      );
      if (mv) {
        const sim = applyShogiMove(board, hands, 'gote', mv);
        // Never play a book move straight into an undefended capture
        if (!isSquareAttackedBy(sim.board, mv.to.r, mv.to.c, 'sente')) {
          return mv;
        }
      }
    }
  }
  return null;
}

export function evaluateShogiBotAdvantage(board: ShogiBoard, hands: ShogiHands): number {
  const raw = evaluateShogiPosition(board, hands) / 700;
  return Math.max(-3, Math.min(3, raw));
}

export function isShogiBotSeverelyLost(board: ShogiBoard, hands: ShogiHands): boolean {
  const moves = getAllLegalShogiMoves(board, hands, 'gote');
  if (moves.length === 0) return false;
  for (const mv of moves) {
    const sim = applyShogiMove(board, hands, 'gote', mv);
    if (
      isShogiKingInCheck(sim.board, 'sente') &&
      getAllLegalShogiMoves(sim.board, sim.hands, 'sente').length === 0
    ) {
      return false;
    }
  }
  return evaluateShogiPosition(board, hands) <= -1450;
}

function getShogiSearchConfig(band: BotRankBand): {
  boardLimit: number;
  replyLimit: number;
  dropLimit: number;
  checkRecapture: boolean;
} {
  switch (band) {
    case 'chukui':
      return { boardLimit: 12, replyLimit: 5, dropLimit: 6, checkRecapture: false };
    case 'buwang':
      return { boardLimit: 16, replyLimit: 8, dropLimit: 10, checkRecapture: false };
    case 'suoju':
      return { boardLimit: 22, replyLimit: 12, dropLimit: 14, checkRecapture: false };
    case 'pozhen':
      return { boardLimit: 28, replyLimit: 16, dropLimit: 18, checkRecapture: true };
    case 'duoshuai':
      return { boardLimit: 32, replyLimit: 19, dropLimit: 20, checkRecapture: true };
    case 'guicai':
      return { boardLimit: 36, replyLimit: 22, dropLimit: 22, checkRecapture: true };
    case 'zhonghu':
      return { boardLimit: 40, replyLimit: 24, dropLimit: 24, checkRecapture: true };
    case 'zhiqizhe':
    default:
      return { boardLimit: 44, replyLimit: 26, dropLimit: 26, checkRecapture: true };
  }
}

/**
 * Fast 3rd-ply recapture quiescence: if Sente just captured a piece on (tr, tc),
 * check Gote's best immediate legal recapture on that square so 破陣+ bots evaluate exchanges accurately.
 */
function resolveGoteRecapture(
  board: ShogiBoard,
  hands: ShogiHands,
  targetR: number,
  targetC: number,
  standPat: number
): number {
  let best = standPat;
  for (let r = 0; r < SHOGI_SIZE; r++) {
    for (let c = 0; c < SHOGI_SIZE; c++) {
      const p = board[r][c];
      if (!p || p.side !== 'gote') continue;
      const targets = getPseudoTargets(board, r, c);
      if (!targets.some((t) => t.r === targetR && t.c === targetC)) continue;
      const promote = canPromotePiece(p, r, targetR) || mustPromotePiece(p, targetR);
      const afterRecap = applyShogiMove(board, hands, 'gote', {
        from: { r, c },
        to: { r: targetR, c: targetC },
        promote,
      });
      if (isShogiKingInCheck(afterRecap.board, 'gote')) continue;
      let val = evaluateShogiPosition(afterRecap.board, afterRecap.hands);
      // Account for Sente re-recapturing our recapturing piece if the square is still attacked
      if (isSquareAttackedBy(afterRecap.board, targetR, targetC, 'sente')) {
        const recapPiece = afterRecap.board[targetR][targetC];
        if (recapPiece) {
          val -= PIECE_VALUES[recapPiece.type] * 0.72;
        }
      }
      if (val > best) best = val;
    }
  }
  return best;
}

export function pickAiShogiMove(
  board: ShogiBoard,
  hands: ShogiHands,
  skill?: BotSkillProfile
): ShogiMove | null {
  const moves = getAllLegalShogiMoves(board, hands, 'gote');
  if (moves.length === 0) return null;

  // 1. Check for instant checkmate (詰み)
  for (const mv of moves) {
    const sim = applyShogiMove(board, hands, 'gote', mv);
    if (
      isShogiKingInCheck(sim.board, 'sente') &&
      getAllLegalShogiMoves(sim.board, sim.hands, 'sente').length === 0
    ) {
      return mv;
    }
  }

  // 2. Authentic Shogi opening moves when no free capture is available and skill permits
  const hasMajorCapture = moves.some((m) => {
    const t = board[m.to.r][m.to.c];
    return t && PIECE_VALUES[t.type] >= 300;
  });
  if ((!skill || skill.useOpeningBook) && !hasMajorCapture) {
    const bookMove = pickShogiOpeningBookMove(board, hands, moves);
    if (bookMove) return bookMove;
  }

  // 3. Order and prune candidates calibrated to all 8 rank bands
  const band: BotRankBand = skill?.rankBand ?? resolveRankBandByElo(skill?.elo ?? 1500);
  const cfg = getShogiSearchConfig(band);
  const senteKing = findShogiKing(board, 'sente');
  const sortedMoves = [...moves].sort(
    (a, b) => scoreShogiMoveForOrdering(board, b) - scoreShogiMoveForOrdering(board, a)
  );
  const boardMoves = sortedMoves.filter((m) => m.from !== undefined);
  const tacticalDrops = sortedMoves
    .filter((m) => {
      if (!m.dropType) return false;
      if (senteKing && Math.abs(senteKing.r - m.to.r) <= 2 && Math.abs(senteKing.c - m.to.c) <= 2) {
        return true;
      }
      return m.to.r >= 2 && m.to.r <= 7;
    })
    .slice(0, cfg.dropLimit);
  const candidates = [...boardMoves.slice(0, cfg.boardLimit), ...tacticalDrops];

  const ranked: { move: ShogiMove; score: number }[] = [];

  for (const mv of candidates) {
    const sim = applyShogiMove(board, hands, 'gote', mv);
    const senteReplies = getAllLegalShogiMoves(sim.board, sim.hands, 'sente');

    if (senteReplies.length === 0) {
      return mv;
    }

    const orderedReplies = senteReplies
      .sort(
        (a, b) =>
          scoreShogiMoveForOrdering(sim.board, b) - scoreShogiMoveForOrdering(sim.board, a)
      )
      .slice(0, cfg.replyLimit);

    let worstForGote = Infinity;
    for (const sMv of orderedReplies) {
      const targetBefore = sim.board[sMv.to.r][sMv.to.c];
      const afterSente = applyShogiMove(sim.board, sim.hands, 'sente', sMv);
      let val = evaluateShogiPosition(afterSente.board, afterSente.hands);

      if (cfg.checkRecapture && targetBefore !== null) {
        val = resolveGoteRecapture(afterSente.board, afterSente.hands, sMv.to.r, sMv.to.c, val);
      }

      if (isShogiKingInCheck(afterSente.board, 'gote')) {
        val -= 85;
      }
      if (val < worstForGote) {
        worstForGote = val;
      }
    }

    if (isShogiKingInCheck(sim.board, 'sente')) {
      worstForGote += 35;
    }
    if (mv.promote) {
      worstForGote += 30;
    }

    ranked.push({ move: mv, score: worstForGote });
  }

  ranked.sort((a, b) => b.score - a.score);
  return pickMoveWithSkill(ranked, skill, 120) ?? moves[0];
}
