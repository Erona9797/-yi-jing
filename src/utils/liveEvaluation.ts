import type { CheckersBoard, CheckersSide } from '../games/checkersEngine';
import type { ChessColor, ChessState } from '../games/chessEngine';
import type { DcBoard, DcSide, DcType } from '../games/darkChessEngine';
import { computeGoScore, type GoBoard, type GoSide } from '../games/goEngine';
import type { GomokuBoard, GomokuSide } from '../games/gomokuEngine';
import type { OthelloBoard, OthelloSide } from '../games/othelloEngine';
import {
  SHOGI_HAND_ORDER,
  SHOGI_KANJI,
  type ShogiBoard,
  type ShogiHands,
  type ShogiPieceType,
  type ShogiSide,
} from '../games/shogiEngine';
import type { XqBoard, XqSide } from '../games/xiangqiEngine';

export interface PieceValueBreakdownItem {
  key: string;
  label: string;
  unitValue: number;
  playerCount: number;
  opponentCount: number;
  note?: string;
}

export interface LiveEvaluationResult {
  playerScore: number;
  opponentScore: number;
  /** playerScore - opponentScore */
  advantage: number;
  /** '分' for material/tactical games, '目' for Go */
  unit: string;
  /** Player win-share bar percentage in [6, 94], 50 = even */
  winPct: number;
  /** Explicit text verdict so state is never conveyed by color alone */
  verdictLabel: string;
  /** Current phase label (e.g. 開局 / 中局 / 殘局) */
  phaseLabel: string;
  /** Dynamic piece-valuation rows reflecting current board state */
  breakdown: PieceValueBreakdownItem[];
  /** Concise note highlighting why dynamic piece values shifted on this board */
  dynamicHighlight?: string;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function computeWinPct(advantage: number, scale: number): number {
  // Smooth logistic mapping: advantage = 0 -> 50%, +scale -> ~73%, +2*scale -> ~88%
  const raw = 100 / (1 + Math.exp(-advantage / Math.max(1, scale)));
  return Math.max(6, Math.min(94, Math.round(raw * 10) / 10));
}

function resolveVerdict(advantage: number, mild: number, strong: number, decisive: number): string {
  const abs = Math.abs(advantage);
  if (abs < mild) return '均勢';
  if (advantage > 0) {
    if (abs >= decisive) return '勝勢';
    if (abs >= strong) return '明顯優勢';
    return '小優';
  }
  if (abs >= decisive) return '危急';
  if (abs >= strong) return '明顯劣勢';
  return '小劣';
}

/* ============================================================================
 * 1. XIANGQI (中國象棋) — Dynamic Material & Phase Valuation
 *    - 車: 9.0 (active/crossed river up to 9.5; corner-trapped 8.5)
 *    - 炮: Opening 5.0 (plenty of screens) -> Mid 4.8 -> Endgame 4.5 / 4.2 (few screens)
 *    - 馬: Opening 4.2 (crowded legs) -> Mid 4.6 -> Endgame 5.0 (open board, 殘局馬勝炮)
 *    - 兵/卒: Uncrossed 1.0 -> Crossed River 2.0 (prime palace attack 2.3; bottomed 1.2)
 *    - 仕/相: 2.0 each (2.2 when paired intact)
 * ============================================================================ */
export function evaluateXiangqiLive(board: XqBoard, playerSide: XqSide): LiveEvaluationResult {
  let totalNonKing = 0;
  const counts: Record<XqSide, Record<string, number>> = {
    red: { rook: 0, cannon: 0, horse: 0, advisor: 0, elephant: 0, pawnHome: 0, pawnRiver: 0, pawnBottom: 0 },
    black: { rook: 0, cannon: 0, horse: 0, advisor: 0, elephant: 0, pawnHome: 0, pawnRiver: 0, pawnBottom: 0 },
  };

  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p || p.type === 'king') continue;
      totalNonKing++;
      if (p.type === 'pawn') {
        const isBottom = (p.side === 'red' && r === 0) || (p.side === 'black' && r === 9);
        const crossed = (p.side === 'red' && r <= 4) || (p.side === 'black' && r >= 5);
        if (isBottom) counts[p.side].pawnBottom++;
        else if (crossed) counts[p.side].pawnRiver++;
        else counts[p.side].pawnHome++;
      } else {
        counts[p.side][p.type]++;
      }
    }
  }

  const phaseLabel = totalNonKing >= 22 ? '開局' : totalNonKing >= 13 ? '中局' : '殘局';

  // Phase-driven base unit values for Cannon & Horse (classic Xiangqi principle: 開局炮重、殘局馬強)
  const cannonBase =
    totalNonKing >= 22 ? 5.0 : totalNonKing >= 15 ? 4.8 : totalNonKing >= 9 ? 4.5 : 4.2;
  const horseBase =
    totalNonKing >= 22 ? 4.2 : totalNonKing >= 15 ? 4.6 : 5.0;

  const scoreSide = (side: XqSide): number => {
    let total = 0;
    const pairedAdvisors = counts[side].advisor >= 2;
    const pairedElephants = counts[side].elephant >= 2;

    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = board[r][c];
        if (!p || p.side !== side || p.type === 'king') continue;
        const crossed = (side === 'red' && r <= 4) || (side === 'black' && r >= 5);

        switch (p.type) {
          case 'rook': {
            const onHomeCorner =
              ((side === 'red' && r === 9) || (side === 'black' && r === 0)) &&
              (c === 0 || c === 8);
            const val = onHomeCorner ? 8.5 : crossed ? 9.4 : 9.0;
            total += val;
            break;
          }
          case 'cannon': {
            const centralBonus = c === 4 ? 0.2 : 0;
            total += cannonBase + centralBonus;
            break;
          }
          case 'horse': {
            const onBackRank = (side === 'red' && r === 9) || (side === 'black' && r === 0);
            const posAdj = crossed ? 0.3 : onBackRank ? -0.2 : 0;
            total += horseBase + posAdj;
            break;
          }
          case 'advisor': {
            total += pairedAdvisors ? 2.1 : 1.9;
            break;
          }
          case 'elephant': {
            total += pairedElephants ? 2.1 : 1.9;
            break;
          }
          case 'pawn': {
            const isBottom = (side === 'red' && r === 0) || (side === 'black' && r === 9);
            if (isBottom) {
              total += 1.2;
            } else if (crossed) {
              const deepCenter =
                c >= 2 &&
                c <= 6 &&
                ((side === 'red' && r <= 3 && r >= 1) || (side === 'black' && r >= 6 && r <= 8));
              total += deepCenter ? 2.3 : 2.0;
            } else {
              total += 1.0;
            }
            break;
          }
        }
      }
    }
    return total;
  };

  const oppSide: XqSide = playerSide === 'red' ? 'black' : 'red';
  const playerScore = round1(scoreSide(playerSide));
  const opponentScore = round1(scoreSide(oppSide));
  const advantage = round1(playerScore - opponentScore);

  const cannonNote =
    totalNonKing >= 22
      ? '開局砲架充足'
      : totalNonKing >= 15
      ? '中局逐步減子'
      : '殘局砲架減少';
  const horseNote =
    totalNonKing >= 22
      ? '開局易蹩馬腿'
      : totalNonKing >= 15
      ? '中局趨於靈活'
      : '殘局開闊威力升';

  const breakdown: PieceValueBreakdownItem[] = [
    {
      key: 'rook',
      label: '車',
      unitValue: 9.0,
      playerCount: counts[playerSide].rook,
      opponentCount: counts[oppSide].rook,
      note: '出車過河可達 9.4',
    },
    {
      key: 'cannon',
      label: '炮',
      unitValue: cannonBase,
      playerCount: counts[playerSide].cannon,
      opponentCount: counts[oppSide].cannon,
      note: cannonNote,
    },
    {
      key: 'horse',
      label: '馬',
      unitValue: horseBase,
      playerCount: counts[playerSide].horse,
      opponentCount: counts[oppSide].horse,
      note: horseNote,
    },
    {
      key: 'pawnRiver',
      label: '過河兵／卒',
      unitValue: 2.0,
      playerCount: counts[playerSide].pawnRiver,
      opponentCount: counts[oppSide].pawnRiver,
      note: '過河翻倍 · 九宮附近 2.3',
    },
    {
      key: 'pawnHome',
      label: '未過河兵／卒',
      unitValue: 1.0,
      playerCount: counts[playerSide].pawnHome + counts[playerSide].pawnBottom,
      opponentCount: counts[oppSide].pawnHome + counts[oppSide].pawnBottom,
      note: '底兵降為 1.2',
    },
    {
      key: 'def',
      label: '仕／相',
      unitValue: 2.0,
      playerCount: counts[playerSide].advisor + counts[playerSide].elephant,
      opponentCount: counts[oppSide].advisor + counts[oppSide].elephant,
      note: '成雙護帥各 2.1',
    },
  ];

  const dynamicHighlight =
    phaseLabel === '開局'
      ? `開局子多：炮 ${cannonBase.toFixed(1)} 分略強於馬 ${horseBase.toFixed(1)} 分；兵過河即升至 2.0 分`
      : phaseLabel === '中局'
      ? `中局換子中：炮 ${cannonBase.toFixed(1)} 分、馬升至 ${horseBase.toFixed(1)} 分`
      : `殘局砲架減少：炮降至 ${cannonBase.toFixed(1)} 分，馬躍升至 ${horseBase.toFixed(1)} 分`;

  return {
    playerScore,
    opponentScore,
    advantage,
    unit: '分',
    winPct: computeWinPct(advantage, 5.5),
    verdictLabel: resolveVerdict(advantage, 1.0, 4.0, 8.5),
    phaseLabel,
    breakdown,
    dynamicHighlight,
  };
}

