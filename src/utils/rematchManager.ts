import { createContext, useContext } from 'react';
import type { ActiveRoute, GameType } from '../types';
import type { BotPoolProfile } from '../data/botPool';
import { createBotPsychRuntime } from './botBehavior';
import {
  getAdaptiveLearningProfile,
  type BotLossCarelessnessAnalysis,
} from './botSelfLearning';

export const REMATCH_IGNORE_AFTER_MS = 15_000;
export const INCOMING_REMATCH_TTL_MS = 15_000;
const SERIES_RESET_GAP_MS = 30 * 60 * 1000;

export type BotRematchOutcome = 'accept' | 'decline' | 'ignore';

export interface BotRematchDecision {
  outcome: BotRematchOutcome;
  delayMs: number;
}

export interface OutgoingRematchState {
  sessionId: string;
  gameType: GameType;
  opponentId: string;
  opponentName: string;
  status: 'pending' | 'declined';
  sentAt: number;
}

export interface IncomingRematchRequest {
  id: string;
  sessionId: string;
  gameType: GameType;
  opponent: BotPoolProfile;
  receivedAt: number;
  /** Result of the finished match that triggered this invitation (human perspective) */
  lastPlayerResult?: 'win' | 'loss' | 'draw';
}

export interface RematchContextValue {
  outgoingRematch: OutgoingRematchState | null;
}

export const RematchContext = createContext<RematchContextValue>({
  outgoingRematch: null,
});

export function useRematchState(): RematchContextValue {
  return useContext(RematchContext);
}

interface BotRematchSeriesStats {
  botWins: number;
  botLosses: number;
  draws: number;
  consecutiveBotWins: number;
  consecutiveBotLosses: number;
  totalGames: number;
  lastMatchAt: number;
}

const sessionSeriesByBot = new Map<string, BotRematchSeriesStats>();

function getOrCreateSeries(botId: string, now = Date.now()): BotRematchSeriesStats {
  const existing = sessionSeriesByBot.get(botId);
  if (existing && now - existing.lastMatchAt <= SERIES_RESET_GAP_MS) {
    return existing;
  }
  const fresh: BotRematchSeriesStats = {
    botWins: 0,
    botLosses: 0,
    draws: 0,
    consecutiveBotWins: 0,
    consecutiveBotLosses: 0,
    totalGames: 0,
    lastMatchAt: now,
  };
  sessionSeriesByBot.set(botId, fresh);
  return fresh;
}

/**
 * Record the finished match result from the player's perspective for per-opponent rematch tracking.
 */
export function recordRematchSeriesResult(
  botId: string,
  playerResult: 'win' | 'loss' | 'draw',
  now = Date.now()
): void {
  const stats = getOrCreateSeries(botId, now);
  stats.totalGames += 1;
  stats.lastMatchAt = now;
  if (playerResult === 'win') {
    // Player won => bot lost
    stats.botLosses += 1;
    stats.consecutiveBotLosses += 1;
    stats.consecutiveBotWins = 0;
  } else if (playerResult === 'loss') {
    // Player lost => bot won
    stats.botWins += 1;
    stats.consecutiveBotWins += 1;
    stats.consecutiveBotLosses = 0;
  } else {
    stats.draws += 1;
    stats.consecutiveBotWins = 0;
    stats.consecutiveBotLosses = 0;
  }
}

/**
 * True when the bot has either won too many times or lost too many times against this player.
 */
export function isLopsidedRematchSeries(botId: string, now = Date.now()): boolean {
  const series = sessionSeriesByBot.get(botId);
  if (series && now - series.lastMatchAt <= SERIES_RESET_GAP_MS) {
    if (
      series.botLosses >= 2 ||
      series.botWins >= 2 ||
      series.consecutiveBotLosses >= 2 ||
      series.consecutiveBotWins >= 2 ||
      series.totalGames >= 4
    ) {
      return true;
    }
  }

  const profile = getAdaptiveLearningProfile(botId);
  const rivalry = profile?.rivalry;
  if (rivalry) {
    const netBotWins = rivalry.botWins - rivalry.botLosses;
    const netBotLosses = rivalry.botLosses - rivalry.botWins;
    if ((rivalry.botWins >= 3 && netBotWins >= 2) || (rivalry.botLosses >= 3 && netBotLosses >= 2)) {
      return true;
    }
  }

  return false;
}

