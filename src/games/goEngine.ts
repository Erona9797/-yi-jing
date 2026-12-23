import {
  pickMoveWithSkill,
  resolveRankBandByElo,
  type BotRankBand,
  type BotSkillProfile,
} from '../utils/botBehavior';

export type GoSide = 'black' | 'white';
export type GoStone = GoSide | null;
export type GoBoard = GoStone[][]; // 13x13

export interface GoPos {
  r: number;
  c: number;
}

export interface GoMoveResult {
  valid: boolean;
  board: GoBoard;
  capturedCount: number;
  capturedPositions: GoPos[];
  boardHash: string;
  reason?: string;
}

export interface GoTerritoryResult {
  blackTerritory: number;
  whiteTerritory: number;
  blackStones: number;
  whiteStones: number;
  blackTotal: number;
  whiteTotal: number; // includes 6.5 komi
  ownerGrid: ('black' | 'white' | 'neutral')[][];
}

export const GO_SIZE = 13;

export function createInitialGoBoard(): GoBoard {
  return Array.from({ length: GO_SIZE }, () => Array(GO_SIZE).fill(null));
}

export function cloneGoBoard(board: GoBoard): GoBoard {
  return board.map((row) => [...row]);
}

export function hashGoBoard(board: GoBoard): string {
  return board.map((row) => row.map((s) => (s === 'black' ? 'B' : s === 'white' ? 'W' : '.')).join('')).join('/');
}

function neighbors(r: number, c: number): GoPos[] {
  const res: GoPos[] = [];
  if (r > 0) res.push({ r: r - 1, c });
  if (r < GO_SIZE - 1) res.push({ r: r + 1, c });
  if (c > 0) res.push({ r, c: c - 1 });
  if (c < GO_SIZE - 1) res.push({ r, c: c + 1 });
  return res;
}

export function getGroupAndLiberties(
  board: GoBoard,
  startR: number,
  startC: number
): { stones: GoPos[]; liberties: number } {
  const color = board[startR][startC];
  if (!color) return { stones: [], liberties: 0 };

  const visited = new Set<string>();
  const libSet = new Set<string>();
  const stones: GoPos[] = [];
  const stack: GoPos[] = [{ r: startR, c: startC }];
  visited.add(`${startR},${startC}`);

  while (stack.length > 0) {
    const curr = stack.pop()!;
    stones.push(curr);
    for (const n of neighbors(curr.r, curr.c)) {
      const key = `${n.r},${n.c}`;
      const cell = board[n.r][n.c];
      if (cell === null) {
        libSet.add(key);
      } else if (cell === color && !visited.has(key)) {
        visited.add(key);
        stack.push(n);
      }
    }
  }

  return { stones, liberties: libSet.size };
}

export function tryPlaceGoStone(
  board: GoBoard,
  r: number,
  c: number,
  color: 'black' | 'white',
  koForbiddenHash: string | null
): GoMoveResult {
  if (r < 0 || r >= GO_SIZE || c < 0 || c >= GO_SIZE) {
    return { valid: false, board, capturedCount: 0, capturedPositions: [], boardHash: '', reason: '超出棋盤範圍' };
  }
  if (board[r][c] !== null) {
    return { valid: false, board, capturedCount: 0, capturedPositions: [], boardHash: '', reason: '此處已有棋子' };
  }

  const next = cloneGoBoard(board);
  next[r][c] = color;
  const opp: 'black' | 'white' = color === 'black' ? 'white' : 'black';

  let capturedCount = 0;
  const capturedPositions: GoPos[] = [];
  for (const n of neighbors(r, c)) {
    if (next[n.r][n.c] === opp) {
      const grp = getGroupAndLiberties(next, n.r, n.c);
      if (grp.liberties === 0) {
        for (const s of grp.stones) {
          next[s.r][s.c] = null;
          capturedPositions.push(s);
          capturedCount++;
        }
      }
    }
  }

  const ownGroup = getGroupAndLiberties(next, r, c);
  if (ownGroup.liberties === 0) {
    return { valid: false, board, capturedCount: 0, capturedPositions: [], boardHash: '', reason: '禁著點（無氣自殺手）' };
  }

  const newHash = hashGoBoard(next);
  if (koForbiddenHash && newHash === koForbiddenHash) {
    return { valid: false, board, capturedCount: 0, capturedPositions: [], boardHash: '', reason: '違反打劫規則，請先找劫材' };
  }

  return { valid: true, board: next, capturedCount, capturedPositions, boardHash: newHash };
}

export function computeGoScore(board: GoBoard): GoTerritoryResult {
  const ownerGrid: ('black' | 'white' | 'neutral')[][] = Array.from(
    { length: GO_SIZE },
    () => Array(GO_SIZE).fill('neutral')
  );
  const visited = Array.from({ length: GO_SIZE }, () => Array(GO_SIZE).fill(false));

  let blackStones = 0;
  let whiteStones = 0;
  let blackTerritory = 0;
  let whiteTerritory = 0;

  for (let r = 0; r < GO_SIZE; r++) {
    for (let c = 0; c < GO_SIZE; c++) {
      const s = board[r][c];
      if (s === 'black') {
        blackStones++;
        ownerGrid[r][c] = 'black';
      } else if (s === 'white') {
        whiteStones++;
        ownerGrid[r][c] = 'white';
      } else if (!visited[r][c]) {
        // Flood fill empty region
        const region: GoPos[] = [];
        const stack: GoPos[] = [{ r, c }];
        visited[r][c] = true;
        let touchesBlack = false;
        let touchesWhite = false;

        while (stack.length > 0) {
          const curr = stack.pop()!;
          region.push(curr);
          for (const n of neighbors(curr.r, curr.c)) {
            const nc = board[n.r][n.c];
            if (nc === 'black') touchesBlack = true;
            else if (nc === 'white') touchesWhite = true;
            else if (!visited[n.r][n.c]) {
              visited[n.r][n.c] = true;
              stack.push(n);
            }
          }
        }

        const owner: 'black' | 'white' | 'neutral' =
          touchesBlack && !touchesWhite
            ? 'black'
            : touchesWhite && !touchesBlack
            ? 'white'
            : 'neutral';

        for (const p of region) {
          ownerGrid[p.r][p.c] = owner;
        }
        if (owner === 'black') blackTerritory += region.length;
        if (owner === 'white') whiteTerritory += region.length;
      }
    }
  }

  return {
    blackTerritory,
    whiteTerritory,
    blackStones,
    whiteStones,
    blackTotal: blackStones + blackTerritory,
    whiteTotal: whiteStones + whiteTerritory + 6.5,
    ownerGrid,
  };
}