/* ============================================================================
 * 2. CHESS (西洋棋) — Dynamic International Piece Valuation
 *    - 皇后 (Queen): 9.0 (up to 9.4 when active in open play)
 *    - 城堡 (Rook): 5.0 (rises to 5.4 in endgame / open file / 7th rank)
 *    - 主教 (Bishop): 3.2 (rises to 3.5 in open endgame + 0.5 Bishop Pair)
 *    - 騎士 (Knight): 3.2 (3.4 in closed opening / center, 2.9 in open endgame)
 *    - 士兵 (Pawn): 1.0 -> 1.2 (rank 5) -> 1.6 (rank 6) -> 2.8 (rank 7 near promotion!)
 * ============================================================================ */
export function evaluateChessLive(state: ChessState, playerColor: ChessColor): LiveEvaluationResult {
  const board = state.board;
  let totalNonKing = 0;
  const counts: Record<ChessColor, Record<string, number>> = {
    w: { q: 0, r: 0, b: 0, n: 0, p: 0, pAdv: 0 },
    b: { q: 0, r: 0, b: 0, n: 0, p: 0, pAdv: 0 },
  };
  const pawnsOnFile: Record<ChessColor, number[]> = {
    w: Array(8).fill(0),
    b: Array(8).fill(0),
  };

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.type === 'k') continue;
      totalNonKing++;
      if (p.type === 'p') {
        pawnsOnFile[p.color][c]++;
        const rankProgress = p.color === 'w' ? 7 - r : r; // 1 = start, 6 = 1 step from promotion
        if (rankProgress >= 4) counts[p.color].pAdv++;
        else counts[p.color].p++;
      } else {
        counts[p.color][p.type]++;
      }
    }
  }

  const phaseLabel = totalNonKing >= 22 ? '開局' : totalNonKing >= 11 ? '中局' : '殘局';
  const rookBase = totalNonKing <= 12 ? 5.3 : 5.0;
  const bishopBase = totalNonKing <= 14 ? 3.5 : 3.2;
  const knightBase = totalNonKing >= 22 ? 3.3 : totalNonKing <= 12 ? 2.9 : 3.2;
  const queenBase = 9.0;

  const scoreSide = (color: ChessColor): number => {
    let total = 0;
    if (counts[color].b >= 2) total += 0.5; // Bishop pair bonus

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (!p || p.color !== color || p.type === 'k') continue;
        const progress = color === 'w' ? 7 - r : r; // 0 = back rank, 7 = enemy back rank

        switch (p.type) {
          case 'q': {
            const active = progress >= 2 && progress <= 6 && c >= 1 && c <= 6;
            total += active && totalNonKing <= 24 ? 9.3 : queenBase;
            break;
          }
          case 'r': {
            const openFileBonus = pawnsOnFile[color][c] === 0 ? 0.25 : 0;
            const seventhRankBonus = progress === 6 ? 0.35 : 0;
            total += rookBase + openFileBonus + seventhRankBonus;
            break;
          }
          case 'b': {
            const activeDiag = progress >= 1 && progress <= 5;
            total += bishopBase + (activeDiag ? 0.1 : 0);
            break;
          }
          case 'n': {
            const central = r >= 2 && r <= 5 && c >= 2 && c <= 5;
            const rimPenalty = c === 0 || c === 7 ? -0.25 : 0;
            total += knightBase + (central ? 0.25 : 0) + rimPenalty;
            break;
          }
          case 'p': {
            if (progress >= 6) total += 2.8;
            else if (progress === 5) total += 1.6;
            else if (progress === 4) total += 1.2;
            else total += 1.0;
            break;
          }
        }
      }
    }
    return total;
  };

  const oppColor: ChessColor = playerColor === 'w' ? 'b' : 'w';
  const playerScore = round1(scoreSide(playerColor));
  const opponentScore = round1(scoreSide(oppColor));
  const advantage = round1(playerScore - opponentScore);

  const breakdown: PieceValueBreakdownItem[] = [
    {
      key: 'q',
      label: '皇后 (Queen)',
      unitValue: queenBase,
      playerCount: counts[playerColor].q,
      opponentCount: counts[oppColor].q,
      note: '全能主力 · 活躍中局 9.3',
    },
    {
      key: 'r',
      label: '城堡 (Rook)',
      unitValue: rookBase,
      playerCount: counts[playerColor].r,
      opponentCount: counts[oppColor].r,
      note: totalNonKing <= 12 ? '殘局開闊升至 5.3' : '開放直線／七線加分',
    },
    {
      key: 'b',
      label: '主教 (Bishop)',
      unitValue: bishopBase,
      playerCount: counts[playerColor].b,
      opponentCount: counts[oppColor].b,
      note: '雙象並存額外 +0.5',
    },
    {
      key: 'n',
      label: '騎士 (Knight)',
      unitValue: knightBase,
      playerCount: counts[playerColor].n,
      opponentCount: counts[oppColor].n,
      note: totalNonKing >= 22 ? '開局擁擠佔優' : totalNonKing <= 12 ? '殘局空曠略降' : '盤心活躍 +0.25',
    },
    {
      key: 'pAdv',
      label: '過半場／升變兵',
      unitValue: 1.6,
      playerCount: counts[playerColor].pAdv,
      opponentCount: counts[oppColor].pAdv,
      note: '臨底升變前可達 2.8',
    },
    {
      key: 'p',
      label: '後場士兵',
      unitValue: 1.0,
      playerCount: counts[playerColor].p,
      opponentCount: counts[oppColor].p,
      note: '基礎子力',
    },
  ];

  const dynamicHighlight =
    phaseLabel === '開局'
      ? '標準估值：皇后 9.0、城堡 5.0、主教/騎士約 3.2；士兵推進至敵陣底線前最高 2.8 分'
      : phaseLabel === '中局'
      ? `中局活躍度生效：皇后活躍 9.3、主教 ${bishopBase.toFixed(1)}（雙象 +0.5）、開放線城堡加分`
      : `殘局局面開闊：城堡升至 ${rookBase.toFixed(1)}、主教升至 ${bishopBase.toFixed(1)}、騎士略降至 ${knightBase.toFixed(1)}`;

  return {
    playerScore,
    opponentScore,
    advantage,
    unit: '分',
    winPct: computeWinPct(advantage, 4.5),
    verdictLabel: resolveVerdict(advantage, 0.8, 3.0, 6.5),
    phaseLabel,
    breakdown,
    dynamicHighlight,
  };
}

