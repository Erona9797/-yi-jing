import { pickMoveWithSkill, type BotSkillProfile } from '../utils/botBehavior';

export type DcSide = 'red' | 'black';
export type DcType = 'king' | 'advisor' | 'elephant' | 'rook' | 'horse' | 'cannon' | 'pawn';

export interface DcPiece {
  id: string;
  side: DcSide;
  type: DcType;
  rank: number; // 7=king ... 1=pawn
  label: string;
  revealed: boolean;
}

export type DcBoard = (DcPiece | null)[][]; // 4 rows x 8 cols

export interface DcPos {
  r: number;
  c: number;
}

export interface DcAction {
  kind: 'flip' | 'move';
  from: DcPos;
  to?: DcPos;
  captured?: DcPiece | null;
}

const DECK_SPEC: { type: DcType; rank: number; count: number; red: string; black: string }[] = [
  { type: 'king', rank: 7, count: 1, red: '帥', black: '將' },
  { type: 'advisor', rank: 6, count: 2, red: '仕', black: '士' },
  { type: 'elephant', rank: 5, count: 2, red: '相', black: '象' },
  { type: 'rook', rank: 4, count: 2, red: '俥', black: '車' },
  { type: 'horse', rank: 3, count: 2, red: '傌', black: '馬' },
  { type: 'cannon', rank: 2, count: 2, red: '炮', black: '砲' },
  { type: 'pawn', rank: 1, count: 5, red: '兵', black: '卒' },
];

export function createInitialDarkChessBoard(): DcBoard {
  const pieces: DcPiece[] = [];
  let idx = 0;
  for (const side of ['red', 'black'] as DcSide[]) {
    for (const spec of DECK_SPEC) {
      for (let i = 0; i < spec.count; i++) {
        pieces.push({
          id: `dc-${side}-${spec.type}-${idx++}`,
          side,
          type: spec.type,
          rank: spec.rank,
          label: side === 'red' ? spec.red : spec.black,
          revealed: false,
        });
      }
    }
  }

  // Fisher-Yates shuffle
  for (let i = pieces.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
  }

  const board: DcBoard = Array.from({ length: 4 }, () => Array(8).fill(null));
  let k = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      board[r][c] = pieces[k++];
    }
  }
  return board;
}

export function cloneDcBoard(board: DcBoard): DcBoard {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function canDcCapture(attacker: DcPiece, defender: DcPiece): boolean {
  if (attacker.side === defender.side) return false;
  if (!defender.revealed) return false;
  if (attacker.type === 'cannon') return true;
  if (attacker.type === 'pawn' && defender.type === 'king') return true;
  if (attacker.type === 'king' && defender.type === 'pawn') return false;
  return attacker.rank >= defender.rank;
}

export function getDcLegalTargets(board: DcBoard, r: number, c: number): DcPos[] {
  const piece = board[r][c];
  if (!piece || !piece.revealed) return [];
  const targets: DcPos[] = [];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  // Adjacent move or non-cannon capture
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= 4 || nc < 0 || nc >= 8) continue;
    const occ = board[nr][nc];
    if (!occ) {
      targets.push({ r: nr, c: nc });
    } else if (piece.type !== 'cannon' && canDcCapture(piece, occ)) {
      targets.push({ r: nr, c: nc });
    }
  }

  // Cannon jump capture (across exact 1 piece, revealed or unrevealed)
  if (piece.type === 'cannon') {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      let jumped = false;
      while (nr >= 0 && nr < 4 && nc >= 0 && nc < 8) {
        const occ = board[nr][nc];
        if (!jumped) {
          if (occ) jumped = true;
        } else {
          if (occ) {
            if (occ.revealed && occ.side !== piece.side) {
              targets.push({ r: nr, c: nc });
            }
            break;
          }
        }
        nr += dr;
        nc += dc;
      }
    }
  }

  return targets;
}