function isOwnTrueEyeCandidate(board: GoBoard, r: number, c: number, side: GoSide): boolean {
  const nbs = neighbors(r, c);
  if (!nbs.every((nb) => board[nb.r][nb.c] === side)) return false;
  const diags: GoPos[] = [
    { r: r - 1, c: c - 1 },
    { r: r - 1, c: c + 1 },
    { r: r + 1, c: c - 1 },
    { r: r + 1, c: c + 1 },
  ].filter((d) => d.r >= 0 && d.r < GO_SIZE && d.c >= 0 && d.c < GO_SIZE);
  const opp: GoSide = side === 'black' ? 'white' : 'black';
  const enemyDiags = diags.filter((d) => board[d.r][d.c] === opp).length;
  return diags.length === 4 ? enemyDiags <= 1 : enemyDiags === 0;
}

/**
 * Computes a properly damped spatial influence field (values in [-10, +10]) from `side`'s perspective.
 * Stones in atari (1 liberty) radiate almost no influence so scatter-suicides never fool territory estimation.
 */
function computeInfluenceField(board: GoBoard, side: GoSide): Float32Array {
  const total = GO_SIZE * GO_SIZE;
  let field = new Float32Array(total);
  const stoneStrength = new Float32Array(total);
  const visited = new Uint8Array(total);
  const libMark = new Int32Array(total);
  let markId = 1;

  for (let r = 0; r < GO_SIZE; r++) {
    for (let c = 0; c < GO_SIZE; c++) {
      const color = board[r][c];
      if (!color) continue;
      const startIdx = r * GO_SIZE + c;
      if (visited[startIdx]) continue;
      markId++;
      const stack: number[] = [startIdx];
      const members: number[] = [];
      visited[startIdx] = 1;
      let libs = 0;

      while (stack.length > 0) {
        const idx = stack.pop()!;
        members.push(idx);
        const cr = (idx / GO_SIZE) | 0;
        const cc = idx % GO_SIZE;
        if (cr > 0) {
          const n = idx - GO_SIZE;
          const nc = board[cr - 1][cc];
          if (nc === null) {
            if (libMark[n] !== markId) { libMark[n] = markId; libs++; }
          } else if (nc === color && !visited[n]) { visited[n] = 1; stack.push(n); }
        }
        if (cr < GO_SIZE - 1) {
          const n = idx + GO_SIZE;
          const nc = board[cr + 1][cc];
          if (nc === null) {
            if (libMark[n] !== markId) { libMark[n] = markId; libs++; }
          } else if (nc === color && !visited[n]) { visited[n] = 1; stack.push(n); }
        }
        if (cc > 0) {
          const n = idx - 1;
          const nc = board[cr][cc - 1];
          if (nc === null) {
            if (libMark[n] !== markId) { libMark[n] = markId; libs++; }
          } else if (nc === color && !visited[n]) { visited[n] = 1; stack.push(n); }
        }
        if (cc < GO_SIZE - 1) {
          const n = idx + 1;
          const nc = board[cr][cc + 1];
          if (nc === null) {
            if (libMark[n] !== markId) { libMark[n] = markId; libs++; }
          } else if (nc === color && !visited[n]) { visited[n] = 1; stack.push(n); }
        }
      }

      const sign = color === side ? 1 : -1;
      const base = libs === 1 ? 1.2 : libs === 2 ? 6.2 : 10.0;
      const val = sign * base;
      for (let i = 0; i < members.length; i++) {
        stoneStrength[members[i]] = val;
        field[members[i]] = val;
      }
    }
  }

  // 4 passes of strictly damped diffusion (sum of weights = 0.20 + 0.72 = 0.92 < 1.0)
  let next = new Float32Array(total);
  for (let pass = 0; pass < 4; pass++) {
    for (let r = 0; r < GO_SIZE; r++) {
      const rowOff = r * GO_SIZE;
      for (let c = 0; c < GO_SIZE; c++) {
        const idx = rowOff + c;
        if (stoneStrength[idx] !== 0) {
          next[idx] = stoneStrength[idx];
          continue;
        }
        let nSum = 0;
        let nCnt = 0;
        if (r > 0) { nSum += field[idx - GO_SIZE]; nCnt++; }
        if (r < GO_SIZE - 1) { nSum += field[idx + GO_SIZE]; nCnt++; }
        if (c > 0) { nSum += field[idx - 1]; nCnt++; }
        if (c < GO_SIZE - 1) { nSum += field[idx + 1]; nCnt++; }
        next[idx] = field[idx] * 0.20 + (nSum / nCnt) * 0.72;
      }
    }
    const tmp = field;
    field = next;
    next = tmp;
  }

  return field;
}

/**
 * Fast global Go board evaluation from `side`'s perspective (in approximate Go points * 10):
 * Combines real enclosed Chinese territory flood-fill, damped open-space influence,
 * komi (6.5 to white), group liberty health, and 2-eye living stability.
 */
