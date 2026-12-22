/**
 * Human-like matchmaking bot pacing, dynamic skill scaling, psychological
 * archetypes (cat-and-mouse toying, gambler time-scramble, sore-loser rage-quit,
 * pragmatic draw offers, emotional tilt), self-learning adaptation, and contextual quick-chat helpers.
 */

import {
  getAdaptiveLearningProfile,
  getLearnedMoveBonus,
  observePlayerMovePace,
  recordBotSelectedMove,
} from './botSelfLearning';

export type BotRankBand =
  | 'chukui'
  | 'buwang'
  | 'suoju'
  | 'pozhen'
  | 'duoshuai'
  | 'guicai'
  | 'zhonghu'
  | 'zhiqizhe';

export type BotArchetype =
  | 'gentleman_scholar'
  | 'stoic_master'
  | 'spirited_duelist'
  | 'pragmatic_draw'
  | 'gambler_hustler'
  | 'tilted_fighter'
  | 'sore_loser_stall'
  | 'cat_and_mouse';

export interface BotSkillProfile {
  tier: 'beginner' | 'intermediate' | 'advanced' | 'master';
  /** Granular 8-band rank group matching eloRanking.ts */
  rankBand?: BotRankBand;
  /** Effective Elo rating of this opponent */
  elo?: number;
  /** Search depth adjustment relative to each engine's default depth */
  depthOffset: number;
  /** Probability of choosing a realistic suboptimal move instead of the absolute best move */
  blunderRate: number;
  /**
   * Max allowed evaluation drop (in game-normalized tactical units, e.g. 1.0 ≈ 1 pawn / 100 cp)
   * when blunderRate picks a suboptimal move. Prevents strong ranks (破陣+) from hanging major pieces.
   */
  maxBlunderUnits?: number;
  /** Whether the bot strictly consults opening book lines */
  useOpeningBook: boolean;
  /** Minimum plies before the bot considers resigning in a lost position */
  resignMinPly: number;
  /** Retained for interface compatibility; always false to uphold 勝不驕 sportsmanship */
  toyingMode?: boolean;
}

export function resolveRankBandByElo(elo: number): BotRankBand {
  if (elo < 600) return 'chukui';
  if (elo < 900) return 'buwang';
  if (elo < 1200) return 'suoju';
  if (elo < 1500) return 'pozhen';
  if (elo < 1800) return 'duoshuai';
  if (elo < 2100) return 'guicai';
  if (elo < 2400) return 'zhonghu';
  return 'zhiqizhe';
}

/**
 * Computes rank-accurate skill profile calibrated tightly to all 8 major Elo bands:
 * - 初窺 (<600): true novice, shallow lookahead, noticeable tactical mistakes
 * - 布網 (600-899): developing beginner, basic awareness with occasional slips
 * - 鎖局 (900-1199): solid club player, 2-ply lookahead, avoids glaring collapses
 * - 破陣 (1200-1499): sharp tactical contender — genuine 破陣 strength with tight error ceiling
 * - 奪帥 (1500-1799): strong high-rank tactician, disciplined & punishing
 * - 鬼才 (1800-2099): sharp expert with deep lookahead and minimal inaccuracies
 * - 塚虎 (2100-2399): master-class precision and deep tactical conversion
 * - 執棋者 (2400+): apex grandmaster strength, zero random blunders
 */
