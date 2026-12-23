import type { GameType } from '../types';

/**
 * Persistent Client-Side & Cloud-Synced Self-Learning & Human-Psychology Adaptation Engine for 《弈境》 Bots.
 *
 * Continuously observes real human players across all 8 games so bots gradually converge toward authentic
 * human pacing, opening preparation, tactical tendencies, emotional composure, and post-match psychology:
 * 1. Temporal-Difference Move & Counter-Line Experience (learns winning replies, avoids repeated traps/blunders)
 * 2. Multi-Phase Human Cadence & Playstyle Profiling (opening/midgame/endgame tempo, variance, sharpness, composure)
 * 3. Post-Win / Post-Loss Psychological Reaction Model (revenge rematch impulse, post-win departure, review habits,
 *    next-match post-loss speed shift / tilt vs caution)
 * 4. Careless-Loss ("大意失荊州") Telemetry (tracks advantage trajectory, toying backfires, late blunders, and clock slips)
 * 5. Per-Opponent Rivalry Memory (remembers prior head-to-head encounters and adapts concentration)
 */

const STORAGE_KEY = 'yijing_bot_self_learning_v1';
const MAX_EXPERIENCE_ENTRIES = 1800;
const MAX_RIVALRY_ENTRIES = 120;

export interface MoveExperienceEntry {
  visits: number;
  wins: number;
  draws: number;
  losses: number;
  /** Discounted empirical value in [-1, +1] from the bot's perspective */
  tdValue: number;
  updatedAt: number;
}

export interface BotRivalryRecord {
  encounters: number;
  botWins: number;
  botLosses: number;
  botDraws: number;
  lastOutcome: 'bot_win' | 'bot_loss' | 'draw';
  lastMetAt: number;
}

export interface HumanPostMatchPsychology {
  winsObserved: number;
  lossesObserved: number;
  drawsObserved: number;
  winRematchRequests: number;
  lossRematchRequests: number;
  drawRematchRequests: number;
  /** Average decision latency (ms) when human clicks rematch after winning */
  avgPostWinRequestMs: number;
  /** Average decision latency (ms) when human clicks rematch after losing */
  avgPostLossRequestMs: number;
  postWinInviteAccepted: number;
  postWinInviteDeclined: number;
  postWinInviteIgnored: number;
  postLossInviteAccepted: number;
  postLossInviteDeclined: number;
  postLossInviteIgnored: number;
  reviewAfterWinCount: number;
  reviewAfterLossCount: number;
  /** Ratio (<1 = human plays faster/impulsively right after a loss; >1 = more cautious) */
  postLossNextMatchSpeedRatio: number;
  postLossSpeedSamples: number;
}

export interface LearnedPlayerProfile {
  totalMatches: number;
  /** Rolling last 16 outcomes from the human player's perspective */
  recentResults: ('win' | 'loss' | 'draw')[];
  /** Exponential moving average of overall human move think duration (ms) */
  avgPlayerMoveMs: number;
  /** Phase-specific human think time EMAs (ms) */
  openingAvgMs: number;
  midgameAvgMs: number;
  endgameAvgMs: number;
  /** Mean absolute deviation of human think duration (ms) — captures realistic rhythm burstiness */
  movePaceVarianceMs: number;
  moveSamples: number;
  drawOffersSeen: number;
  drawOffersAccepted: number;
  /** Tracks repeated early opening habits per gameType */
  openingHabits: Record<string, number>;
  /** Empirical human aggression / game-sharpness score in [0, 1] */
  humanAggression: number;
  /** Empirical human tactical sharpness (capitalizing on swings) in [0, 1] */
  humanTacticalSharpness: number;
  /** Empirical human composure under pressure/deficit in [0, 1] */
  humanPressureComposure: number;
  /** Learned human post-win and post-loss reactions & rematch psychology */
  postMatchPsychology: HumanPostMatchPsychology;
}

export interface BotLearningState {
  version: 1;
  playerProfile: LearnedPlayerProfile;
  moveExperience: Record<string, MoveExperienceEntry>;
  rivalryMemory: Record<string, BotRivalryRecord>;
}

export interface BotLossCarelessnessAnalysis {
  /** True when the bot lost a game it had clear winning/even chances in due to a careless slip ("大意失荊州") */
  isCarelessLoss: boolean;
  /** 'major' = blew a winning lead, toying backfired, flagged while ahead, or late blunder collapse */
  severity: 'none' | 'mild' | 'major';
  reason:
    | 'none'
    | 'threw_winning_lead'
    | 'toying_backfired'
    | 'late_blunder_collapse'
    | 'timeout_while_ahead'
    | 'narrow_endgame_slip';
  peakBotAdvantage: number;
  maxAdvantageDrop: number;
  totalPlies: number;
}

interface BotMoveTraceStep {
  key: string;
  ply: number;
  wasBlunderPick?: boolean;
  wasToyingPick?: boolean;
  advantageAtTurn: number;
}

interface ActiveMatchTrace {
  gameType: GameType;
  botId?: string;
  botMoveKeys: BotMoveTraceStep[];
  lastPlayerMoveTs: number;
  peakBotAdvantage: number;
  minBotAdvantage: number;
  lastBotAdvantage: number;
  maxSingleDrop: number;
  hadToyingTurn: boolean;
  hadLateBlunderPick: boolean;
  lastBotClockSec?: number;
  lastPlayerClockSec?: number;
  lastPlyCount: number;
  openingMoveDurations: number[];
  sharpSwingCount: number;
  humanErrorUnderPressureSamples: number;
  humanCalmUnderPressureSamples: number;
  previousMatchWasHumanLoss: boolean;
}

const DEFAULT_POST_MATCH_PSYCHOLOGY: HumanPostMatchPsychology = {
  winsObserved: 0,
  lossesObserved: 0,
  drawsObserved: 0,
  winRematchRequests: 0,
  lossRematchRequests: 0,
  drawRematchRequests: 0,
  avgPostWinRequestMs: 4200,
  avgPostLossRequestMs: 2900,
  postWinInviteAccepted: 0,
  postWinInviteDeclined: 0,
  postWinInviteIgnored: 0,
  postLossInviteAccepted: 0,
  postLossInviteDeclined: 0,
  postLossInviteIgnored: 0,
  reviewAfterWinCount: 0,
  reviewAfterLossCount: 0,
  postLossNextMatchSpeedRatio: 0.94,
  postLossSpeedSamples: 0,
};

const DEFAULT_STATE: BotLearningState = {
  version: 1,
  playerProfile: {
    totalMatches: 0,
    recentResults: [],
    avgPlayerMoveMs: 6500,
    openingAvgMs: 3600,
    midgameAvgMs: 6800,
    endgameAvgMs: 5600,
    movePaceVarianceMs: 2600,
    moveSamples: 0,
    drawOffersSeen: 0,
    drawOffersAccepted: 0,
    openingHabits: {},
    humanAggression: 0.5,
    humanTacticalSharpness: 0.5,
    humanPressureComposure: 0.55,
    postMatchPsychology: { ...DEFAULT_POST_MATCH_PSYCHOLOGY },
  },
  moveExperience: {},
  rivalryMemory: {},
};