function evaluateGoBoardStatic(board: GoBoard, side: GoSide, moveCount: number): number {
  const opp: GoSide = side === 'black' ? 'white' : 'black';
  const total = GO_SIZE * GO_SIZE;
  const inf = computeInfluenceField(board, side);

  let stoneDiff = 0;
  let realTerritoryDiff = 0;
  let openInfluenceDiff = 0;

  const emptyVisited = new Uint8Array(total);
  const queue = new Int16Array(total);

  for (let r = 0; r < GO_SIZE; r++) {
    for (let c = 0; c < GO_SIZE; c++) {
      const cell = board[r][c];
      if (cell === side) {
        stoneDiff += 1;
        continue;
      }
      if (cell === opp) {
        stoneDiff -= 1;
        continue;
      }
      const startIdx = r * GO_SIZE + c;
      if (emptyVisited[startIdx]) continue;

      let head = 0;
      let tail = 0;
      queue[tail++] = startIdx;
      emptyVisited[startIdx] = 1;
      let touchesSide = false;
      let touchesOpp = false;
      let regionInfSum = 0;

      while (head < tail) {
        const idx = queue[head++];
        const cr = (idx / GO_SIZE) | 0;
        const cc = idx % GO_SIZE;
        const v = inf[idx];
        if (v > 0.45) regionInfSum += Math.min(1.0, (v - 0.35) / 5.2);
        else if (v < -0.45) regionInfSum -= Math.min(1.0, (-v - 0.35) / 5.2);

        if (cr > 0) {
          const n = idx - GO_SIZE;
          const nc = board[cr - 1][cc];
          if (nc === null) {
            if (!emptyVisited[n]) { emptyVisited[n] = 1; queue[tail++] = n; }
          } else if (nc === side) touchesSide = true;
          else touchesOpp = true;
        }
        if (cr < GO_SIZE - 1) {
          const n = idx + GO_SIZE;
          const nc = board[cr + 1][cc];
          if (nc === null) {
            if (!emptyVisited[n]) { emptyVisited[n] = 1; queue[tail++] = n; }
          } else if (nc === side) touchesSide = true;
          else touchesOpp = true;
        }
        if (cc > 0) {
          const n = idx - 1;
          const nc = board[cr][cc - 1];
          if (nc === null) {
            if (!emptyVisited[n]) { emptyVisited[n] = 1; queue[tail++] = n; }
          } else if (nc === side) touchesSide = true;
          else touchesOpp = true;
        }
        if (cc < GO_SIZE - 1) {
          const n = idx + 1;
          const nc = board[cr][cc + 1];
          if (nc === null) {
            if (!emptyVisited[n]) { emptyVisited[n] = 1; queue[tail++] = n; }
          } else if (nc === side) touchesSide = true;
          else touchesOpp = true;
        }
      }

      const regionSize = tail;
      if (touchesSide && !touchesOpp) {
        realTerritoryDiff += regionSize;
      } else if (touchesOpp && !touchesSide) {
        realTerritoryDiff -= regionSize;
      } else {
        openInfluenceDiff += regionInfSum;
      }
    }
  }

  // Group health & tactical danger scan using zero-allocation flat Uint8Array
  const visited = new Uint8Array(total);
  const libMark = new Int32Array(total);
  let markId = 1;
  let groupScore = 0;

  for (let r = 0; r < GO_SIZE; r++) {
    for (let c = 0; c < GO_SIZE; c++) {
      const color = board[r][c];
      if (!color) continue;
      const startIdx = r * GO_SIZE + c;
      if (visited[startIdx]) continue;

      markId++;
      const stack: number[] = [startIdx];
      visited[startIdx] = 1;
      let stones = 0;
      let libs = 0;
      let trueEyes = 0;
      let enemyContacts = 0;
      const enemyColor: GoSide = color === 'black' ? 'white' : 'black';

      while (stack.length > 0) {
        const idx = stack.pop()!;
        stones++;
        const cr = (idx / GO_SIZE) | 0;
        const cc = idx % GO_SIZE;

        if (cr > 0) {
          const nIdx = idx - GO_SIZE;
          const nc = board[cr - 1][cc];
          if (nc === null) {
            if (libMark[nIdx] !== markId) {
              libMark[nIdx] = markId;
              libs++;
              if (isOwnTrueEyeCandidate(board, cr - 1, cc, color)) trueEyes++;
            }
          } else if (nc === color && !visited[nIdx]) {
            visited[nIdx] = 1;
            stack.push(nIdx);
          } else if (nc === enemyColor) {
            enemyContacts++;
          }
        }
        if (cr < GO_SIZE - 1) {
          const nIdx = idx + GO_SIZE;
          const nc = board[cr + 1][cc];
          if (nc === null) {
            if (libMark[nIdx] !== markId) {
              libMark[nIdx] = markId;
              libs++;
              if (isOwnTrueEyeCandidate(board, cr + 1, cc, color)) trueEyes++;
            }
          } else if (nc === color && !visited[nIdx]) {
            visited[nIdx] = 1;
            stack.push(nIdx);
          } else if (nc === enemyColor) {
            enemyContacts++;
          }
        }
        if (cc > 0) {
          const nIdx = idx - 1;
          const nc = board[cr][cc - 1];
          if (nc === null) {
            if (libMark[nIdx] !== markId) {
              libMark[nIdx] = markId;
              libs++;
              if (isOwnTrueEyeCandidate(board, cr, cc - 1, color)) trueEyes++;
            }
          } else if (nc === color && !visited[nIdx]) {
            visited[nIdx] = 1;
            stack.push(nIdx);
          } else if (nc === enemyColor) {
            enemyContacts++;
          }
        }
        if (cc < GO_SIZE - 1) {
          const nIdx = idx + 1;
          const nc = board[cr][cc + 1];
          if (nc === null) {
            if (libMark[nIdx] !== markId) {
              libMark[nIdx] = markId;
              libs++;
              if (isOwnTrueEyeCandidate(board, cr, cc + 1, color)) trueEyes++;
            }
          } else if (nc === color && !visited[nIdx]) {
            visited[nIdx] = 1;
            stack.push(nIdx);
          } else if (nc === enemyColor) {
            enemyContacts++;
          }
        }
      }

      const sign = color === side ? 1 : -1;
      if (libs === 1) {
        groupScore -= sign * (1.9 + stones * 1.85);
      } else if (libs === 2 && trueEyes < 2) {
        const pressure = enemyContacts >= 2 ? 0.65 : 0.42;
        groupScore -= sign * (0.6 + stones * pressure);
      } else if (trueEyes >= 2) {
        groupScore += sign * (1.8 + Math.min(stones, 8) * 0.18);
      } else if (libs >= 4) {
        groupScore += sign * (0.45 + Math.min(libs, 8) * 0.1);
      }
    }
  }

  const komiAdj = side === 'white' ? 6.5 : -6.5;
  const openWeight = moveCount < 24 ? 0.52 : moveCount < 65 ? 0.46 : 0.32;
  return (stoneDiff + realTerritoryDiff * 0.96 + openInfluenceDiff * openWeight + groupScore + komiAdj) * 10;
}