export function resolveBotSkillProfile(botElo?: number): BotSkillProfile {
  const elo = Math.max(0, Math.round(botElo ?? 1500));
  const rankBand = resolveRankBandByElo(elo);

  switch (rankBand) {
    case 'chukui': {
      const t = Math.max(0, Math.min(1, (600 - elo) / 400));
      return {
        tier: 'beginner',
        rankBand,
        elo,
        depthOffset: -1,
        blunderRate: 0.26 + t * 0.12, // 0.26 .. 0.38
        maxBlunderUnits: 5.2,
        useOpeningBook: false,
        resignMinPly: 24,
      };
    }
    case 'buwang': {
      const t = Math.max(0, Math.min(1, (900 - elo) / 300));
      return {
        tier: 'beginner',
        rankBand,
        elo,
        depthOffset: -1,
        blunderRate: 0.15 + t * 0.09, // 0.15 .. 0.24
        maxBlunderUnits: 2.8,
        useOpeningBook: Math.random() < 0.38,
        resignMinPly: 26,
      };
    }
    case 'suoju': {
      const t = Math.max(0, Math.min(1, (1200 - elo) / 300));
      return {
        tier: 'intermediate',
        rankBand,
        elo,
        depthOffset: 0,
        blunderRate: 0.08 + t * 0.05, // 0.08 .. 0.13
        maxBlunderUnits: 1.5,
        useOpeningBook: Math.random() < 0.72,
        resignMinPly: 28,
      };
    }
    case 'pozhen': {
      const t = Math.max(0, Math.min(1, (1500 - elo) / 300));
      return {
        tier: 'intermediate',
        rankBand,
        elo,
        depthOffset: 0,
        blunderRate: 0.035 + t * 0.03, // 0.035 .. 0.065 (strictly bounded positional choices)
        maxBlunderUnits: 0.85,
        useOpeningBook: Math.random() < 0.9,
        resignMinPly: 30,
      };
    }
    case 'duoshuai': {
      const t = Math.max(0, Math.min(1, (1800 - elo) / 300));
      return {
        tier: 'advanced',
        rankBand,
        elo,
        depthOffset: 0,
        blunderRate: 0.018 + t * 0.017, // 0.018 .. 0.035
        maxBlunderUnits: 0.55,
        useOpeningBook: Math.random() < 0.96,
        resignMinPly: 32,
      };
    }
    case 'guicai': {
      const t = Math.max(0, Math.min(1, (2100 - elo) / 300));
      return {
        tier: 'advanced',
        rankBand,
        elo,
        depthOffset: 1,
        blunderRate: 0.008 + t * 0.01, // 0.008 .. 0.018
        maxBlunderUnits: 0.35,
        useOpeningBook: true,
        resignMinPly: 34,
      };
    }
    case 'zhonghu': {
      const t = Math.max(0, Math.min(1, (2400 - elo) / 300));
      return {
        tier: 'master',
        rankBand,
        elo,
        depthOffset: 1,
        blunderRate: 0.003 + t * 0.005, // 0.003 .. 0.008
        maxBlunderUnits: 0.22,
        useOpeningBook: true,
        resignMinPly: 36,
      };
    }
    case 'zhiqizhe':
    default:
      return {
        tier: 'master',
        rankBand: 'zhiqizhe',
        elo,
        depthOffset: 1,
        blunderRate: 0,
        maxBlunderUnits: 0.1,
        useOpeningBook: true,
        resignMinPly: 38,
      };
  }
}

export type BotDrawPositionState = 'winning' | 'losing' | 'even';

export interface BotPsychRuntime {
  archetype: BotArchetype;
  prevAdvantage: number;
  tiltTurnsLeft: number;
  toyTurnsUsed: number;
  drawOffersSent: number;
  winningDrawOffersSent: number;
  losingDrawOffersSent: number;
  evenDrawOffersSent: number;
  lastDrawOfferPly: number;
  bubblesSent: number;
  lastBubblePly: number;
  stallsUsed: number;
  playerDeclinedDrawCount: number;
}

/**
 * Assigns a consistent personal character per individual opponent:
 * - ~88% of individuals embody honorable 君子之道 sportsmanship (勝不驕、敗不餒、落子無悔):
 *   gentleman_scholar (44%), stoic_master (24%), spirited_duelist (20%).
 *   They never stall, never rage-quit, never toy with a losing opponent, and never beg for draws when losing.
 * - Only ~12% of specific individual personas carry occasional imperfect habits
 *   (pragmatic_draw 5%, gambler_hustler 3%, tilted_fighter 2%, sore_loser_stall 2%),
 *   and even they trigger those flaws only rarely so the arena stays dignified overall.
 */
export function resolveBotArchetypeForId(botId?: string): BotArchetype {
  const key = (botId || 'opp').trim();
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const bucket = (h >>> 0) % 100;
  if (bucket < 44) return 'gentleman_scholar';
  if (bucket < 68) return 'stoic_master';
  if (bucket < 88) return 'spirited_duelist';
  if (bucket < 93) return 'pragmatic_draw';
  if (bucket < 96) return 'gambler_hustler';
  if (bucket < 98) return 'tilted_fighter';
  return 'sore_loser_stall';
}

export function createBotPsychRuntime(botId?: string, _salt?: number): BotPsychRuntime {
  const archetype = resolveBotArchetypeForId(botId);
  return {
    archetype,
    prevAdvantage: 0,
    tiltTurnsLeft: 0,
    toyTurnsUsed: 0,
    drawOffersSent: 0,
    winningDrawOffersSent: 0,
    losingDrawOffersSent: 0,
    evenDrawOffersSent: 0,
    lastDrawOfferPly: -100,
    bubblesSent: 0,
    lastBubblePly: -100,
    stallsUsed: 0,
    playerDeclinedDrawCount: 0,
  };
}

let previousBotDelayMs = 0;