let cachedState: BotLearningState | null = null;
let activeTrace: ActiveMatchTrace | null = null;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hydratePostMatchPsychology(
  raw?: Partial<HumanPostMatchPsychology>
): HumanPostMatchPsychology {
  return {
    ...DEFAULT_POST_MATCH_PSYCHOLOGY,
    ...(raw ?? {}),
  };
}

function loadState(): BotLearningState {
  if (cachedState) return cachedState;
  if (typeof window === 'undefined') {
    cachedState = structuredClone(DEFAULT_STATE);
    return cachedState;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedState = structuredClone(DEFAULT_STATE);
      return cachedState;
    }
    const parsed = JSON.parse(raw) as Partial<BotLearningState>;
    const pp = parsed.playerProfile;
    cachedState = {
      version: 1,
      playerProfile: {
        ...DEFAULT_STATE.playerProfile,
        ...(pp ?? {}),
        recentResults: Array.isArray(pp?.recentResults) ? pp.recentResults.slice(-16) : [],
        openingHabits:
          pp?.openingHabits && typeof pp.openingHabits === 'object' ? pp.openingHabits : {},
        postMatchPsychology: hydratePostMatchPsychology(pp?.postMatchPsychology),
      },
      moveExperience:
        parsed.moveExperience && typeof parsed.moveExperience === 'object'
          ? parsed.moveExperience
          : {},
      rivalryMemory:
        parsed.rivalryMemory && typeof parsed.rivalryMemory === 'object'
          ? parsed.rivalryMemory
          : {},
    };
    return cachedState;
  } catch {
    cachedState = structuredClone(DEFAULT_STATE);
    return cachedState;
  }
}