function evaluateGoHeuristicMove(
  board: GoBoard,
  r: number,
  c: number,
  side: GoSide,
  koForbiddenHash: string | null,
  moveCount: number,
  infField?: Float32Array
): {
  valid: boolean;
  score: number;
  nextBoard?: GoBoard;
  capturedCount: number;
  isTactical: boolean;
  isOwnEyeFill: boolean;
  isOppEyeFill: boolean;
  isSelfAtari: boolean;
  isContestedOrOpen: boolean;
} {
  const attempt = tryPlaceGoStone(board, r, c, side, koForbiddenHash);
  if (!attempt.valid) {
    return {
      valid: false,
      score: -Infinity,
      capturedCount: 0,
      isTactical: false,
      isOwnEyeFill: false,
      isOppEyeFill: false,
      isSelfAtari: false,
      isContestedOrOpen: false,
    };
  }

  const opp: GoSide = side === 'black' ? 'white' : 'black';
  let score = attempt.capturedCount * 115;
  let isTactical = attempt.capturedCount > 0;

  // Never fill own true eye unless capturing or saving a critical group
  const isOwnEyeFill = attempt.capturedCount === 0 && isOwnTrueEyeCandidate(board, r, c, side);
  if (isOwnEyeFill) {
    score -= 180;
  }

  // Playing inside opponent's already-formed true eye (pure throw-in with no capture)
  const isOppEyeFill = attempt.capturedCount === 0 && isOwnTrueEyeCandidate(board, r, c, opp);
  if (isOppEyeFill) {
    score -= 130;
  }

  const ownGrp = getGroupAndLiberties(attempt.board, r, c);
  const isSelfAtari = ownGrp.liberties === 1 && attempt.capturedCount === 0;
  if (isSelfAtari) {
    // Self-atari is almost always a blunder (except rare throw-in/snapback)
    score -= 95 + ownGrp.stones.length * 24;
  } else {
    score += Math.min(ownGrp.liberties, 5) * 5.2;
  }

  let enemyAdjCount = 0;
  let friendlyAdjCount = 0;
  let rescuedWeakGroup = false;
  let cutEnemyGroups = 0;
  const seenEnemyGroups = new Set<string>();
  const seenFriendlyGroups = new Set<string>();

  for (const n of neighbors(r, c)) {
    const cell = board[n.r][n.c];
    if (cell === opp) {
      enemyAdjCount++;
      const bBefore = getGroupAndLiberties(board, n.r, n.c);
      const bAfter = getGroupAndLiberties(attempt.board, n.r, n.c);
      const gKey = `${bBefore.stones[0].r},${bBefore.stones[0].c},${bBefore.stones.length}`;
      if (!seenEnemyGroups.has(gKey)) {
        seenEnemyGroups.add(gKey);
        if (bAfter.liberties === 1) {
          // Strong atari bonus scaled by threatened stone count
          score += 44 + bAfter.stones.length * 20;
          isTactical = true;
        } else if (bAfter.liberties === 2 && bBefore.liberties === 3) {
          score += 18 + bAfter.stones.length * 5.5;
          isTactical = true;
        } else if (bAfter.liberties === 3 && bBefore.liberties === 4) {
          score += 7 + Math.min(bAfter.stones.length, 4) * 2;
        }
      }
      score += 4.5;
    } else if (cell === side) {
      friendlyAdjCount++;
      const wBefore = getGroupAndLiberties(board, n.r, n.c);
      const gKey = `${wBefore.stones[0].r},${wBefore.stones[0].c},${wBefore.stones.length}`;
      if (!seenFriendlyGroups.has(gKey)) {
        seenFriendlyGroups.add(gKey);
        if (wBefore.liberties === 1) {
          isTactical = true;
          // Rescue own group in atari ONLY if escaping genuinely gains liberties or captures!
          if (ownGrp.liberties >= 2 || attempt.capturedCount > 0) {
            score += 78 + wBefore.stones.length * 34;
            rescuedWeakGroup = true;
          } else {
            score -= 35; // Don't extend a dead ladder into 1 liberty
          }
        } else if (wBefore.liberties === 2 && ownGrp.liberties >= 3) {
          score += 22 + wBefore.stones.length * 7;
          rescuedWeakGroup = true;
          isTactical = true;
        } else if (wBefore.liberties === 3 && ownGrp.liberties >= 4 && enemyAdjCount > 0) {
          score += 10;
        }
      }
    }
  }

  // Connecting two separate own groups is huge (especially when one was weak!)
  if (seenFriendlyGroups.size >= 2 && ownGrp.liberties >= 2) {
    score += rescuedWeakGroup ? 42 : 28;
    isTactical = true;
  }
  // Splitting/cutting two enemy groups when our stone stays healthy (>=2 liberties)
  if (seenEnemyGroups.size >= 2 && ownGrp.liberties >= 2) {
    cutEnemyGroups = seenEnemyGroups.size;
    score += 32 + (ownGrp.liberties >= 3 ? 12 : 0);
    isTactical = true;
  }

  // Diagonal shape: tiger's mouth, knight's move, hane, and cutting-point defense
  const diags = [
    { r: r - 1, c: c - 1 },
    { r: r - 1, c: c + 1 },
    { r: r + 1, c: c - 1 },
    { r: r + 1, c: c + 1 },
  ].filter((d) => d.r >= 0 && d.r < GO_SIZE && d.c >= 0 && d.c < GO_SIZE);
  let diagOwn = 0;
  let diagOpp = 0;
  for (const d of diags) {
    if (board[d.r][d.c] === side) diagOwn++;
    else if (board[d.r][d.c] === opp) diagOpp++;
  }
  // Defending a classic cross-cut / bamboo / tiger's mouth
  if (diagOwn >= 2 && enemyAdjCount >= 1 && ownGrp.liberties >= 2) {
    score += 18;
  }
  // Hane at the head of opponent's stone(s) while supported diagonally
  if (enemyAdjCount === 1 && diagOwn >= 1 && ownGrp.liberties >= 2) {
    score += 13;
  }
  // Clean diagonal / keima extension in open space
  if (friendlyAdjCount === 0 && diagOwn >= 1 && enemyAdjCount === 0) {
    score += 9;
  }
  if (diagOpp >= 1 && enemyAdjCount >= 1 && cutEnemyGroups === 0) {
    score += 6;
  }

  // Influence & Territory Boundary Awareness:
  // Strongly reward contested boundary points, blocking enemy expansion, and invading opponent moyo;
  // Strongly penalize wasting moves deep inside already-settled territory!
  if (infField) {
    const infVal = infField[r * GO_SIZE + c];
    const absInf = Math.abs(infVal);
    if (absInf <= 2.4 && (enemyAdjCount > 0 || diagOpp > 0 || friendlyAdjCount > 0 || diagOwn > 0)) {
      score += 15;
    } else if (infVal < -1.8 && infVal > -4.6 && ownGrp.liberties >= 3 && moveCount >= 10 && moveCount <= 75) {
      score += 11;
    } else if (infVal > 4.8 && enemyAdjCount === 0 && !rescuedWeakGroup && attempt.capturedCount === 0) {
      score -= 48;
    } else if (infVal < -5.2 && attempt.capturedCount === 0 && !isTactical) {
      score -= 38;
    }
  }

  // Line preference (3rd & 4th lines are golden for opening/midgame territory & influence; 2nd line useful in yose)
  const edgeDist = Math.min(r, c, GO_SIZE - 1 - r, GO_SIZE - 1 - c);
  if (moveCount < 28) {
    if (edgeDist === 2 || edgeDist === 3) score += 14;
    else if (edgeDist === 1) score -= 9;
    else if (edgeDist === 0) score -= 30;
  } else if (moveCount < 70) {
    if (edgeDist === 2 || edgeDist === 3) score += 7;
    else if (edgeDist === 1) score += enemyAdjCount > 0 ? 5 : -3;
    else if (edgeDist === 0) score -= enemyAdjCount > 0 ? 4 : 18;
  } else {
    // Endgame yose: border crawls on 1st/2nd line next to enemy are legitimate points
    if (edgeDist === 0 && enemyAdjCount === 0 && attempt.capturedCount === 0) score -= 14;
  }

  // Avoid creating heavy empty-triangle clumps unless fighting
  if (friendlyAdjCount >= 3 && enemyAdjCount === 0 && attempt.capturedCount === 0 && !rescuedWeakGroup) {
    score -= 22;
  }

  const infValHere = infField ? infField[r * GO_SIZE + c] : 0;
  const isContestedOrOpen =
    attempt.capturedCount > 0 ||
    isTactical ||
    enemyAdjCount > 0 ||
    diagOpp > 0 ||
    Math.abs(infValHere) <= 3.8;

  return {
    valid: true,
    score,
    nextBoard: attempt.board,
    capturedCount: attempt.capturedCount,
    isTactical,
    isOwnEyeFill,
    isOppEyeFill,
    isSelfAtari,
    isContestedOrOpen,
  };
}