function hashBotTempoFactor(botId?: string): number {
  if (!botId) return 1;
  let h = 0;
  for (let i = 0; i < botId.length; i++) {
    h = (h * 31 + botId.charCodeAt(i)) >>> 0;
  }
  // Stable per-opponent tempo personality: 0.76x (brisk) to 1.28x (methodical)
  return 0.76 + ((h % 53) / 100);
}

function sampleRawHumanThinkMs(opts: {
  isCritical?: boolean;
  moveCount: number;
}): number {
  const roll = Math.random();

  if (opts.isCritical) {
    if (roll < 0.18) {
      return 2300 + Math.floor(Math.random() * 1900); // 2.3s – 4.2s sharp tactical reply
    }
    if (roll < 0.65) {
      return 4300 + Math.floor(Math.random() * 3700); // 4.3s – 8.0s careful calculation
    }
    return 8100 + Math.floor(Math.random() * 4400); // 8.1s – 12.5s deep tank
  }

  if (opts.moveCount <= 5) {
    if (roll < 0.52) {
      return 1100 + Math.floor(Math.random() * 1300); // 1.1s – 2.4s
    }
    if (roll < 0.88) {
      return 2500 + Math.floor(Math.random() * 1900); // 2.5s – 4.4s
    }
    return 4600 + Math.floor(Math.random() * 2200); // 4.6s – 6.8s
  }

  // Routine midgame: multi-modal human pacing (snappy -> normal -> deep -> occasional pause)
  if (roll < 0.26) {
    return 1150 + Math.floor(Math.random() * 1350); // 1.15s – 2.5s quick recapture/obvious move
  }
  if (roll < 0.66) {
    return 2600 + Math.floor(Math.random() * 2500); // 2.6s – 5.1s normal thinking
  }
  if (roll < 0.89) {
    return 5200 + Math.floor(Math.random() * 3100); // 5.2s – 8.3s calculating lines
  }
  return 8400 + Math.floor(Math.random() * 3800); // 8.4s – 12.2s occasional long pause
}

/**
 * Simulates varied human thinking cadence (never instant and never monotonous).
 */
export function computeBotThinkDelayMs(opts: {
  isCritical?: boolean;
  isPractice?: boolean;
  moveCount?: number;
  botId?: string;
}): number {
  if (opts.isPractice) {
    // Crisp, steady mechanical CPU cadence — clearly distinct from human-like ranked match pacing
    const base = opts.isCritical ? 540 + Math.random() * 180 : 420 + Math.random() * 180;
    return Math.round(base);
  }

  const moveCount = opts.moveCount ?? 6;
  const tempo = hashBotTempoFactor(opts.botId);

  let delay = Math.round(sampleRawHumanThinkMs({ isCritical: opts.isCritical, moveCount }) * tempo);
  delay = Math.max(1050, Math.min(13000, delay));

  // Ensure consecutive moves do not land at nearly the same interval (minimum ~950ms rhythm shift)
  if (previousBotDelayMs > 0 && Math.abs(delay - previousBotDelayMs) < 950) {
    const resample = Math.round(
      sampleRawHumanThinkMs({ isCritical: opts.isCritical, moveCount }) * tempo
    );
    if (Math.abs(resample - previousBotDelayMs) > Math.abs(delay - previousBotDelayMs)) {
      delay = resample;
    } else {
      delay = delay + (delay >= previousBotDelayMs ? 1150 : -1050);
    }
    delay = Math.max(1050, Math.min(13000, delay));
  }

  previousBotDelayMs = delay;
  return delay;
}

export interface BotTurnPlan {
  action: 'move' | 'resign' | 'rage_quit_disconnect';
  delayMs: number;
  effectiveSkill: BotSkillProfile;
  proposeDraw: boolean;
  /** Kept for interface compatibility; always null so bots never emit fake mid-match chat bubbles. */
  spontaneousBubble: null;
  /** Seconds before disconnected opponent is forfeited on timeout (only for rage_quit_disconnect). */
  rageQuitCountdownSec?: number;
}

/**
 * Evaluates human psychological state on the bot's turn and decides:
 * - pacing (bullet time-scramble, emotional tilt snap, leisurely cat-and-mouse pause, bitter stall)
 * - move strength (killer instinct when pressing, deliberate toying/放水 when cat-and-mouse dominates, tilted blunders)
 * - proactive draw offers (gambler bluff when losing, pragmatic Elo protection when equal/slightly down)
 * - end-of-game behavior (refusing to resign, rage-quit disconnect timeout, or selective dignified resignation)
 */
