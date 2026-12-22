import {
  pickMoveWithSkill,
  resolveRankBandByElo,
  type BotRankBand,
  type BotSkillProfile,
} from '../utils/botBehavior';

export type GomokuSide = 'black' | 'white'; // black = player (moves first), white = AI
export type GomokuBoard = (GomokuSide | null)[][];

export interface GomokuPos {
  r: number;
  c: number;
}

export const GOMOKU_SIZE = 15;

const AXES: [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function createInitialGomokuBoard(): GomokuBoard {
  return Array.from({ length: GOMOKU_SIZE }, () =>
    Array.from({ length: GOMOKU_SIZE }, () => null)
  );
}

export function cloneGomokuBoard(board: GomokuBoard): GomokuBoard {
  return board.map((row) => [...row]);
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < GOMOKU_SIZE && c >= 0 && c < GOMOKU_SIZE;
}

export function formatGomokuCoord(r: number, c: number): string {
  const cols = 'ABCDEFGHIJKLMNO';
  return `${cols[c]}${GOMOKU_SIZE - r}`;
}

/**
 * Checks whether placing `side` at `(r, c)` forms 5+ in a row and returns the winning coordinates.
 */
export function findGomokuWinLine(
  board: GomokuBoard,
  r: number,
  c: number,
  side: GomokuSide
): GomokuPos[] | null {
  for (const [dr, dc] of AXES) {
    const line: GomokuPos[] = [{ r, c }];

    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc) && board[nr][nc] === side) {
      line.push({ r: nr, c: nc });
      nr += dr;
      nc += dc;
    }

    nr = r - dr;
    nc = c - dc;
    while (inBounds(nr, nc) && board[nr][nc] === side) {
      line.unshift({ r: nr, c: nc });
      nr -= dr;
      nc -= dc;
    }

    if (line.length >= 5) {
      return line;
    }
  }
  return null;
}

export function isGomokuBoardFull(board: GomokuBoard): boolean {
  for (let r = 0; r < GOMOKU_SIZE; r++) {
    for (let c = 0; c < GOMOKU_SIZE; c++) {
      if (board[r][c] === null) return false;
    }
  }
  return true;
}

/**
 * Finds all empty intersections where `side` would immediately achieve 5-in-a-row on the next move.
 */
export function findGomokuImmediateWinPoints(board: GomokuBoard, side: GomokuSide): GomokuPos[] {
  const threats: GomokuPos[] = [];
  for (let r = 0; r < GOMOKU_SIZE; r++) {
    for (let c = 0; c < GOMOKU_SIZE; c++) {
      if (board[r][c] !== null) continue;
      if (findGomokuWinLine(board, r, c, side)) {
        threats.push({ r, c });
      }
    }
  }
  return threats;
}

/**
 * Evaluates how strong placing `side` at empty square `(r, c)` is across all 4 axes,
 * recognizing BOTH contiguous lines AND split/jump patterns (e.g. XX_X, X_XX, XXX_X, XX_XX).
 */
function scoreGomokuPoint(
  board: GomokuBoard,
  r: number,
  c: number,
  side: GomokuSide
): number {
  let total = 0;
  let liveFours = 0;
  let rushFours = 0;
  let openThrees = 0;
  let openTwos = 0;

  for (const [dr, dc] of AXES) {
    // Build 9-char line centered at (r, c) where 'X' = side, '_' = empty, 'O' = opp/border
    let line = '';
    for (let k = -4; k <= 4; k++) {
      if (k === 0) {
        line += 'X';
        continue;
      }
      const nr = r + dr * k;
      const nc = c + dc * k;
      if (!inBounds(nr, nc)) {
        line += 'O';
      } else {
        const cell = board[nr][nc];
        line += cell === side ? 'X' : cell === null ? '_' : 'O';
      }
    }

    if (line.includes('XXXXX')) {
      return 10_000_000;
    }

    // Live Four: _XXXX_
    if (line.includes('_XXXX_')) {
      total += 500_000;
      liveFours++;
      continue;
    }

    // Rush Four or Split Four (any 5-cell window with 4 X's and 1 empty)
    const hasFour =
      line.includes('XXXX_') ||
      line.includes('_XXXX') ||
      line.includes('XXX_X') ||
      line.includes('X_XXX') ||
      line.includes('XX_XX');
    if (hasFour) {
      total += 42_000;
      rushFours++;
      continue;
    }

    // Open Three (contiguous _XXX_ with room for 5, or jump-three _XX_X_ / _X_XX_)
    const hasLiveThree =
      line.includes('__XXX_') ||
      line.includes('_XXX__') ||
      line.includes('_XX_X_') ||
      line.includes('_X_XX_');
    if (hasLiveThree) {
      total += 22_000;
      openThrees++;
      continue;
    }

    // Sleepy Three (1 end blocked, still has 5-cell room)
    const hasSleepThree =
      line.includes('OXXX__') ||
      line.includes('__XXXO') ||
      line.includes('OXX_X_') ||
      line.includes('_X_XXO') ||
      line.includes('OX_XX_') ||
      line.includes('_XX_XO') ||
      line.includes('X__XX') ||
      line.includes('XX__X');
    if (hasSleepThree) {
      total += 2_200;
      continue;
    }

    // Live Two (contiguous or split with open ends)
    if (line.includes('__XX__') || line.includes('_X_X_') || line.includes('_XX__') || line.includes('__XX_')) {
      total += 900;
      openTwos++;
    } else if (line.includes('OXX___') || line.includes('___XXO')) {
      total += 180;
    } else if (line.includes('_X_')) {
      total += 40;
    }
  }

  // Lethal multi-threat fork bonuses!
  if (liveFours >= 1 || rushFours >= 2) total += 450_000;
  if (rushFours >= 1 && openThrees >= 1) total += 260_000; // Four-Three kill!
  if (openThrees >= 2) total += 160_000; // Double-Three kill!
  if (openThrees >= 1 && openTwos >= 1) total += 6_000;

  return total;
}