export function isGoSideInAtari(board: GoBoard, side: GoSide): boolean {
  const seen = new Set<string>();
  for (let r = 0; r < GO_SIZE; r++) {
    for (let c = 0; c < GO_SIZE; c++) {
      if (board[r][c] !== side) continue;
      const key = `${r},${c}`;
      if (seen.has(key)) continue;
      const g = getGroupAndLiberties(board, r, c);
      g.stones.forEach((s) => seen.add(`${s.r},${s.c}`));
      if (g.liberties === 1) return true;
    }
  }
  return false;
}

export function isGoWhiteInAtari(board: GoBoard): boolean {
  return isGoSideInAtari(board, 'white');
}

export function evaluateGoBotAdvantage(board: GoBoard, aiSide: GoSide = 'white'): number {
  const sc = computeGoScore(board);
  const diff = aiSide === 'white' ? sc.whiteTotal - sc.blackTotal : sc.blackTotal - sc.whiteTotal;
  return Math.max(-3, Math.min(3, diff / 14));
}

export function isGoBotSeverelyLost(board: GoBoard, moveCount: number, aiSide: GoSide = 'white'): boolean {
  // Never resign prematurely in middlegame; only when borders are largely settled and deficit is truly insurmountable
  if (moveCount < 96) return false;
  const sc = computeGoScore(board);
  const deficit = aiSide === 'white' ? sc.blackTotal - sc.whiteTotal : sc.whiteTotal - sc.blackTotal;
  return deficit >= 52;
}

/**
 * Generates top candidate moves for `side` on `board`, used inside 2-ply / 3-ply minimax reading.
 */
