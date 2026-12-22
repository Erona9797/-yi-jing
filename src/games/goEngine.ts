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

function evaluateGoHeuristicMove(
  board: GoBoard,
  r: number,
  c: number,
  side: GoSide,
  koForbiddenHash: string | null,
  moveCount: number
): { valid: boolean; score: number; nextBoard?: GoBoard } {
  const attempt = tryPlaceGoStone(board, r, c, side, koForbiddenHash);
  if (!attempt.valid) return { valid: false, score: -Infinity };

  const opp: GoSide = side === 'black' ? 'white' : 'black';
  let score = attempt.capturedCount * 95;

  // Avoid filling own true eye unless capturing
  if (attempt.capturedCount === 0 && isOwnTrueEyeCandidate(board, r, c, side)) {
    score -= 140;
  }

  const ownGrp = getGroupAndLiberties(attempt.board, r, c);
  if (ownGrp.liberties === 1 && attempt.capturedCount === 0) {
    // Self-atari is almost always a blunder
    score -= 75 + ownGrp.stones.length * 18;
  } else {
    score += Math.min(ownGrp.liberties, 5) * 4.5;
  }

  let enemyAdjCount = 0;
  let friendlyAdjCount = 0;
  const seenEnemyGroups = new Set<string>();
  const seenFriendlyGroups = new Set<string>();

  for (const n of neighbors(r, c)) {
    const cell = board[n.r][n.c];
    if (cell === opp) {
      enemyAdjCount++;
      const bBefore = getGroupAndLiberties(board, n.r, n.c);
      const bAfter = getGroupAndLiberties(attempt.board, n.r, n.c);
      const gKey = bBefore.stones
        .map((s) => `${s.r},${s.c}`)
        .sort()
        .join('|');
      if (!seenEnemyGroups.has(gKey)) {
        seenEnemyGroups.add(gKey);
        if (bAfter.liberties === 1) {
          // Strong atari bonus scaled by threatened stone count
          score += 36 + bAfter.stones.length * 16;
        } else if (bAfter.liberties === 2 && bBefore.liberties === 3) {
          score += 14 + bAfter.stones.length * 4;
        }
      }
      score += 4;
    } else if (cell === side) {
      friendlyAdjCount++;
      const wBefore = getGroupAndLiberties(board, n.r, n.c);
      const gKey = wBefore.stones
        .map((s) => `${s.r},${s.c}`)
        .sort()
        .join('|');
      if (!seenFriendlyGroups.has(gKey)) {
        seenFriendlyGroups.add(gKey);
        if (wBefore.liberties === 1) {
          // Rescue own group in atari ONLY if escaping genuinely gains liberties!
          if (ownGrp.liberties >= 2) {
            score += 65 + wBefore.stones.length * 28;
          } else {
            score -= 25; // Don't throw good stones after dead ladder
          }
        } else if (wBefore.liberties === 2 && ownGrp.liberties >= 3) {
          score += 16 + wBefore.stones.length * 5;
        }
      }
    }
  }

  // Cutting opponent or connecting two separate own groups is high value
  if (seenFriendlyGroups.size >= 2 && ownGrp.liberties >= 2) {
    score += 24;
  }
  if (seenEnemyGroups.size >= 2 && ownGrp.liberties >= 2) {
    score += 22;
  }

  // Diagonal shape / tiger's mouth / knight's move awareness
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
  if (friendlyAdjCount === 0 && diagOwn >= 1 && enemyAdjCount === 0) score += 7;
  if (diagOpp >= 1 && enemyAdjCount >= 1) score += 5;

  // Line preference (3rd & 4th lines are golden for territory & influence)
  const edgeDist = Math.min(r, c, GO_SIZE - 1 - r, GO_SIZE - 1 - c);
  if (moveCount < 28) {
    if (edgeDist === 2 || edgeDist === 3) score += 12;
    else if (edgeDist === 1) score -= 6;
    else if (edgeDist === 0) score -= 24;
  } else {
    if (edgeDist === 2 || edgeDist === 3) score += 6;
    else if (edgeDist === 0) score -= 10;
  }

  // Avoid creating empty triangle clumps unless fighting
  if (friendlyAdjCount >= 3 && enemyAdjCount === 0 && attempt.capturedCount === 0) {
    score -= 16;
  }

  return { valid: true, score, nextBoard: attempt.board };
}

export function isGoWhiteInAtari(board: GoBoard): boolean {
  const seen = new Set<string>();
  for (let r = 0; r < GO_SIZE; r++) {
    for (let c = 0; c < GO_SIZE; c++) {
      if (board[r][c] !== 'white') continue;
      const key = `${r},${c}`;
      if (seen.has(key)) continue;
      const g = getGroupAndLiberties(board, r, c);
      g.stones.forEach((s) => seen.add(`${s.r},${s.c}`));
      if (g.liberties === 1) return true;
    }
  }
  return false;
}

export function evaluateGoBotAdvantage(board: GoBoard): number {
  const sc = computeGoScore(board);
  return Math.max(-3, Math.min(3, (sc.whiteTotal - sc.blackTotal) / 14));
}

export function isGoBotSeverelyLost(board: GoBoard, moveCount: number): boolean {
  if (moveCount < 58) return false;
  const sc = computeGoScore(board);
  return sc.blackTotal - sc.whiteTotal >= 28;
}

