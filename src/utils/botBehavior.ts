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

export type BotArchetype =
  | 'cat_and_mouse'
  | 'gambler_hustler'
  | 'sore_loser_stall'
  | 'pragmatic_draw'
  | 'tilted_fighter'
  | 'stoic_master';

export interface BotSkillProfile {
  tier: 'beginner' | 'intermediate' | 'advanced' | 'master';
  /** Search depth adjustment relative to each engine's default depth */
  depthOffset: number;
  /** Probability of choosing a realistic suboptimal move instead of the absolute best move */
  blunderRate: number;
  /** Whether the bot strictly consults opening book lines */
  useOpeningBook: boolean;
  /** Minimum plies before the bot considers resigning in a lost position */
  resignMinPly: number;
  /** When true (cat-and-mouse winning big), deliberately toys with a non-lethal suboptimal move */
  toyingMode?: boolean;
}

/**
 * Computes competitive, human-realistic skill tier & suboptimal-move rate from Elo.
 * Bots play genuinely to win at their rank rather than artificially folding.
 */
export function resolveBotSkillProfile(botElo?: number): BotSkillProfile {
  const elo = botElo ?? 1650;
  if (elo < 1200) {
    const normalized = Math.max(0, Math.min(1, (1200 - elo) / 600));
    const blunderRate = 0.13 + normalized * 0.08; // 0.13 .. 0.21
    return {
      tier: 'beginner',
      depthOffset: -1,
      blunderRate,
      useOpeningBook: false,
      resignMinPly: 26,
    };
  }
  if (elo < 1700) {
    const normalized = Math.max(0, Math.min(1, (1700 - elo) / 500));
    return {
      tier: 'intermediate',
      depthOffset: 0,
      blunderRate: 0.05 + normalized * 0.06, // 0.05 .. 0.11
      useOpeningBook: Math.random() < 0.72,
      resignMinPly: 28,
    };
  }
  if (elo < 2200) {
    const normalized = Math.max(0, Math.min(1, (2200 - elo) / 500));
    return {
      tier: 'advanced',
      depthOffset: 0,
      blunderRate: 0.015 + normalized * 0.03, // 0.015 .. 0.045
      useOpeningBook: true,
      resignMinPly: 30,
    };
  }
  return {
    tier: 'master',
    depthOffset: 1,
    blunderRate: 0.005,
    useOpeningBook: true,
    resignMinPly: 32,
  };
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

const ARCHETYPE_POOL: BotArchetype[] = [
  'cat_and_mouse',
  'gambler_hustler',
  'sore_loser_stall',
  'pragmatic_draw',
  'tilted_fighter',
  'stoic_master',
];

/**
 * Assigns a hidden human psychological archetype for this match (seeded with randomness
 * so even rematches or different opponents exhibit rich, unpredictable human behavior).
 */
export function createBotPsychRuntime(botId?: string, salt?: number): BotPsychRuntime {
  let h = (salt ?? Math.floor(Math.random() * 999999)) >>> 0;
  const key = botId || 'opp';
  for (let i = 0; i < key.length; i++) {
    h = (Math.imul(h, 31) + key.charCodeAt(i)) >>> 0;
  }
  const archetype = ARCHETYPE_POOL[h % ARCHETYPE_POOL.length];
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

  // Detect emotional tilt on sudden evaluation collapse (calibrated by learned human composure)
  if (evalDrop >= 0.75 && plyCount >= 10) {
    const composureDampener = 1.25 - learned.humanPressureComposure * 0.5;
    if (
      arch === 'tilted_fighter' ||
      (arch === 'gambler_hustler' && Math.random() < 0.35 * composureDampener)
    ) {
      runtime.tiltTurnsLeft = Math.max(runtime.tiltTurnsLeft, 2 + Math.floor(Math.random() * 3));
    }
  }

  // Apply self-learned focus multiplier (tighter focus against win streaks, sharp players, & rivalry rematches)
  const adaptedBlunderRate = Math.max(
    0.004,
    Math.min(0.32, baseSkill.blunderRate * learned.focusMultiplier)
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
    if (arch === 'gambler_hustler' || arch === 'tilted_fighter') {
      // Competitive blitz mirroring: match a fast human's tempo
      delayMs = Math.max(920, Math.round(delayMs * 0.72));
    } else if (arch === 'stoic_master' && Math.random() < 0.4) {
      // Deliberate rhythm-break pause to cool down a rushing opponent
      delayMs = Math.min(13000, Math.round(delayMs * 1.24));
    }
  } else if (learned.playerIsDeliberate && plyCount >= 8 && Math.random() < 0.35) {
    // Against a slow methodical player, bots occasionally reply crisply on obvious moves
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

  // 1. WINNING PSYCHOLOGY: Killer instinct vs Cat-and-Mouse toying (刻意放水戲耍)
  // If the human fights back sharply (evalDrop >= 0.45), even cat-and-mouse sobers up and gets serious!
  if (botAdvantage >= 1.25 && plyCount >= 14) {
    if (
      arch === 'cat_and_mouse' &&
      evalDrop < 0.45 &&
      runtime.toyTurnsUsed < 3 &&
      Math.random() < 0.58
    ) {
      // Deliberately toys with the opponent for 1-3 turns instead of immediate clinical finish
      runtime.toyTurnsUsed += 1;
      effectiveSkill = {
        ...baseSkill,
        blunderRate: Math.max(baseSkill.blunderRate, 0.72),
        toyingMode: true,
      };
      // Leisurely pause while enjoying the lead (no fake chat bubbles)
      delayMs = 4200 + Math.floor(Math.random() * 4800);
    } else {
      // Competitive killer instinct: lock in and convert the win cleanly!
      effectiveSkill = {
        ...baseSkill,
        blunderRate: Math.min(baseSkill.blunderRate, 0.01),
        toyingMode: false,
      };
    }
  } else if (botAdvantage >= 0.55) {
    // Pressing a clear edge: focus up so bots actually win games
    effectiveSkill = {
      ...baseSkill,
      blunderRate: baseSkill.blunderRate * 0.45,
      toyingMode: false,
    };
  }

  // 2. EMOTIONAL TILT (好勝上頭): impulsive fast snap moves & emotional mistakes (silent, like real humans)
  if (runtime.tiltTurnsLeft > 0) {
    runtime.tiltTurnsLeft -= 1;
    delayMs = 720 + Math.floor(Math.random() * 1150); // 0.72s – 1.87s impulsive snap!
    effectiveSkill = {
      ...effectiveSkill,
      blunderRate: Math.min(0.38, effectiveSkill.blunderRate + 0.16),
      toyingMode: false,
    };
  }

  // 3. LOSING PSYCHOLOGY: Gambler time-scramble, cheeky draw offers, sore-loser stall/rage-quit
  const isLosingBadly = severelyLost || botAdvantage <= -1.45;
  const isBehind = botAdvantage <= -0.75;

  if (arch === 'gambler_hustler' && isBehind) {
    // Suddenly blitzes moves ultra-fast to pressure the human's clock (超時戰術)!
    const playerLowTime = (opts.playerClockSec ?? 600) <= 120;
    delayMs = playerLowTime
      ? 480 + Math.floor(Math.random() * 720) // 0.48s – 1.2s relentless flagging!
      : 620 + Math.floor(Math.random() * 920); // 0.62s – 1.54s sudden speed-up
    // Plays sharply to complicate & flag rather than resigning
    effectiveSkill = {
      ...baseSkill,
      blunderRate: Math.min(baseSkill.blunderRate, 0.04),
    };
    if (
      canOfferDrawInState('losing') &&
      isLosingBadly &&
      Math.random() < 0.45 * drawOfferDampener
    ) {
      recordDrawOfferSent('losing');
    }
    // Gambler NEVER resigns easily — fights to the bitter end!
    return {
      action: 'move',
      delayMs,
      effectiveSkill,
      proposeDraw,
      spontaneousBubble: null,
    };
  }

  // Pragmatic Elo-protector & dead-even endgame draw offers:
  // - Even position ('even'): allowed multiple times per match with natural tapering
  // - Losing deficit ('losing'): strictly at most once per match
  if (drawPositionState === 'even' && canOfferDrawInState('even')) {
    const evenTaper = Math.max(0.45, 1 - runtime.evenDrawOffersSent * 0.15);
    const wantsEvenDraw =
      (arch === 'pragmatic_draw' &&
        plyCount >= 26 &&
        botAdvantage >= -0.35 &&
        botAdvantage <= 0.35 &&
        Math.random() < 0.34 * drawOfferDampener * evenTaper) ||
      (arch === 'stoic_master' &&
        plyCount >= 42 &&
        Math.abs(botAdvantage) <= 0.22 &&
        Math.random() < 0.24 * drawOfferDampener * evenTaper);
    if (wantsEvenDraw) {
      recordDrawOfferSent('even');
    }
  } else if (
    arch === 'pragmatic_draw' &&
    drawPositionState === 'losing' &&
    canOfferDrawInState('losing') &&
    botAdvantage <= -0.55 &&
    botAdvantage >= -1.35 &&
    Math.random() < 0.48 * drawOfferDampener
  ) {
    recordDrawOfferSent('losing');
  }

  // 4. SEVERELY LOST END-OF-GAME BEHAVIOR (No longer always politely resigning!)
  if (isLosingBadly && plyCount >= Math.max(18, baseSkill.resignMinPly - 4)) {
    // Sore Loser: refuses to admit defeat -> stalls bitterly or closes the app (rage-quit disconnect timeout!)
    if (arch === 'sore_loser_stall') {
      const oppClock = opts.opponentClockSec ?? 120;
      // 45% chance to rage-quit & disconnect immediately when dead lost
      if (Math.random() < 0.48) {
        const disconnectWait = oppClock <= 28 ? Math.max(8, oppClock) : 18 + Math.floor(Math.random() * 9);
        return {
          action: 'rage_quit_disconnect',
          delayMs: 2600 + Math.floor(Math.random() * 2200),
          effectiveSkill,
          proposeDraw: false,
          spontaneousBubble: null,
          rageQuitCountdownSec: disconnectWait,
        };
      }
      // Otherwise, spite-stall for 12s–22s before reluctantly moving (max 2 stalls so it never drags forever)
      if (runtime.stallsUsed < 2) {
        runtime.stallsUsed += 1;
        delayMs = 12000 + Math.floor(Math.random() * 10000);
      }
      return {
        action: 'move',
        delayMs,
        effectiveSkill,
        proposeDraw: false,
        spontaneousBubble: null,
      };
    }

    // Tilted fighter: either rage-quits (22%), abruptly resigns (35%), or keeps snapping furiously
    if (arch === 'tilted_fighter') {
      const roll = Math.random();
      if (roll < 0.22) {
        const oppClock = opts.opponentClockSec ?? 120;
        return {
          action: 'rage_quit_disconnect',
          delayMs: 1800 + Math.floor(Math.random() * 1600),
          effectiveSkill,
          proposeDraw: false,
          spontaneousBubble: null,
          rageQuitCountdownSec: oppClock <= 26 ? Math.max(8, oppClock) : 16 + Math.floor(Math.random() * 8),
        };
      }
      if (roll < 0.56) {
        return {
          action: 'resign',
          delayMs: 1200 + Math.floor(Math.random() * 1400),
          effectiveSkill,
          proposeDraw: false,
          spontaneousBubble: null,
        };
      }
    }

    // Stoic / Pragmatic / Cat-and-Mouse caught in reversal:
    // Only resign ~28%–38% of lost turns (otherwise fight on or play out checkmate cleanly!)
    const resignChance =
      arch === 'pragmatic_draw' ? 0.36 : arch === 'stoic_master' ? 0.34 : 0.24;
    if (severelyLost && plyCount >= baseSkill.resignMinPly && Math.random() < resignChance) {
      return {
        action: 'resign',
        delayMs: 2800 + Math.floor(Math.random() * 3200),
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
 * Helper used by all 8 AI engines to pick either the best move, a toying move (when
 * cat-and-mouse dominates and toys with the player), or a realistic suboptimal move
 * according to `skill.blunderRate` — augmented by self-learned TD experience bonuses
 * so bots learn from winning lines and avoid repeating past mistakes.
 */
export function pickMoveWithSkill<T>(
  rankedMoves: { move: T; score: number }[],
  skill?: BotSkillProfile
): T | null {
  if (rankedMoves.length === 0) return null;

  // Apply persistent self-learned experience bonus to top candidate moves
  const adjusted = rankedMoves
    .map((entry, idx) => ({
      move: entry.move,
      score: idx < 10 ? entry.score + getLearnedMoveBonus(entry.move) : entry.score,
    }))
    .sort((a, b) => b.score - a.score);

  let chosen: T;
  if (adjusted.length === 1 || !skill) {
    const topScore = adjusted[0].score;
    const tied = adjusted.filter((m) => m.score >= topScore - 2);
    chosen = tied[Math.floor(Math.random() * tied.length)].move;
    recordBotSelectedMove(chosen);
    return chosen;
  }

  // Cat-and-Mouse toying mode (刻意放水): intentionally skip the cleanest lethal finish
  // and pick a flashy / lingering rank 1..3 move that still avoids throwing away the lead outright
  if (skill.toyingMode && adjusted.length >= 2) {
    const topScore = adjusted[0].score;
    const playful = adjusted
      .slice(1, Math.min(5, adjusted.length))
      .filter((m) => m.score > 0 || topScore - m.score <= 350);
    if (playful.length > 0) {
      chosen = playful[Math.floor(Math.random() * playful.length)].move;
      recordBotSelectedMove(chosen, { wasToyingPick: true });
      return chosen;
    }
  }

  if (skill.blunderRate > 0 && Math.random() < skill.blunderRate) {
    const maxSubIdx = Math.min(
      adjusted.length - 1,
      skill.tier === 'beginner' ? 5 : skill.tier === 'intermediate' ? 3 : 2
    );
    const subCandidates = adjusted.slice(1, maxSubIdx + 1);
    if (subCandidates.length > 0) {
      chosen = subCandidates[Math.floor(Math.random() * subCandidates.length)].move;
      recordBotSelectedMove(chosen, { wasBlunderPick: true });
      return chosen;
    }
  }

  const topScore = adjusted[0].score;
  const tied = adjusted.filter((m) => m.score >= topScore - 4);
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