function gatherTopGoReplies(
  board: GoBoard,
  side: GoSide,
  koForbiddenHash: string | null,
  moveCount: number,
  limit: number,
  focusPos?: GoPos
): { pos: GoPos; score: number; nextBoard: GoBoard; capturedCount: number; isTactical: boolean }[] {
  const infField = computeInfluenceField(board, side);
  const list: { pos: GoPos; score: number; nextBoard: GoBoard; capturedCount: number; isTactical: boolean }[] = [];
  for (let r = 0; r < GO_SIZE; r++) {
    for (let c = 0; c < GO_SIZE; c++) {
      if (board[r][c] !== null) continue;
      const ev = evaluateGoHeuristicMove(board, r, c, side, koForbiddenHash, moveCount, infField);
      if (!ev.valid || !ev.nextBoard) continue;
      let sc = ev.score;
      // Local tenuki-resistance: prioritize local fighting responses near the last move
      if (focusPos && Math.abs(r - focusPos.r) <= 2 && Math.abs(c - focusPos.c) <= 2) {
        sc += 14;
      }
      list.push({
        pos: { r, c },
        score: sc,
        nextBoard: ev.nextBoard,
        capturedCount: ev.capturedCount,
        isTactical: ev.isTactical,
      });
    }
  }
  list.sort((a, b) => b.score - a.score);
  return list.slice(0, limit);
}