/* ============================================================================
 * 3. SHOGI (日本將棋) — Board + Promoted (成駒) + In-Hand (持駒) Valuation
 * ============================================================================ */
const SHOGI_BASE_VAL: Record<Exclude<ShogiPieceType, 'K'>, number> = {
  R: 9.0,
  B: 8.0,
  G: 5.0,
  S: 4.5,
  N: 3.0,
  L: 3.0,
  P: 1.0,
};

const SHOGI_PROMOTED_VAL: Record<Exclude<ShogiPieceType, 'K'>, number> = {
  R: 11.5, // 龍王
  B: 10.5, // 龍馬
  G: 5.0,
  S: 5.0,  // 成銀
  N: 4.8,  // 成桂
  L: 4.8,  // 成香
  P: 5.0,  // と金
};

const SHOGI_HAND_BONUS: Record<Exclude<ShogiPieceType, 'K'>, number> = {
  R: 0.6,
  B: 0.6,
  G: 0.4,
  S: 0.4,
  N: 0.4,
  L: 0.3,
  P: 0.2,
};

export function evaluateShogiLive(
  board: ShogiBoard,
  hands: ShogiHands,
  playerSide: ShogiSide
): LiveEvaluationResult {
  const totalInHand = SHOGI_HAND_ORDER.reduce(
    (sum, t) => sum + (hands.sente[t] ?? 0) + (hands.gote[t] ?? 0),
    0
  );
  const phaseLabel = totalInHand <= 2 ? '序盤' : totalInHand <= 9 ? '中盤' : '終盤';

  const counts: Record<
    ShogiSide,
    { dragon: number; rook: number; bishop: number; goldSilver: number; minor: number; tokin: number; pawn: number; hand: number }
  > = {
    sente: { dragon: 0, rook: 0, bishop: 0, goldSilver: 0, minor: 0, tokin: 0, pawn: 0, hand: 0 },
    gote: { dragon: 0, rook: 0, bishop: 0, goldSilver: 0, minor: 0, tokin: 0, pawn: 0, hand: 0 },
  };

  const scoreSide = (side: ShogiSide): number => {
    let total = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const p = board[r][c];
        if (!p || p.side !== side || p.type === 'K') continue;
        const t = p.type;
        if (p.promoted) {
          total += SHOGI_PROMOTED_VAL[t];
          if (t === 'R' || t === 'B') counts[side].dragon++;
          else if (t === 'P') counts[side].tokin++;
          else counts[side].goldSilver++;
        } else {
          const advance = side === 'sente' ? 8 - r : r;
          const pawnBoost = t === 'P' && advance >= 5 ? 0.3 : 0;
          total += SHOGI_BASE_VAL[t] + pawnBoost;
          if (t === 'R') counts[side].rook++;
          else if (t === 'B') counts[side].bishop++;
          else if (t === 'G' || t === 'S') counts[side].goldSilver++;
          else if (t === 'N' || t === 'L') counts[side].minor++;
          else counts[side].pawn++;
        }
      }
    }
    for (const t of SHOGI_HAND_ORDER) {
      const cnt = hands[side][t] ?? 0;
      if (cnt > 0) {
        counts[side].hand += cnt;
        total += cnt * (SHOGI_BASE_VAL[t] + SHOGI_HAND_BONUS[t]);
      }
    }
    return total;
  };

  const oppSide: ShogiSide = playerSide === 'sente' ? 'gote' : 'sente';
  const playerScore = round1(scoreSide(playerSide));
  const opponentScore = round1(scoreSide(oppSide));
  const advantage = round1(playerScore - opponentScore);

  const breakdown: PieceValueBreakdownItem[] = [
    {
      key: 'dragon',
      label: `${SHOGI_KANJI.R.promoted}王／${SHOGI_KANJI.B.promoted}馬（成駒）`,
      unitValue: 11.0,
      playerCount: counts[playerSide].dragon,
      opponentCount: counts[oppSide].dragon,
      note: '龍王 11.5 · 龍馬 10.5',
    },
    {
      key: 'rook',
      label: '飛車／角行',
      unitValue: 8.5,
      playerCount: counts[playerSide].rook + counts[playerSide].bishop,
      opponentCount: counts[oppSide].rook + counts[oppSide].bishop,
      note: '飛車 9.0 · 角行 8.0',
    },
    {
      key: 'gs',
      label: '金將／銀將',
      unitValue: 4.8,
      playerCount: counts[playerSide].goldSilver,
      opponentCount: counts[oppSide].goldSilver,
      note: '金 5.0 · 銀 4.5（成銀 5.0）',
    },
    {
      key: 'minor',
      label: '桂馬／香車',
      unitValue: 3.0,
      playerCount: counts[playerSide].minor,
      opponentCount: counts[oppSide].minor,
      note: '成駒躍升至 4.8',
    },
    {
      key: 'tokin',
      label: 'と金（成步）',
      unitValue: 5.0,
      playerCount: counts[playerSide].tokin,
      opponentCount: counts[oppSide].tokin,
      note: '步兵成駒身價翻 5 倍',
    },
    {
      key: 'hand',
      label: '持駒（可隨時打入）',
      unitValue: 0,
      playerCount: counts[playerSide].hand,
      opponentCount: counts[oppSide].hand,
      note: '持駒依子種額外 +0.2~0.6',
    },
  ];

  return {
    playerScore,
    opponentScore,
    advantage,
    unit: '分',
    winPct: computeWinPct(advantage, 6.0),
    verdictLabel: resolveVerdict(advantage, 1.2, 4.5, 9.0),
    phaseLabel,
    breakdown,
    dynamicHighlight: '將棋持駒可隨時打入故有額外加成；步兵升變「と金」由 1.0 躍升至 5.0 分',
  };
}