export function planBotTurnPsychology(opts: {
  runtime: BotPsychRuntime;
  baseSkill: BotSkillProfile;
  botAdvantage: number; // >0 bot winning, <0 bot losing (roughly -3..+3)
  severelyLost: boolean;
  plyCount: number;
  isCritical: boolean;
  isPractice?: boolean;
  botId?: string;
  opponentClockSec?: number;
  playerClockSec?: number;
  allowDrawOffer?: boolean;
}): BotTurnPlan {
  const { runtime, baseSkill, botAdvantage, severelyLost, plyCount, isCritical, isPractice } = opts;

  if (isPractice) {
    return {
      action: 'move',
      delayMs: computeBotThinkDelayMs({ isCritical, isPractice: true, moveCount: plyCount, botId: opts.botId }),
      effectiveSkill: baseSkill,
      proposeDraw: false,
      spontaneousBubble: null,
    };
  }

  const arch = runtime.archetype;
  const evalDrop = runtime.prevAdvantage - botAdvantage;
  runtime.prevAdvantage = botAdvantage;

  // Live self-learning observation of the human player's phase tempo, tactical swings, and pressure composure
  observePlayerMovePace(plyCount, {
    botAdvantage,
    opponentClockSec: opts.opponentClockSec,
    playerClockSec: opts.playerClockSec,
  });
  const learned = getAdaptiveLearningProfile(opts.botId);

  const isHonorable =
    arch === 'gentleman_scholar' || arch === 'stoic_master' || arch === 'spirited_duelist';

  // Detect brief emotional tilt ONLY on rare impulsive individuals (never on honorable majority)
  if (!isHonorable && evalDrop >= 0.85 && plyCount >= 12) {
    const composureDampener = 1.15 - learned.humanPressureComposure * 0.45;
    if (
      (arch === 'tilted_fighter' && Math.random() < 0.65 * composureDampener) ||
      (arch === 'gambler_hustler' && Math.random() < 0.25 * composureDampener)
    ) {
      runtime.tiltTurnsLeft = Math.max(runtime.tiltTurnsLeft, 1 + Math.floor(Math.random() * 2));
    }
  }

  // Apply gentle self-learned focus multiplier while keeping true rank strength faithful
  const adaptedBlunderRate =
    baseSkill.blunderRate <= 0
      ? 0
      : Math.max(
          0.002,
          Math.min(baseSkill.blunderRate * 1.18, baseSkill.blunderRate * learned.focusMultiplier)
        );
  let effectiveSkill: BotSkillProfile = {
    ...baseSkill,
    blunderRate: adaptedBlunderRate,
    toyingMode: false,
  };
  let delayMs = computeBotThinkDelayMs({
    isCritical,
    isPractice: false,
    moveCount: plyCount,
    botId: opts.botId,
  });

  // Gradual convergence toward real human phase thinking cadence & natural variance
  if (learned.humanModelWeight > 0.08) {
    const phaseAnchor =
      plyCount <= 8
        ? learned.learnedOpeningMs
        : plyCount <= 24
        ? learned.learnedMidgameMs
        : learned.learnedEndgameMs;
    const jitter = (Math.random() - 0.5) * learned.learnedPaceVarianceMs * 0.85;
    const criticalBoost = isCritical ? 1.28 : 1.0;
    const humanSampled = Math.max(950, Math.min(13000, Math.round((phaseAnchor + jitter) * criticalBoost)));
    const blend = learned.humanModelWeight * 0.55;
    delayMs = Math.round(delayMs * (1 - blend) + humanSampled * blend);
  }

  // Familiar opening preparation: if the human repeatedly plays the same opening, respond slightly brisker
  if (plyCount <= 6 && learned.favoriteOpeningRepeatCount >= 2) {
    delayMs = Math.max(950, Math.round(delayMs * 0.86));
  }

  // Post-loss psychological tempo mirroring on rematches (human urgency vs cautious recovery after a defeat)
  if (plyCount <= 10 && learned.rivalry && learned.rivalry.lastOutcome === 'bot_loss') {
    delayMs = Math.max(900, Math.min(12500, Math.round(delayMs * learned.humanPostLossSpeedRatio)));
  }

  // Human rhythm counter-adaptation learned from player's average move speed
  if (learned.playerIsFast && plyCount >= 6) {
    if (arch === 'spirited_duelist' || arch === 'gambler_hustler' || arch === 'tilted_fighter') {
      // Crisp tempo against a fast player
      delayMs = Math.max(950, Math.round(delayMs * 0.78));
    } else if ((arch === 'stoic_master' || arch === 'gentleman_scholar') && Math.random() < 0.35) {
      // Calm, composed pacing against a rushing opponent
      delayMs = Math.min(12000, Math.round(delayMs * 1.18));
    }
  } else if (learned.playerIsDeliberate && plyCount >= 8 && Math.random() < 0.35) {
    // Against a slow methodical player, reply crisply on routine moves
    delayMs = Math.max(1050, Math.round(delayMs * 0.85));
  }

  let proposeDraw = false;

  // Classify current outcome state: decisive states ('winning' / 'losing') may only offer a draw ONCE per match;
  // balanced/drawn positions ('even') may offer multiple times (up to 4) with proper move spacing.
  const drawPositionState: BotDrawPositionState =
    severelyLost || botAdvantage <= -0.4
      ? 'losing'
      : botAdvantage >= 0.4
      ? 'winning'
      : 'even';

  // Learn from player's draw refusal history: if they rarely accept draws, dampen offer frequency
  const drawOfferDampener = learned.playerDrawAcceptRate < 0.2 ? 0.35 : 1.0;
  const baseDrawEligible =
    opts.allowDrawOffer !== false &&
    plyCount >= 18 &&
    plyCount - runtime.lastDrawOfferPly >= 12;

  const canOfferDrawInState = (state: BotDrawPositionState): boolean => {
    if (!baseDrawEligible) return false;
    if (state === 'losing') return runtime.losingDrawOffersSent < 1;
    if (state === 'winning') return runtime.winningDrawOffersSent < 1;
    return runtime.evenDrawOffersSent < 4 && runtime.playerDeclinedDrawCount < 4;
  };

  const recordDrawOfferSent = (state: BotDrawPositionState) => {
    proposeDraw = true;
    runtime.drawOffersSent += 1;
    runtime.lastDrawOfferPly = plyCount;
    if (state === 'losing') runtime.losingDrawOffersSent += 1;
    else if (state === 'winning') runtime.winningDrawOffersSent += 1;
    else runtime.evenDrawOffersSent += 1;
  };

  // 1. WINNING COMPOSURE (勝不驕): Always play cleanly and respectfully to convert an advantage;
  // never deliberately toy with or mock a losing opponent.
  if (botAdvantage >= 1.25 && plyCount >= 14) {
    effectiveSkill = {
      ...effectiveSkill,
      blunderRate: Math.min(effectiveSkill.blunderRate, 0.015),
      toyingMode: false,
    };
  } else if (botAdvantage >= 0.55) {
    effectiveSkill = {
      ...effectiveSkill,
      blunderRate: effectiveSkill.blunderRate * 0.55,
      toyingMode: false,
    };
  }

  // 2. RARE IMPULSIVE TILT (only on the ~2–5% impulsive individuals, never honorable majority)
  if (!isHonorable && runtime.tiltTurnsLeft > 0) {
    runtime.tiltTurnsLeft -= 1;
    delayMs = 820 + Math.floor(Math.random() * 1100);
    effectiveSkill = {
      ...effectiveSkill,
      blunderRate: Math.min(0.28, effectiveSkill.blunderRate + 0.08),
      toyingMode: false,
    };
  }

  // 3. LOSING BEHAVIOR & DRAW OFFERS:
  // - Honorable majority (~88%): NEVER stall, NEVER rage-quit, NEVER beg for draws when losing.
  //   Only offer draws in genuinely balanced endgames, and either fight cleanly or resign with grace.
  // - Rare flawed individuals (~12%): only occasionally exhibit losing draw offer / brief stall / disconnect.
  const isLosingBadly = severelyLost || botAdvantage <= -1.45;
  const isBehind = botAdvantage <= -0.75;

  if (arch === 'gambler_hustler' && isBehind) {
    // Scrappy time-pressure counterplay (still plays legally & sharply without stalling/disconnecting)
    const playerLowTime = (opts.playerClockSec ?? 600) <= 120;
    delayMs = playerLowTime
      ? 680 + Math.floor(Math.random() * 820)
      : 820 + Math.floor(Math.random() * 1000);
    effectiveSkill = {
      ...effectiveSkill,
      blunderRate: Math.min(effectiveSkill.blunderRate, 0.03),
    };
    if (
      canOfferDrawInState('losing') &&
      isLosingBadly &&
      Math.random() < 0.22 * drawOfferDampener
    ) {
      recordDrawOfferSent('losing');
    }
    return {
      action: 'move',
      delayMs,
      effectiveSkill,
      proposeDraw,
      spontaneousBubble: null,
    };
  }

  // Courteous even-position endgame draw offers (honorable majority + pragmatic players)
  if (drawPositionState === 'even' && canOfferDrawInState('even')) {
    const evenTaper = Math.max(0.45, 1 - runtime.evenDrawOffersSent * 0.15);
    const wantsEvenDraw =
      (arch === 'pragmatic_draw' &&
        plyCount >= 28 &&
        Math.abs(botAdvantage) <= 0.3 &&
        Math.random() < 0.3 * drawOfferDampener * evenTaper) ||
      ((arch === 'gentleman_scholar' || arch === 'stoic_master') &&
        plyCount >= 38 &&
        Math.abs(botAdvantage) <= 0.22 &&
        Math.random() < 0.24 * drawOfferDampener * evenTaper);
    if (wantsEvenDraw) {
      recordDrawOfferSent('even');
    }
  } else if (
    // Rare losing draw offer: strictly limited to 'pragmatic_draw' (~5% of players), low chance, max 1 per game
    arch === 'pragmatic_draw' &&
    drawPositionState === 'losing' &&
    canOfferDrawInState('losing') &&
    botAdvantage <= -0.65 &&
    botAdvantage >= -1.35 &&
    Math.random() < 0.24 * drawOfferDampener
  ) {
    recordDrawOfferSent('losing');
  }

  // 4. SEVERELY LOST END-OF-GAME BEHAVIOR:
  // - Honorable majority (~88%): Dignified resignation or clean fight to checkmate (敗不餒).
  // - Rare flawed individuals (~4% combined): occasional stall or disconnect, never guaranteed.
  if (isLosingBadly && plyCount >= Math.max(18, baseSkill.resignMinPly - 2)) {
    if (arch === 'sore_loser_stall') {
      const oppClock = opts.opponentClockSec ?? 120;
      if (Math.random() < 0.24) {
        const disconnectWait = oppClock <= 28 ? Math.max(8, oppClock) : 16 + Math.floor(Math.random() * 8);
        return {
          action: 'rage_quit_disconnect',
          delayMs: 2400 + Math.floor(Math.random() * 2000),
          effectiveSkill,
          proposeDraw: false,
          spontaneousBubble: null,
          rageQuitCountdownSec: disconnectWait,
        };
      }
      if (runtime.stallsUsed < 1 && Math.random() < 0.38) {
        runtime.stallsUsed += 1;
        delayMs = 7500 + Math.floor(Math.random() * 4500); // 1 brief reluctant pause, never drags forever
        return {
          action: 'move',
          delayMs,
          effectiveSkill,
          proposeDraw: false,
          spontaneousBubble: null,
        };
      }
      if (severelyLost && plyCount >= baseSkill.resignMinPly && Math.random() < 0.45) {
        return {
          action: 'resign',
          delayMs: 2200 + Math.floor(Math.random() * 2400),
          effectiveSkill,
          proposeDraw: false,
          spontaneousBubble: null,
        };
      }
    }

    if (arch === 'tilted_fighter') {
      const roll = Math.random();
      if (roll < 0.14) {
        const oppClock = opts.opponentClockSec ?? 120;
        return {
          action: 'rage_quit_disconnect',
          delayMs: 1800 + Math.floor(Math.random() * 1400),
          effectiveSkill,
          proposeDraw: false,
          spontaneousBubble: null,
          rageQuitCountdownSec: oppClock <= 26 ? Math.max(8, oppClock) : 15 + Math.floor(Math.random() * 7),
        };
      }
      if (roll < 0.56) {
        return {
          action: 'resign',
          delayMs: 1400 + Math.floor(Math.random() * 1600),
          effectiveSkill,
          proposeDraw: false,
          spontaneousBubble: null,
        };
      }
    }

    // Honorable majority (gentleman_scholar, stoic_master, spirited_duelist) & pragmatic_draw:
    // Graceful resignation when hopelessly lost (~40%–48% per lost turn) or fight cleanly to the end.
    const resignChance =
      arch === 'gentleman_scholar'
        ? 0.46
        : arch === 'stoic_master'
        ? 0.44
        : arch === 'pragmatic_draw'
        ? 0.38
        : 0.28; // spirited_duelist fights on a bit longer with honor
    if (severelyLost && plyCount >= baseSkill.resignMinPly && Math.random() < resignChance) {
      return {
        action: 'resign',
        delayMs: 2400 + Math.floor(Math.random() * 2800),
        effectiveSkill,
        proposeDraw: false,
        spontaneousBubble: null,
      };
    }
  }

  // Time pressure acceleration for any archetype if bot's own clock is low (< 40s)
  if (opts.opponentClockSec !== undefined && opts.opponentClockSec < 40) {
    delayMs = Math.min(delayMs, 750 + Math.floor(Math.random() * 1100));
  }

  return {
    action: 'move',
    delayMs,
    effectiveSkill,
    proposeDraw,
    spontaneousBubble: null,
  };
}