export function getAllDcActions(board: DcBoard, side: DcSide): DcAction[] {
  const actions: DcAction[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (!p.revealed) {
        actions.push({ kind: 'flip', from: { r, c } });
      } else if (p.side === side) {
        const targets = getDcLegalTargets(board, r, c);
        for (const to of targets) {
          actions.push({
            kind: 'move',
            from: { r, c },
            to,
            captured: board[to.r][to.c],
          });
        }
      }
    }
  }
  return actions;
}

export function countDcSidePieces(board: DcBoard, side: DcSide): number {
  let count = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.side === side) count++;
    }
  }
  return count;
}

const DC_STRATEGIC_VALUE: Record<DcType, number> = {
  king: 120,
  advisor: 85,
  elephant: 62,
  rook: 48,
  horse: 34,
  cannon: 76, // Cannons are huge strategic assets in Dark Chess!
  pawn: 26, // Pawns kill Kings!
};

function isDcSquareThreatened(
  board: DcBoard,
  r: number,
  c: number,
  victim: DcPiece,
  oppSide: DcSide
): boolean {
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const [dr, dc] of dirs) {
    // Adjacent enemy attacker
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < 4 && nc >= 0 && nc < 8) {
      const adj = board[nr][nc];
      if (adj && adj.revealed && adj.side === oppSide && adj.type !== 'cannon' && canDcCapture(adj, victim)) {
        return true;
      }
    }
    // Enemy cannon across exactly 1 screen
    let sr = r + dr;
    let sc = c + dc;
    let screenSeen = false;
    while (sr >= 0 && sr < 4 && sc >= 0 && sc < 8) {
      const cell = board[sr][sc];
      if (!screenSeen) {
        if (cell) screenSeen = true;
      } else {
        if (cell) {
          if (cell.revealed && cell.side === oppSide && cell.type === 'cannon') {
            return true;
          }
          break;
        }
      }
      sr += dr;
      sc += dc;
    }
  }
  return false;
}

function applyDcSimMove(board: DcBoard, from: DcPos, to: DcPos): DcBoard {
  const next = cloneDcBoard(board);
  next[to.r][to.c] = next[from.r][from.c];
  next[from.r][from.c] = null;
  return next;
}

function scoreFlipSquare(board: DcBoard, r: number, c: number, oppSide: DcSide, mySide: DcSide): number {
  let score = 12;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= 4 || nc < 0 || nc >= 8) continue;
    const adj = board[nr][nc];
    if (!adj || !adj.revealed) continue;
    if (adj.side === oppSide) {
      // Strongly avoid flipping right next to high-rank enemy pieces (free meal for opponent!)
      if (adj.type !== 'cannon') {
        score -= adj.rank * 6;
      }
    } else if (adj.side === mySide) {
      // Flipping near own strong pieces offers backup protection
      score += Math.min(adj.rank, 5) * 1.5;
    }
  }
  // Avoid flipping directly on an enemy cannon firing line
  const dummyVictim: DcPiece = {
    id: 'sim',
    side: mySide,
    type: 'rook',
    rank: 4,
    label: '',
    revealed: true,
  };
  if (isDcSquareThreatened(board, r, c, dummyVictim, oppSide)) {
    score -= 22;
  }
  return score;
}

export function isAnyDcPieceThreatened(board: DcBoard, side: DcSide): boolean {
  const oppSide: DcSide = side === 'red' ? 'black' : 'red';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.revealed && p.side === side && isDcSquareThreatened(board, r, c, p, oppSide)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Normalized advantage from `side` (opponent) perspective for draw-offer evaluation.
 * Positive = opponent ahead, negative = opponent behind (~65 pts ≈ 1 strong piece).
 */
export function evaluateDarkChessBotAdvantage(
  board: DcBoard,
  side: DcSide
): { advantage: number; hiddenCount: number } {
  let hiddenCount = 0;
  let myValue = 0;
  let oppValue = 0;
  let myCount = 0;
  let oppCount = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (!p.revealed) {
        hiddenCount++;
        continue;
      }
      if (p.side === side) {
        myCount++;
        myValue += DC_STRATEGIC_VALUE[p.type];
      } else {
        oppCount++;
        oppValue += DC_STRATEGIC_VALUE[p.type];
      }
    }
  }
  const valueDiff = myValue - oppValue + (myCount - oppCount) * 8;
  return {
    advantage: valueDiff / 65,
    hiddenCount,
  };
}

