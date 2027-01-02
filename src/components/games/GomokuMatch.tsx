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
import {
  cloneGomokuBoard,
  createInitialGomokuBoard,
  evaluateGomokuBotAdvantage,
  findGomokuImmediateWinPoints,
  findGomokuWinLine,
  formatGomokuCoord,
  GOMOKU_SIZE,
  hasUrgentGomokuThreat,
  isGomokuBoardFull,
  isGomokuBotSeverelyLost,
  pickAiGomokuMove,
  type GomokuBoard,
  type GomokuPos,
  type GomokuSide,
} from '../../games/gomokuEngine';
import {
  ActionBeaconSvg,
  CaptureBurstSvg,
  CheckThreatHaloSvg,
  FatalMoveWarningModal,
  getBoardFitClass,
  OrnateBoardFrame,
  RippleBurstSvg,
  SharedVfxDefs,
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

interface GomokuMatchProps {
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
  onOpenReview: (record: MatchRecord) => void;
  recordFinishedMatch: (payload: {
    gameType: 'gomoku';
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

export function GomokuMatch({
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
}: GomokuMatchProps) {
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
  } = useMatchOpponentIdentity('gomoku', isPractice, matchedOpponent, gameStats.elo);

  const snap = (initialSnapshot ?? null) as {
    playerGoesFirst?: boolean;
    board?: GomokuBoard;
    turn?: GomokuSide;
    lastMove?: GomokuPos | null;
    history?: { board: GomokuBoard; moves: ReviewMove[]; lastMove: GomokuPos | null }[];
    moves?: ReviewMove[];
    statusBanner?: string | null;
  } | null;

  const [playerGoesFirst, setPlayerGoesFirst] = useState<boolean>(
    () => snap?.playerGoesFirst ?? initialPlayerFirst ?? pickBalancedPlayerGoesFirst('gomoku')
  );
  const playerSide: GomokuSide = playerGoesFirst ? 'black' : 'white';
  const aiSide: GomokuSide = playerGoesFirst ? 'white' : 'black';
  const playerColorLabel = playerSide === 'black' ? '黑' : '白';
  const aiColorLabel = aiSide === 'black' ? '黑' : '白';

  const [board, setBoard] = useState<GomokuBoard>(() => snap?.board ?? createInitialGomokuBoard());
  const [turn, setTurn] = useState<GomokuSide>(() => snap?.turn ?? 'black');
  const [lastMove, setLastMove] = useState<GomokuPos | null>(() => snap?.lastMove ?? null);
  const [winLine, setWinLine] = useState<GomokuPos[] | null>(null);
  const [placeVfx, setPlaceVfx] = useState<{ id: number; pos: GomokuPos; winning: boolean } | null>(null);
  const [seal, setSeal] = useState<BattleSeal | null>(null);
  const [shaking, setShaking] = useState(false);
  const [fatalWarning, setFatalWarning] = useState<FatalWarningState | null>(null);
  const [history, setHistory] = useState<
    { board: GomokuBoard; moves: ReviewMove[]; lastMove: GomokuPos | null }[]
  >(() => snap?.history ?? []);
  const [moves, setMoves] = useState<ReviewMove[]>(() => snap?.moves ?? []);
  const [statusBanner, setStatusBanner] = useState<string | null>(() =>
    snap?.statusBanner !== undefined
      ? snap.statusBanner
      : playerGoesFirst
      ? '隨機抽籤：您執【黑子・先手】，請先落子（開局第一步限時 1 分鐘）'
      : `隨機抽籤：您執【白子・後手】，${oppName} 執黑先落子`
  );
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
  const undoTimerRef = useRef<number | null>(null);
  const drawTimerRef = useRef<number | null>(null);
  const [undoPending, setUndoPending] = useState(false);
  const [undoCooldownUntilPly, setUndoCooldownUntilPly] = useState(0);
  const [drawPending, setDrawPending] = useState(false);
  const [drawCooldownUntilPly, setDrawCooldownUntilPly] = useState(0);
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
    active: !gameOver,
    moves,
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
      moves,
      statusBanner,
    }),
    [playerGoesFirst, board, turn, lastMove, history, moves, statusBanner]
  );

  useActiveMatchPersistence({
    sessionId,
    isPractice,
    finished: Boolean(gameOver || openingAbortedSide),
    payload: persistedPayload,
    getClockSnapshot,
  });

  useEffect(() => {
    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
      if (sealTimerRef.current) window.clearTimeout(sealTimerRef.current);
      if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
    };
  }, []);

  const triggerSeal = useCallback((nextSeal: Omit<BattleSeal, 'id'>) => {
    const id = Date.now() + Math.random();
    setSeal({ ...nextSeal, id });
    if (sealTimerRef.current) window.clearTimeout(sealTimerRef.current);
    sealTimerRef.current = window.setTimeout(() => setSeal(null), 1500);
  }, []);

  const triggerShake = useCallback(() => {
    setShaking(false);
    window.requestAnimationFrame(() => {
      setShaking(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShaking(false), 360);
    });
  }, []);

  const triggerVfx = useCallback((pos: GomokuPos, winning: boolean) => {
    const id = Date.now() + Math.random();
    setPlaceVfx({ id, pos, winning });
    if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
    vfxTimerRef.current = window.setTimeout(() => setPlaceVfx(null), 820);
  }, []);

  const matchFinishedRef = useRef(false);

  const finishMatch = useCallback(
    (result: 'win' | 'loss' | 'draw', title: string, subtitle: string, moveList: ReviewMove[]) => {
      if (matchFinishedRef.current) return;
      matchFinishedRef.current = true;
      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
        undoTimerRef.current = null;
      }
      setUndoPending(false);
      const { durationText, playerSeconds } = getElapsedMetrics();
      const record = recordFinishedMatch({
        gameType: 'gomoku',
        opponentUid: oppId,
        opponentName: oppName,
        opponentRank: oppRank,
        opponentElo: oppElo,
        opponentAvatar: oppAvatar,
        result,
        totalMoves: moveList.length,
        duration: durationText,
        elapsedSeconds: playerSeconds,
        moves: moveList,
      });
      soundEngine.play(result === 'win' ? 'win' : result === 'draw' ? 'draw' : 'lose', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'gomoku',
        boardTheme: settings.boardTheme,
      });
      setGameOver({ result, title, subtitle, record });
    },
    [getElapsedMetrics, oppAvatar, oppElo, oppId, oppName, oppRank, recordFinishedMatch, settings.boardTheme, settings.soundEnabled, settings.soundStyle, settings.volume]
  );

  // Timeout handler
  useEffect(() => {
    if (!timedOutSide || gameOver || timeoutReason === 'opening-abort') return;
    if (timeoutReason === 'move') {
      if (timedOutSide === 'player') {
        finishMatch('loss', '單步超時判負', '單步思考超過 2 分鐘，依規則判負', moves);
      } else {
        finishMatch('win', '對手單步超時', `${oppDisplayName} 單步思考超過 2 分鐘，您獲勝！`, moves);
      }
      return;
    }
    if (timedOutSide === 'player') {
      finishMatch('loss', '超時判負', `${playerColorLabel}方思考時間已耗盡`, moves);
    } else {
      finishMatch('win', '對手超時獲勝', `${oppDisplayName} 思考時間已耗盡`, moves);
    }
  }, [finishMatch, gameOver, moves, oppDisplayName, playerColorLabel, timedOutSide, timeoutReason]);

  const placeStone = useCallback(
    (
      side: GomokuSide,
      r: number,
      c: number,
      curBoard: GomokuBoard,
      curMoves: ReviewMove[],
      curLast: GomokuPos | null,
      saveSnap: boolean
    ) => {
      if (curBoard[r][c] !== null) return;
      if (saveSnap) {
        setHistory((prev) => [
          ...prev,
          { board: cloneGomokuBoard(curBoard), moves: [...curMoves], lastMove: curLast },
        ]);
      }

      const isPlayer = side === playerSide;
      const sideLabel = side === 'black' ? '黑' : '白';
      const nextBoard = cloneGomokuBoard(curBoard);
      nextBoard[r][c] = side;
      const coord = formatGomokuCoord(r, c);
      const nextMoves: ReviewMove[] = [
        ...curMoves,
        {
          ply: curMoves.length + 1,
          notation: `${sideLabel} ${coord}`,
          actor: isPlayer ? 'player' : 'opponent',
        },
      ];

      setBoard(nextBoard);
      setMoves(nextMoves);
      setLastMove({ r, c });

      const foundWin = findGomokuWinLine(nextBoard, r, c, side);
      if (foundWin) {
        setWinLine(foundWin);
        triggerVfx({ r, c }, true);
        triggerShake();
        triggerSeal({
          title: '五 子 連 珠',
          subtitle: isPlayer ? `${sideLabel}落 ${coord} 一線貫穿` : `${sideLabel}落 ${coord} 率先連五`,
          tone: isPlayer ? 'jade' : 'check',
        });
        soundEngine.play('check', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'gomoku',
          boardTheme: settings.boardTheme,
        });
        finishMatch(
          isPlayer ? 'win' : 'loss',
          isPlayer ? '五子連珠獲勝！' : '對手五子連珠',
          isPlayer ? `第 ${nextMoves.length} 手落子 ${coord} 連成五子` : `${oppDisplayName} 於 ${coord} 完成五子連線`,
          nextMoves
        );
        return;
      }

      if (isGomokuBoardFull(nextBoard)) {
        finishMatch('draw', '滿盤弈和', '雙方落滿全盤未分勝負', nextMoves);
        return;
      }

      triggerVfx({ r, c }, false);
      const nextTurn: GomokuSide = side === 'black' ? 'white' : 'black';
      if (nextTurn === playerSide) {
        const oppThreats = findGomokuImmediateWinPoints(nextBoard, aiSide);
        if (oppThreats.length > 0) {
          setStatusBanner(
            `勝負警報！${aiColorLabel}方下一手將於紅圈處（${oppThreats
              .map((p) => formatGomokuCoord(p.r, p.c))
              .join(' / ')}）五子連珠，請立即封堵！`
          );
          triggerSeal({
            title: '衝 四 警 報',
            subtitle: `${aiColorLabel}方下一手直接五子連珠！`,
            tone: 'check',
          });
          soundEngine.play(settings.alertSound ? 'check' : 'move', {
            enabled: settings.soundEnabled,
            volume: settings.volume,
            style: settings.soundStyle,
            gameType: 'gomoku',
            boardTheme: settings.boardTheme,
          });
          setTurn(nextTurn);
          return;
        }
      }
      setStatusBanner(null);
      soundEngine.play('move', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'gomoku',
        boardTheme: settings.boardTheme,
      });
      setTurn(nextTurn);
    },
    [
      aiColorLabel,
      aiSide,
      finishMatch,
      oppDisplayName,
      playerSide,
      settings.alertSound,
      settings.boardTheme,
      settings.soundEnabled,
      settings.soundStyle,
      settings.volume,
      triggerSeal,
      triggerShake,
      triggerVfx,
    ]
  );

  const clocksRef = useRef({ player: playerClock, opp: opponentClock });
  clocksRef.current = { player: playerClock, opp: opponentClock };
  const movesRef = useRef(moves);
  movesRef.current = moves;

  const botPsych = useBotPsychology({
    botId: oppId ?? oppName,
    opponentName: oppName,
    isPractice,
    gameEnded: Boolean(gameOver || openingAbortedSide),
    onAcceptDraw: () =>
      finishMatch('draw', '協議和棋', `雙方同意握手言和（共 ${movesRef.current.length} 手）`, movesRef.current),
    onRageQuitTimeout: () =>
      finishMatch('win', '對手離線超時獲勝', `${oppDisplayName} 離開對局且逾時未歸，您獲勝！`, movesRef.current),
  });

  // Opponent Turn
  useEffect(() => {
    if (turn !== aiSide || gameOver || openingAbortedSide) return;
    const isCritical = hasUrgentGomokuThreat(board, playerSide) || moves.length >= 24;
    const plan = botPsych.planTurn({
      baseSkill: botSkill,
      botAdvantage: evaluateGomokuBotAdvantage(board, aiSide),
      severelyLost: isGomokuBotSeverelyLost(board, aiSide),
      plyCount: moves.length,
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
        finishMatch('win', '對手投子認輸', `${oppDisplayName} 見難以阻擋連五主動認輸`, moves);
        return;
      }
      if (plan.proposeDraw) {
        botPsych.triggerProposeDraw();
      }
      const pt = pickAiGomokuMove(board, plan.effectiveSkill, aiSide);
      if (!pt) {
        finishMatch('draw', '滿盤弈和', '盤面已無空位', moves);
        return;
      }
      placeStone(aiSide, pt.r, pt.c, board, moves, lastMove, false);
    }, plan.delayMs);

    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, [
    aiSide,
    board,
    botPsych.planTurn,
    botPsych.triggerProposeDraw,
    botPsych.triggerRageQuitDisconnect,
    botSkill,
    finishMatch,
    gameOver,
    lastMove,
    moves,
    openingAbortedSide,
    oppDisplayName,
    placeStone,
    playerSide,
    turn,
  ]);

  const aiLethalPoints =
    turn === playerSide && !gameOver && !openingAbortedSide
      ? findGomokuImmediateWinPoints(board, aiSide)
      : [];

  const handleIntersectionClick = (r: number, c: number) => {
    if (turn !== playerSide || gameOver || openingAbortedSide || board[r][c] !== null) return;
    // Check if opponent has an immediate 1-move five-in-a-row threat that player failed to block (and player isn't winning right now)
    if (aiLethalPoints.length > 0) {
      const playerWinsNow = Boolean(findGomokuWinLine(board, r, c, playerSide));
      const blocksThreat = aiLethalPoints.some((pt) => pt.r === r && pt.c === c);
      if (!playerWinsNow && !blocksThreat) {
        triggerShake();
        soundEngine.play('check', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'gomoku',
          boardTheme: settings.boardTheme,
        });
        setFatalWarning({
          title: '勝負警報：落子於此您將直接落敗！',
          message: '如果移動此步您將立即落敗，請重新移動至紅圈標記處封堵！',
          detail: `對手${aiColorLabel}棋已在 ${aiLethalPoints
            .map((p) => formatGomokuCoord(p.r, p.c))
            .join('、')} 形成四子連線，若不優先封堵（除非己方直接五子連珠獲勝），對手下一手將直接取勝。`,
          onConfirmAnyway:
            aiLethalPoints.length >= 2
              ? () => {
                  setFatalWarning(null);
                  placeStone(playerSide, r, c, board, moves, lastMove, true);
                }
              : undefined,
        });
        return;
      }
    }
    placeStone(playerSide, r, c, board, moves, lastMove, true);
  };

  const handleUndo = () => {
    if (gameOver) return;
    if (!isPractice) {
      if (undoPending) return;
      if (moves.length === 0) {
        setStatusBanner('尚未落子，無法提出悔棋');
        return;
      }
      if (moves.length < undoCooldownUntilPly) {
        setStatusBanner('對方剛拒絕悔棋請求，落子無悔');
        return;
      }
      const decision = evaluateBotUndoRequest(oppName);
      const snapPly = moves.length;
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
    if (history.length === 0 || turn !== playerSide) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard(prev.board);
    setMoves(prev.moves);
    setLastMove(prev.lastMove);
    setWinLine(null);
    setStatusBanner('已悔棋回到上一手');
  };

  const handleOfferDraw = () => {
    if (gameOver || drawPending) return;
    if (moves.length < 10) {
      setStatusBanner(`${oppName} 婉拒提和：開局階段請先展開攻防`);
      return;
    }
    if (moves.length < drawCooldownUntilPly) {
      setStatusBanner('對方剛婉拒和棋，請再行數步後再提和');
      return;
    }

    const botAdvantage = evaluateGomokuBotAdvantage(board, aiSide);
    const decision = evaluateBotDrawOffer({
      botAdvantage,
      plyCount: moves.length,
      botElo: oppElo,
      isPractice,
      opponentName: oppName,
    });

    setDrawPending(true);
    setStatusBanner(`已向 ${oppName} 提出和棋請求，等待對方考慮…`);
    const snapshotMoves = [...moves];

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
    if (gameOver) return;
    finishMatch('loss', '己方投子認輸', '已結束本局十五路五子棋對戰', moves);
  };

  const handleReset = () => {
    matchFinishedRef.current = false;
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
    const nextFirst = pickBalancedPlayerGoesFirst('gomoku', undefined, { rematchFrom: playerGoesFirst });
    setPlayerGoesFirst(nextFirst);
    setBoard(createInitialGomokuBoard());
    setTurn('black');
    setLastMove(null);
    setWinLine(null);
    setPlaceVfx(null);
    setSeal(null);
    setHistory([]);
    setMoves([]);
    setUndoPending(false);
    setUndoCooldownUntilPly(0);
    setDrawPending(false);
    setDrawCooldownUntilPly(0);
    setStatusBanner(
      nextFirst
        ? '隨機抽籤：您執【黑子・先手】，請先落子（開局第一步限時 1 分鐘）'
        : `隨機抽籤：您執【白子・後手】，${oppName} 執黑先落子`
    );
    resetClocks();
    botPsych.resetPsychology();
    setGameOver(null);
  };

  // 15x15 intersection grid
  const pad = 24;
  const step = 22.5;
  const boardPx = pad * 2 + step * (GOMOKU_SIZE - 1);
  const getPt = (r: number, c: number) => ({ x: pad + c * step, y: pad + r * step });

  const starPoints = [
    { r: 3, c: 3 },
    { r: 3, c: 11 },
    { r: 7, c: 7 },
    { r: 11, c: 3 },
    { r: 11, c: 11 },
  ];

  return (
    <>
      <MatchLayout
        title="routes.match-gomoku"
        profile={profile}
        settings={settings}
        onToggleSound={onToggleSound}
        onBack={onBack}
        onAbort={onAbort}
        openingCountdown={{
          active: isOpeningFirstMove && !gameOver && !openingAbortedSide,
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
        moveLog={moves.map((m) => m.notation)}
        opponentStrip={
          <PlayerStrip
            nameLine={`${oppDisplayName}（執${aiColorLabel}${turn === aiSide ? ' · 思考中' : ''}）`}
            subLine={`${oppSubLinePrefix} · ${playerGoesFirst ? '後手' : '先手'}`}
            avatarUrl={oppAvatar}
            avatarAlt={oppName}
            clockText={formatClock(opponentClock)}
            turnClockText={formatClock(turnClock)}
            turnClockUrgent={isOpeningFirstMove ? turnClock <= 10 : turnClock <= 30}
            isOpeningClock={isOpeningFirstMove}
            isActiveTurn={turn === aiSide && !gameOver && !openingAbortedSide}
            badges={oppBadges}
          />
        }
        playerStrip={
          <PlayerStrip
            nameLine={`${profile.name}（執${playerColorLabel} · 第 ${moves.length + 1} 手 · ${
              turn === playerSide ? '輪到己方' : '等待對手'
            }）`}
            subLine={`${gameStats.rankTitle} · ${gameStats.elo} · ${playerGoesFirst ? '先手' : '後手'}`}
            avatarUrl={profile.avatarUrl}
            avatarAlt={profile.name}
            clockText={formatClock(playerClock)}
            turnClockText={formatClock(turnClock)}
            turnClockUrgent={isOpeningFirstMove ? turnClock <= 10 : turnClock <= 30}
            isOpeningClock={isOpeningFirstMove}
            isActiveTurn={turn === playerSide && !gameOver && !openingAbortedSide}
          />
        }
        actions={[
          {
            label: undoPending ? '請求悔棋中…' : '悔棋',
            icon: 'undo',
            variant: 'primary',
            disabled: isPractice
              ? history.length === 0 || turn !== playerSide || !!gameOver || !!openingAbortedSide
              : moves.length === 0 || !!gameOver || !!openingAbortedSide || undoPending,
            onClick: handleUndo,
          },
          {
            label: drawPending ? '提和中…' : '提和',
            icon: 'handshake',
            variant: 'neutral',
            disabled: !!gameOver || !!openingAbortedSide || drawPending,
            onClick: handleOfferDraw,
          },
          {
            label: '認輸',
            icon: 'flag',
            variant: 'danger',
            disabled: !!gameOver || !!openingAbortedSide,
            onClick: handleResign,
          },
        ]}
        board={
          <OrnateBoardFrame
            ariaLabel="五子棋棋盤"
            shaking={shaking}
            seal={seal}
            className={getBoardFitClass('gomoku', 'match')}
          >
            <svg
              viewBox={`0 0 ${boardPx} ${boardPx}`}
              className="w-full h-auto block rounded-xl"
              role="img"
              aria-label="五子棋十五路榧木棋盤"
            >
              <defs>
                <SharedVfxDefs prefix="gmk" />
                <filter id="gmk-shadow" x="-25%" y="-25%" width="150%" height="150%">
                  <feDropShadow dx="0" dy="1.8" stdDeviation="1.3" floodColor="#1E1308" floodOpacity="0.45" />
                </filter>
                <radialGradient id="gmk-black" cx="32%" cy="28%" r="68%">
                  <stop offset="0%" stopColor="#776552" />
                  <stop offset="32%" stopColor="#32271B" />
                  <stop offset="100%" stopColor="#0C0804" />
                </radialGradient>
                <radialGradient id="gmk-white" cx="32%" cy="28%" r="68%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="56%" stopColor="#F5EFE5" />
                  <stop offset="100%" stopColor="#B8A78D" />
                </radialGradient>
              </defs>

              <rect x="0" y="0" width={boardPx} height={boardPx} rx="8" fill={wood.base} />
              <rect
                x="7"
                y="7"
                width={boardPx - 14}
                height={boardPx - 14}
                rx="5"
                fill="none"
                stroke="#5C3D1A"
                strokeWidth="2"
              />
              <rect
                x="11"
                y="11"
                width={boardPx - 22}
                height={boardPx - 22}
                rx="3"
                fill="none"
                stroke="#C59852"
                strokeWidth="1"
              />

              {/* 15x15 Grid */}
              <g stroke="#4E381C" strokeWidth="0.95">
                {Array.from({ length: GOMOKU_SIZE }, (_, i) => {
                  const pos = pad + i * step;
                  return (
                    <g key={`gmk-l-${i}`}>
                      <line x1={pad} y1={pos} x2={boardPx - pad} y2={pos} />
                      <line x1={pos} y1={pad} x2={pos} y2={boardPx - pad} />
                    </g>
                  );
                })}
              </g>

              {/* 5 Star Points */}
              {starPoints.map((pt) => {
                const { x, y } = getPt(pt.r, pt.c);
                return (
                  <g key={`st-${pt.r}-${pt.c}`}>
                    <circle cx={x} cy={y} r="3" fill="#4E381C" />
                    <circle
                      cx={x}
                      cy={y}
                      r="4.8"
                      fill="none"
                      stroke="#A97E3D"
                      strokeWidth="0.7"
                      opacity="0.65"
                    />
                  </g>
                );
              })}

              {/* Stones & Hitboxes */}
              {board.map((row, r) =>
                row.map((stone, c) => {
                  const { x, y } = getPt(r, c);
                  const isWinStone = winLine?.some((p) => p.r === r && p.c === c);

                  return (
                    <g
                      key={`gmk-${r}-${c}`}
                      className={stone === null && turn === playerSide && !gameOver ? 'cursor-pointer' : ''}
                      onClick={() => handleIntersectionClick(r, c)}
                    >
                      <rect
                        x={x - step / 2}
                        y={y - step / 2}
                        width={step}
                        height={step}
                        fill="transparent"
                      />

                      {stone && (
                        <circle
                          cx={x}
                          cy={y}
                          r="9.8"
                          fill={stone === 'black' ? 'url(#gmk-black)' : 'url(#gmk-white)'}
                          stroke={isWinStone ? '#EF4444' : stone === 'white' ? '#B0A08A' : 'none'}
                          strokeWidth={isWinStone ? '2' : '0.6'}
                          filter="url(#gmk-shadow)"
                        />
                      )}
                    </g>
                  );
                })
              )}

              {/* Persistent High-Contrast Last-Placed Stone Beacon (vermilion for opponent, sapphire for player) */}
              {lastMove &&
                board[lastMove.r]?.[lastMove.c] &&
                !winLine?.some((p) => p.r === lastMove.r && p.c === lastMove.c) && (
                  <ActionBeaconSvg
                    key={`gmk-last-beacon-${lastMove.r}-${lastMove.c}-${moves.length}`}
                    x={getPt(lastMove.r, lastMove.c).x}
                    y={getPt(lastMove.r, lastMove.c).y}
                    radius={10}
                    isOpponent={board[lastMove.r]?.[lastMove.c] === aiSide}
                    showCenterDot
                  />
                )}

              {/* Crimson Warning Circles on Immediate Opponent 5-in-a-row Lethal Points */}
              {aiLethalPoints.map((pt, idx) => {
                const { x, y } = getPt(pt.r, pt.c);
                return (
                  <CheckThreatHaloSvg
                    key={`gmk-lethal-${idx}-${pt.r}-${pt.c}`}
                    x={x}
                    y={y}
                    prefix="gmk"
                    radius={11.5}
                    label="必擋!"
                    boardWidth={boardPx}
                    boardHeight={boardPx}
                  />
                );
              })}

              {/* Golden Calligraphic Winning Beam across the 5 stones */}
              {winLine && winLine.length >= 5 && (
                <g pointerEvents="none">
                  <line
                    x1={getPt(winLine[0].r, winLine[0].c).x}
                    y1={getPt(winLine[0].r, winLine[0].c).y}
                    x2={getPt(winLine[winLine.length - 1].r, winLine[winLine.length - 1].c).x}
                    y2={getPt(winLine[winLine.length - 1].r, winLine[winLine.length - 1].c).y}
                    stroke="#EF4444"
                    strokeWidth="6"
                    strokeLinecap="round"
                    opacity="0.45"
                  />
                  <line
                    x1={getPt(winLine[0].r, winLine[0].c).x}
                    y1={getPt(winLine[0].r, winLine[0].c).y}
                    x2={getPt(winLine[winLine.length - 1].r, winLine[winLine.length - 1].c).x}
                    y2={getPt(winLine[winLine.length - 1].r, winLine[winLine.length - 1].c).y}
                    stroke="#FFF6D6"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </g>
              )}

              {/* Placement / Winning VFX */}
              {placeVfx && (
                <g key={placeVfx.id} pointerEvents="none">
                  {placeVfx.winning ? (
                    <CaptureBurstSvg
                      x={getPt(placeVfx.pos.r, placeVfx.pos.c).x}
                      y={getPt(placeVfx.pos.r, placeVfx.pos.c).y}
                      prefix="gmk"
                      radius={24}
                      variant="gold"
                    />
                  ) : (
                    <RippleBurstSvg
                      x={getPt(placeVfx.pos.r, placeVfx.pos.c).x}
                      y={getPt(placeVfx.pos.r, placeVfx.pos.c).y}
                      prefix="gmk"
                      radius={14}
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
        gameType="gomoku"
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