function saveState(state: BotLearningState): void {
  cachedState = state;
  if (typeof window === 'undefined') return;
  try {
    const expKeys = Object.keys(state.moveExperience);
    if (expKeys.length > MAX_EXPERIENCE_ENTRIES) {
      expKeys
        .sort((a, b) => {
          const ea = state.moveExperience[a];
          const eb = state.moveExperience[b];
          const scoreA = ea.visits * 1000000000 + ea.updatedAt;
          const scoreB = eb.visits * 1000000000 + eb.updatedAt;
          return scoreA - scoreB;
        })
        .slice(0, expKeys.length - MAX_EXPERIENCE_ENTRIES)
        .forEach((k) => {
          delete state.moveExperience[k];
        });
    }

    const rivKeys = Object.keys(state.rivalryMemory);
    if (rivKeys.length > MAX_RIVALRY_ENTRIES) {
      rivKeys
        .sort((a, b) => state.rivalryMemory[a].lastMetAt - state.rivalryMemory[b].lastMetAt)
        .slice(0, rivKeys.length - MAX_RIVALRY_ENTRIES)
        .forEach((k) => {
          delete state.rivalryMemory[k];
        });
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues safely
  }
}

/**
 * Starts a fresh reinforcement-learning & behavioral telemetry trace when a match begins.
 */
export function beginBotLearningMatch(gameType: GameType, botId?: string): void {
  const state = loadState();
  const recent = state.playerProfile.recentResults;
  const previousMatchWasHumanLoss = recent.length > 0 && recent[recent.length - 1] === 'loss';

  activeTrace = {
    gameType,
    botId,
    botMoveKeys: [],
    lastPlayerMoveTs: Date.now(),
    peakBotAdvantage: 0,
    minBotAdvantage: 0,
    lastBotAdvantage: 0,
    maxSingleDrop: 0,
    hadToyingTurn: false,
    hadLateBlunderPick: false,
    lastPlyCount: 0,
    openingMoveDurations: [],
    sharpSwingCount: 0,
    humanErrorUnderPressureSamples: 0,
    humanCalmUnderPressureSamples: 0,
    previousMatchWasHumanLoss,
  };
}

/**
 * Produces a compact, deterministic fingerprint for any game engine's move object
 * across all 8 games (Xiangqi, Chess, Go, Gomoku, Othello, Shogi, Checkers, Dark Chess).
 */
export function serializeMoveFingerprint(move: unknown): string {
  if (move === null || move === undefined) return 'none';
  if (typeof move === 'string' || typeof move === 'number') return String(move);
  if (typeof move !== 'object') return 'unk';

  const m = move as Record<string, unknown>;
  if (typeof m.from === 'object' && m.from && typeof m.to === 'object' && m.to) {
    const f = m.from as Record<string, unknown>;
    const t = m.to as Record<string, unknown>;
    const promo = m.promote || m.promotion ? '+p' : '';
    return `${f.r ?? f.row ?? f.y},${f.c ?? f.col ?? f.x}->${t.r ?? t.row ?? t.y},${t.c ?? t.col ?? t.x}${promo}`;
  }
  if (
    typeof m.fromR === 'number' &&
    typeof m.fromC === 'number' &&
    typeof m.toR === 'number' &&
    typeof m.toC === 'number'
  ) {
    return `${m.fromR},${m.fromC}->${m.toR},${m.toC}`;
  }
  if (typeof m.type === 'string' && typeof m.r === 'number' && typeof m.c === 'number') {
    return `${m.type}:${m.r},${m.c}`;
  }
  if (typeof m.r === 'number' && typeof m.c === 'number') {
    return `${m.r},${m.c}`;
  }
  if (typeof m.row === 'number' && typeof m.col === 'number') {
    return `${m.row},${m.col}`;
  }
  if (typeof m.dropPiece === 'string' && typeof m.to === 'object' && m.to) {
    const t = m.to as Record<string, unknown>;
    return `drop:${m.dropPiece}->${t.r ?? ''},${t.c ?? ''}`;
  }
  try {
    return JSON.stringify(move).slice(0, 48);
  } catch {
    return 'obj';
  }
}

function getPlyBucket(ply: number): string {
  if (ply <= 4) return 'open1';
  if (ply <= 10) return 'open2';
  if (ply <= 24) return 'mid';
  return 'end';
}

function buildExperienceKey(gameType: GameType, ply: number, moveSig: string): string {
  return `${gameType}:${getPlyBucket(ply)}:${moveSig}`;
}

/**
 * Observes the human player's thinking pace across game phases (opening/midgame/endgame)
 * and tracks live board-evaluation swings to model tactical sharpness, composure under pressure,
 * and careless-loss ("大意失荊州") trajectories.
 */
export function observePlayerMovePace(
  plyCount: number,
  telemetry?: {
    botAdvantage?: number;
    opponentClockSec?: number;
    playerClockSec?: number;
  }
): void {
  if (!activeTrace) return;
  const now = Date.now();
  const elapsed = now - activeTrace.lastPlayerMoveTs;
  activeTrace.lastPlayerMoveTs = now;
  activeTrace.lastPlyCount = plyCount;

  const state = loadState();
  const p = state.playerProfile;
  let dirty = false;

  // 1. Live board evaluation trajectory & human tactical/pressure observation
  if (telemetry && typeof telemetry.botAdvantage === 'number' && Number.isFinite(telemetry.botAdvantage)) {
    const adv = telemetry.botAdvantage;
    const drop = activeTrace.lastBotAdvantage - adv; // >0 means human gained ground / bot lost ground
    const humanSlip = adv - activeTrace.lastBotAdvantage; // >0 means human blundered / bot gained ground

    if (plyCount >= 4) {
      if (adv > activeTrace.peakBotAdvantage) activeTrace.peakBotAdvantage = adv;
      if (adv < activeTrace.minBotAdvantage) activeTrace.minBotAdvantage = adv;
      if (drop > activeTrace.maxSingleDrop) activeTrace.maxSingleDrop = drop;
    }

    if (Math.abs(drop) >= 0.55) {
      activeTrace.sharpSwingCount += 1;
    }

    // Track whether human finds sharp blows or cracks under pressure (low time or behind on board)
    const humanUnderPressure =
      (telemetry.playerClockSec !== undefined && telemetry.playerClockSec <= 90) ||
      activeTrace.lastBotAdvantage >= 0.7;
    if (humanUnderPressure && plyCount >= 8) {
      if (humanSlip >= 0.55) {
        activeTrace.humanErrorUnderPressureSamples += 1;
      } else if (drop >= 0.25 || Math.abs(drop) <= 0.15) {
        activeTrace.humanCalmUnderPressureSamples += 1;
      }
    }

    // Online EMA update of human tactical sharpness when human creates a meaningful swing
    if (plyCount >= 6) {
      const sharpSignal = drop >= 0.55 ? 0.92 : drop >= 0.25 ? 0.72 : humanSlip >= 0.65 ? 0.18 : 0.5;
      p.humanTacticalSharpness = Number(
        clamp(p.humanTacticalSharpness * 0.94 + sharpSignal * 0.06, 0.15, 0.95).toFixed(4)
      );
      dirty = true;
    }

    activeTrace.lastBotAdvantage = adv;
  }

  if (telemetry?.opponentClockSec !== undefined) {
    activeTrace.lastBotClockSec = telemetry.opponentClockSec;
  }
  if (telemetry?.playerClockSec !== undefined) {
    activeTrace.lastPlayerClockSec = telemetry.playerClockSec;
  }

  // 2. Multi-phase human thinking cadence observation (0.4s .. 90s plausible human think window)
  if (plyCount >= 2 && elapsed >= 400 && elapsed <= 90000) {
    const alpha = p.moveSamples < 10 ? 0.26 : 0.11;
    const deviation = Math.abs(elapsed - p.avgPlayerMoveMs);
    p.avgPlayerMoveMs = Math.round(p.avgPlayerMoveMs * (1 - alpha) + elapsed * alpha);
    p.movePaceVarianceMs = Math.round(
      clamp(p.movePaceVarianceMs * (1 - alpha) + deviation * alpha, 900, 9500)
    );

    if (plyCount <= 8) {
      p.openingAvgMs = Math.round(p.openingAvgMs * (1 - alpha) + elapsed * alpha);
      activeTrace.openingMoveDurations.push(elapsed);
    } else if (plyCount <= 24) {
      p.midgameAvgMs = Math.round(p.midgameAvgMs * (1 - alpha) + elapsed * alpha);
    } else {
      p.endgameAvgMs = Math.round(p.endgameAvgMs * (1 - alpha) + elapsed * alpha);
    }

    p.moveSamples += 1;
    dirty = true;
  }

  if (dirty) {
    saveState(state);
  }
}

/**
 * Records whether the human accepted or declined a bot draw offer so bots learn
 * your negotiating habits and avoid repeating ineffective draw offers.
 */
export function recordPlayerDrawResponse(accepted: boolean): void {
  const state = loadState();
  state.playerProfile.drawOffersSeen += 1;
  if (accepted) {
    state.playerProfile.drawOffersAccepted += 1;
  }
  saveState(state);
}

/**
 * Records when the human player clicks "再來一局" after a win, loss, or draw,
 * plus how quickly they clicked — teaching bots authentic human rematch urgency & revenge psychology.
 */
export function recordHumanRematchRequest(opts: {
  lastResult?: 'win' | 'loss' | 'draw';
  elapsedMs: number;
}): void {
  if (!opts.lastResult) return;
  const state = loadState();
  const pm = state.playerProfile.postMatchPsychology;
  const clampedMs = clamp(Math.round(opts.elapsedMs), 400, 30000);

  if (opts.lastResult === 'win') {
    pm.winRematchRequests += 1;
    pm.avgPostWinRequestMs = Math.round(pm.avgPostWinRequestMs * 0.75 + clampedMs * 0.25);
  } else if (opts.lastResult === 'loss') {
    pm.lossRematchRequests += 1;
    pm.avgPostLossRequestMs = Math.round(pm.avgPostLossRequestMs * 0.75 + clampedMs * 0.25);
  } else {
    pm.drawRematchRequests += 1;
  }
  saveState(state);
}

/**
 * Records how the human reacts (accept / active decline / silent ignore) when a bot
 * sends a rematch invitation after a win or loss — calibrating bot invitation intuition.
 */
export function recordHumanRematchInviteReaction(opts: {
  lastResult?: 'win' | 'loss' | 'draw';
  reaction: 'accept' | 'decline' | 'ignore';
}): void {
  const state = loadState();
  const pm = state.playerProfile.postMatchPsychology;
  if (opts.lastResult === 'win') {
    if (opts.reaction === 'accept') pm.postWinInviteAccepted += 1;
    else if (opts.reaction === 'decline') pm.postWinInviteDeclined += 1;
    else pm.postWinInviteIgnored += 1;
  } else if (opts.lastResult === 'loss') {
    if (opts.reaction === 'accept') pm.postLossInviteAccepted += 1;
    else if (opts.reaction === 'decline') pm.postLossInviteDeclined += 1;
    else pm.postLossInviteIgnored += 1;
  }
  saveState(state);
}

/**
 * Records when the human enters post-match review after winning or losing
 * (distinguishes reflective learners from immediate emotional re-queuers).
 */
export function recordHumanPostMatchReview(lastResult?: 'win' | 'loss' | 'draw'): void {
  if (!lastResult || lastResult === 'draw') return;
  const state = loadState();
  const pm = state.playerProfile.postMatchPsychology;
  if (lastResult === 'win') pm.reviewAfterWinCount += 1;
  else pm.reviewAfterLossCount += 1;
  saveState(state);
}

/**
 * Queries the persistent self-learning experience table to adjust candidate move scores.
 * Moves with strong historical win rates receive a calibrated boost; moves linked to
 * repeated defeats receive a penalty so bots stop making the same mistakes twice.
 */
export function getLearnedMoveBonus(move: unknown, plyHint?: number): number {
  if (!activeTrace) return 0;
  const state = loadState();
  const ply = plyHint ?? activeTrace.botMoveKeys.length * 2 + 1;
  const sig = serializeMoveFingerprint(move);
  const key = buildExperienceKey(activeTrace.gameType, ply, sig);
  const entry = state.moveExperience[key];
  if (!entry || entry.visits < 2) return 0;

  const confidence = Math.min(1, entry.visits / 6);
  // Subtle tactical adjustment (up to ±32 centipawn-equivalent points) so experience
  // steers human-like opening & middlegame preferences without overriding forced tactics.
  return Math.round(entry.tdValue * confidence * 32);
}

/**
 * Records the move chosen by the bot into the active match trace, including whether
 * it was a suboptimal/blunder or toying pick so post-match analysis accurately knows
 * if a defeat was caused by "大意失荊州".
 */
export function recordBotSelectedMove(
  move: unknown,
  meta?: {
    plyHint?: number;
    wasBlunderPick?: boolean;
    wasToyingPick?: boolean;
  }
): void {
  if (!activeTrace) return;
  const ply = meta?.plyHint ?? activeTrace.botMoveKeys.length * 2 + 1;
  const sig = serializeMoveFingerprint(move);
  const key = buildExperienceKey(activeTrace.gameType, ply, sig);

  if (meta?.wasToyingPick) {
    activeTrace.hadToyingTurn = true;
  }

  activeTrace.botMoveKeys.push({
    key,
    ply,
    wasBlunderPick: meta?.wasBlunderPick,
    wasToyingPick: meta?.wasToyingPick,
    advantageAtTurn: activeTrace.lastBotAdvantage,
  });
  activeTrace.lastPlayerMoveTs = Date.now();
}

export interface AdaptiveLearningProfile {
  /** Human's recent win rate in [0, 1] */
  playerRecentWinRate: number;
  /** Human's current consecutive wins */
  playerWinStreak: number;
  /** Whether human tends to play brisk blitz moves */
  playerIsFast: boolean;
  /** Whether human tends to think slowly and methodically */
  playerIsDeliberate: boolean;
  /** Phase-specific human think tempos learned from real matches */
  learnedOpeningMs: number;
  learnedMidgameMs: number;
  learnedEndgameMs: number;
  learnedPaceVarianceMs: number;
  /** Bayesian blending weight [0 .. 0.78] that grows smoothly as more real human data arrives */
  humanModelWeight: number;
  /** Learned human playstyle dimensions */
  humanAggression: number;
  humanTacticalSharpness: number;
  humanPressureComposure: number;
  /** Highest repeat count of the human's favorite opening in the active game */
  favoriteOpeningRepeatCount: number;
  /** Empirical draw acceptance rate of this human in [0, 1] */
  playerDrawAcceptRate: number;
  /** Empirical post-win and post-loss human rematch psychology */
  humanPostWinRematchRate: number;
  humanPostLossRematchRate: number;
  humanPostWinDecisionMs: number;
  humanPostLossDecisionMs: number;
  humanPostLossSpeedRatio: number;
  humanInviteAcceptRateAfterWin: number;
  humanInviteAcceptRateAfterLoss: number;
  /** Multiplier applied to bot blunderRate (<1 = sharper focus, >1 = slightly looser) */
  focusMultiplier: number;
  /** Prior rivalry record for this specific botId, if any */
  rivalry: BotRivalryRecord | null;
  /** Total self-learned matches accumulated so far */
  learnedMatchesCount: number;
}

/**
 * Synthesizes everything the bots have learned from real human moves, pacing,
 * and post-win/post-loss psychological reactions into behavioral modifiers.
 */
export function getAdaptiveLearningProfile(botId?: string, gameType?: GameType): AdaptiveLearningProfile {
  const state = loadState();
  const p = state.playerProfile;
  const pm = p.postMatchPsychology;
  const recent = p.recentResults;

  let wins = 0;
  let winStreak = 0;
  for (let i = recent.length - 1; i >= 0; i--) {
    if (recent[i] === 'win') {
      if (winStreak === recent.length - 1 - i) winStreak += 1;
    }
  }
  for (const r of recent) {
    if (r === 'win') wins += 1;
  }

  const playerRecentWinRate = recent.length > 0 ? wins / recent.length : 0.5;
  const playerIsFast = p.moveSamples >= 6 && p.avgPlayerMoveMs < 4300;
  const playerIsDeliberate = p.moveSamples >= 6 && p.avgPlayerMoveMs > 10500;
  const playerDrawAcceptRate =
    p.drawOffersSeen >= 3 ? p.drawOffersAccepted / p.drawOffersSeen : 0.42;

  const rivalry = botId ? state.rivalryMemory[botId] ?? null : null;

  // Read openingHabits to detect whether the human frequently repeats a signature opening
  const activeGame = gameType ?? activeTrace?.gameType;
  let favoriteOpeningRepeatCount = 0;
  for (const [sig, count] of Object.entries(p.openingHabits)) {
    if (!activeGame || sig.startsWith(`${activeGame}:`)) {
      if (count > favoriteOpeningRepeatCount) favoriteOpeningRepeatCount = count;
    }
  }

  // Smooth Bayesian confidence weight from observed real-human samples
  const sampleEvidence = p.totalMatches + Math.min(12, p.moveSamples / 10);
  const humanModelWeight = clamp(sampleEvidence / (sampleEvidence + 7), 0, 0.78);

  // Bayesian smoothed post-match rates (prior pseudo-counts prevent noisy swings on 1-2 games)
  const humanPostWinRematchRate = (pm.winRematchRequests + 1.1) / (pm.winsObserved + 4);
  const humanPostLossRematchRate = (pm.lossRematchRequests + 1.9) / (pm.lossesObserved + 4);

  const winInvTotal =
    pm.postWinInviteAccepted + pm.postWinInviteDeclined + pm.postWinInviteIgnored;
  const lossInvTotal =
    pm.postLossInviteAccepted + pm.postLossInviteDeclined + pm.postLossInviteIgnored;
  const humanInviteAcceptRateAfterWin = (pm.postWinInviteAccepted + 1.2) / (winInvTotal + 3);
  const humanInviteAcceptRateAfterLoss = (pm.postLossInviteAccepted + 1.6) / (lossInvTotal + 3);

  // Dynamic self-adjusting focus:
  // - Tightens against winning streaks, sharp players, repeated familiar openings, and revenge rivalries
  // - Stays competitive without robotic perfection when player is in a slump
  let focusMultiplier = 1.0;
  if (winStreak >= 3 || (recent.length >= 4 && playerRecentWinRate >= 0.7)) {
    focusMultiplier *= 0.68;
  } else if (recent.length >= 5 && playerRecentWinRate <= 0.25) {
    focusMultiplier *= 1.12;
  }
  if (rivalry && rivalry.botLosses > rivalry.botWins) {
    focusMultiplier *= 0.78;
  }
  if (p.humanTacticalSharpness >= 0.68) {
    focusMultiplier *= 0.88;
  }
  if (favoriteOpeningRepeatCount >= 3) {
    focusMultiplier *= 0.92;
  }

  return {
    playerRecentWinRate,
    playerWinStreak: winStreak,
    playerIsFast,
    playerIsDeliberate,
    learnedOpeningMs: p.openingAvgMs,
    learnedMidgameMs: p.midgameAvgMs,
    learnedEndgameMs: p.endgameAvgMs,
    learnedPaceVarianceMs: p.movePaceVarianceMs,
    humanModelWeight,
    humanAggression: p.humanAggression,
    humanTacticalSharpness: p.humanTacticalSharpness,
    humanPressureComposure: p.humanPressureComposure,
    favoriteOpeningRepeatCount,
    playerDrawAcceptRate,
    humanPostWinRematchRate,
    humanPostLossRematchRate,
    humanPostWinDecisionMs: pm.avgPostWinRequestMs,
    humanPostLossDecisionMs: pm.avgPostLossRequestMs,
    humanPostLossSpeedRatio: pm.postLossNextMatchSpeedRatio,
    humanInviteAcceptRateAfterWin,
    humanInviteAcceptRateAfterLoss,
    focusMultiplier: clamp(focusMultiplier, 0.45, 1.25),
    rivalry,
    learnedMatchesCount: p.totalMatches,
  };
}

/**
 * Intentionally returns null: real human opponents stay focused on the board
 * rather than sending scripted automated opening chat bubbles.
 */
export function pickRivalryOpeningBubble(_botId?: string): string | null {
  return null;
}

/**
 * Evaluates whether the bot's loss in the just-finished match qualifies as
 * "大意失荊州" (careless defeat from an advantageous, equal, or toying position).
 */
function evaluateCarelessLossFromTrace(opts: {
  result: 'win' | 'loss' | 'draw';
  trace: ActiveMatchTrace | null;
  totalMoves: number;
  wasComeback?: boolean;
  endedByBotTimeout?: boolean;
}): BotLossCarelessnessAnalysis {
  const trace = opts.trace;
  const peak = trace ? Number(trace.peakBotAdvantage.toFixed(2)) : 0;
  const maxDrop = trace ? Number(trace.maxSingleDrop.toFixed(2)) : 0;
  const finalAdv = trace ? trace.lastBotAdvantage : 0;

  if (opts.result !== 'win') {
    return {
      isCarelessLoss: false,
      severity: 'none',
      reason: 'none',
      peakBotAdvantage: peak,
      maxAdvantageDrop: maxDrop,
      totalPlies: opts.totalMoves,
    };
  }

  // 1. Bot literally toyed with the player (放水戲耍) and got burned!
  if (trace?.hadToyingTurn) {
    return {
      isCarelessLoss: true,
      severity: 'major',
      reason: 'toying_backfired',
      peakBotAdvantage: peak,
      maxAdvantageDrop: maxDrop,
      totalPlies: opts.totalMoves,
    };
  }

  // 2. Bot lost on time while ahead or roughly equal
  const botClockFlagged =
    Boolean(opts.endedByBotTimeout) ||
    (trace?.lastBotClockSec !== undefined && trace.lastBotClockSec <= 2);
  if (botClockFlagged && (finalAdv >= -0.2 || peak >= 0.6)) {
    return {
      isCarelessLoss: true,
      severity: 'major',
      reason: 'timeout_while_ahead',
      peakBotAdvantage: peak,
      maxAdvantageDrop: maxDrop,
      totalPlies: opts.totalMoves,
    };
  }

  // 3. Bot built a clear winning advantage (or game recorded a player comeback) and threw it away
  if (peak >= 0.85 || opts.wasComeback) {
    return {
      isCarelessLoss: true,
      severity: 'major',
      reason: 'threw_winning_lead',
      peakBotAdvantage: Math.max(peak, opts.wasComeback ? 0.9 : 0),
      maxAdvantageDrop: maxDrop,
      totalPlies: opts.totalMoves,
    };
  }

  // 4. Late careless blunder pick or sudden single-turn catastrophic collapse from equal/ahead position
  const tailMoves = trace ? trace.botMoveKeys.slice(-6) : [];
  const hadLateBlunderFromPlayablePos = tailMoves.some(
    (step) => step.wasBlunderPick && step.advantageAtTurn >= -0.35
  );
  if (hadLateBlunderFromPlayablePos || (maxDrop >= 1.15 && peak >= 0.35)) {
    return {
      isCarelessLoss: true,
      severity: 'major',
      reason: 'late_blunder_collapse',
      peakBotAdvantage: peak,
      maxAdvantageDrop: maxDrop,
      totalPlies: opts.totalMoves,
    };
  }

  // 5. Close back-and-forth endgame slip
  if (opts.totalMoves >= 20 && peak >= 0.45 && finalAdv >= -0.65) {
    return {
      isCarelessLoss: true,
      severity: 'mild',
      reason: 'narrow_endgame_slip',
      peakBotAdvantage: peak,
      maxAdvantageDrop: maxDrop,
      totalPlies: opts.totalMoves,
    };
  }

  return {
    isCarelessLoss: false,
    severity: 'none',
    reason: 'none',
    peakBotAdvantage: peak,
    maxAdvantageDrop: maxDrop,
    totalPlies: opts.totalMoves,
  };
}

/**
 * Runs post-match Temporal-Difference reinforcement learning and human psychology updates.
 * Returns the bot's careless-loss ("大意失荊州") analysis so the rematch manager can decide
 * whether the bot feels compelled to immediately request a rematch.
 */
export function learnFromFinishedMatch(opts: {
  gameType: GameType;
  result: 'win' | 'loss' | 'draw'; // From the HUMAN player's perspective
  moves: string[];
  botId?: string;
  isPractice?: boolean;
  wasComeback?: boolean;
  endedByBotTimeout?: boolean;
}): BotLossCarelessnessAnalysis {
  const state = loadState();
  const now = Date.now();
  const p = state.playerProfile;
  const pm = p.postMatchPsychology;
  const trace = activeTrace && activeTrace.gameType === opts.gameType ? activeTrace : null;

  const lossAnalysis = evaluateCarelessLossFromTrace({
    result: opts.result,
    trace,
    totalMoves: opts.moves.length,
    wasComeback: opts.wasComeback,
    endedByBotTimeout: opts.endedByBotTimeout,
  });

  // 1. Update rolling player performance & post-match outcome counters
  p.totalMatches += 1;
  p.recentResults = [...p.recentResults, opts.result].slice(-16);
  if (!opts.isPractice) {
    if (opts.result === 'win') pm.winsObserved += 1;
    else if (opts.result === 'loss') pm.lossesObserved += 1;
    else pm.drawsObserved += 1;
  }

  // 2. Update human playstyle psychology from this finished match
  if (trace) {
    // Aggression: higher on sharp eval swings or swift decisive finishes, lower on long positional games
    const decisiveShortBonus = opts.moves.length > 0 && opts.moves.length <= 28 ? 0.72 : opts.moves.length >= 52 ? 0.3 : 0.5;
    const swingRate = clamp(trace.sharpSwingCount / Math.max(4, opts.moves.length / 3), 0, 1);
    const matchAggression = decisiveShortBonus * 0.45 + swingRate * 0.55;
    p.humanAggression = Number(clamp(p.humanAggression * 0.82 + matchAggression * 0.18, 0.12, 0.92).toFixed(4));

    // Pressure composure: how steadily the human played when behind or low on time
    const pressureTotal =
      trace.humanErrorUnderPressureSamples + trace.humanCalmUnderPressureSamples;
    if (pressureTotal >= 2) {
      const matchComposure = trace.humanCalmUnderPressureSamples / pressureTotal;
      p.humanPressureComposure = Number(
        clamp(p.humanPressureComposure * 0.8 + matchComposure * 0.2, 0.15, 0.95).toFixed(4)
      );
    }

    // Post-loss next-match tempo shift: did the human play faster (impulsive tilt) or slower (cautious)
    // in the opening right after losing their previous match?
    if (trace.previousMatchWasHumanLoss && trace.openingMoveDurations.length >= 2 && p.openingAvgMs > 500) {
      const avgOpen =
        trace.openingMoveDurations.reduce((acc, v) => acc + v, 0) /
        trace.openingMoveDurations.length;
      const ratio = clamp(avgOpen / p.openingAvgMs, 0.55, 1.55);
      const speedAlpha = pm.postLossSpeedSamples < 4 ? 0.35 : 0.18;
      pm.postLossNextMatchSpeedRatio = Number(
        (pm.postLossNextMatchSpeedRatio * (1 - speedAlpha) + ratio * speedAlpha).toFixed(3)
      );
      pm.postLossSpeedSamples += 1;
    }
  }

  // 3. Record opening 2-move habit signature (read by getAdaptiveLearningProfile!)
  if (opts.moves.length >= 2) {
    const openingSig = `${opts.gameType}:${opts.moves.slice(0, 2).join('|')}`;
    p.openingHabits[openingSig] = (p.openingHabits[openingSig] ?? 0) + 1;
  }

  // 4. Update per-bot rivalry memory (for ranked/matched opponents)
  const effectiveBotId = opts.botId ?? trace?.botId;
  if (effectiveBotId && !opts.isPractice) {
    const prev = state.rivalryMemory[effectiveBotId] ?? {
      encounters: 0,
      botWins: 0,
      botLosses: 0,
      botDraws: 0,
      lastOutcome: 'draw' as const,
      lastMetAt: now,
    };
    const botOutcome: BotRivalryRecord['lastOutcome'] =
      opts.result === 'loss' ? 'bot_win' : opts.result === 'win' ? 'bot_loss' : 'draw';

    state.rivalryMemory[effectiveBotId] = {
      encounters: prev.encounters + 1,
      botWins: prev.botWins + (botOutcome === 'bot_win' ? 1 : 0),
      botLosses: prev.botLosses + (botOutcome === 'bot_loss' ? 1 : 0),
      botDraws: prev.botDraws + (botOutcome === 'draw' ? 1 : 0),
      lastOutcome: botOutcome,
      lastMetAt: now,
    };
  }

  // 5. Backpropagate Temporal-Difference reward over bot moves from this match
  // Reward is from BOT's perspective: +1 if human lost (bot won), -1 if human won (bot lost), 0.15 on draw.
  // Careless blunders that threw a winning game get slightly sharper negative credit so bots learn faster!
  const botReward = opts.result === 'loss' ? 1.0 : opts.result === 'win' ? -1.0 : 0.15;
  const lr = opts.isPractice ? 0.14 : lossAnalysis.isCarelessLoss ? 0.3 : 0.24;

  const traceMoves = trace ? trace.botMoveKeys : [];
  const totalSteps = traceMoves.length;
  traceMoves.forEach((step, idx) => {
    const progress = totalSteps > 1 ? idx / (totalSteps - 1) : 1;
    const blunderBoost = step.wasBlunderPick && botReward < 0 ? 1.25 : 1.0;
    const creditWeight = (0.45 + 0.55 * progress) * blunderBoost;
    const prev = state.moveExperience[step.key] ?? {
      visits: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      tdValue: 0,
      updatedAt: now,
    };
    const nextTd = prev.tdValue + lr * creditWeight * (botReward - prev.tdValue);
    state.moveExperience[step.key] = {
      visits: prev.visits + 1,
      wins: prev.wins + (opts.result === 'loss' ? 1 : 0),
      draws: prev.draws + (opts.result === 'draw' ? 1 : 0),
      losses: prev.losses + (opts.result === 'win' ? 1 : 0),
      tdValue: clamp(Number(nextTd.toFixed(4)), -1, 1),
      updatedAt: now,
    };
  });

  // Also learn directly from text notation opening sequences (including human->bot pairs)
  const maxOpeningPlies = Math.min(opts.moves.length, 6);
  for (let i = 0; i < maxOpeningPlies; i++) {
    const noteKey = `${opts.gameType}:note:${i}:${opts.moves[i]}`;
    const prev = state.moveExperience[noteKey] ?? {
      visits: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      tdValue: 0,
      updatedAt: now,
    };
    const nextTd = prev.tdValue + lr * 0.4 * (botReward - prev.tdValue);
    state.moveExperience[noteKey] = {
      visits: prev.visits + 1,
      wins: prev.wins + (opts.result === 'loss' ? 1 : 0),
      draws: prev.draws + (opts.result === 'draw' ? 1 : 0),
      losses: prev.losses + (opts.result === 'win' ? 1 : 0),
      tdValue: clamp(Number(nextTd.toFixed(4)), -1, 1),
      updatedAt: now,
    };
  }

  activeTrace = null;
  saveState(state);
  return lossAnalysis;
}

const CLOUD_MAX_EXPERIENCE = 60;
const CLOUD_MAX_RIVALRIES = 20;
const CLOUD_MAX_OPENING_HABITS = 20;

export interface CloudBotLearningSnapshot {
  version: 1;
  uid: string;
  playerProfile: LearnedPlayerProfile;
  moveExperience: Record<string, MoveExperienceEntry>;
  rivalryMemory: Record<string, BotRivalryRecord>;
  updatedAt: string;
}

export function getBotLearningMatchCount(): number {
  return loadState().playerProfile.totalMatches;
}

/**
 * Completely wipes in-memory and localStorage bot self-learning state (used on account deletion).
 */
export function resetBotLearningState(): void {
  cachedState = null;
  activeTrace = null;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }
}