export function isDcBotSeverelyLost(board: DcBoard, side: DcSide): boolean {
  let hiddenCount = 0;
  let myCount = 0;
  let oppCount = 0;
  let myValue = 0;
  let oppValue = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (!p.revealed) {
        hiddenCount++;
        continue;
      }
      if (p.side === side) {
        myCount++;
        myValue += DC_STRATEGIC_VALUE[p.type];
      } else {
        oppCount++;
        oppValue += DC_STRATEGIC_VALUE[p.type];
      }
    }
  }
  // Only resign once all pieces are flipped and bot is hopelessly outmatched
  return hiddenCount === 0 && myCount <= 2 && oppCount >= 5 && oppValue - myValue >= 160;
}

export function pickSmartDcAction(
  board: DcBoard,
  side: DcSide,
  skill?: BotSkillProfile
): DcAction | null {
  const actions = getAllDcActions(board, side);
  if (actions.length === 0) return null;

  const oppSide: DcSide = side === 'red' ? 'black' : 'red';

  // Gather visible enemy targets for active pursuit scoring
  const visibleEnemies: { r: number; c: number; piece: DcPiece }[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.revealed && p.side === oppSide) {
        visibleEnemies.push({ r, c, piece: p });
      }
    }
  }

  const ranked: { move: DcAction; score: number }[] = [];

  for (const action of actions) {
    let sc = 0;

    if (action.kind === 'move' && action.to) {
      const piece = board[action.from.r][action.from.c];
      if (!piece) continue;
      const myVal = DC_STRATEGIC_VALUE[piece.type];
      const wasThreatened = isDcSquareThreatened(board, action.from.r, action.from.c, piece, oppSide);
      const after = applyDcSimMove(board, action.from, action.to);
      const willBeThreatened = isDcSquareThreatened(after, action.to.r, action.to.c, piece, oppSide);

      if (action.captured) {
        const capVal = DC_STRATEGIC_VALUE[action.captured.type];
        sc += 95 + capVal * 1.6;
        if (willBeThreatened) {
          sc -= myVal * 1.35;
        }
        if (wasThreatened) {
          sc += myVal * 0.6;
        }
      } else {
        if (wasThreatened && !willBeThreatened) {
          sc += 68 + myVal * 1.1;
        } else if (wasThreatened && willBeThreatened) {
          sc -= myVal * 0.8;
        } else if (willBeThreatened) {
          sc -= 90 + myVal * 1.4;
        } else {
          let bestHuntGain = 0;
          for (const enemy of visibleEnemies) {
            if (!canDcCapture(piece, enemy.piece)) continue;
            if (piece.type === 'cannon') {
              const alignedAfter =
                action.to.r === enemy.r || action.to.c === enemy.c;
              if (alignedAfter) {
                bestHuntGain = Math.max(bestHuntGain, 22 + DC_STRATEGIC_VALUE[enemy.piece.type] * 0.25);
              }
            } else {
              const distBefore = Math.abs(action.from.r - enemy.r) + Math.abs(action.from.c - enemy.c);
              const distAfter = Math.abs(action.to.r - enemy.r) + Math.abs(action.to.c - enemy.c);
              if (distAfter < distBefore) {
                const gain =
                  (distAfter === 1 ? 36 : 18) + DC_STRATEGIC_VALUE[enemy.piece.type] * 0.35;
                if (gain > bestHuntGain) bestHuntGain = gain;
              }
            }
          }
          sc += bestHuntGain;
        }
      }
    } else if (action.kind === 'flip') {
      sc = 24 + scoreFlipSquare(board, action.from.r, action.from.c, oppSide, side);
    }

    sc += Math.random() * 1.5;
    ranked.push({ move: action, score: sc });
  }

  ranked.sort((a, b) => b.score - a.score);
  return pickMoveWithSkill(ranked, skill) ?? actions[0];
}