/* ============================================================================
 * 4. DARK CHESS (暗棋) — Revealed-Board Dynamic Threat & Matchup Valuation
 *    - 炮: scales with remaining pieces/screens (5.8 -> 5.0 -> 4.2)
 *    - 兵/卒: worth 2.8 while enemy 帥/將 survives; drops to 1.2 once enemy King falls
 *    - 帥/將: 7.0 base (5.8 if 2+ enemy pawns alive; 8.0 if enemy has 0 pawns)
 * ============================================================================ */
export function evaluateDarkChessLive(
  board: DcBoard,
  playerSide: DcSide | null
): LiveEvaluationResult {
  let remainingPieces = 0;
  let hiddenCount = 0;
  const revealedBySide: Record<DcSide, Record<DcType, number>> = {
    red: { king: 0, advisor: 0, elephant: 0, rook: 0, horse: 0, cannon: 0, pawn: 0 },
    black: { king: 0, advisor: 0, elephant: 0, rook: 0, horse: 0, cannon: 0, pawn: 0 },
  };
  const aliveBySide: Record<DcSide, Record<DcType, number>> = {
    red: { king: 0, advisor: 0, elephant: 0, rook: 0, horse: 0, cannon: 0, pawn: 0 },
    black: { king: 0, advisor: 0, elephant: 0, rook: 0, horse: 0, cannon: 0, pawn: 0 },
  };

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      remainingPieces++;
      aliveBySide[p.side][p.type]++;
      if (!p.revealed) {
        hiddenCount++;
      } else {
        revealedBySide[p.side][p.type]++;
      }
    }
  }

  const phaseLabel = hiddenCount >= 18 ? '翻子期' : remainingPieces >= 12 ? '中局' : '殘局';

  if (!playerSide) {
    return {
      playerScore: 0,
      opponentScore: 0,
      advantage: 0,
      unit: '分',
      winPct: 50,
      verdictLabel: '待定陣營',
      phaseLabel,
      breakdown: [],
      dynamicHighlight: '首翻決定紅黑陣營後，將即時計算已翻明子的動態戰力分',
    };
  }

  const oppSide: DcSide = playerSide === 'red' ? 'black' : 'red';
  const cannonVal = remainingPieces >= 20 ? 5.8 : remainingPieces >= 12 ? 5.0 : 4.2;

  const unitValForSide = (side: DcSide, type: DcType): number => {
    const enemy: DcSide = side === 'red' ? 'black' : 'red';
    const enemyKingAlive = aliveBySide[enemy].king > 0;
    const enemyPawnsAlive = aliveBySide[enemy].pawn;
    switch (type) {
      case 'king':
        return enemyPawnsAlive === 0 ? 8.0 : enemyPawnsAlive >= 2 ? 5.8 : 7.0;
      case 'advisor':
        return 6.0;
      case 'elephant':
        return 5.0;
      case 'rook':
        return 4.0;
      case 'horse':
        return 3.0;
      case 'cannon':
        return cannonVal;
      case 'pawn':
        return enemyKingAlive ? 2.8 : 1.2;
    }
  };

  const sumRevealed = (side: DcSide): number => {
    let total = 0;
    (['king', 'advisor', 'elephant', 'rook', 'horse', 'cannon', 'pawn'] as DcType[]).forEach(
      (t) => {
        total += revealedBySide[side][t] * unitValForSide(side, t);
      }
    );
    return total;
  };

  const playerScore = round1(sumRevealed(playerSide));
  const opponentScore = round1(sumRevealed(oppSide));
  const advantage = round1(playerScore - opponentScore);

  const playerKingVal = unitValForSide(playerSide, 'king');
  const playerPawnVal = unitValForSide(playerSide, 'pawn');

  const breakdown: PieceValueBreakdownItem[] = [
    {
      key: 'king',
      label: '帥／將（明子）',
      unitValue: playerKingVal,
      playerCount: revealedBySide[playerSide].king,
      opponentCount: revealedBySide[oppSide].king,
      note: aliveBySide[oppSide].pawn === 0 ? '無敵兵威脅升至 8.0' : '敵兵尚存須防反殺',
    },
    {
      key: 'advEle',
      label: '仕／相（明子）',
      unitValue: 5.5,
      playerCount: revealedBySide[playerSide].advisor + revealedBySide[playerSide].elephant,
      opponentCount: revealedBySide[oppSide].advisor + revealedBySide[oppSide].elephant,
      note: '仕 6.0 · 相 5.0',
    },
    {
      key: 'cannon',
      label: '炮／砲（明子）',
      unitValue: cannonVal,
      playerCount: revealedBySide[playerSide].cannon,
      opponentCount: revealedBySide[oppSide].cannon,
      note: remainingPieces >= 20 ? '棋子多砲架足' : '殘局缺砲架降值',
    },
    {
      key: 'rookHorse',
      label: '俥／傌（明子）',
      unitValue: 3.5,
      playerCount: revealedBySide[playerSide].rook + revealedBySide[playerSide].horse,
      opponentCount: revealedBySide[oppSide].rook + revealedBySide[oppSide].horse,
      note: '俥 4.0 · 傌 3.0',
    },
    {
      key: 'pawn',
      label: '兵／卒（明子）',
      unitValue: playerPawnVal,
      playerCount: revealedBySide[playerSide].pawn,
      opponentCount: revealedBySide[oppSide].pawn,
      note: aliveBySide[oppSide].king > 0 ? '敵帥仍在，兵值 2.8' : '敵帥已亡，兵降為 1.2',
    },
  ];

  return {
    playerScore,
    opponentScore,
    advantage,
    unit: '分',
    winPct: computeWinPct(advantage, 6.5),
    verdictLabel: resolveVerdict(advantage, 1.5, 5.0, 10.0),
    phaseLabel: `${phaseLabel} · 尚餘 ${hiddenCount} 暗子`,
    breakdown,
    dynamicHighlight: `暗棋僅計已翻明子：目前炮值 ${cannonVal.toFixed(1)} 分；${
      aliveBySide[oppSide].king > 0 ? '敵方主帥仍在，兵卒身價 2.8 分' : '敵方主帥已除，兵卒降至 1.2 分'
    }`,
  };
}

