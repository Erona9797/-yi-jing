import {
  pickMoveWithSkill,
  resolveRankBandByElo,
  type BotRankBand,
  type BotSkillProfile,
} from '../utils/botBehavior';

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

/**
 * Computes the opponent's best immediate capture swing on `afterBoard` (2-ply tactical lookahead),
 * accounting for whether our side can immediately recapture the opponent's attacking piece.
 */
function evaluateBestOppDcCounterSwing(
  afterBoard: DcBoard,
  oppSide: DcSide,
  mySide: DcSide
): number {
  let worstSwing = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const oppPiece = afterBoard[r][c];
      if (!oppPiece || !oppPiece.revealed || oppPiece.side !== oppSide) continue;
      const targets = getDcLegalTargets(afterBoard, r, c);
      for (const to of targets) {
        const victim = afterBoard[to.r][to.c];
        if (!victim || !victim.revealed || victim.side !== mySide) continue;
        const victimVal = DC_STRATEGIC_VALUE[victim.type];
        const oppVal = DC_STRATEGIC_VALUE[oppPiece.type];
        const simAfterOpp = applyDcSimMove(afterBoard, { r, c }, to);
        const canRecapture = isDcSquareThreatened(simAfterOpp, to.r, to.c, oppPiece, mySide);
        const netLoss = canRecapture ? Math.max(0, victimVal - oppVal * 0.78) : victimVal;
        if (netLoss > worstSwing) worstSwing = netLoss;
      }
    }
  }
  return worstSwing;
}

export function pickSmartDcAction(
  board: DcBoard,
  side: DcSide,
  skill?: BotSkillProfile
): DcAction | null {
  const actions = getAllDcActions(board, side);
  if (actions.length === 0) return null;

  const oppSide: DcSide = side === 'red' ? 'black' : 'red';
  const band: BotRankBand = skill?.rankBand ?? resolveRankBandByElo(skill?.elo ?? 1500);

  // Rank-calibrated tactical parameters (sharpened across all bands)
  const replyWeight =
    band === 'chukui'
      ? 0.15
      : band === 'buwang'
      ? 0.45
      : band === 'suoju'
      ? 0.78
      : band === 'pozhen'
      ? 1.02
      : band === 'duoshuai'
      ? 1.12
      : 1.22;
  const huntMultiplier =
    band === 'chukui'
      ? 0.7
      : band === 'buwang'
      ? 0.92
      : band === 'suoju'
      ? 1.08
      : band === 'pozhen'
      ? 1.24
      : 1.38;
  const safetyMultiplier =
    band === 'chukui' ? 0.8 : band === 'buwang' ? 0.98 : 1.16;

  // Gather visible enemy targets and hidden count
  const visibleEnemies: { r: number; c: number; piece: DcPiece }[] = [];
  let hiddenCount = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (!p.revealed) {
        hiddenCount++;
      } else if (p.side === oppSide) {
        visibleEnemies.push({ r, c, piece: p });
      }
    }
  }

  // Baseline worst threat already hanging on current board so saving a hanging ally gets proper credit
  const currentBoardThreat =
    replyWeight > 0 ? evaluateBestOppDcCounterSwing(board, oppSide, side) : 0;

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
        sc += 95 + capVal * 1.65;
        if (willBeThreatened) {
          // If the capture square is defended by us, trading evenly is much better than losing cleanly
          const canWeRecapture = isDcSquareThreatened(after, action.to.r, action.to.c, piece, side);
          sc -= myVal * (canWeRecapture ? 0.85 : 1.38) * safetyMultiplier;
        }
        if (wasThreatened) {
          sc += myVal * 0.65;
        }
      } else {
        if (wasThreatened && !willBeThreatened) {
          sc += (68 + myVal * 1.15) * safetyMultiplier;
        } else if (wasThreatened && willBeThreatened) {
          sc -= myVal * 0.85 * safetyMultiplier;
        } else if (willBeThreatened) {
          sc -= (92 + myVal * 1.45) * safetyMultiplier;
        } else {
          let bestHuntGain = 0;
          for (const enemy of visibleEnemies) {
            if (!canDcCapture(piece, enemy.piece)) continue;
            if (piece.type === 'cannon') {
              const alignedAfter =
                action.to.r === enemy.r || action.to.c === enemy.c;
              if (alignedAfter) {
                // Extra bonus if we actually have a 1-screen firing line right now!
                const cannonTargets = getDcLegalTargets(after, action.to.r, action.to.c);
                const threatensDirectly = cannonTargets.some(
                  (t) => t.r === enemy.r && t.c === enemy.c
                );
                const cannonGain =
                  (threatensDirectly ? 42 : 20) +
                  DC_STRATEGIC_VALUE[enemy.piece.type] * (threatensDirectly ? 0.48 : 0.24);
                if (cannonGain > bestHuntGain) bestHuntGain = cannonGain;
              }
            } else {
              const distBefore = Math.abs(action.from.r - enemy.r) + Math.abs(action.from.c - enemy.c);
              const distAfter = Math.abs(action.to.r - enemy.r) + Math.abs(action.to.c - enemy.c);
              if (distAfter < distBefore) {
                const endgameUrgency = hiddenCount <= 4 ? 1.25 : 1.0;
                const gain =
                  ((distAfter === 1 ? 38 : 18) + DC_STRATEGIC_VALUE[enemy.piece.type] * 0.36) *
                  endgameUrgency;
                if (gain > bestHuntGain) bestHuntGain = gain;
              }
            }
          }
          sc += bestHuntGain * huntMultiplier;
        }
      }

      // 2-ply global counter-threat check: catches leaving another piece exposed, opening enemy cannon lines, or rescuing a threatened ally
      if (replyWeight > 0) {
        const afterThreat = evaluateBestOppDcCounterSwing(after, oppSide, side);
        sc -= afterThreat * 1.05 * replyWeight;
        if (currentBoardThreat > 0 && afterThreat < currentBoardThreat) {
          sc += (currentBoardThreat - afterThreat) * 0.45 * replyWeight;
        }
      }
    } else if (action.kind === 'flip') {
      const flipScore = scoreFlipSquare(board, action.from.r, action.from.c, oppSide, side);
      // Vary opening flip style (corner ambush vs edge control vs center probe) when many tiles remain hidden
      const isCornerTile =
        (action.from.r === 0 || action.from.r === 3) &&
        (action.from.c === 0 || action.from.c === 7);
      const isCenterTile =
        (action.from.r === 1 || action.from.r === 2) &&
        action.from.c >= 2 &&
        action.from.c <= 5;
      const openingFlipBonus =
        hiddenCount >= 18
          ? (isCornerTile ? (Math.random() - 0.35) * 9 : isCenterTile ? (Math.random() - 0.4) * 8 : (Math.random() - 0.5) * 6)
          : 0;
      sc =
        24 +
        flipScore * (band === 'chukui' ? 0.45 : band === 'buwang' ? 0.75 : 1.15) +
        openingFlipBonus;
      // Higher ranks avoid flipping lazily when an urgent hanging piece needs rescue
      if (replyWeight > 0 && currentBoardThreat > 0) {
        sc -= currentBoardThreat * 0.85 * replyWeight;
      }
    }

    sc += Math.random() * (band === 'chukui' ? 7 : band === 'buwang' ? 4 : 2.6);
    ranked.push({ move: action, score: sc });
  }

  ranked.sort((a, b) => b.score - a.score);
  return pickMoveWithSkill(ranked, skill, 45) ?? actions[0];
}