export function pickAiGoMove(
  board: GoBoard,
  koForbiddenHash: string | null,
  moveCount: number,
  skill?: BotSkillProfile
): GoPos | null {
  // 1. Authentic multi-style Fuseki opening: vary across 星位(4-4), 小目(3-4/4-3), 三三(3-3), 高目(4-5), 掛角 & 天元
  if (moveCount < 8 && (!skill || skill.useOpeningBook || Math.random() < 0.65)) {
    const cornerBoxes: {
      options: GoPos[];
      checkR: [number, number];
      checkC: [number, number];
    }[] = [
      {
        // Top-left corner: 4-4 (星), 3-4 / 4-3 (小目), 3-3 (三三), 4-5 (高目)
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
        // Top-right corner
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
        // Bottom-left corner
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
        // Bottom-right corner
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
      // Occasional Tengen (天元) central influence opening on move 4-6 (12% chance)
      if (
        moveCount >= 2 &&
        moveCount <= 5 &&
        board[6][6] === null &&
        Math.random() < 0.12 &&
        tryPlaceGoStone(board, 6, 6, 'white', koForbiddenHash).valid
      ) {
        return { r: 6, c: 6 };
      }
      const chosenCorner = emptyCorners[Math.floor(Math.random() * emptyCorners.length)];
      // Weighted corner style: 40% Star, 35% Komoku, 15% San-San, 10% Takamoku
      const rStyle = Math.random();
      const idx = rStyle < 0.4 ? 0 : rStyle < 0.58 ? 1 : rStyle < 0.75 ? 2 : rStyle < 0.9 ? 3 : 4;
      const pt = chosenCorner.options[idx];
      if (tryPlaceGoStone(board, pt.r, pt.c, 'white', koForbiddenHash).valid) {
        return pt;
      }
    }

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
      return tryPlaceGoStone(board, p.r, p.c, 'white', koForbiddenHash).valid;
    });
    if (approachSpots.length > 0 && moveCount < 7) {
      return approachSpots[Math.floor(Math.random() * approachSpots.length)];
    }
  }

  // 2. Score all legal moves
  const scored: { pos: GoPos; score: number; nextBoard: GoBoard }[] = [];
  for (let r = 0; r < GO_SIZE; r++) {
    for (let c = 0; c < GO_SIZE; c++) {
      if (board[r][c] !== null) continue;
      const ev = evaluateGoHeuristicMove(board, r, c, 'white', koForbiddenHash, moveCount);
      if (ev.valid && ev.nextBoard) {
        scored.push({ pos: { r, c }, score: ev.score, nextBoard: ev.nextBoard });
      }
    }
  }

  if (scored.length === 0) return null;
  scored.sort((a, b) => b.score - a.score);

  if (moveCount > 85 && scored[0].score < -5) {
    return null;
  }

  // 3. 2-ply tactical verification scaled across all 8 rank bands
  const band: BotRankBand = skill?.rankBand ?? resolveRankBandByElo(skill?.elo ?? 1500);
  const topLimit =
    band === 'chukui'
      ? 5
      : band === 'buwang'
      ? 7
      : band === 'suoju'
      ? 10
      : band === 'pozhen'
      ? 13
      : band === 'duoshuai'
      ? 16
      : band === 'guicai'
      ? 18
      : 22;
  const checkCapturesProb = band === 'chukui' ? 0.35 : band === 'buwang' ? 0.78 : 1.0;
  const checkCounterTactics =
    band === 'pozhen' ||
    band === 'duoshuai' ||
    band === 'guicai' ||
    band === 'zhonghu' ||
    band === 'zhiqizhe';
  const counterWeight =
    band === 'pozhen' ? 0.28 : band === 'duoshuai' ? 0.36 : band === 'guicai' ? 0.42 : 0.48;

  const topCandidates = scored.slice(0, Math.min(topLimit, scored.length));
  const ranked: { move: GoPos; score: number }[] = [];

  for (const cand of topCandidates) {
    let worstBlackCapture = 0;
    let worstBlackLocalCounter = 0;

    if (checkCapturesProb >= 1 || Math.random() < checkCapturesProb) {
      for (let r = 0; r < GO_SIZE; r++) {
        for (let c = 0; c < GO_SIZE; c++) {
          if (cand.nextBoard[r][c] !== null) continue;
          const touchesWhite = neighbors(r, c).some((n) => cand.nextBoard[n.r][n.c] === 'white');
          if (!touchesWhite) continue;
          const bAttempt = tryPlaceGoStone(cand.nextBoard, r, c, 'black', null);
          if (!bAttempt.valid) continue;
          if (bAttempt.capturedCount > worstBlackCapture) {
            worstBlackCapture = bAttempt.capturedCount;
          }
          // For 破陣+, check Black's immediate counter-atari / local punishment near our candidate move
          if (
            checkCounterTactics &&
            Math.abs(r - cand.pos.r) <= 2 &&
            Math.abs(c - cand.pos.c) <= 2
          ) {
            const playedGrp = getGroupAndLiberties(bAttempt.board, cand.pos.r, cand.pos.c);
            let localThreat = bAttempt.capturedCount * 90;
            if (playedGrp.stones.length > 0 && playedGrp.liberties === 1) {
              localThreat += 35 + playedGrp.stones.length * 22;
            }
            if (localThreat > worstBlackLocalCounter) {
              worstBlackLocalCounter = localThreat;
            }
          }
        }
      }
    }

    const noise = band === 'chukui' ? 5 : band === 'buwang' ? 2.5 : 1.2;
    const finalScore =
      cand.score -
      worstBlackCapture * 88 -
      worstBlackLocalCounter * counterWeight +
      (Math.random() - 0.5) * noise;
    ranked.push({ move: cand.pos, score: finalScore });
  }

  ranked.sort((a, b) => b.score - a.score);
  return pickMoveWithSkill(ranked, skill, 35) ?? topCandidates[0].pos;
}

export function formatGoCoord(r: number, c: number): string {
  const letters = 'ABCDEFGHJKLMN';
  return `${letters[c]}${GO_SIZE - r}`;
}