/* ============================================================================
 * 5. CHECKERS (國際跳棋) — Men Progress + Endgame King Mobility
 * ============================================================================ */
export function evaluateCheckersLive(
  board: CheckersBoard,
  playerSide: CheckersSide
): LiveEvaluationResult {
  let totalPieces = 0;
  const counts: Record<CheckersSide, { kings: number; men: number }> = {
    white: { kings: 0, men: 0 },
    black: { kings: 0, men: 0 },
  };

  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      const p = board[r][c];
      if (!p) continue;
      totalPieces++;
      if (p.king) counts[p.side].kings++;
      else counts[p.side].men++;
    }
  }

  const phaseLabel = totalPieces >= 16 ? '開局' : totalPieces >= 8 ? '中局' : '殘局';
  const kingVal = totalPieces <= 8 ? 3.6 : 3.0;

  const scoreSide = (side: CheckersSide): number => {
    let total = 0;
    for (let r = 0; r < board.length; r++) {
      for (let c = 0; c < board[r].length; c++) {
        const p = board[r][c];
        if (!p || p.side !== side) continue;
        if (p.king) {
          const centerBonus = r >= 2 && r <= 5 && c >= 2 && c <= 5 ? 0.2 : 0;
          total += kingVal + centerBonus;
        } else {
          // white moves up (r -> 0), black moves down (r -> 7)
          const progress = side === 'white' ? 7 - r : r;
          const advVal = progress >= 6 ? 1.5 : progress >= 4 ? 1.2 : 1.0;
          total += advVal;
        }
      }
    }
    return total;
  };

  const oppSide: CheckersSide = playerSide === 'white' ? 'black' : 'white';
  const playerScore = round1(scoreSide(playerSide));
  const opponentScore = round1(scoreSide(oppSide));
  const advantage = round1(playerScore - opponentScore);

  const breakdown: PieceValueBreakdownItem[] = [
    {
      key: 'king',
      label: '王棋 (King)',
      unitValue: kingVal,
      playerCount: counts[playerSide].kings,
      opponentCount: counts[oppSide].kings,
      note: totalPieces <= 8 ? '殘局雙向機動升至 3.6' : '雙向斜跳主力',
    },
    {
      key: 'man',
      label: '普通棋子',
      unitValue: 1.0,
      playerCount: counts[playerSide].men,
      opponentCount: counts[oppSide].men,
      note: '逼近升王底線最高 1.5',
    },
  ];

  return {
    playerScore,
    opponentScore,
    advantage,
    unit: '分',
    winPct: computeWinPct(advantage, 3.0),
    verdictLabel: resolveVerdict(advantage, 0.6, 2.2, 4.8),
    phaseLabel,
    breakdown,
    dynamicHighlight: `王棋目前值 ${kingVal.toFixed(1)} 分；普通棋子逼近底線加冕前最高升至 1.5 分`,
  };
}