function gatherGomokuCandidates(board: GomokuBoard): { candidates: GomokuPos[]; stoneCount: number } {
  const candidates: GomokuPos[] = [];
  let stoneCount = 0;

  for (let r = 0; r < GOMOKU_SIZE; r++) {
    for (let c = 0; c < GOMOKU_SIZE; c++) {
      if (board[r][c] !== null) {
        stoneCount++;
        continue;
      }
      let near = false;
      for (let dr = -2; dr <= 2 && !near; dr++) {
        for (let dc = -2; dc <= 2 && !near; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && board[nr][nc] !== null) {
            near = true;
          }
        }
      }
      if (near) candidates.push({ r, c });
    }
  }
  return { candidates, stoneCount };
}

export function hasUrgentGomokuThreat(board: GomokuBoard): boolean {
  const { candidates } = gatherGomokuCandidates(board);
  for (const pt of candidates) {
    if (scoreGomokuPoint(board, pt.r, pt.c, 'black') >= 120_000) return true;
  }
  return false;
}

export function evaluateGomokuBotAdvantage(board: GomokuBoard): number {
  const { candidates } = gatherGomokuCandidates(board);
  if (candidates.length === 0) return 0;
  let bestW = 0;
  let bestB = 0;
  let wThreats = 0;
  let bThreats = 0;
  for (const pt of candidates) {
    const w = scoreGomokuPoint(board, pt.r, pt.c, 'white');
    const b = scoreGomokuPoint(board, pt.r, pt.c, 'black');
    if (w > bestW) bestW = w;
    if (b > bestB) bestB = b;
    if (w >= 120_000) wThreats++;
    if (b >= 120_000) bThreats++;
  }
  if (bestW >= 10_000_000 && bestB < 10_000_000) return 2.4;
  if (bestB >= 10_000_000 && bestW < 10_000_000) return -2.2;
  const threatScore = (wThreats - bThreats) * 0.85;
  const peakDiff = Math.sign(bestW - bestB) * Math.min(1.2, Math.log10(1 + Math.abs(bestW - bestB) / 500) * 0.45);
  return Math.max(-3, Math.min(3, threatScore + peakDiff));
}

export function isGomokuBotSeverelyLost(board: GomokuBoard): boolean {
  const { candidates } = gatherGomokuCandidates(board);
  if (candidates.length === 0) return false;
  let bestWhiteAttack = 0;
  let unstoppableBlackThreats = 0;
  for (const pt of candidates) {
    const w = scoreGomokuPoint(board, pt.r, pt.c, 'white');
    const b = scoreGomokuPoint(board, pt.r, pt.c, 'black');
    if (w > bestWhiteAttack) bestWhiteAttack = w;
    if (b >= 10_000_000) unstoppableBlackThreats++;
  }
  // Player has two simultaneous winning 5-in-a-row spots (open 4 or double 4) and bot has no immediate win
  return bestWhiteAttack < 10_000_000 && unstoppableBlackThreats >= 2;
}