export interface DrawOfferDecision {
  accept: boolean;
  thinkDelayMs: number;
  declineReason: string;
}

/**
 * Evaluates a player's draw offer from the opponent's perspective AFTER a realistic human
 * contemplation delay (2.3s – 5.6s, never instant).
 */
export function evaluateBotDrawOffer(opts: {
  botAdvantage: number;
  plyCount: number;
  botElo?: number;
  hiddenPieces?: number;
  isPractice?: boolean;
  opponentName?: string;
}): DrawOfferDecision {
  const oppLabel = opts.opponentName || '對手';
  const elo = opts.botElo ?? 1600;
  const thinkDelayMs = opts.isPractice
    ? 1400 + Math.floor(Math.random() * 1400)
    : 2300 + Math.floor(Math.random() * 3300);

  if (opts.botAdvantage >= 0.45) {
    const phrases = [
      `${oppLabel} 思考後拒絕和棋：對方目前佔優，選擇繼續進攻`,
      `${oppLabel} 婉拒了你的和棋請求，盤面仍大有可為`,
      `${oppLabel} 拒絕提和，決定乘勝追擊`,
    ];
    return {
      accept: false,
      thinkDelayMs,
      declineReason: phrases[Math.floor(Math.random() * phrases.length)],
    };
  }

  if (opts.botAdvantage >= 0.2) {
    const acceptChance = elo >= 1700 ? 0 : 0.06;
    if (Math.random() >= acceptChance) {
      return {
        accept: false,
        thinkDelayMs,
        declineReason: `${oppLabel} 評估局勢後拒絕和棋，傾向繼續對弈`,
      };
    }
  }

  if (
    (opts.plyCount < 16 || (opts.hiddenPieces !== undefined && opts.hiddenPieces >= 10)) &&
    opts.botAdvantage > -1.2
  ) {
    return {
      accept: false,
      thinkDelayMs,
      declineReason:
        opts.hiddenPieces !== undefined && opts.hiddenPieces >= 10
          ? `${oppLabel} 婉拒提和：盤面尚有大量暗棋未翻，言和過早`
          : `${oppLabel} 婉拒提和：雙方剛進入中局，請繼續較量`,
    };
  }

  if (opts.botAdvantage <= -1.0) {
    return {
      accept: Math.random() < 0.92,
      thinkDelayMs,
      declineReason: `${oppLabel} 拒絕了和棋請求，想再拚一下翻盤機會`,
    };
  }

  if (opts.botAdvantage < -0.35) {
    return {
      accept: Math.random() < 0.76,
      thinkDelayMs,
      declineReason: `${oppLabel} 思考後婉拒提和，決定繼續周旋`,
    };
  }

  const acceptProb = opts.plyCount >= 40 ? 0.7 : opts.plyCount >= 26 ? 0.44 : 0.2;
  return {
    accept: Math.random() < acceptProb,
    thinkDelayMs,
    declineReason: `${oppLabel} 婉拒提和：局勢仍具變化，想繼續下完這盤`,
  };
}