/* ============================================================================
 * 6. OTHELLO (黑白棋) — Corner / Edge / X-Square Dynamic Positional Value
 * ============================================================================ */
export function evaluateOthelloLive(
  board: OthelloBoard,
  playerSide: OthelloSide
): LiveEvaluationResult {
  let totalDiscs = 0;
  const counts: Record<OthelloSide, { corners: number; edges: number; danger: number; inner: number }> = {
    black: { corners: 0, edges: 0, danger: 0, inner: 0 },
    white: { corners: 0, edges: 0, danger: 0, inner: 0 },
  };

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]) totalDiscs++;
    }
  }

  const remaining = 64 - totalDiscs;
  const phaseLabel = totalDiscs <= 20 ? '開局' : remaining > 12 ? '中局' : '收官';
  // Smoothly blend positional value -> pure 1.0 disc count during the final 10 moves
  const posWeight = remaining <= 10 ? remaining / 10 : 1;
  const cornerVal = round1(1.0 + 5.0 * posWeight);
  const edgeVal = round1(1.0 + 1.0 * posWeight);
  const dangerVal = round1(1.0 - 0.7 * posWeight);

  const isCorner = (r: number, c: number) => (r === 0 || r === 7) && (c === 0 || c === 7);
  const adjacentEmptyCorner = (r: number, c: number): 'x' | 'c' | null => {
    const corners: [number, number][] = [
      [0, 0],
      [0, 7],
      [7, 0],
      [7, 7],
    ];
    for (const [cr, cc] of corners) {
      if (board[cr][cc] !== null) continue;
      const dr = Math.abs(r - cr);
      const dc = Math.abs(c - cc);
      if (dr === 1 && dc === 1) return 'x';
      if ((dr === 1 && dc === 0) || (dr === 0 && dc === 1)) return 'c';
    }
    return null;
  };

  const scoreSide = (side: OthelloSide): number => {
    let total = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] !== side) continue;
        if (isCorner(r, c)) {
          counts[side].corners++;
          total += cornerVal;
        } else {
          const near = adjacentEmptyCorner(r, c);
          if (near === 'x') {
            counts[side].danger++;
            total += dangerVal;
          } else if (near === 'c') {
            counts[side].danger++;
            total += round1(1.0 - 0.4 * posWeight);
          } else if (r === 0 || r === 7 || c === 0 || c === 7) {
            counts[side].edges++;
            total += edgeVal;
          } else {
            counts[side].inner++;
            total += 1.0;
          }
        }
      }
    }
    return total;
  };

  const oppSide: OthelloSide = playerSide === 'black' ? 'white' : 'black';
  const playerScore = round1(scoreSide(playerSide));
  const opponentScore = round1(scoreSide(oppSide));
  const advantage = round1(playerScore - opponentScore);

  const breakdown: PieceValueBreakdownItem[] = [
    {
      key: 'corner',
      label: '金角（不可翻轉）',
      unitValue: cornerVal,
      playerCount: counts[playerSide].corners,
      opponentCount: counts[oppSide].corners,
      note: remaining <= 10 ? '收官期漸歸實子數' : '穩固陣地高權重',
    },
    {
      key: 'edge',
      label: '穩固邊格',
      unitValue: edgeVal,
      playerCount: counts[playerSide].edges,
      opponentCount: counts[oppSide].edges,
      note: '支撐外勢',
    },
    {
      key: 'inner',
      label: '中腹棋子',
      unitValue: 1.0,
      playerCount: counts[playerSide].inner,
      opponentCount: counts[oppSide].inner,
      note: '基礎子力',
    },
    {
      key: 'danger',
      label: '角旁星位（空角）',
      unitValue: dangerVal,
      playerCount: counts[playerSide].danger,
      opponentCount: counts[oppSide].danger,
      note: '易送角扣權重 · 佔角後恢復',
    },
  ];

  return {
    playerScore,
    opponentScore,
    advantage,
    unit: '分',
    winPct: computeWinPct(advantage, 6.0),
    verdictLabel: resolveVerdict(advantage, 1.5, 5.0, 10.0),
    phaseLabel: `${phaseLabel} · 餘 ${remaining} 格`,
    breakdown,
    dynamicHighlight:
      remaining > 10
        ? `中局金角高達 ${cornerVal.toFixed(1)} 分；空角旁的星位僅 ${dangerVal.toFixed(1)} 分（易讓對手搶角）`
        : '尾盤收官階段，權重已收斂至最終實子勝負',
  };
}

