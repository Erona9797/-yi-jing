import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { hasSentBotFriendRequest, type BotPoolProfile } from '../../data/botPool';
import { useMatchOpponentIdentity } from '../../utils/practiceBot';
import { useBotPsychology } from '../../hooks/useBotPsychology';
import { useMatchClock } from '../../hooks/useMatchClock';
import {
  useActiveMatchPersistence,
  type PersistedClockSnapshot,
} from '../../utils/activeMatchPersistence';
import {
  evaluateBotDrawOffer,
  evaluateBotUndoRequest,
} from '../../utils/botBehavior';
import type { GameProfileStats, MatchRecord, ReviewMove, UserProfile, UserSettings } from '../../types';
import { soundEngine } from '../../utils/sound';
import { pickBalancedPlayerGoesFirst } from '../../utils/turnRotation';
import { evaluateXiangqiLive } from '../../utils/liveEvaluation';
import {
  applyXqMove,
  cloneXqBoard,
  createInitialXiangqiBoard,
  evaluateXiangqiBotAdvantage,
  formatXqNotation,
  getAllLegalMoves,
  getLegalMovesForPiece,
  getPseudoMovesForPiece,
  getXiangqiCheckingAttackers,
  isFlyingGeneralExposed,
  isKingInCheck,
  isXiangqiBotSeverelyLost,
  pickAiXiangqiMove,
  XQ_LABELS,
  type XqBoard,
  type XqMove,
  type XqPiece,
  type XqPos,
  type XqSide,
} from '../../games/xiangqiEngine';
import {
  CaptureBurstSvg,
  CaptureReticleSvg,
  CheckThreatHaloSvg,
  FatalMoveWarningModal,
  getBoardFitClass,
  LegalTargetNodeSvg,
  MoveArcTrailSvg,
  OrnateBoardFrame,
  RoyalSelectionHaloSvg,
  SharedVfxDefs,
  SlidingPieceSvg,
  SubtleCaptureRippleSvg,
  ThreatBeamSvg,
  type BattleSeal,
  type FatalWarningState,
} from '../BoardEffects';
import {
  formatClock,
  getBoardWoodColors,
  MatchLayout,
  MatchResultModal,
  PlayerStrip,
} from '../MatchChrome';

interface XiangqiMatchProps {
  profile: UserProfile;
  gameStats: GameProfileStats;
  settings: UserSettings;
  matchedOpponent?: BotPoolProfile | null;
  isPractice?: boolean;
  initialPlayerFirst?: boolean;
  sessionId?: string;
  initialSnapshot?: Record<string, unknown> | null;
  initialClock?: PersistedClockSnapshot | null;
  onAddFriend?: (opponent: BotPoolProfile) => void;
  onRequestRematch?: () => void;
  onContinueMatch?: () => void;
  onToggleSound: () => void;
  onBack: () => void;
  onAbort?: () => void;
  onGameEnd: (record: MatchRecord) => void;
  onOpenReview: (record: MatchRecord) => void;
  recordFinishedMatch: (payload: {
    gameType: 'xiangqi';
    opponentUid?: string;
    opponentName: string;
    opponentRank: string;
    opponentElo?: number;
    opponentAvatar: string;
    result: 'win' | 'loss' | 'draw';
    totalMoves: number;
    duration: string;
    elapsedSeconds?: number;
    moves: ReviewMove[];
  }) => MatchRecord;
}

interface Snapshot {
  board: XqBoard;
  turn: XqSide;
  lastMove: XqMove | null;
}

interface CaptureVfx {
  id: number;
  r: number;
  c: number;
  captured: XqPiece;
  dramatic: boolean;
}

function findKingPos(board: XqBoard, side: XqSide): XqPos | null {
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (p && p.side === side && p.type === 'king') return { r, c };
    }
  }
  return null;
}

