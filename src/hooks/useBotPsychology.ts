import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createBotPsychRuntime,
  planBotTurnPsychology,
  type BotPsychRuntime,
  type BotSkillProfile,
  type BotTurnPlan,
} from '../utils/botBehavior';
import { recordPlayerDrawResponse } from '../utils/botSelfLearning';

interface UseBotPsychologyOptions {
  botId?: string;
  opponentName: string;
  isPractice?: boolean;
  gameEnded: boolean;
  onAcceptDraw: () => void;
  onRageQuitTimeout: () => void;
}

export function useBotPsychology({
  botId,
  opponentName,
  isPractice,
  gameEnded,
  onAcceptDraw,
  onRageQuitTimeout,
}: UseBotPsychologyOptions) {
  const runtimeRef = useRef<BotPsychRuntime>(createBotPsychRuntime(botId));
  const [incomingDrawOffer, setIncomingDrawOffer] = useState(false);
  const incomingDrawOfferRef = useRef(false);
  const [disconnectCountdown, setDisconnectCountdown] = useState<number | null>(null);
  const rageQuitTimeoutRef = useRef(onRageQuitTimeout);

  useEffect(() => {
    incomingDrawOfferRef.current = incomingDrawOffer;
  }, [incomingDrawOffer]);

  useEffect(() => {
    rageQuitTimeoutRef.current = onRageQuitTimeout;
  }, [onRageQuitTimeout]);

  // Clear pending UI states when match ends
  useEffect(() => {
    if (!gameEnded) return;
    setIncomingDrawOffer(false);
    setDisconnectCountdown(null);
  }, [gameEnded]);

  // Countdown tick for sore-loser / rage-quit disconnect timeout
  useEffect(() => {
    if (disconnectCountdown === null || gameEnded) return;
    if (disconnectCountdown <= 0) {
      setDisconnectCountdown(null);
      rageQuitTimeoutRef.current();
      return;
    }
    const id = window.setTimeout(() => {
      setDisconnectCountdown((sec) => (sec === null ? null : sec - 1));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [disconnectCountdown, gameEnded]);

  const planTurn = useCallback(
    (opts: {
      baseSkill: BotSkillProfile;
      botAdvantage: number;
      severelyLost: boolean;
      plyCount: number;
      isCritical: boolean;
      opponentClockSec?: number;
      playerClockSec?: number;
      allowDrawOffer?: boolean;
    }): BotTurnPlan => {
      return planBotTurnPsychology({
        runtime: runtimeRef.current,
        baseSkill: opts.baseSkill,
        botAdvantage: opts.botAdvantage,
        severelyLost: opts.severelyLost,
        plyCount: opts.plyCount,
        isCritical: opts.isCritical,
        isPractice,
        botId,
        opponentClockSec: opts.opponentClockSec,
        playerClockSec: opts.playerClockSec,
        allowDrawOffer: opts.allowDrawOffer !== false && !incomingDrawOfferRef.current,
      });
    },
    [botId, isPractice]
  );

  const triggerProposeDraw = useCallback(() => {
    setIncomingDrawOffer(true);
  }, []);

  const triggerRageQuitDisconnect = useCallback((seconds: number) => {
    setIncomingDrawOffer(false);
    setDisconnectCountdown(Math.max(8, Math.round(seconds)));
  }, []);

  const handleAcceptDrawOffer = useCallback(() => {
    setIncomingDrawOffer(false);
    recordPlayerDrawResponse(true);
    onAcceptDraw();
  }, [onAcceptDraw]);

  const handleDeclineDrawOffer = useCallback(() => {
    setIncomingDrawOffer(false);
    recordPlayerDrawResponse(false);
    runtimeRef.current.playerDeclinedDrawCount += 1;
  }, []);

  const resetPsychology = useCallback(() => {
    runtimeRef.current = createBotPsychRuntime(botId, Date.now() + Math.floor(Math.random() * 9999));
    setIncomingDrawOffer(false);
    setDisconnectCountdown(null);
  }, [botId]);

  const disconnectStatusBanner =
    disconnectCountdown !== null
      ? `${opponentName} 連線中斷，等待重連（逾時倒數 ${disconnectCountdown} 秒）…`
      : null;

  return {
    planTurn,
    triggerProposeDraw,
    triggerRageQuitDisconnect,
    resetPsychology,
    /** Bots never emit unsolicited mid-match chat bubbles or emoji commentary. */
    botBubble: null as string | null,
    disconnectCountdown,
    disconnectStatusBanner,
    incomingDrawOfferProps: incomingDrawOffer
      ? {
          opponentName,
          onAccept: handleAcceptDrawOffer,
          onDecline: handleDeclineDrawOffer,
        }
      : null,
  };
}