/* ============================================================================
 * 7. GO (圍棋 13×13) — Real Territory + Stones + Komi (6.5目) Live Score
 * ============================================================================ */
export function evaluateGoLive(board: GoBoard, playerSide: GoSide): LiveEvaluationResult {
  const score = computeGoScore(board);
  const komi = round1(score.whiteTotal - score.whiteStones - score.whiteTerritory);
  const totalStones = score.blackStones + score.whiteStones;
  const phaseLabel = totalStones < 24 ? '布局' : totalStones < 85 ? '中盤' : '官子';

  const playerScore = round1(playerSide === 'black' ? score.blackTotal : score.whiteTotal);
  const opponentScore = round1(playerSide === 'black' ? score.whiteTotal : score.blackTotal);
  const advantage = round1(playerScore - opponentScore);

  // Dampen early opening bar swing so initial komi (6.5) doesn't over-skew the bar on move 1-6
  const earlyDamp = totalStones < 10 ? 0.35 + (totalStones / 10) * 0.65 : 1;

  const breakdown: PieceValueBreakdownItem[] = [
    {
      key: 'stones',
      label: '盤面活子',
      unitValue: 1.0,
      playerCount: playerSide === 'black' ? score.blackStones : score.whiteStones,
      opponentCount: playerSide === 'black' ? score.whiteStones : score.blackStones,
      note: '每子計 1 目',
    },
    {
      key: 'territory',
      label: '實地目數',
      unitValue: 1.0,
      playerCount: playerSide === 'black' ? score.blackTerritory : score.whiteTerritory,
      opponentCount: playerSide === 'black' ? score.whiteTerritory : score.blackTerritory,
      note: '圍空實地估值',
    },
    {
      key: 'komi',
      label: '白棋貼目',
      unitValue: komi,
      playerCount: playerSide === 'white' ? 1 : 0,
      opponentCount: playerSide === 'black' ? 1 : 0,
      note: `標準貼 ${komi.toFixed(1)} 目`,
    },
  ];

  return {
    playerScore,
    opponentScore,
    advantage,
    unit: '目',
    winPct: computeWinPct(advantage * earlyDamp, 10.0),
    verdictLabel: totalStones < 4 ? '布局伊始' : resolveVerdict(advantage, 2.5, 8.0, 16.0),
    phaseLabel,
    breakdown,
    dynamicHighlight: `即時按盤面棋子、圍空實地與白棋 ${komi.toFixed(1)} 貼目估算領先目數`,
  };
}