export function pickAiGomokuMove(board: GomokuBoard, skill?: BotSkillProfile): GomokuPos | null {
  const { candidates, stoneCount } = gatherGomokuCandidates(board);
  if (stoneCount === 0) return { r: 7, c: 7 };
  if (candidates.length === 0) return null;

  // Opening move 2 (White's very first move): vary across classical Renju openings — 斜指 (diagonal), 直指 (orthogonal), and occasional knight-jump
  if (stoneCount === 1) {
    let br = 7;
    let bc = 7;
    for (let r = 0; r < GOMOKU_SIZE; r++) {
      for (let c = 0; c < GOMOKU_SIZE; c++) {
        if (board[r][c] !== null) {
          br = r;
          bc = c;
        }
      }
    }
    const filterAndSort = (offsets: [number, number][]) =>
      offsets
        .map(([dr, dc]) => ({ r: br + dr, c: bc + dc }))
        .filter((p) => inBounds(p.r, p.c) && board[p.r][p.c] === null)
        .sort(
          (a, b) =>
            Math.abs(7 - a.r) + Math.abs(7 - a.c) - (Math.abs(7 - b.r) + Math.abs(7 - b.c))
        );

    const diagSpots = filterAndSort([
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ]);
    const orthoSpots = filterAndSort([
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]);
    const knightSpots = filterAndSort([
      [-2, -1],
      [-2, 1],
      [2, -1],
      [2, 1],
      [-1, -2],
      [1, -2],
      [-1, 2],
      [1, 2],
    ]);

    const roll = Math.random();
    const pool =
      roll < 0.54 && diagSpots.length > 0
        ? diagSpots.slice(0, Math.min(4, diagSpots.length))
        : roll < 0.94 && orthoSpots.length > 0
        ? orthoSpots.slice(0, Math.min(4, orthoSpots.length))
        : knightSpots.slice(0, Math.min(4, knightSpots.length));

    // Prefer spots near center when Black opened off-center, else pick freely among all 4 directions
    const bestDist = pool.length > 0 ? Math.abs(7 - pool[0].r) + Math.abs(7 - pool[0].c) : 0;
    const balancedPool = pool.filter(
      (p) => Math.abs(7 - p.r) + Math.abs(7 - p.c) <= bestDist + 1
    );
    if (balancedPool.length > 0) {
      return balancedPool[Math.floor(Math.random() * balancedPool.length)];
    }
  }

  // Score every candidate for both White attack and Black defense
  const scored = candidates.map((pt) => {
    const attack = scoreGomokuPoint(board, pt.r, pt.c, 'white');
    const defense = scoreGomokuPoint(board, pt.r, pt.c, 'black');
    const centerBias = (14 - (Math.abs(7 - pt.r) + Math.abs(7 - pt.c))) * 6;
    return { pt, attack, defense, base: attack * 1.12 + defense * 1.05 + centerBias };
  });

  // 1. Immediate Win (5-in-a-row)
  const immediateWin = scored.find((s) => s.attack >= 10_000_000);
  if (immediateWin) return immediateWin.pt;

  // 2. Must block opponent's immediate 5-in-a-row
  const mustBlockWin = scored
    .filter((s) => s.defense >= 10_000_000)
    .sort((a, b) => b.attack - a.attack)[0];
  if (mustBlockWin) return mustBlockWin.pt;

  const band: BotRankBand = skill?.rankBand ?? resolveRankBandByElo(skill?.elo ?? 1500);

  // 3. Create unstoppable Live Four or Four-Three kill! (only 初窺/布網 occasionally miss non-trivial setups)
  const lethalAttack = scored
    .filter((s) => s.attack >= 260_000)
    .sort((a, b) => b.attack - a.attack)[0];
  const missAttackChance = band === 'chukui' ? 0.24 : band === 'buwang' ? 0.08 : 0;
  if (lethalAttack && (missAttackChance === 0 || Math.random() > missAttackChance)) {
    return lethalAttack.pt;
  }

  // 4. Block opponent's Live Four / Four-Three / Double-Three
  const mustBlockKill = scored
    .filter((s) => s.defense >= 160_000)
    .sort((a, b) => b.defense + b.attack * 0.4 - (a.defense + a.attack * 0.4))[0];
  const missDefenseChance = band === 'chukui' ? 0.28 : band === 'buwang' ? 0.1 : 0;
  if (mustBlockKill && (missDefenseChance === 0 || Math.random() > missDefenseChance)) {
    return mustBlockKill.pt;
  }

  // 5. Rank-calibrated 2-Ply + 3-Ply VCF-lite Tactical Lookahead
  scored.sort((a, b) => b.base - a.base);
  const topLimit =
    band === 'chukui'
      ? 6
      : band === 'buwang'
      ? 8
      : band === 'suoju'
      ? 11
      : band === 'pozhen'
      ? 14
      : band === 'duoshuai'
      ? 16
      : band === 'guicai'
      ? 18
      : 22;
  const replyPool =
    band === 'pozhen' ? 18 : band === 'duoshuai' || band === 'guicai' ? 20 : band === 'zhonghu' || band === 'zhiqizhe' ? 24 : 14;
  const replyWeight =
    band === 'chukui'
      ? 0
      : band === 'buwang'
      ? 0.25
      : band === 'suoju'
      ? 0.52
      : band === 'pozhen'
      ? 0.62
      : band === 'duoshuai'
      ? 0.68
      : 0.74;
  const followWeight =
    band === 'chukui'
      ? 0
      : band === 'buwang'
      ? 0.08
      : band === 'suoju'
      ? 0.14
      : band === 'pozhen'
      ? 0.2
      : 0.25;
  const checkForcingCombo =
    band === 'pozhen' ||
    band === 'duoshuai' ||
    band === 'guicai' ||
    band === 'zhonghu' ||
    band === 'zhiqizhe';

  const top = scored.slice(0, Math.min(topLimit, scored.length));
  const ranked: { move: GomokuPos; score: number }[] = [];

  for (const cand of top) {
    const sim = cloneGomokuBoard(board);
    sim[cand.pt.r][cand.pt.c] = 'white';

    let worstBlackReply = 0;
    let bestWhiteFollowup = 0;
    let forcingComboBonus = 0;

    if (replyWeight > 0) {
      const checkSlice = scored.slice(0, Math.min(replyPool, scored.length));
      // Check if White's move created a Rush Four (single forced winning point on next move)
      const whiteWinPts: GomokuPos[] = [];

      for (const other of checkSlice) {
        if (other.pt.r === cand.pt.r && other.pt.c === cand.pt.c) continue;
        const bAttack = scoreGomokuPoint(sim, other.pt.r, other.pt.c, 'black');
        if (bAttack > worstBlackReply) worstBlackReply = bAttack;
        const wFollow = scoreGomokuPoint(sim, other.pt.r, other.pt.c, 'white');
        if (wFollow > bestWhiteFollowup) bestWhiteFollowup = wFollow;
        if (wFollow >= 10_000_000) {
          whiteWinPts.push(other.pt);
        }
      }

      // 3-ply VCF-lite: if White created a Rush Four, Black MUST block at whiteWinPts[0];
      // see if White then has a lethal follow-up (Live Four / Four-Three / Double-Three)!
      if (checkForcingCombo && whiteWinPts.length === 1) {
        const blockPt = whiteWinPts[0];
        sim[blockPt.r][blockPt.c] = 'black';
        let bestAfterForcedBlock = 0;
        for (const other of checkSlice) {
          if (
            (other.pt.r === cand.pt.r && other.pt.c === cand.pt.c) ||
            (other.pt.r === blockPt.r && other.pt.c === blockPt.c)
          ) {
            continue;
          }
          const wNext = scoreGomokuPoint(sim, other.pt.r, other.pt.c, 'white');
          if (wNext > bestAfterForcedBlock) bestAfterForcedBlock = wNext;
        }
        // Only if Black's forced block didn't itself win immediately
        const blackCounter = scoreGomokuPoint(sim, blockPt.r, blockPt.c, 'black');
        if (blackCounter < 10_000_000 && bestAfterForcedBlock >= 260_000) {
          forcingComboBonus = 320_000;
        } else if (blackCounter < 10_000_000 && bestAfterForcedBlock >= 160_000) {
          forcingComboBonus = 110_000;
        }
        sim[blockPt.r][blockPt.c] = null;
      } else if (whiteWinPts.length >= 2) {
        // Double-four / unstoppable open-four created!
        forcingComboBonus = 900_000;
      }
    }

    // Subtle early-game shape variety so non-forcing openings branch into diverse Renju patterns
    const earlyVariety = stoneCount <= 9 ? (Math.random() - 0.5) * 420 : (Math.random() - 0.5) * 18;
    const totalScore =
      cand.base +
      forcingComboBonus +
      bestWhiteFollowup * followWeight -
      worstBlackReply * replyWeight +
      earlyVariety;

    ranked.push({ move: cand.pt, score: totalScore });
  }

  ranked.sort((a, b) => b.score - a.score);
  return pickMoveWithSkill(ranked, skill, 12000) ?? top[0].pt;
}