export function XiangqiMatch({
  profile,
  gameStats,
  settings,
  matchedOpponent,
  isPractice = false,
  initialPlayerFirst,
  sessionId,
  initialSnapshot,
  initialClock,
  onAddFriend,
  onRequestRematch,
  onContinueMatch,
  onToggleSound,
  onBack,
  onAbort,
  onOpenReview,
  recordFinishedMatch,
}: XiangqiMatchProps) {
  const {
    oppId,
    oppName,
    oppFlag,
    oppElo,
    oppRank,
    oppAvatar,
    oppBadges,
    oppDisplayName,
    oppSubLinePrefix,
    resultOpponentElo,
    botSkill,
  } = useMatchOpponentIdentity('xiangqi', isPractice, matchedOpponent, gameStats.elo);

  const snap = (initialSnapshot ?? null) as {
    playerGoesFirst?: boolean;
    board?: XqBoard;
    turn?: XqSide;
    lastMove?: XqMove | null;
    history?: Snapshot[];
    moveList?: ReviewMove[];
    statusBanner?: string | null;
  } | null;

  const [playerGoesFirst, setPlayerGoesFirst] = useState<boolean>(
    () => snap?.playerGoesFirst ?? initialPlayerFirst ?? pickBalancedPlayerGoesFirst('xiangqi')
  );
  const playerSide: XqSide = playerGoesFirst ? 'red' : 'black';
  const aiSide: XqSide = playerGoesFirst ? 'black' : 'red';
  const isFlipped = playerSide === 'black';
  const playerColorLabel = playerSide === 'red' ? '紅' : '黑';
  const aiColorLabel = aiSide === 'red' ? '紅' : '黑';
  const playerKingLabel = playerSide === 'red' ? '紅帥' : '黑將';
  const aiKingLabel = aiSide === 'red' ? '紅帥' : '黑將';

  const [board, setBoard] = useState<XqBoard>(() => snap?.board ?? createInitialXiangqiBoard());
  const [turn, setTurn] = useState<XqSide>(() => snap?.turn ?? 'red');
  const [selected, setSelected] = useState<XqPos | null>(null);
  const [legalTargets, setLegalTargets] = useState<XqPos[]>([]);
  const [lastMove, setLastMove] = useState<XqMove | null>(() => snap?.lastMove ?? null);
  const [lastMoveId, setLastMoveId] = useState(0);
  const [history, setHistory] = useState<Snapshot[]>(() => snap?.history ?? []);
  const [moveList, setMoveList] = useState<ReviewMove[]>(() => snap?.moveList ?? []);
  const [statusBanner, setStatusBanner] = useState<string | null>(() =>
    snap?.statusBanner !== undefined
      ? snap.statusBanner
      : playerGoesFirst
      ? '隨機抽籤：您執【紅棋・先手】，請先落子（開局第一步限時 1 分鐘）'
      : `隨機抽籤：您執【黑棋・後手】，${oppName} 執紅先行`
  );
  const [seal, setSeal] = useState<BattleSeal | null>(null);
  const [captureVfx, setCaptureVfx] = useState<CaptureVfx | null>(null);
  const [shaking, setShaking] = useState(false);
  const [fatalWarning, setFatalWarning] = useState<FatalWarningState | null>(null);
  const [gameOver, setGameOver] = useState<{
    result: 'win' | 'loss' | 'draw';
    title: string;
    subtitle: string;
    record: MatchRecord;
  } | null>(null);

  const aiTimerRef = useRef<number | null>(null);
  const sealTimerRef = useRef<number | null>(null);
  const vfxTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const endModalTimerRef = useRef<number | null>(null);
  const drawTimerRef = useRef<number | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [drawPending, setDrawPending] = useState(false);
  const [drawCooldownUntilPly, setDrawCooldownUntilPly] = useState(0);
  const [undoPending, setUndoPending] = useState(false);
  const [undoCooldownUntilPly, setUndoCooldownUntilPly] = useState(0);
  const wood = getBoardWoodColors(settings.boardTheme);

  const {
    playerClock,
    opponentClock,
    turnClock,
    timedOutSide,
    timeoutReason,
    isOpeningFirstMove,
    openingAbortedSide,
    resetClocks,
    getElapsedMetrics,
    getClockSnapshot,
  } = useMatchClock({
    timeControl: settings.timeControl,
    isPlayerTurn: turn === playerSide,
    active: !gameOver && !finishing,
    moves: moveList,
    sessionId: isPractice ? undefined : sessionId,
    initialClock: isPractice ? null : initialClock,
  });

  const persistedPayload = useMemo(
    () => ({
      playerGoesFirst,
      board,
      turn,
      lastMove,
      history,
      moveList,
      statusBanner,
    }),
    [playerGoesFirst, board, turn, lastMove, history, moveList, statusBanner]
  );

  useActiveMatchPersistence({
    sessionId,
    isPractice,
    finished: Boolean(gameOver || finishing || openingAbortedSide),
    payload: persistedPayload,
    getClockSnapshot,
  });

  useEffect(() => {
    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
      if (sealTimerRef.current) window.clearTimeout(sealTimerRef.current);
      if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      if (endModalTimerRef.current) window.clearTimeout(endModalTimerRef.current);
      if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    };
  }, []);

  const triggerSeal = useCallback((nextSeal: Omit<BattleSeal, 'id'>) => {
    const id = Date.now() + Math.random();
    setSeal({ ...nextSeal, id });
    if (sealTimerRef.current) window.clearTimeout(sealTimerRef.current);
    sealTimerRef.current = window.setTimeout(() => setSeal(null), 1380);
  }, []);

  const triggerShake = useCallback(() => {
    setShaking(false);
    window.requestAnimationFrame(() => {
      setShaking(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShaking(false), 380);
    });
  }, []);

  const triggerCaptureVfx = useCallback(
    (r: number, c: number, captured: XqPiece, dramatic: boolean) => {
      const id = Date.now() + Math.random();
      setCaptureVfx({ id, r, c, captured, dramatic });
      if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
      vfxTimerRef.current = window.setTimeout(() => setCaptureVfx(null), dramatic ? 950 : 520);
    },
    []
  );

  const matchFinishedRef = useRef(false);

  const finishMatch = useCallback(
    (result: 'win' | 'loss' | 'draw', title: string, subtitle: string, moves: ReviewMove[]) => {
      if (matchFinishedRef.current) return;
      matchFinishedRef.current = true;
      if (drawTimerRef.current) {
        window.clearTimeout(drawTimerRef.current);
        drawTimerRef.current = null;
      }
      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
        undoTimerRef.current = null;
      }
      setDrawPending(false);
      setUndoPending(false);
      const { durationText, playerSeconds } = getElapsedMetrics();
      const record = recordFinishedMatch({
        gameType: 'xiangqi',
        opponentUid: oppId,
        opponentName: oppName,
        opponentRank: oppRank,
        opponentElo: oppElo,
        opponentAvatar: oppAvatar,
        result,
        totalMoves: moves.length,
        duration: durationText,
        elapsedSeconds: playerSeconds,
        moves,
      });
      soundEngine.play(result === 'win' ? 'win' : result === 'draw' ? 'draw' : 'lose', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'xiangqi',
        boardTheme: settings.boardTheme,
      });
      setGameOver({ result, title, subtitle, record });
    },
    [getElapsedMetrics, oppAvatar, oppElo, oppId, oppName, oppRank, recordFinishedMatch, settings.boardTheme, settings.soundEnabled, settings.soundStyle, settings.volume]
  );

  // Timeout handler
  useEffect(() => {
    if (!timedOutSide || gameOver || finishing || timeoutReason === 'opening-abort') return;
    if (timeoutReason === 'move') {
      if (timedOutSide === 'player') {
        finishMatch('loss', '單步超時判負', '單步思考超過 2 分鐘，依規則判負', moveList);
      } else {
        finishMatch('win', '對手單步超時', `${oppName} 單步思考超過 2 分鐘，您獲勝！`, moveList);
      }
      return;
    }
    if (timedOutSide === 'player') {
      finishMatch('loss', '超時判負', `${playerColorLabel}方思考時間已耗盡`, moveList);
    } else {
      finishMatch('win', '對手超時獲勝', `${oppName} 思考時間已耗盡`, moveList);
    }
  }, [finishMatch, finishing, gameOver, moveList, oppName, playerColorLabel, timedOutSide, timeoutReason]);

  const clocksRef = useRef({ player: playerClock, opp: opponentClock });
  clocksRef.current = { player: playerClock, opp: opponentClock };
  const movesRef = useRef(moveList);
  movesRef.current = moveList;

  const botPsych = useBotPsychology({
    botId: oppId ?? oppName,
    opponentName: oppName,
    isPractice,
    gameEnded: Boolean(gameOver || finishing || openingAbortedSide),
    onAcceptDraw: () =>
      finishMatch('draw', '協議和棋', `雙方同意握手言和（共 ${movesRef.current.length} 手）`, movesRef.current),
    onRageQuitTimeout: () =>
      finishMatch('win', '對手離線超時獲勝', `${oppName} 離開對局且逾時未歸，您獲勝！`, movesRef.current),
  });

  // Opponent Turn
  useEffect(() => {
    if (turn !== aiSide || gameOver || finishing || openingAbortedSide) return;
    const isCritical =
      isKingInCheck(board, aiSide) ||
      moveList.length >= 44 ||
      Boolean(lastMove?.captured && ['rook', 'horse', 'cannon'].includes(lastMove.captured.type));

    const plan = botPsych.planTurn({
      baseSkill: botSkill,
      botAdvantage: evaluateXiangqiBotAdvantage(board, aiSide),
      severelyLost: isXiangqiBotSeverelyLost(board, aiSide),
      plyCount: moveList.length,
      isCritical,
      opponentClockSec: clocksRef.current.opp,
      playerClockSec: clocksRef.current.player,
      allowDrawOffer: true,
    });

    aiTimerRef.current = window.setTimeout(() => {
      if (plan.action === 'rage_quit_disconnect') {
        botPsych.triggerRageQuitDisconnect(plan.rageQuitCountdownSec ?? 22);
        return;
      }
      if (plan.action === 'resign') {
        finishMatch('win', '對手認輸！', `${oppName} 投子認負`, moveList);
        return;
      }
      if (plan.proposeDraw) {
        botPsych.triggerProposeDraw();
      }

      const move = pickAiXiangqiMove(board, plan.effectiveSkill, aiSide);
      if (!move) {
        finishMatch('win', `${playerColorLabel}方獲勝！`, `${oppName} 無子可走（絕殺）`, moveList);
        return;
      }
      const attacker = board[move.from.r][move.from.c];
      const notation = formatXqNotation(board, move);
      const nextBoard = applyXqMove(board, move);
      const nextMoves: ReviewMove[] = [
        ...moveList,
        { ply: moveList.length + 1, notation, actor: 'opponent' },
      ];
      setHistory((prev) => [...prev, { board: cloneXqBoard(board), turn: aiSide, lastMove }]);
      setBoard(nextBoard);
      setLastMove(move);
      setLastMoveId((n) => n + 1);
      setMoveList(nextMoves);

      const playerInCheck = isKingInCheck(nextBoard, playerSide);
      const playerLegal = getAllLegalMoves(nextBoard, playerSide);
      const isKingFall = move.captured?.type === 'king' || playerLegal.length === 0;

      if (isKingFall) {
        const defeatedKingPos =
          move.captured?.type === 'king' ? move.to : findKingPos(nextBoard, playerSide);
        if (defeatedKingPos) {
          triggerCaptureVfx(
            defeatedKingPos.r,
            defeatedKingPos.c,
            { side: playerSide, type: 'king' },
            true
          );
        }
        triggerSeal({ title: '絕 殺', subtitle: `${playerKingLabel}隕落 · ${aiColorLabel}方定乾坤`, tone: 'check' });
        triggerShake();
        soundEngine.play('check', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'xiangqi',
          boardTheme: settings.boardTheme,
        });
        setFinishing(true);
        endModalTimerRef.current = window.setTimeout(() => {
          finishMatch('loss', `${aiColorLabel}方絕殺`, `${aiColorLabel}方完成將殺，請再接再厲`, nextMoves);
        }, 1150);
        return;
      }

      if (move.captured) {
        triggerCaptureVfx(move.to.r, move.to.c, move.captured, false);
      }

      if (playerInCheck) {
        setStatusBanner(`將軍！${playerKingLabel}危急，請立即解殺`);
        if (settings.alertSound) {
          soundEngine.play('check', {
            enabled: settings.soundEnabled,
            volume: settings.volume,
            style: settings.soundStyle,
            gameType: 'xiangqi',
            boardTheme: settings.boardTheme,
          });
        }
      } else if (move.captured && attacker) {
        const atkName = XQ_LABELS[attacker.side][attacker.type];
        const capName = XQ_LABELS[move.captured.side][move.captured.type];
        setStatusBanner(`對手 ${notation}（${atkName}吃${capName}）`);
        soundEngine.play('capture', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'xiangqi',
          boardTheme: settings.boardTheme,
        });
      } else {
        setStatusBanner(null);
        soundEngine.play('move', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'xiangqi',
          boardTheme: settings.boardTheme,
        });
      }
      setTurn(playerSide);
    }, plan.delayMs);

    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, [
    aiColorLabel,
    aiSide,
    board,
    botPsych.planTurn,
    botPsych.triggerProposeDraw,
    botPsych.triggerRageQuitDisconnect,
    botSkill,
    finishMatch,
    finishing,
    oppName,
    gameOver,
    lastMove,
    moveList,
    openingAbortedSide,
    playerColorLabel,
    playerKingLabel,
    playerSide,
    settings.alertSound,
    settings.boardTheme,
    settings.soundEnabled,
    settings.soundStyle,
    settings.volume,
    triggerCaptureVfx,
    triggerSeal,
    triggerShake,
    turn,
  ]);

  const handleIntersectionClick = (r: number, c: number) => {
    if (turn !== playerSide || gameOver || finishing || openingAbortedSide) return;

    const clickedPiece = board[r][c];
    const isTarget = legalTargets.some((t) => t.r === r && t.c === c);

    if (selected && isTarget) {
      const attacker = board[selected.r][selected.c];
      const captured = board[r][c];
      const move: XqMove = {
        from: selected,
        to: { r, c },
        captured,
      };
      const notation = formatXqNotation(board, move);
      const nextBoard = applyXqMove(board, move);
      const nextMoves: ReviewMove[] = [
        ...moveList,
        { ply: moveList.length + 1, notation, actor: 'player' },
      ];
      setHistory((prev) => [...prev, { board: cloneXqBoard(board), turn: playerSide, lastMove }]);
      setBoard(nextBoard);
      setLastMove(move);
      setLastMoveId((n) => n + 1);
      setMoveList(nextMoves);
      setSelected(null);
      setLegalTargets([]);

      const oppInCheck = isKingInCheck(nextBoard, aiSide);
      const oppLegal = getAllLegalMoves(nextBoard, aiSide);
      const isKingFall = captured?.type === 'king' || oppLegal.length === 0;

      if (isKingFall) {
        const defeatedKingPos =
          captured?.type === 'king' ? { r, c } : findKingPos(nextBoard, aiSide);
        if (defeatedKingPos) {
          triggerCaptureVfx(
            defeatedKingPos.r,
            defeatedKingPos.c,
            { side: aiSide, type: 'king' },
            true
          );
        }
        triggerSeal({ title: '絕 殺', subtitle: `${aiKingLabel}陣亡 · ${playerColorLabel}方大勝`, tone: 'check' });
        triggerShake();
        soundEngine.play('check', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'xiangqi',
          boardTheme: settings.boardTheme,
        });
        setFinishing(true);
        endModalTimerRef.current = window.setTimeout(() => {
          finishMatch('win', `${playerColorLabel}方絕殺勝！`, '精彩的將殺定乾坤', nextMoves);
        }, 1150);
        return;
      }

      if (captured) {
        triggerCaptureVfx(r, c, captured, false);
      }

      if (oppInCheck) {
        setStatusBanner(`將軍！${aiKingLabel}受脅，對手思考應著中`);
        if (settings.alertSound) {
          soundEngine.play('check', {
            enabled: settings.soundEnabled,
            volume: settings.volume,
            style: settings.soundStyle,
            gameType: 'xiangqi',
            boardTheme: settings.boardTheme,
          });
        }
      } else if (captured && attacker) {
        const atkName = XQ_LABELS[attacker.side][attacker.type];
        const capName = XQ_LABELS[captured.side][captured.type];
        setStatusBanner(`妙手 ${notation}（${playerColorLabel}${atkName}吃${aiColorLabel}${capName}）`);
        soundEngine.play('capture', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'xiangqi',
          boardTheme: settings.boardTheme,
        });
      } else {
        setStatusBanner(null);
        soundEngine.play('move', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'xiangqi',
          boardTheme: settings.boardTheme,
        });
      }
      setTurn(aiSide);
      return;
    }

    if (clickedPiece && clickedPiece.side === playerSide) {
      if (selected && selected.r === r && selected.c === c) {
        setSelected(null);
        setLegalTargets([]);
      } else {
        setSelected({ r, c });
        setLegalTargets(getLegalMovesForPiece(board, r, c));
        soundEngine.play('click', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'xiangqi',
          boardTheme: settings.boardTheme,
        });
      }
      return;
    }

    // Intercept pseudo-legal suicidal moves (ignoring check, exposing King, or Flying General)
    if (selected) {
      const pseudoTargets = getPseudoMovesForPiece(board, selected.r, selected.c);
      if (pseudoTargets.some((t) => t.r === r && t.c === c)) {
        const simBoard = applyXqMove(board, { from: selected, to: { r, c } });
        const flying = isFlyingGeneralExposed(simBoard);
        const alreadyInCheck = isKingInCheck(board, playerSide);
        triggerShake();
        soundEngine.play('check', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'xiangqi',
          boardTheme: settings.boardTheme,
        });
        setFatalWarning({
          title: flying ? '違反王不見王：移動即死！' : '致命警告：移動此步您將死亡！',
          message: '如果移動此步您將死亡，系統已拒絕此動作，請重新移動！',
          detail: flying
            ? `此步會導致紅帥與黑將在同一縱線無子遮擋照面（王不見王），敵將將直接斬殺${playerKingLabel}。`
            : alreadyInCheck
            ? `${playerKingLabel}目前正被將軍（紅圈標示），此步無法解除將軍威脅，請改走解將應手！`
            : `此步將使己方${playerKingLabel}暴露於敵方火力之下，移動後將立即陣亡！`,
        });
        setStatusBanner('系統已攔截致命錯誤：如果移動此步您將死亡，請重新移動！');
        return;
      }
    }

    setSelected(null);
    setLegalTargets([]);
  };

  const handleUndo = () => {
    if (gameOver || finishing) return;
    if (!isPractice) {
      if (undoPending) return;
      if (moveList.length === 0) {
        setStatusBanner('尚未落子，無法提出悔棋');
        return;
      }
      if (moveList.length < undoCooldownUntilPly) {
        setStatusBanner('對方剛拒絕悔棋請求，落子無悔');
        return;
      }
      const decision = evaluateBotUndoRequest(oppName);
      const snapPly = moveList.length;
      setUndoPending(true);
      setStatusBanner(`已向 ${oppName} 提出悔棋請求，等待對方同意…`);
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = window.setTimeout(() => {
        undoTimerRef.current = null;
        setUndoPending(false);
        setUndoCooldownUntilPly(snapPly + 6);
        setStatusBanner(decision.declineReason);
      }, decision.thinkDelayMs);
      return;
    }
    if (history.length < 2 || turn !== playerSide) {
      setStatusBanner('至少完成一回合後才能悔棋');
      return;
    }
    const prevIdx = history.length - 2;
    const snap = history[prevIdx];
    setBoard(cloneXqBoard(snap.board));
    setTurn(playerSide);
    setLastMove(snap.lastMove);
    setHistory((prev) => prev.slice(0, prevIdx));
    setMoveList((prev) => prev.slice(0, -2));
    setSelected(null);
    setLegalTargets([]);
    setCaptureVfx(null);
    setSeal(null);
    setStatusBanner('已悔棋退回上一手');
  };

  const handleOfferDraw = () => {
    if (gameOver || finishing || drawPending) return;
    if (moveList.length < 10) {
      setStatusBanner(`${oppName} 婉拒提和：開局尚未展開，請繼續對弈`);
      return;
    }
    if (moveList.length < drawCooldownUntilPly) {
      setStatusBanner('對方剛婉拒和棋，請再行數步後再提和');
      return;
    }

    const botAdvantage = evaluateXiangqiBotAdvantage(board, aiSide);
    const decision = evaluateBotDrawOffer({
      botAdvantage,
      plyCount: moveList.length,
      botElo: oppElo,
      isPractice,
      opponentName: oppName,
    });

    setDrawPending(true);
    setStatusBanner(`已向 ${oppName} 提出和棋請求，等待對方考慮…`);
    const snapshotMoves = [...moveList];

    if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
    drawTimerRef.current = window.setTimeout(() => {
      drawTimerRef.current = null;
      setDrawPending(false);
      if (decision.accept) {
        finishMatch('draw', '雙方協議和局', `${oppName} 考慮後同意和棋，握手言和`, snapshotMoves);
      } else {
        setDrawCooldownUntilPly(snapshotMoves.length + 6);
        setStatusBanner(decision.declineReason);
      }
    }, decision.thinkDelayMs);
  };

  const handleResign = () => {
    if (gameOver || finishing) return;
    finishMatch('loss', '己方認輸', '已結束本局，可前往複盤檢視得失', moveList);
  };

  const handleReset = () => {
    matchFinishedRef.current = false;
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    if (endModalTimerRef.current) window.clearTimeout(endModalTimerRef.current);
    if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    const nextFirst = pickBalancedPlayerGoesFirst('xiangqi', undefined, { rematchFrom: playerGoesFirst });
    setPlayerGoesFirst(nextFirst);
    setBoard(createInitialXiangqiBoard());
    setTurn('red');
    setSelected(null);
    setLegalTargets([]);
    setLastMove(null);
    setHistory([]);
    setMoveList([]);
    setStatusBanner(
      nextFirst
        ? '隨機抽籤：您執【紅棋・先手】，請先落子（開局第一步限時 1 分鐘）'
        : `隨機抽籤：您執【黑棋・後手】，${oppName} 執紅先行`
    );
    setSeal(null);
    setCaptureVfx(null);
    setFinishing(false);
    setDrawPending(false);
    setDrawCooldownUntilPly(0);
    setUndoPending(false);
    setUndoCooldownUntilPly(0);
    resetClocks();
    botPsych.resetPsychology();
    setGameOver(null);
  };

  const toPtX = (c: number) => 20 + (isFlipped ? 8 - c : c) * 40;
  const toPtY = (r: number) => 20 + (isFlipped ? 9 - r : r) * 40;

  const currentHand = Math.floor(moveList.length / 2) + 1;
  const redKingInCheckPos = isKingInCheck(board, 'red') ? findKingPos(board, 'red') : null;
  const blackKingInCheckPos = isKingInCheck(board, 'black') ? findKingPos(board, 'black') : null;
  const redCheckAttackers = redKingInCheckPos ? getXiangqiCheckingAttackers(board, 'red') : [];
  const blackCheckAttackers = blackKingInCheckPos ? getXiangqiCheckingAttackers(board, 'black') : [];
  const liveEvaluation = useMemo(
    () => evaluateXiangqiLive(board, playerSide),
    [board, playerSide]
  );

  return (
    <>
      <MatchLayout
        title="routes.match-xiangqi"
        profile={profile}
        settings={settings}
        onToggleSound={onToggleSound}
        onBack={onBack}
        onAbort={onAbort}
        openingCountdown={{
          active: isOpeningFirstMove && !gameOver && !finishing && !openingAbortedSide,
          secondsLeft: turnClock,
          isPlayerTurn: turn === playerSide,
          abortedSide: openingAbortedSide,
          opponentName: oppDisplayName,
          onContinueMatch,
        }}
        statusBanner={statusBanner}
        extraNotices={
          botPsych.disconnectStatusBanner
            ? [{ id: 'bot-disconnect', text: botPsych.disconnectStatusBanner, icon: 'wifi_off', tone: 'warning' }]
            : undefined
        }
        incomingDrawOffer={botPsych.incomingDrawOfferProps}
        externalOpponentBubble={botPsych.botBubble}
        moveLog={moveList.map((m) => m.notation)}
        liveEvaluation={liveEvaluation}
        opponentStrip={
          <PlayerStrip
            nameLine={`${oppDisplayName}（執${aiColorLabel}${turn === aiSide ? ' · 思考中…' : ''}）`}
            subLine={`${oppSubLinePrefix} · ${playerGoesFirst ? '後手' : '先手'}`}
            avatarUrl={oppAvatar}
            avatarAlt={oppName}
            badges={oppBadges}
            clockText={formatClock(opponentClock)}
            turnClockText={formatClock(turnClock)}
            turnClockUrgent={isOpeningFirstMove ? turnClock <= 10 : turnClock <= 30}
            isOpeningClock={isOpeningFirstMove}
            isActiveTurn={turn === aiSide && !gameOver && !finishing && !openingAbortedSide}
          />
        }
        playerStrip={
          <PlayerStrip
            nameLine={`${profile.name}（執${playerColorLabel} · 第 ${currentHand} 手 · ${
              turn === playerSide ? '輪到己方' : '等待對手'
            }）`}
            subLine={`${gameStats.rankTitle} · ${gameStats.elo} · ${playerGoesFirst ? '先手' : '後手'}`}
            avatarUrl={profile.avatarUrl}
            avatarAlt={profile.name}
            clockText={formatClock(playerClock)}
            turnClockText={formatClock(turnClock)}
            turnClockUrgent={isOpeningFirstMove ? turnClock <= 10 : turnClock <= 30}
            isOpeningClock={isOpeningFirstMove}
            isActiveTurn={turn === playerSide && !gameOver && !finishing && !openingAbortedSide}
          />
        }
        actions={[
          {
            label: undoPending ? '請求悔棋中…' : '悔棋',
            icon: 'undo',
            variant: 'primary',
            disabled: isPractice
              ? history.length < 2 || turn !== playerSide || !!gameOver || finishing || !!openingAbortedSide
              : moveList.length === 0 || !!gameOver || finishing || !!openingAbortedSide || undoPending,
            onClick: handleUndo,
          },
          {
            label: drawPending ? '提和中…' : '提和',
            icon: 'handshake',
            variant: 'neutral',
            disabled: !!gameOver || finishing || !!openingAbortedSide || drawPending,
            onClick: handleOfferDraw,
          },
          {
            label: '認輸',
            icon: 'flag',
            variant: 'danger',
            disabled: !!gameOver || finishing || !!openingAbortedSide,
            onClick: handleResign,
          },
        ]}
        board={
          <OrnateBoardFrame
            ariaLabel="中國象棋棋盤"
            shaking={shaking}
            seal={seal}
            className={getBoardFitClass('xiangqi', 'match')}
          >
            <svg
              viewBox="-12 -12 384 424"
              className="w-full h-auto block rounded-xl"
              role="img"
              aria-label="中國象棋華麗立體木質棋盤"
            >
              <defs>
                <SharedVfxDefs prefix="xq" />
                <filter id="xq-soft-shadow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="1.7" />
                </filter>
                <pattern id="xq-wood-grain" width="120" height="60" patternUnits="userSpaceOnUse">
                  <rect width="120" height="60" fill={wood.base} />
                  <path
                    d="M0 10 Q30 6 60 11 T120 9 M0 26 Q40 31 80 25 T120 27 M0 44 Q25 40 70 46 T120 43"
                    fill="none"
                    stroke={wood.grainDark}
                    strokeWidth="1.1"
                    opacity="0.45"
                  />
                  <path
                    d="M0 18 Q35 21 75 17 T120 19 M0 53 Q30 50 65 55 T120 52"
                    fill="none"
                    stroke={wood.grainLight}
                    strokeWidth="0.6"
                    opacity="0.3"
                  />
                </pattern>
                <radialGradient id="xq-spotlight" cx="45%" cy="42%" r="65%">
                  <stop offset="0%" stopColor="#FFF8EB" stopOpacity="0.24" />
                  <stop offset="65%" stopColor="#FFF8EB" stopOpacity="0" />
                  <stop offset="100%" stopColor="#241507" stopOpacity="0.28" />
                </radialGradient>
                <linearGradient id="xq-side" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#7A562E" />
                  <stop offset="25%" stopColor="#C9A272" />
                  <stop offset="55%" stopColor="#9A7244" />
                  <stop offset="85%" stopColor="#573B1C" />
                  <stop offset="100%" stopColor="#6E4D27" />
                </linearGradient>
                <radialGradient id="xq-top" cx="32%" cy="28%" r="72%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="32%" stopColor="#FAF0DF" />
                  <stop offset="72%" stopColor="#DEC6A2" />
                  <stop offset="100%" stopColor="#B8976B" />
                </radialGradient>

                <g id="xq-disc-black">
                  <ellipse
                    cx="2"
                    cy="4.4"
                    rx="19"
                    ry="18.2"
                    fill="#1A0E04"
                    opacity="0.44"
                    filter="url(#xq-soft-shadow)"
                  />
                  <path
                    d="M-18.8 0 A18.8 18 0 0 0 18.8 0 L18.8 3.6 A18.8 18 0 0 1 -18.8 3.6 Z"
                    fill="url(#xq-side)"
                  />
                  <ellipse cx="0" cy="0" rx="18.8" ry="18" fill="url(#xq-top)" />
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="16"
                    ry="15.2"
                    fill="none"
                    stroke="#2B1E10"
                    strokeWidth="1.4"
                    opacity="0.82"
                  />
                  <ellipse
                    cx="0"
                    cy="-0.4"
                    rx="14.9"
                    ry="14.1"
                    fill="none"
                    stroke="#FFF4DA"
                    strokeWidth="0.7"
                    opacity="0.72"
                  />
                </g>
                <g id="xq-disc-red">
                  <ellipse
                    cx="2"
                    cy="4.4"
                    rx="19"
                    ry="18.2"
                    fill="#1A0E04"
                    opacity="0.44"
                    filter="url(#xq-soft-shadow)"
                  />
                  <path
                    d="M-18.8 0 A18.8 18 0 0 0 18.8 0 L18.8 3.6 A18.8 18 0 0 1 -18.8 3.6 Z"
                    fill="url(#xq-side)"
                  />
                  <ellipse cx="0" cy="0" rx="18.8" ry="18" fill="url(#xq-top)" />
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="16"
                    ry="15.2"
                    fill="none"
                    stroke="#9E2B25"
                    strokeWidth="1.4"
                    opacity="0.88"
                  />
                  <ellipse
                    cx="0"
                    cy="-0.4"
                    rx="14.9"
                    ry="14.1"
                    fill="none"
                    stroke="#FFF4DA"
                    strokeWidth="0.7"
                    opacity="0.72"
                  />
                </g>
              </defs>

              <rect x="-12" y="-12" width="384" height="424" rx="10" fill="url(#xq-wood-grain)" />
              <rect x="-12" y="-12" width="384" height="424" rx="10" fill="url(#xq-spotlight)" />
              <rect
                x="-5"
                y="-5"
                width="370"
                height="410"
                rx="6"
                fill="none"
                stroke="#5C3D1A"
                strokeWidth="2.2"
              />
              <rect
                x="-1"
                y="-1"
                width="362"
                height="402"
                rx="4"
                fill="none"
                stroke="#C59852"
                strokeWidth="1.15"
              />
              <g fill="none" stroke="#5C3D1A" strokeWidth="1.5" strokeLinecap="round">
                <path d="M-1 10 L10 10 L10 -1 M3 5 L5 5 L5 3" />
                <path d="M361 10 L350 10 L350 -1 M357 5 L355 5 L355 3" />
                <path d="M-1 390 L10 390 L10 401 M3 395 L5 395 L5 397" />
                <path d="M361 390 L350 390 L350 401 M357 395 L355 395 L355 397" />
              </g>

              <g stroke="#4E3416" strokeWidth="1.2">
                {Array.from({ length: 10 }, (_, r) => (
                  <line key={`h-${r}`} x1="20" y1={20 + r * 40} x2="340" y2={20 + r * 40} />
                ))}
                <line x1="20" y1="20" x2="20" y2="380" />
                <line x1="340" y1="20" x2="340" y2="380" />
                {Array.from({ length: 7 }, (_, i) => {
                  const x = 60 + i * 40;
                  return (
                    <g key={`v-${i}`}>
                      <line x1={x} y1="20" x2={x} y2="180" />
                      <line x1={x} y1="220" x2={x} y2="380" />
                    </g>
                  );
                })}
                <line x1="140" y1="20" x2="220" y2="100" />
                <line x1="220" y1="20" x2="140" y2="100" />
                <line x1="140" y1="300" x2="220" y2="380" />
                <line x1="220" y1="300" x2="140" y2="380" />
              </g>

              <g stroke="#4E3416" strokeWidth="1" fill="none">
                <path d="M54 96 h4 v-4 M66 96 h-4 v-4 M54 104 h4 v4 M66 104 h-4 v4" />
                <path d="M294 96 h4 v-4 M306 96 h-4 v-4 M294 104 h4 v4 M306 104 h-4 v4" />
                <path d="M54 296 h4 v-4 M66 296 h-4 v-4 M54 304 h4 v4 M66 304 h-4 v4" />
                <path d="M294 296 h4 v-4 M306 296 h-4 v-4 M294 304 h4 v4 M306 304 h-4 v4" />
              </g>

              <rect x="21" y="181" width="318" height="38" fill={wood.river} fillOpacity="0.52" />
              <text
                x="95"
                y="206"
                textAnchor="middle"
                fill="#4A3014"
                fontSize="16"
                fontWeight="700"
                fontFamily="serif"
              >
                楚 河
              </text>
              <text
                x="265"
                y="206"
                textAnchor="middle"
                fill="#4A3014"
                fontSize="16"
                fontWeight="700"
                fontFamily="serif"
              >
                漢 界
              </text>

              {/* Selected Piece Imperial Rotating Filigree Halo */}
              {selected && (
                <RoyalSelectionHaloSvg
                  x={toPtX(selected.c)}
                  y={toPtY(selected.r) - 2}
                  prefix="xq"
                  radius={22.2}
                />
              )}

              {/* Static Pieces & Empty Hit Targets */}
              {board.map((row, r) =>
                row.map((piece, c) => {
                  const x = toPtX(c);
                  const y = toPtY(r);
                  const isSel = selected?.r === r && selected?.c === c;
                  const isLegal = legalTargets.some((t) => t.r === r && t.c === c);
                  const isJustMoved = Boolean(lastMove && lastMove.to.r === r && lastMove.to.c === c);

                  return (
                    <g key={`cell-${r}-${c}`}>
                      {piece && !isJustMoved && (
                        <g
                          transform={`translate(${x}, ${isSel ? y - 3.5 : y})`}
                          className="cursor-pointer"
                          onClick={() => handleIntersectionClick(r, c)}
                          fontFamily="serif"
                          fontWeight="800"
                          fontSize="21.5"
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={piece.side === 'red' ? '#9E2B25' : '#1F150B'}
                        >
                          <use href={piece.side === 'red' ? '#xq-disc-red' : '#xq-disc-black'} />
                          <text y="-0.3">{XQ_LABELS[piece.side][piece.type]}</text>
                        </g>
                      )}

                      {!piece && !isLegal && (
                        <circle
                          cx={x}
                          cy={y}
                          r="19.5"
                          fill="transparent"
                          className="cursor-pointer"
                          onClick={() => handleIntersectionClick(r, c)}
                        />
                      )}
                    </g>
                  );
                })
              )}

              {/* Just-Moved Sliding Piece rendered above all static pieces */}
              {lastMove &&
                (() => {
                  const movedPiece = board[lastMove.to.r]?.[lastMove.to.c];
                  if (!movedPiece) return null;
                  const toX = toPtX(lastMove.to.c);
                  const toY = toPtY(lastMove.to.r);
                  const fromX = toPtX(lastMove.from.c);
                  const fromY = toPtY(lastMove.from.r);
                  const isSel = selected?.r === lastMove.to.r && selected?.c === lastMove.to.c;
                  return (
                    <g
                      transform={`translate(${toX}, ${isSel ? toY - 3.5 : toY})`}
                      className="cursor-pointer"
                      onClick={() => handleIntersectionClick(lastMove.to.r, lastMove.to.c)}
                      fontFamily="serif"
                      fontWeight="800"
                      fontSize="21.5"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={movedPiece.side === 'red' ? '#9E2B25' : '#1F150B'}
                    >
                      <SlidingPieceSvg
                        key={`xq-slide-${lastMoveId}`}
                        fromX={fromX}
                        fromY={fromY}
                        toX={toX}
                        toY={toY}
                        isCapture={!!lastMove.captured}
                      >
                        <use
                          href={movedPiece.side === 'red' ? '#xq-disc-red' : '#xq-disc-black'}
                        />
                        <text y="-0.3">{XQ_LABELS[movedPiece.side][movedPiece.type]}</text>
                      </SlidingPieceSvg>
                    </g>
                  );
                })()}

              {/* High-contrast Move Trajectory rendered above pieces (vermilion for opponent, sapphire for player) */}
              {lastMove && (
                <MoveArcTrailSvg
                  key={`xq-trail-${lastMoveId}`}
                  fromX={toPtX(lastMove.from.c)}
                  fromY={toPtY(lastMove.from.r)}
                  toX={toPtX(lastMove.to.c)}
                  toY={toPtY(lastMove.to.r)}
                  prefix="xq"
                  isCapture={!!lastMove.captured}
                  isOpponent={board[lastMove.to.r]?.[lastMove.to.c]?.side === aiSide}
                />
              )}

              {/* Legal Move Nodes & Capture Reticles above pieces */}
              {legalTargets.map((t) => {
                const x = toPtX(t.c);
                const y = toPtY(t.r);
                const targetPiece = board[t.r]?.[t.c];
                return targetPiece ? (
                  <CaptureReticleSvg
                    key={`xq-cap-${t.r}-${t.c}`}
                    x={x}
                    y={y}
                    radius={20.8}
                    onClick={() => handleIntersectionClick(t.r, t.c)}
                  />
                ) : (
                  <LegalTargetNodeSvg
                    key={`xq-leg-${t.r}-${t.c}`}
                    x={x}
                    y={y}
                    onClick={() => handleIntersectionClick(t.r, t.c)}
                  />
                );
              })}

              {/* Unmistakable Crimson Check Ring & Attacker Threat Beams above pieces */}
              {redKingInCheckPos && (
                <g pointerEvents="none">
                  {redCheckAttackers.map((atk, idx) => (
                    <ThreatBeamSvg
                      key={`xq-ratk-${idx}`}
                      fromX={toPtX(atk.c)}
                      fromY={toPtY(atk.r)}
                      toX={toPtX(redKingInCheckPos.c)}
                      toY={toPtY(redKingInCheckPos.r)}
                    />
                  ))}
                  <CheckThreatHaloSvg
                    x={toPtX(redKingInCheckPos.c)}
                    y={toPtY(redKingInCheckPos.r)}
                    prefix="xq"
                    radius={21.5}
                    label="將軍!"
                    boardWidth={360}
                    boardHeight={400}
                  />
                </g>
              )}
              {blackKingInCheckPos && (
                <g pointerEvents="none">
                  {blackCheckAttackers.map((atk, idx) => (
                    <ThreatBeamSvg
                      key={`xq-batk-${idx}`}
                      fromX={toPtX(atk.c)}
                      fromY={toPtY(atk.r)}
                      toX={toPtX(blackKingInCheckPos.c)}
                      toY={toPtY(blackKingInCheckPos.r)}
                    />
                  ))}
                  <CheckThreatHaloSvg
                    x={toPtX(blackKingInCheckPos.c)}
                    y={toPtY(blackKingInCheckPos.r)}
                    prefix="xq"
                    radius={21.5}
                    label="將軍!"
                    boardWidth={360}
                    boardHeight={400}
                  />
                </g>
              )}

              {/* Subtle shimmer for routine captures; dramatic shockwave + falling King ghost on Checkmate */}
              {captureVfx && (
                <g key={captureVfx.id} pointerEvents="none">
                  {captureVfx.dramatic ? (
                    <>
                      <g
                        transform={`translate(${toPtX(captureVfx.c)}, ${toPtY(captureVfx.r)})`}
                        fontFamily="serif"
                        fontWeight="800"
                        fontSize="21.5"
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={captureVfx.captured.side === 'red' ? '#9E2B25' : '#1F150B'}
                      >
                        <g className="animate-knocked-ghost">
                          <use
                            href={
                              captureVfx.captured.side === 'red' ? '#xq-disc-red' : '#xq-disc-black'
                            }
                          />
                          <text y="-0.3">
                            {XQ_LABELS[captureVfx.captured.side][captureVfx.captured.type]}
                          </text>
                        </g>
                      </g>
                      <CaptureBurstSvg
                        x={toPtX(captureVfx.c)}
                        y={toPtY(captureVfx.r)}
                        prefix="xq"
                        radius={30}
                        variant="crimson"
                      />
                    </>
                  ) : (
                    <SubtleCaptureRippleSvg
                      x={toPtX(captureVfx.c)}
                      y={toPtY(captureVfx.r)}
                      prefix="xq"
                      radius={19.5}
                    />
                  )}
                </g>
              )}
            </svg>
          </OrnateBoardFrame>
        }
      />

      <FatalMoveWarningModal
        warning={fatalWarning}
        onDismiss={() => setFatalWarning(null)}
      />

      <MatchResultModal
        open={!!gameOver}
        result={gameOver?.result ?? 'win'}
        title={gameOver?.title ?? ''}
        subtitle={gameOver?.subtitle ?? ''}
        eloDelta={gameOver?.record.eloDelta ?? 0}
        postMatchElo={gameOver?.record.postMatchElo}
        opponentEloDelta={gameOver?.record.opponentEloDelta}
        opponentPostMatchElo={gameOver?.record.opponentPostMatchElo}
        noviceProtection={gameOver?.record.noviceProtection}
        gameType="xiangqi"
        player={{
          name: profile.name,
          rank: gameStats.rankTitle,
          elo: gameStats.elo,
          avatarUrl: profile.avatarUrl,
        }}
        opponent={{
                id: oppId,
                name: oppName,
                rank: oppRank,
                elo: resultOpponentElo,
                avatarUrl: oppAvatar,
                flag: oppFlag,
                badges: oppBadges,
              }}
        friendRequested={oppId ? hasSentBotFriendRequest(oppId) : false}
        onAddFriend={
          matchedOpponent && !isPractice ? () => onAddFriend?.(matchedOpponent) : undefined
        }
        onPlayAgain={onRequestRematch ?? handleReset}
        onReview={() => gameOver && onOpenReview(gameOver.record)}
        onContinueMatch={onContinueMatch ?? handleReset}
        onBackToLobby={onBack}
      />
    </>
  );
}