/* ============================================================================
 * 8. GOMOKU (五子棋) — Tactical Pattern Initiative Score
 * ============================================================================ */
export function evaluateGomokuLive(
  board: GomokuBoard,
  playerSide: GomokuSide
): LiveEvaluationResult {
  const N = board.length;
  let totalStones = 0;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (board[r][c]) totalStones++;
    }
  }
  const phaseLabel = totalStones < 10 ? '開局' : totalStones < 36 ? '中局攻防' : '決勝局';

  const stats: Record<
    GomokuSide,
    { five: number; open4: number; rush4: number; open3: number; sleep3: number; open2: number; posScore: number }
  > = {
    black: { five: 0, open4: 0, rush4: 0, open3: 0, sleep3: 0, open2: 0, posScore: 0 },
    white: { five: 0, open4: 0, rush4: 0, open3: 0, sleep3: 0, open2: 0, posScore: 0 },
  };

  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  const center = (N - 1) / 2;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const s = board[r][c];
      if (!s) continue;
      const distCenter = Math.hypot(r - center, c - center);
      stats[s].posScore += Math.max(0.2, 0.6 - distCenter * 0.05);

      for (const [dr, dc] of dirs) {
        const pr = r - dr;
        const pc = c - dc;
        if (pr >= 0 && pr < N && pc >= 0 && pc < N && board[pr][pc] === s) {
          continue; // Only count each maximal contiguous run once
        }
        let len = 0;
        let nr = r;
        let nc = c;
        while (nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr][nc] === s) {
          len++;
          nr += dr;
          nc += dc;
        }
        const beforeOpen = pr >= 0 && pr < N && pc >= 0 && pc < N && board[pr][pc] === null;
        const afterOpen = nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr][nc] === null;
        const openEnds = (beforeOpen ? 1 : 0) + (afterOpen ? 1 : 0);

        if (len >= 5) stats[s].five++;
        else if (len === 4) {
          if (openEnds === 2) stats[s].open4++;
          else if (openEnds === 1) stats[s].rush4++;
        } else if (len === 3) {
          if (openEnds === 2) stats[s].open3++;
          else if (openEnds === 1) stats[s].sleep3++;
        } else if (len === 2 && openEnds === 2) {
          stats[s].open2++;
        }
      }
    }
  }

  const totalFor = (s: GomokuSide) => {
    const st = stats[s];
    return (
      st.five * 50 +
      st.open4 * 12 +
      st.rush4 * 5 +
      st.open3 * 4 +
      st.sleep3 * 1.4 +
      st.open2 * 0.8 +
      st.posScore
    );
  };

  const oppSide: GomokuSide = playerSide === 'black' ? 'white' : 'black';
  const playerScore = round1(totalFor(playerSide));
  const opponentScore = round1(totalFor(oppSide));
  const advantage = round1(playerScore - opponentScore);

  const breakdown: PieceValueBreakdownItem[] = [
    {
      key: 'four',
      label: '活四／沖四',
      unitValue: 8.5,
      playerCount: stats[playerSide].open4 + stats[playerSide].rush4,
      opponentCount: stats[oppSide].open4 + stats[oppSide].rush4,
      note: '活四 12.0 · 沖四 5.0',
    },
    {
      key: 'open3',
      label: '活三',
      unitValue: 4.0,
      playerCount: stats[playerSide].open3,
      opponentCount: stats[oppSide].open3,
      note: '雙活三即可成殺',
    },
    {
      key: 'sleep3',
      label: '眠三',
      unitValue: 1.4,
      playerCount: stats[playerSide].sleep3,
      opponentCount: stats[oppSide].sleep3,
      note: '單邊受阻',
    },
    {
      key: 'open2',
      label: '活二',
      unitValue: 0.8,
      playerCount: stats[playerSide].open2,
      opponentCount: stats[oppSide].open2,
      note: '延伸進攻潛力',
    },
  ];

  return {
    playerScore,
    opponentScore,
    advantage,
    unit: '分',
    winPct: computeWinPct(advantage, 5.0),
    verdictLabel: resolveVerdict(advantage, 1.0, 3.8, 8.5),
    phaseLabel,
    breakdown,
    dynamicHighlight: '即時評估活四(12)、沖四(5)、活三(4)、眠三(1.4)與天元中心勢力',
  };
}