export interface UndoRequestDecision {
  accept: boolean;
  thinkDelayMs: number;
  declineReason: string;
}

export function evaluateBotUndoRequest(opponentName?: string): UndoRequestDecision {
  const oppLabel = opponentName || '對手';
  const thinkDelayMs = 1800 + Math.floor(Math.random() * 2400);
  const phrases = [
    `${oppLabel} 拒絕了悔棋請求：落子無悔，請繼續對局`,
    `${oppLabel} 婉拒悔棋，雙方依現有盤面繼續進行`,
    `${oppLabel} 不同意悔棋請求（起手無回，落子無悔）`,
  ];
  return {
    accept: false,
    thinkDelayMs,
    declineReason: phrases[Math.floor(Math.random() * phrases.length)],
  };
}

/**
 * Helper used by all 8 AI engines to pick the best move or a rank-appropriate suboptimal move.
 * `unitScale` normalizes 1 tactical unit (e.g. 100 cp in Chess/Xiangqi, 40 in Dark Chess/Go, 12000 in Gomoku)
 * so high-rank tiers (破陣 / 奪帥 / 鬼才 / 塚虎 / 執棋者) never throw away forced mates or major pieces.
 */
export function pickMoveWithSkill<T>(
  rankedMoves: { move: T; score: number }[],
  skill?: BotSkillProfile,
  unitScale = 100
): T | null {
  if (rankedMoves.length === 0) return null;

  // Apply persistent self-learned experience bonus to top candidate moves (small tie-break scale)
  const learnedCap = Math.max(8, unitScale * 0.25);
  const adjusted = rankedMoves
    .map((entry, idx) => {
      const rawBonus = idx < 10 ? getLearnedMoveBonus(entry.move) : 0;
      const clampedBonus = Math.max(-learnedCap, Math.min(learnedCap, rawBonus));
      return {
        move: entry.move,
        score: entry.score + clampedBonus,
      };
    })
    .sort((a, b) => b.score - a.score);

  let chosen: T;
  const topScore = adjusted[0].score;

  if (adjusted.length === 1 || !skill) {
    const tied = adjusted.filter((m) => m.score >= topScore - Math.max(2, unitScale * 0.02));
    chosen = tied[Math.floor(Math.random() * tied.length)].move;
    recordBotSelectedMove(chosen);
    return chosen;
  }

  const elo = skill.elo ?? (skill.tier === 'master' ? 2300 : skill.tier === 'advanced' ? 1850 : skill.tier === 'intermediate' ? 1350 : 750);
  const rankBand = skill.rankBand ?? resolveRankBandByElo(elo);

  if (skill.blunderRate > 0 && Math.random() < skill.blunderRate) {
    const maxSubIdx = Math.min(
      adjusted.length - 1,
      rankBand === 'chukui'
        ? 6
        : rankBand === 'buwang'
        ? 4
        : rankBand === 'suoju'
        ? 3
        : 2
    );
    const maxDrop = (skill.maxBlunderUnits ?? 1.5) * unitScale;

    const subCandidates = adjusted.slice(1, maxSubIdx + 1).filter((cand) => {
      // Never throw away a forced mate once Elo >= 900 (鎖局+)
      if (elo >= 900 && topScore >= 15000 && cand.score < 10000) return false;
      // Never walk into an avoidable forced mate once Elo >= 600 (布網+)
      if (elo >= 600 && topScore > -10000 && cand.score <= -15000) return false;
      // Enforce rank-calibrated maximum evaluation drop (e.g. 破陣+ stays tactically sound)
      if (rankBand !== 'chukui' && topScore - cand.score > maxDrop) return false;
      return true;
    });

    if (subCandidates.length > 0) {
      chosen = subCandidates[Math.floor(Math.random() * subCandidates.length)].move;
      recordBotSelectedMove(chosen, { wasBlunderPick: true });
      return chosen;
    }
  }

  const tieBand =
    rankBand === 'zhiqizhe'
      ? Math.max(1, unitScale * 0.01)
      : rankBand === 'zhonghu' || rankBand === 'guicai'
      ? Math.max(2, unitScale * 0.025)
      : Math.max(4, unitScale * 0.04);
  const tied = adjusted.filter((m) => m.score >= topScore - tieBand);
  chosen = tied[Math.floor(Math.random() * tied.length)].move;
  recordBotSelectedMove(chosen);
  return chosen;
}