function computeBotThinkingDelayMs(
  botId: string,
  opts?: { lastPlayerResult?: 'win' | 'loss' | 'draw'; carelessLoss?: boolean }
): number {
  const { archetype } = createBotPsychRuntime(botId, 0);
  const learned = getAdaptiveLearningProfile(botId);

  let minMs = 1700;
  let maxMs = 4200;

  if (archetype === 'spirited_duelist' || archetype === 'gambler_hustler' || archetype === 'tilted_fighter') {
    minMs = 1500;
    maxMs = 3400;
  } else if (archetype === 'gentleman_scholar' || archetype === 'stoic_master' || archetype === 'pragmatic_draw') {
    minMs = 2100;
    maxMs = 4500;
  }

  let baseDelay = minMs + Math.random() * (maxMs - minMs);

  // Blend gently with observed human post-win / post-loss decision speed so bot timing mirrors humans
  if (learned.humanModelWeight > 0.1) {
    const humanRefMs =
      opts?.lastPlayerResult === 'win'
        ? learned.humanPostLossDecisionMs // bot lost => mirror human post-loss urgency
        : learned.humanPostWinDecisionMs; // bot won => mirror human post-win deliberation
    const clampedHumanRef = Math.max(1500, Math.min(5200, humanRefMs));
    const blend = learned.humanModelWeight * 0.45;
    baseDelay = baseDelay * (1 - blend) + clampedHumanRef * blend;
  }

  // If the bot just threw a winning game ("大意失荊州"), it reacts slightly quicker out of frustration
  if (opts?.carelessLoss) {
    baseDelay *= 0.84;
  }

  return Math.round(Math.max(1350, Math.min(5200, baseDelay)));
}

/**
 * Decides how a bot opponent responds to a rematch request from the player:
 * 1. If the player sends the request > 15s after the match finished -> ALWAYS silently ignore.
 * 2. Both accept and active decline ALWAYS take realistic human thinking time.
 * 3. If the bot has lost too many times or won too many times -> ALWAYS actively decline after thinking.
 * 4. If the bot lost due to "大意失荊州" (careless blunder/lead blown), it stays around longer and is much
 *    more eager to accept a rematch.
 * 5. Otherwise -> human-like mix calibrated by learned human post-win/post-loss psychology.
 */
export function decideBotRematchResponse(params: {
  bot: BotPoolProfile;
  finishedAt: number;
  requestedAt?: number;
  lastPlayerResult?: 'win' | 'loss' | 'draw';
  lastLossAnalysis?: BotLossCarelessnessAnalysis;
}): BotRematchDecision {
  const requestedAt = params.requestedAt ?? Date.now();
  const elapsedMs = Math.max(0, requestedAt - params.finishedAt);

  // Rule 1: More than 15 seconds after match finished => unconditionally ignore silently
  if (elapsedMs > REMATCH_IGNORE_AFTER_MS) {
    return { outcome: 'ignore', delayMs: 0 };
  }

  const isCarelessMajor =
    params.lastPlayerResult === 'win' && params.lastLossAnalysis?.severity === 'major';
  const isCarelessMild =
    params.lastPlayerResult === 'win' && params.lastLossAnalysis?.severity === 'mild';

  const delayMs = computeBotThinkingDelayMs(params.bot.id, {
    lastPlayerResult: params.lastPlayerResult,
    carelessLoss: isCarelessMajor || isCarelessMild,
  });

  // Rule 2: Bot lost too many times or won too many times => always think then actively decline
  if (isLopsidedRematchSeries(params.bot.id, requestedAt)) {
    return { outcome: 'decline', delayMs };
  }

  // Rule 3: People often leave soon after a match ends; ignore chance rises smoothly toward 15s.
  // If the bot suffered a careless "大意失荊州" loss, it lingers on the result screen longer!
  let silentIgnoreChance = 0.12;
  if (elapsedMs > 11_000) {
    silentIgnoreChance = 0.64;
  } else if (elapsedMs > 7_000) {
    silentIgnoreChance = 0.44;
  } else if (elapsedMs > 3_500) {
    silentIgnoreChance = 0.26;
  }
  if (isCarelessMajor) {
    silentIgnoreChance *= 0.42;
  } else if (isCarelessMild) {
    silentIgnoreChance *= 0.65;
  }

  if (Math.random() < silentIgnoreChance) {
    return { outcome: 'ignore', delayMs: 0 };
  }

  const learned = getAdaptiveLearningProfile(params.bot.id);
  const w = learned.humanModelWeight * 0.4;

  // Bot sees the request, thinks, and either accepts or actively declines
  let acceptChance = 0.58;
  if (params.lastPlayerResult === 'draw') {
    acceptChance = 0.72;
  } else if (params.lastPlayerResult === 'win') {
    // Bot lost: strong rematch drive if careless blunder ("大意失荊州"), modest if cleanly outplayed
    if (isCarelessMajor) {
      acceptChance = 0.88;
    } else if (isCarelessMild) {
      acceptChance = 0.76;
    } else {
      const priorLossRematch = 0.48;
      acceptChance = priorLossRematch * (1 - w) + learned.humanPostLossRematchRate * w;
    }
  } else if (params.lastPlayerResult === 'loss') {
    // Bot won once — blends built-in human prior with how often real humans rematch after winning
    const priorWinRematch = 0.46;
    acceptChance = priorWinRematch * (1 - w) + learned.humanPostWinRematchRate * w;
  }

  return {
    outcome: Math.random() < Math.max(0.18, Math.min(0.92, acceptChance)) ? 'accept' : 'decline',
    delayMs,
  };
}