export function pickAiGoMove(
  board: GoBoard,
  koForbiddenHash: string | null,
  moveCount: number,
  skill?: BotSkillProfile,
  aiSide: GoSide = 'white',
  opponentJustPassed = false
): GoPos | null {
  const oppSide: GoSide = aiSide === 'black' ? 'white' : 'black';
  const band: BotRankBand = skill?.rankBand ?? resolveRankBandByElo(skill?.elo ?? 1500);

  // 1. Authentic multi-style Fuseki opening for BOTH Black (first mover) and White (second mover)
  // Skip fuseki if either side already has an urgent atari fight on the board!
  const urgentFight = isGoSideInAtari(board, aiSide) || isGoSideInAtari(board, oppSide);
  if (!urgentFight && moveCount < 8 && (!skill || skill.useOpeningBook || Math.random() < 0.72)) {
    const cornerBoxes: {
      options: GoPos[];
      checkR: [number, number];
      checkC: [number, number];
    }[] = [
      {
        options: [
          { r: 3, c: 3 },
          { r: 2, c: 3 },
          { r: 3, c: 2 },
          { r: 2, c: 2 },
          { r: 3, c: 4 },
        ],
        checkR: [0, 5],
        checkC: [0, 5],
      },
      {
        options: [
          { r: 3, c: 9 },
          { r: 2, c: 9 },
          { r: 3, c: 10 },
          { r: 2, c: 10 },
          { r: 3, c: 8 },
        ],
        checkR: [0, 5],
        checkC: [7, 12],
      },
      {
        options: [
          { r: 9, c: 3 },
          { r: 10, c: 3 },
          { r: 9, c: 2 },
          { r: 10, c: 2 },
          { r: 9, c: 4 },
        ],
        checkR: [7, 12],
        checkC: [0, 5],
      },
      {
        options: [
          { r: 9, c: 9 },
          { r: 10, c: 9 },
          { r: 9, c: 10 },
          { r: 10, c: 10 },
          { r: 9, c: 8 },
        ],
        checkR: [7, 12],
        checkC: [7, 12],
      },
    ];
    const emptyCorners = cornerBoxes.filter((box) => {
      for (let rr = box.checkR[0]; rr <= box.checkR[1]; rr++) {
        for (let cc = box.checkC[0]; cc <= box.checkC[1]; cc++) {
          if (board[rr][cc] !== null) return false;
        }
      }
      return true;
    });
    if (emptyCorners.length > 0) {
      // Occasional Tengen (天元) central influence opening on move 4-5 (10% chance)
      if (
        moveCount >= 3 &&
        moveCount <= 5 &&
        board[6][6] === null &&
        Math.random() < 0.1 &&
        tryPlaceGoStone(board, 6, 6, aiSide, koForbiddenHash).valid
      ) {
        return { r: 6, c: 6 };
      }
      const chosenCorner = emptyCorners[Math.floor(Math.random() * emptyCorners.length)];
      // Weighted corner style: 42% Star(4-4), 38% Komoku(3-4/4-3), 12% San-San(3-3), 8% Takamoku
      const rStyle = Math.random();
      const idx = rStyle < 0.42 ? 0 : rStyle < 0.61 ? 1 : rStyle < 0.8 ? 2 : rStyle < 0.92 ? 3 : 4;
      const pt = chosenCorner.options[idx];
      if (tryPlaceGoStone(board, pt.r, pt.c, aiSide, koForbiddenHash).valid) {
        return pt;
      }
    }

    // Corner approaches (掛角) & enclosures (締角) on moves 4-7
    const approachSpots: GoPos[] = [
      { r: 2, c: 5 },
      { r: 3, c: 5 },
      { r: 5, c: 2 },
      { r: 5, c: 3 },
      { r: 2, c: 7 },
      { r: 3, c: 7 },
      { r: 5, c: 10 },
      { r: 5, c: 9 },
      { r: 10, c: 5 },
      { r: 9, c: 5 },
      { r: 7, c: 2 },
      { r: 7, c: 3 },
      { r: 10, c: 7 },
      { r: 9, c: 7 },
      { r: 7, c: 10 },
      { r: 7, c: 9 },
      { r: 6, c: 2 },
      { r: 6, c: 10 },
      { r: 2, c: 6 },
      { r: 10, c: 6 },
    ].filter((p) => {
      if (board[p.r][p.c] !== null) return false;
      return tryPlaceGoStone(board, p.r, p.c, aiSide, koForbiddenHash).valid;
    });
    if (approachSpots.length > 0 && moveCount < 7) {
      // For 破陣+, pick the approach/enclosure with the highest positional heuristic instead of purely random
      if (band !== 'chukui' && band !== 'buwang') {
        const inf = computeInfluenceField(board, aiSide);
        const scoredApps = approachSpots
          .map((p) => ({
            p,
            sc: evaluateGoHeuristicMove(board, p.r, p.c, aiSide, koForbiddenHash, moveCount, inf).score,
          }))
          .sort((a, b) => b.sc - a.sc);
        const topApps = scoredApps.slice(0, Math.min(3, scoredApps.length));
        return topApps[Math.floor(Math.random() * topApps.length)].p;
      }
      return approachSpots[Math.floor(Math.random() * approachSpots.length)];
    }
  }

  // 2. Score all legal moves with influence-aware tactical heuristic
  const infField = computeInfluenceField(board, aiSide);
  const scored: {
    pos: GoPos;
    score: number;
    nextBoard: GoBoard;
    capturedCount: number;
    isTactical: boolean;
    isOwnEyeFill: boolean;
    isOppEyeFill: boolean;
    isSelfAtari: boolean;
    isContestedOrOpen: boolean;
  }[] = [];
  for (let r = 0; r < GO_SIZE; r++) {
    for (let c = 0; c < GO_SIZE; c++) {
      if (board[r][c] !== null) continue;
      const ev = evaluateGoHeuristicMove(board, r, c, aiSide, koForbiddenHash, moveCount, infField);
      if (ev.valid && ev.nextBoard) {
        scored.push({
          pos: { r, c },
          score: ev.score,
          nextBoard: ev.nextBoard,
          capturedCount: ev.capturedCount,
          isTactical: ev.isTactical,
          isOwnEyeFill: ev.isOwnEyeFill,
          isOppEyeFill: ev.isOppEyeFill,
          isSelfAtari: ev.isSelfAtari,
          isContestedOrOpen: ev.isContestedOrOpen,
        });
      }
    }
  }

  if (scored.length === 0) return null;
  scored.sort((a, b) => b.score - a.score);

  // Filter out self-destructive moves (filling own true eyes, self-atari with no capture, pure throw-in into opp eye)
  const safeMoves = scored.filter((m) => !m.isOwnEyeFill && !m.isSelfAtari && !m.isOppEyeFill);
  if (safeMoves.length === 0) {
    // Only own true eyes / suicide points remain on the entire board — passing is the only sound Go move
    return null;
  }

  // Fierce competitive pass discipline:
  // 1) NEVER pass while the opponent is still playing stones if ANY contested/open or useful move exists!
  // 2) If the opponent just passed:
  //    - If bot is already ahead AND no tactical/positive-gain move remains (late enough), accept the pass to claim the win.
  //    - If bot is behind or tied, keep contesting/invading as long as any meaningful safe move exists!
  const currentGoScore = computeGoScore(board);
  const aiLead =
    aiSide === 'white'
      ? currentGoScore.whiteTotal - currentGoScore.blackTotal
      : currentGoScore.blackTotal - currentGoScore.whiteTotal;
  const meaningfulSafeMoves = safeMoves.filter(
    (m) => m.capturedCount > 0 || m.isTactical || m.isContestedOrOpen || m.score > 2
  );

  if (opponentJustPassed) {
    if (aiLead > 0.5 && moveCount >= 55 && safeMoves[0].capturedCount === 0 && !safeMoves[0].isTactical && safeMoves[0].score < 8) {
      return null;
    }
    if (meaningfulSafeMoves.length === 0 && moveCount >= 90 && safeMoves[0].score < -18) {
      return null;
    }
  } else {
    // Opponent did NOT pass (actively playing!): NEVER pass early or while any contested/open move remains
    if (meaningfulSafeMoves.length === 0 && moveCount >= 115 && safeMoves[0].score < -24) {
      return null;
    }
  }

  const candidatePool = meaningfulSafeMoves.length > 0 ? meaningfulSafeMoves : safeMoves;

  // 3. Multi-tier Search Depth & Tactical Reading across all 8 rank bands
  // Strictly even-ply comparisons (0-ply heuristic -> 1-ply+capture -> 2-ply minimax -> wider 2-ply + even 4-ply fight verification)
  const cfg =
    band === 'chukui'
      ? { topLimit: 7, mode: 'shallow' as const, replyLimit: 0, tac4Limit: 0, budgetMs: 40, noise: 12, staticW: 0.12 }
      : band === 'buwang'
      ? { topLimit: 9, mode: 'shallow' as const, replyLimit: 0, tac4Limit: 0, budgetMs: 55, noise: 6.5, staticW: 0.25 }
      : band === 'suoju'
      ? { topLimit: 11, mode: 'capture_only' as const, replyLimit: 0, tac4Limit: 0, budgetMs: 75, noise: 3.5, staticW: 0.42 }
      : band === 'pozhen'
      ? { topLimit: 10, mode: 'minimax2' as const, replyLimit: 5, tac4Limit: 0, budgetMs: 125, noise: 1.4, staticW: 1.0 }
      : band === 'duoshuai'
      ? { topLimit: 14, mode: 'minimax4_tac' as const, replyLimit: 7, tac4Limit: 2, budgetMs: 170, noise: 0.4, staticW: 1.0 }
      : band === 'guicai'
      ? { topLimit: 17, mode: 'minimax4_tac' as const, replyLimit: 8, tac4Limit: 3, budgetMs: 205, noise: 0.15, staticW: 1.0 }
      : band === 'zhonghu'
      ? { topLimit: 20, mode: 'minimax4_tac' as const, replyLimit: 9, tac4Limit: 3, budgetMs: 235, noise: 0, staticW: 1.0 }
      : { topLimit: 24, mode: 'minimax4_tac' as const, replyLimit: 11, tac4Limit: 4, budgetMs: 270, noise: 0, staticW: 1.0 };

  const startTime = Date.now();
  const deadline = startTime + cfg.budgetMs;
  const baselineStatic = evaluateGoBoardStatic(board, aiSide, moveCount);
  const topCandidates = candidatePool.slice(0, Math.min(cfg.topLimit, candidatePool.length));
  const ranked: { move: GoPos; score: number }[] = [];

  if (cfg.mode === 'shallow' || cfg.mode === 'capture_only') {
    const checkCapturesProb = band === 'chukui' ? 0.35 : band === 'buwang' ? 0.72 : 0.96;
    for (const cand of topCandidates) {
      let worstOppCapture = 0;
      if (checkCapturesProb >= 1 || Math.random() < checkCapturesProb) {
        for (let r = 0; r < GO_SIZE; r++) {
          for (let c = 0; c < GO_SIZE; c++) {
            if (cand.nextBoard[r][c] !== null) continue;
            const touchesAi = neighbors(r, c).some((n) => cand.nextBoard[n.r][n.c] === aiSide);
            if (!touchesAi) continue;
            const oAttempt = tryPlaceGoStone(cand.nextBoard, r, c, oppSide, null);
            if (oAttempt.valid && oAttempt.capturedCount > worstOppCapture) {
              worstOppCapture = oAttempt.capturedCount;
            }
          }
        }
      }
      const staticGain = (evaluateGoBoardStatic(cand.nextBoard, aiSide, moveCount + 1) - baselineStatic) * cfg.staticW;
      const finalScore =
        cand.score * 0.75 +
        staticGain * 0.85 -
        worstOppCapture * 95 +
        (Math.random() - 0.5) * cfg.noise;
      ranked.push({ move: cand.pos, score: finalScore });
    }
  } else {
    // 破陣 / 奪帥 / 鬼才 / 塚虎 / 執棋者:
    // TRUE 2-ply Minimax (all evaluations strictly compared at EVEN ply — never polluted by 1-ply fallbacks!)
    // For 奪帥+, when opponent's reply captures, run EVEN 4-ply tactical verification.
    let bestAlpha = -Infinity;

    for (let i = 0; i < topCandidates.length; i++) {
      const cand = topCandidates[i];
      if (i > 0 && Date.now() >= deadline) {
        // Stop cleanly — never mix unsearched 1-ply scores into 2-ply minimax rankings!
        break;
      }

      const nextKo = cand.capturedCount === 1 ? hashGoBoard(board) : null;
      const oppReplies = gatherTopGoReplies(
        cand.nextBoard,
        oppSide,
        nextKo,
        moveCount + 1,
        cfg.replyLimit,
        cand.pos
      );

      let worstEval = Infinity;
      let timedOutMidReply = false;

      if (oppReplies.length === 0) {
        worstEval = evaluateGoBoardStatic(cand.nextBoard, aiSide, moveCount + 1) - baselineStatic;
      } else {
        for (let j = 0; j < oppReplies.length; j++) {
          const oReply = oppReplies[j];
          if (i > 0 && Date.now() >= deadline) {
            timedOutMidReply = true;
            break;
          }

          let evalAfterReply =
            evaluateGoBoardStatic(oReply.nextBoard, aiSide, moveCount + 2) - baselineStatic;

          // EVEN 4-ply tactical extension (奪帥+ only) strictly on immediate capture sequences
          if (
            cfg.tac4Limit > 0 &&
            oReply.capturedCount > 0 &&
            Date.now() < deadline - 18
          ) {
            const ko3 = oReply.capturedCount === 1 ? hashGoBoard(cand.nextBoard) : null;
            const myThirds = gatherTopGoReplies(
              oReply.nextBoard,
              aiSide,
              ko3,
              moveCount + 2,
              cfg.tac4Limit,
              oReply.pos
            );
            if (myThirds.length > 0) {
              let bestEven4 = evalAfterReply;
              for (const m3 of myThirds) {
                if (Date.now() >= deadline - 8) break;
                const ko4 = m3.capturedCount === 1 ? hashGoBoard(oReply.nextBoard) : null;
                const oppFourths = gatherTopGoReplies(
                  m3.nextBoard,
                  oppSide,
                  ko4,
                  moveCount + 3,
                  2,
                  m3.pos
                );
                let worstAfter4 = Infinity;
                if (oppFourths.length === 0) {
                  worstAfter4 = evaluateGoBoardStatic(m3.nextBoard, aiSide, moveCount + 3) - baselineStatic;
                } else {
                  for (const o4 of oppFourths) {
                    const ev4 = evaluateGoBoardStatic(o4.nextBoard, aiSide, moveCount + 4) - baselineStatic;
                    if (ev4 < worstAfter4) worstAfter4 = ev4;
                  }
                }
                if (worstAfter4 > bestEven4) bestEven4 = worstAfter4;
              }
              evalAfterReply = bestEven4;
            }
          }

          if (evalAfterReply < worstEval) {
            worstEval = evalAfterReply;
          }
          const upperBound = worstEval * 1.85 + cand.score * 0.22 + 6;
          if (upperBound < bestAlpha) {
            break;
          }
        }
      }

      if (timedOutMidReply) {
        // Discard incomplete candidate so unrefuted moves never beat fully-verified ones
        break;
      }

      const finalScore =
        worstEval * 1.85 +
        cand.score * 0.22 +
        (cfg.noise > 0 ? (Math.random() - 0.5) * cfg.noise : 0);
      if (finalScore > bestAlpha) bestAlpha = finalScore;
      ranked.push({ move: cand.pos, score: finalScore });
    }
  }

  ranked.sort((a, b) => b.score - a.score);

  // Never pass due to negative minimax worstEval — negative worstEval means opponent has a threat we MUST answer!
  const unitScale = band === 'chukui' || band === 'buwang' ? 18 : band === 'suoju' ? 22 : 14;
  return pickMoveWithSkill(ranked, skill, unitScale) ?? topCandidates[0].pos;
}

export function formatGoCoord(r: number, c: number): string {
  const letters = 'ABCDEFGHJKLMN';
  return `${letters[c]}${GO_SIZE - r}`;
}