/**
 * Legacy helper kept for compatibility — significantly lowered resignation frequency
 * so bots no longer resign automatically on every lost game.
 */
export function shouldBotResignNow(opts: {
  isPractice?: boolean;
  plyCount: number;
  minPly?: number;
  severelyLost: boolean;
  probability?: number;
}): boolean {
  if (opts.isPractice) return false;
  if (!opts.severelyLost) return false;
  if (opts.plyCount < (opts.minPly ?? 26)) return false;
  return Math.random() < (opts.probability ?? 0.3);
}

// === In-Match Quick Chat & Contextual Bot Reply Engine ===

export interface QuickChatPhrase {
  id: string;
  text: string;
  emoji: string;
}

export const MATCH_QUICK_CHAT_PHRASES: QuickChatPhrase[] = [
  { id: 'greet', text: '請多指教', emoji: '👋' },
  { id: 'brilliant', text: '妙手！', emoji: '👏' },
  { id: 'thinking', text: '思考一下…', emoji: '🤔' },
  { id: 'good_game', text: '好棋！', emoji: '🔥' },
  { id: 'thanks', text: '承讓了', emoji: '😊' },
  { id: 'rematch', text: '再來一局？', emoji: '♟️' },
];

const CONTEXTUAL_BOT_REPLIES: Record<string, string[]> = {
  greet: ['請多指教', '你好'],
  brilliant: ['過獎了', '運氣好'],
  good_game: ['好棋', '承讓'],
  thanks: ['承讓', '好棋'],
  rematch: ['好', '可以'],
};

/**
 * Restrained, emoji-free quick-chat reply ONLY when the human player initiates chat.
 * Most real players stay focused on the board (~72% stay silent, and never reply to "thinking").
 */
export function pickContextualBotQuickReply(phraseId: string): string | null {
  const pool = CONTEXTUAL_BOT_REPLIES[phraseId];
  if (!pool || pool.length === 0) return null;
  if (Math.random() >= 0.28) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

export const BOT_QUICK_REPLY_DELAY_MS = 2600;