/**
 * Decides whether the bot proactively clicks "再來一局" after a match ends.
 * - Strictly skips lopsided series (too many wins or too many losses).
 * - When the bot lost due to "大意失荊州" (threw a winning lead, toying backfired,
 *   flagged while ahead, or suffered a late blunder collapse), it feels strong human-like
 *   regret/revenge drive and proactively sends a rematch invitation after a realistic pause!
 * - Adapts gradually to observed human post-win/post-loss rematch psychology.
 */
export function planBotInitiatedRematch(params: {
  bot: BotPoolProfile;
  lastPlayerResult: 'win' | 'loss' | 'draw';
  lossAnalysis?: BotLossCarelessnessAnalysis;
}): { delayMs: number } | null {
  if (isLopsidedRematchSeries(params.bot.id)) {
    return null;
  }

  const { archetype } = createBotPsychRuntime(params.bot.id, 0);
  const learned = getAdaptiveLearningProfile(params.bot.id);
  const w = learned.humanModelWeight * 0.35;

  let inviteChance = 0.22;
  let minDelayMs = 2600;
  let maxDelayMs = 5600;

  if (params.lastPlayerResult === 'win') {
    // Bot LOST this match: evaluate if it was "大意失荊州" vs clean defeat
    if (params.lossAnalysis?.severity === 'major') {
      // Clear careless loss (blew winning lead / toying backfired / flagged ahead / late blunder)
      // Strong human "不甘心，再來一局！" impulse
      inviteChance = 0.84;
      if (archetype === 'spirited_duelist' || archetype === 'tilted_fighter' || archetype === 'gambler_hustler') {
        inviteChance = 0.88;
      } else if (archetype === 'gentleman_scholar' || archetype === 'stoic_master') {
        inviteChance = 0.74;
      }
      // Subtle human-reaction calibration: if this player almost never accepts after winning, ease slightly
      inviteChance = inviteChance * (1 - w * 0.5) + Math.max(0.55, learned.humanInviteAcceptRateAfterWin) * (w * 0.5);
      minDelayMs = 1900;
      maxDelayMs = 4200;
    } else if (params.lossAnalysis?.severity === 'mild') {
      // Narrow endgame slip: moderately eager to run it back
      inviteChance = 0.58;
      minDelayMs = 2300;
      maxDelayMs = 4800;
    } else {
      // Cleanly outplayed from start to finish: real humans usually move on rather than spamming rematch
      const priorCleanLoss = 0.14;
      inviteChance = priorCleanLoss * (1 - w) + learned.humanPostLossRematchRate * 0.55 * w;
      minDelayMs = 3100;
      maxDelayMs = 6000;
    }
  } else if (params.lastPlayerResult === 'draw') {
    inviteChance = 0.44;
    minDelayMs = 2400;
    maxDelayMs = 5200;
  } else {
    // Bot WON this match: humans who win usually move on, occasionally offering a sporty rematch
    const priorWinInvite = 0.18;
    inviteChance = priorWinInvite * (1 - w) + learned.humanPostWinRematchRate * 0.5 * w;
    minDelayMs = 2800;
    maxDelayMs = 5800;
  }

  if (Math.random() >= Math.max(0.08, Math.min(0.92, inviteChance))) {
    return null;
  }

  const delayMs = Math.round(minDelayMs + Math.random() * (maxDelayMs - minDelayMs));
  return { delayMs };
}

/**
 * Recipient eligibility rule:
 * Only receive incoming rematch requests when NOT in an active match,
 * NOT in matchmaking, and NOT in the Academy.
 */
export function canReceiveRematchRequest(state: {
  route: ActiveRoute;
  matchmakingGame: GameType | null;
  isPracticeMatch: boolean;
  activeOnlineMatch: { finished: boolean } | null;
}): boolean {
  if (state.matchmakingGame !== null) return false;
  if (state.route === 'academy' || state.route === 'cultivation') return false;
  if (state.isPracticeMatch) return false;
  if (state.activeOnlineMatch !== null && !state.activeOnlineMatch.finished) return false;
  return true;
}