/**
 * Exports a strictly bounded, Firestore-safe snapshot of bot self-learning memory
 * (~25-55 KB) so signed-in players keep their bot adaptation across devices.
 */
export function exportCompactBotLearningSnapshot(uid: string): CloudBotLearningSnapshot {
  const state = loadState();
  const p = state.playerProfile;
  const pm = p.postMatchPsychology;

  const openingHabits: Record<string, number> = {};
  Object.entries(p.openingHabits)
    .filter(([, count]) => typeof count === 'number' && Number.isFinite(count) && count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, CLOUD_MAX_OPENING_HABITS)
    .forEach(([key, count]) => {
      openingHabits[key.slice(0, 80)] = Math.min(100000, Math.round(count));
    });

  const moveExperience: Record<string, MoveExperienceEntry> = {};
  Object.entries(state.moveExperience)
    .filter(([, entry]) => entry && typeof entry.visits === 'number' && entry.visits > 0)
    .sort((a, b) => {
      const scoreA = a[1].visits * 1_000_000_000 + a[1].updatedAt;
      const scoreB = b[1].visits * 1_000_000_000 + b[1].updatedAt;
      return scoreB - scoreA;
    })
    .slice(0, CLOUD_MAX_EXPERIENCE)
    .forEach(([key, entry]) => {
      moveExperience[key.slice(0, 96)] = {
        visits: Math.max(0, Math.round(entry.visits)),
        wins: Math.max(0, Math.round(entry.wins)),
        draws: Math.max(0, Math.round(entry.draws)),
        losses: Math.max(0, Math.round(entry.losses)),
        tdValue: clamp(Number((entry.tdValue || 0).toFixed(4)), -1, 1),
        updatedAt: Math.max(0, Math.round(entry.updatedAt || Date.now())),
      };
    });

  const rivalryMemory: Record<string, BotRivalryRecord> = {};
  Object.entries(state.rivalryMemory)
    .filter(([, rec]) => rec && typeof rec.encounters === 'number' && rec.encounters > 0)
    .sort((a, b) => b[1].lastMetAt - a[1].lastMetAt)
    .slice(0, CLOUD_MAX_RIVALRIES)
    .forEach(([key, rec]) => {
      const outcome =
        rec.lastOutcome === 'bot_win' || rec.lastOutcome === 'bot_loss' || rec.lastOutcome === 'draw'
          ? rec.lastOutcome
          : 'draw';
      rivalryMemory[key.slice(0, 64)] = {
        encounters: Math.max(0, Math.round(rec.encounters)),
        botWins: Math.max(0, Math.round(rec.botWins)),
        botLosses: Math.max(0, Math.round(rec.botLosses)),
        botDraws: Math.max(0, Math.round(rec.botDraws)),
        lastOutcome: outcome,
        lastMetAt: Math.max(0, Math.round(rec.lastMetAt || Date.now())),
      };
    });

  const safeRecent = (Array.isArray(p.recentResults) ? p.recentResults : [])
    .filter((r): r is 'win' | 'loss' | 'draw' => r === 'win' || r === 'loss' || r === 'draw')
    .slice(-16);

  return {
    version: 1,
    uid,
    playerProfile: {
      totalMatches: Math.max(0, Math.round(p.totalMatches || 0)),
      recentResults: safeRecent,
      avgPlayerMoveMs: clamp(Math.round(p.avgPlayerMoveMs || 6500), 400, 120000),
      openingAvgMs: clamp(Math.round(p.openingAvgMs || 3600), 400, 90000),
      midgameAvgMs: clamp(Math.round(p.midgameAvgMs || 6800), 400, 120000),
      endgameAvgMs: clamp(Math.round(p.endgameAvgMs || 5600), 400, 120000),
      movePaceVarianceMs: clamp(Math.round(p.movePaceVarianceMs || 2600), 600, 15000),
      moveSamples: Math.max(0, Math.round(p.moveSamples || 0)),
      drawOffersSeen: Math.max(0, Math.round(p.drawOffersSeen || 0)),
      drawOffersAccepted: Math.max(0, Math.round(p.drawOffersAccepted || 0)),
      openingHabits,
      humanAggression: clamp(Number((p.humanAggression ?? 0.5).toFixed(4)), 0, 1),
      humanTacticalSharpness: clamp(Number((p.humanTacticalSharpness ?? 0.5).toFixed(4)), 0, 1),
      humanPressureComposure: clamp(Number((p.humanPressureComposure ?? 0.55).toFixed(4)), 0, 1),
      postMatchPsychology: {
        winsObserved: Math.max(0, Math.round(pm.winsObserved || 0)),
        lossesObserved: Math.max(0, Math.round(pm.lossesObserved || 0)),
        drawsObserved: Math.max(0, Math.round(pm.drawsObserved || 0)),
        winRematchRequests: Math.max(0, Math.round(pm.winRematchRequests || 0)),
        lossRematchRequests: Math.max(0, Math.round(pm.lossRematchRequests || 0)),
        drawRematchRequests: Math.max(0, Math.round(pm.drawRematchRequests || 0)),
        avgPostWinRequestMs: clamp(Math.round(pm.avgPostWinRequestMs || 4200), 400, 30000),
        avgPostLossRequestMs: clamp(Math.round(pm.avgPostLossRequestMs || 2900), 400, 30000),
        postWinInviteAccepted: Math.max(0, Math.round(pm.postWinInviteAccepted || 0)),
        postWinInviteDeclined: Math.max(0, Math.round(pm.postWinInviteDeclined || 0)),
        postWinInviteIgnored: Math.max(0, Math.round(pm.postWinInviteIgnored || 0)),
        postLossInviteAccepted: Math.max(0, Math.round(pm.postLossInviteAccepted || 0)),
        postLossInviteDeclined: Math.max(0, Math.round(pm.postLossInviteDeclined || 0)),
        postLossInviteIgnored: Math.max(0, Math.round(pm.postLossInviteIgnored || 0)),
        reviewAfterWinCount: Math.max(0, Math.round(pm.reviewAfterWinCount || 0)),
        reviewAfterLossCount: Math.max(0, Math.round(pm.reviewAfterLossCount || 0)),
        postLossNextMatchSpeedRatio: clamp(
          Number((pm.postLossNextMatchSpeedRatio ?? 0.94).toFixed(3)),
          0.5,
          1.6
        ),
        postLossSpeedSamples: Math.max(0, Math.round(pm.postLossSpeedSamples || 0)),
      },
    },
    moveExperience,
    rivalryMemory,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Deterministically merges a cloud bot-learning snapshot into local state without
 * double-counting overlapping sessions or losing local progress on either device.
 */
export function mergeCloudBotLearningSnapshot(
  cloud: Partial<CloudBotLearningSnapshot> | null | undefined
): void {
  if (!cloud || typeof cloud !== 'object') return;
  const local = loadState();

  const cp = cloud.playerProfile;
  if (cp && typeof cp === 'object') {
    const lp = local.playerProfile;
    const cloudMatches = Math.max(0, Number(cp.totalMatches) || 0);
    const cloudSamples = Math.max(0, Number(cp.moveSamples) || 0);
    const cloudAvgMs = Number(cp.avgPlayerMoveMs);

    if (cloudSamples > 0 && Number.isFinite(cloudAvgMs) && cloudAvgMs >= 400 && cloudAvgMs <= 120000) {
      if (lp.moveSamples === 0) {
        lp.avgPlayerMoveMs = Math.round(cloudAvgMs);
        lp.openingAvgMs = Math.round(Number(cp.openingAvgMs) || lp.openingAvgMs);
        lp.midgameAvgMs = Math.round(Number(cp.midgameAvgMs) || lp.midgameAvgMs);
        lp.endgameAvgMs = Math.round(Number(cp.endgameAvgMs) || lp.endgameAvgMs);
        lp.movePaceVarianceMs = Math.round(Number(cp.movePaceVarianceMs) || lp.movePaceVarianceMs);
        lp.moveSamples = cloudSamples;
      } else if (cloudSamples > lp.moveSamples) {
        lp.avgPlayerMoveMs = Math.round(lp.avgPlayerMoveMs * 0.4 + cloudAvgMs * 0.6);
        if (Number.isFinite(Number(cp.openingAvgMs))) {
          lp.openingAvgMs = Math.round(lp.openingAvgMs * 0.4 + Number(cp.openingAvgMs) * 0.6);
        }
        if (Number.isFinite(Number(cp.midgameAvgMs))) {
          lp.midgameAvgMs = Math.round(lp.midgameAvgMs * 0.4 + Number(cp.midgameAvgMs) * 0.6);
        }
        if (Number.isFinite(Number(cp.endgameAvgMs))) {
          lp.endgameAvgMs = Math.round(lp.endgameAvgMs * 0.4 + Number(cp.endgameAvgMs) * 0.6);
        }
        if (Number.isFinite(Number(cp.movePaceVarianceMs))) {
          lp.movePaceVarianceMs = Math.round(
            lp.movePaceVarianceMs * 0.4 + Number(cp.movePaceVarianceMs) * 0.6
          );
        }
        lp.moveSamples = cloudSamples;
      }
    }

    if (cloudMatches >= lp.totalMatches && Array.isArray(cp.recentResults) && cp.recentResults.length > 0) {
      lp.recentResults = cp.recentResults
        .filter((r): r is 'win' | 'loss' | 'draw' => r === 'win' || r === 'loss' || r === 'draw')
        .slice(-16);
    }

    lp.totalMatches = Math.max(lp.totalMatches, cloudMatches);
    lp.drawOffersSeen = Math.max(lp.drawOffersSeen, Math.max(0, Number(cp.drawOffersSeen) || 0));
    lp.drawOffersAccepted = Math.max(
      lp.drawOffersAccepted,
      Math.max(0, Number(cp.drawOffersAccepted) || 0)
    );

    if (typeof cp.humanAggression === 'number' && Number.isFinite(cp.humanAggression)) {
      lp.humanAggression = clamp(lp.humanAggression * 0.45 + cp.humanAggression * 0.55, 0, 1);
    }
    if (typeof cp.humanTacticalSharpness === 'number' && Number.isFinite(cp.humanTacticalSharpness)) {
      lp.humanTacticalSharpness = clamp(
        lp.humanTacticalSharpness * 0.45 + cp.humanTacticalSharpness * 0.55,
        0,
        1
      );
    }
    if (typeof cp.humanPressureComposure === 'number' && Number.isFinite(cp.humanPressureComposure)) {
      lp.humanPressureComposure = clamp(
        lp.humanPressureComposure * 0.45 + cp.humanPressureComposure * 0.55,
        0,
        1
      );
    }

    if (cp.postMatchPsychology && typeof cp.postMatchPsychology === 'object') {
      const cpm = hydratePostMatchPsychology(cp.postMatchPsychology);
      const lpm = lp.postMatchPsychology;
      lpm.winsObserved = Math.max(lpm.winsObserved, cpm.winsObserved);
      lpm.lossesObserved = Math.max(lpm.lossesObserved, cpm.lossesObserved);
      lpm.drawsObserved = Math.max(lpm.drawsObserved, cpm.drawsObserved);
      lpm.winRematchRequests = Math.max(lpm.winRematchRequests, cpm.winRematchRequests);
      lpm.lossRematchRequests = Math.max(lpm.lossRematchRequests, cpm.lossRematchRequests);
      lpm.drawRematchRequests = Math.max(lpm.drawRematchRequests, cpm.drawRematchRequests);
      lpm.postWinInviteAccepted = Math.max(lpm.postWinInviteAccepted, cpm.postWinInviteAccepted);
      lpm.postWinInviteDeclined = Math.max(lpm.postWinInviteDeclined, cpm.postWinInviteDeclined);
      lpm.postWinInviteIgnored = Math.max(lpm.postWinInviteIgnored, cpm.postWinInviteIgnored);
      lpm.postLossInviteAccepted = Math.max(lpm.postLossInviteAccepted, cpm.postLossInviteAccepted);
      lpm.postLossInviteDeclined = Math.max(lpm.postLossInviteDeclined, cpm.postLossInviteDeclined);
      lpm.postLossInviteIgnored = Math.max(lpm.postLossInviteIgnored, cpm.postLossInviteIgnored);
      lpm.reviewAfterWinCount = Math.max(lpm.reviewAfterWinCount, cpm.reviewAfterWinCount);
      lpm.reviewAfterLossCount = Math.max(lpm.reviewAfterLossCount, cpm.reviewAfterLossCount);
      if (cpm.postLossSpeedSamples > lpm.postLossSpeedSamples) {
        lpm.postLossNextMatchSpeedRatio = cpm.postLossNextMatchSpeedRatio;
        lpm.postLossSpeedSamples = cpm.postLossSpeedSamples;
      }
      if (cpm.winsObserved > lpm.winsObserved) {
        lpm.avgPostWinRequestMs = cpm.avgPostWinRequestMs;
      }
      if (cpm.lossesObserved > lpm.lossesObserved) {
        lpm.avgPostLossRequestMs = cpm.avgPostLossRequestMs;
      }
    }

    if (cp.openingHabits && typeof cp.openingHabits === 'object') {
      for (const [key, val] of Object.entries(cp.openingHabits)) {
        const count = Math.max(0, Number(val) || 0);
        if (count > 0) {
          lp.openingHabits[key] = Math.max(lp.openingHabits[key] ?? 0, count);
        }
      }
    }
  }

  if (cloud.moveExperience && typeof cloud.moveExperience === 'object') {
    for (const [key, entry] of Object.entries(cloud.moveExperience)) {
      if (!entry || typeof entry !== 'object') continue;
      const visits = Math.max(0, Number(entry.visits) || 0);
      if (visits === 0) continue;
      const existing = local.moveExperience[key];
      const updatedAt = Math.max(0, Number(entry.updatedAt) || 0);
      if (!existing || visits > existing.visits || (visits === existing.visits && updatedAt > existing.updatedAt)) {
        local.moveExperience[key] = {
          visits,
          wins: Math.max(0, Number(entry.wins) || 0),
          draws: Math.max(0, Number(entry.draws) || 0),
          losses: Math.max(0, Number(entry.losses) || 0),
          tdValue: clamp(Number(entry.tdValue) || 0, -1, 1),
          updatedAt,
        };
      }
    }
  }

  if (cloud.rivalryMemory && typeof cloud.rivalryMemory === 'object') {
    for (const [botKey, rec] of Object.entries(cloud.rivalryMemory)) {
      if (!rec || typeof rec !== 'object') continue;
      const encounters = Math.max(0, Number(rec.encounters) || 0);
      if (encounters === 0) continue;
      const existing = local.rivalryMemory[botKey];
      const lastMetAt = Math.max(0, Number(rec.lastMetAt) || 0);
      if (
        !existing ||
        encounters > existing.encounters ||
        (encounters === existing.encounters && lastMetAt > existing.lastMetAt)
      ) {
        const outcome =
          rec.lastOutcome === 'bot_win' || rec.lastOutcome === 'bot_loss' || rec.lastOutcome === 'draw'
            ? rec.lastOutcome
            : 'draw';
        local.rivalryMemory[botKey] = {
          encounters,
          botWins: Math.max(0, Number(rec.botWins) || 0),
          botLosses: Math.max(0, Number(rec.botLosses) || 0),
          botDraws: Math.max(0, Number(rec.botDraws) || 0),
          lastOutcome: outcome,
          lastMetAt,
        };
      }
    }
  }

  saveState(local);
}
