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
  applyCheckersMove,
  CHECKERS_SIZE,
  cloneCheckersBoard,
  countCheckersPieces,
  createInitialCheckersBoard,
  evaluateCheckersBotAdvantage,
  formatCheckersNotation,
  getAllLegalCheckersMoves,
  isCheckersBotSeverelyLost,
  pickAiCheckersMove,
  type CheckersBoard,
  type CheckersMove,
  type CheckersPos,
  type CheckersSide,
} from '../../games/checkersEngine';
import {
  CaptureBurstSvg,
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
  type BattleSeal,
  type FatalWarningState,
} from '../BoardEffects';
import {
  formatClock,
  MatchLayout,
  MatchResultModal,
  PlayerStrip,
} from '../MatchChrome';

interface CheckersMatchProps {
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
    gameType: 'checkers';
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

export function CheckersMatch({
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
}: CheckersMatchProps) {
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
  } = useMatchOpponentIdentity('checkers', isPractice, matchedOpponent, gameStats.elo);

  const snap = (initialSnapshot ?? null) as {
    playerGoesFirst?: boolean;
    board?: CheckersBoard;
    turn?: CheckersSide;
    lockedJumpPos?: CheckersPos | null;
    jumpCombo?: number;
    lastMove?: CheckersMove | null;
    history?: { board: CheckersBoard; moves: ReviewMove[] }[];
    moves?: ReviewMove[];
    statusBanner?: string | null;
  } | null;

  const [playerGoesFirst, setPlayerGoesFirst] = useState<boolean>(
    () => snap?.playerGoesFirst ?? initialPlayerFirst ?? pickBalancedPlayerGoesFirst('checkers')
  );
  const playerSide: CheckersSide = playerGoesFirst ? 'white' : 'black';
  const aiSide: CheckersSide = playerGoesFirst ? 'black' : 'white';
  const isFlipped = playerSide === 'black';
  const playerColorLabel = playerSide === 'white' ? '象牙白' : '烏木黑';
  const aiColorLabel = aiSide === 'white' ? '象牙白' : '烏木黑';

  const [board, setBoard] = useState<CheckersBoard>(
    () => snap?.board ?? createInitialCheckersBoard()
  );
  const [turn, setTurn] = useState<CheckersSide>(() => snap?.turn ?? 'white');
  const [selected, setSelected] = useState<CheckersPos | null>(null);
  const [lockedJumpPos, setLockedJumpPos] = useState<CheckersPos | null>(
    () => snap?.lockedJumpPos ?? null
  );
  const [jumpCombo, setJumpCombo] = useState(() => snap?.jumpCombo ?? 0);
  const [lastMove, setLastMove] = useState<CheckersMove | null>(() => snap?.lastMove ?? null);
  const [lastMoveId, setLastMoveId] = useState(0);
  const [lastJumpSegments, setLastJumpSegments] = useState<
    Array<{ from: CheckersPos; to: CheckersPos; isCapture: boolean; isOpponent: boolean; id: number }>
  >([]);
  const [impactVfx, setImpactVfx] = useState<{
    id: number;
    pos: CheckersPos;
    dramatic: boolean;
  } | null>(null);
  const [seal, setSeal] = useState<BattleSeal | null>(null);
  const [shaking, setShaking] = useState(false);
  const [fatalWarning, setFatalWarning] = useState<FatalWarningState | null>(null);
  const [history, setHistory] = useState<{ board: CheckersBoard; moves: ReviewMove[] }[]>(
    () => snap?.history ?? []
  );
  const [moves, setMoves] = useState<ReviewMove[]>(() => snap?.moves ?? []);
  const [statusBanner, setStatusBanner] = useState<string | null>(() =>
    snap?.statusBanner !== undefined
      ? snap.statusBanner
      : playerGoesFirst
      ? '隨機抽籤：您執【象牙白・先手】，請先落子（開局第一步限時 1 分鐘）'
      : `隨機抽籤：您執【烏木黑・後手】，${oppName} 執白先行`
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
      lockedJumpPos,
      jumpCombo,
      lastMove,
      history,
      moves,
      statusBanner,
    }),
    [
      playerGoesFirst,
      board,
      turn,
      lockedJumpPos,
      jumpCombo,
      lastMove,
      history,
      moves,
      statusBanner,
    ]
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
    sealTimerRef.current = window.setTimeout(() => setSeal(null), 1300);
  }, []);

  const triggerShake = useCallback(() => {
    setShaking(false);
    window.requestAnimationFrame(() => {
      setShaking(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShaking(false), 360);
    });
  }, []);

  const triggerImpact = useCallback((pos: CheckersPos, dramatic: boolean) => {
    const id = Date.now() + Math.random();
    setImpactVfx({ id, pos, dramatic });
    if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
    vfxTimerRef.current = window.setTimeout(() => setImpactVfx(null), 740);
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
        gameType: 'checkers',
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
        gameType: 'checkers',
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
      finishMatch('loss', '超時判負', '己方思考時間已耗盡', moves);
    } else {
      finishMatch('win', '對手超時獲勝', `${oppDisplayName} 思考時間已耗盡`, moves);
    }
  }, [finishMatch, gameOver, moves, oppDisplayName, timedOutSide, timeoutReason]);

  const executeMove = useCallback(
    (
      side: CheckersSide,
      mv: CheckersMove,
      curBoard: CheckersBoard,
      curMoves: ReviewMove[],
      comboSoFar: number,
      saveSnap: boolean
    ) => {
      if (saveSnap) {
        setHistory((prev) => [
          ...prev,
          { board: cloneCheckersBoard(curBoard), moves: [...curMoves] },
        ]);
      }

      const isPlayer = side === playerSide;
      const res = applyCheckersMove(curBoard, mv);
      const nextCombo = mv.captured ? comboSoFar + 1 : 0;
      const notation = formatCheckersNotation(mv);
      const nextMoves: ReviewMove[] = [
        ...curMoves,
        { ply: curMoves.length + 1, notation, actor: isPlayer ? 'player' : 'opponent' },
      ];

      setBoard(res.board);
      setMoves(nextMoves);
      setLastMove(mv);
      const nextTrailId = Date.now() + Math.floor(Math.random() * 1000);
      setLastMoveId((id) => id + 1);
      const seg = {
        from: mv.from,
        to: mv.to,
        isCapture: Boolean(mv.captured),
        isOpponent: !isPlayer,
        id: nextTrailId,
      };
      setLastJumpSegments((prev) => (comboSoFar > 0 ? [...prev, seg] : [seg]));

      const counts = countCheckersPieces(res.board);
      const opp: CheckersSide = side === 'white' ? 'black' : 'white';

      // Check win by wiping out all enemy pieces
      if ((opp === 'black' && counts.black === 0) || (opp === 'white' && counts.white === 0)) {
        triggerImpact(mv.to, true);
        triggerShake();
        triggerSeal({
          title: '全 殲 稱 王',
          subtitle: isPlayer ? '清場奪勝！' : '敵軍全殲己方棋子',
          tone: 'royal',
        });
        finishMatch(
          isPlayer ? 'win' : 'loss',
          isPlayer ? '國際跳棋大獲全勝！' : '棋子耗盡惜敗',
          isPlayer ? `成功清除 ${oppDisplayName} 全部棋子` : `${oppDisplayName} 全數跳吃己方棋子`,
          nextMoves
        );
        return;
      }

      if (res.canContinueJump) {
        triggerImpact(mv.captured ?? mv.to, false);
        setLockedJumpPos(mv.to);
        setSelected(isPlayer ? mv.to : null);
        setJumpCombo(nextCombo);
        setStatusBanner(
          isPlayer ? '可連續跳吃！請繼續以該棋子躍過敵子' : '對手發動連跳攻勢...'
        );
        soundEngine.play('capture', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'checkers',
          boardTheme: settings.boardTheme,
        });
        return;
      }

      // Turn finishes -> check if opponent has any legal moves
      const oppMoves = getAllLegalCheckersMoves(res.board, opp);
      if (oppMoves.length === 0) {
        triggerImpact(mv.to, true);
        triggerShake();
        triggerSeal({
          title: '困 殺 制 勝',
          subtitle: '對手無子可走',
          tone: 'royal',
        });
        finishMatch(
          isPlayer ? 'win' : 'loss',
          isPlayer ? '封鎖困殺獲勝！' : '無子可動惜敗',
          isPlayer ? `${oppDisplayName} 所有棋子均被封鎖無法移動` : '己方棋子已無合法路徑',
          nextMoves
        );
        return;
      }

      setLockedJumpPos(null);
      setSelected(null);
      setJumpCombo(0);

      if (res.crowned) {
        triggerImpact(mv.to, true);
        triggerSeal({
          title: '加 冕 成 王',
          subtitle: `${notation} 晉升雙向王棋`,
          tone: 'royal',
        });
        setStatusBanner(`${isPlayer ? '己方' : '對手'}棋子抵達底線加冕成王！`);
        soundEngine.play('royalFlip', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'checkers',
          boardTheme: settings.boardTheme,
        });
      } else if (nextCombo >= 2) {
        triggerImpact(mv.to, true);
        triggerShake();
        triggerSeal({
          title: `${nextCombo} 連 跳 奇 襲`,
          subtitle: `${notation} 橫掃敵陣`,
          tone: 'capture',
        });
        setStatusBanner(`精彩 ${nextCombo} 連跳吃子！`);
        soundEngine.play('capture', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'checkers',
          boardTheme: settings.boardTheme,
        });
      } else if (mv.captured) {
        triggerImpact(mv.captured, false);
        const oppMustJump = oppMoves.some((m) => Boolean(m.captured));
        setStatusBanner(opp === playerSide && oppMustJump ? '注意：輪到己方，依規則有吃必跳' : null);
        soundEngine.play('capture', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'checkers',
          boardTheme: settings.boardTheme,
        });
      } else {
        const oppMustJump = oppMoves.some((m) => Boolean(m.captured));
        setStatusBanner(opp === playerSide && oppMustJump ? '有吃必跳：請以標記棋子跳吃敵子' : null);
        soundEngine.play('move', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'checkers',
          boardTheme: settings.boardTheme,
        });
      }

      setTurn(opp);
    },
    [
      finishMatch,
      oppDisplayName,
      playerSide,
      settings.boardTheme,
      settings.soundEnabled,
      settings.soundStyle,
      settings.volume,
      triggerImpact,
      triggerSeal,
      triggerShake,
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

  // Opponent Turn (handles both single moves and multi-jump chain ticks)
  useEffect(() => {
    if (turn !== aiSide || gameOver || openingAbortedSide) return;
    let delayMs: number;
    let effectiveSkill = botSkill;
    let planAction: 'move' | 'resign' | 'rage_quit_disconnect' = 'move';
    let shouldOfferDraw = false;
    let rageQuitSec = 22;

    if (lockedJumpPos) {
      delayMs = isPractice ? 520 : Math.round(700 + Math.random() * 450);
    } else {
      const legalAi = getAllLegalCheckersMoves(board, aiSide, null);
      const pieceCounts = countCheckersPieces(board);
      const isCritical =
        legalAi.some((m) => Boolean(m.captured)) || pieceCounts.white + pieceCounts.black <= 8;
      const plan = botPsych.planTurn({
        baseSkill: botSkill,
        botAdvantage: evaluateCheckersBotAdvantage(board, aiSide),
        severelyLost: isCheckersBotSeverelyLost(board, aiSide),
        plyCount: moves.length,
        isCritical,
        opponentClockSec: clocksRef.current.opp,
        playerClockSec: clocksRef.current.player,
        allowDrawOffer: true,
      });
      delayMs = plan.delayMs;
      effectiveSkill = plan.effectiveSkill;
      planAction = plan.action;
      shouldOfferDraw = plan.proposeDraw;
      rageQuitSec = plan.rageQuitCountdownSec ?? 22;
    }

    aiTimerRef.current = window.setTimeout(() => {
      if (!lockedJumpPos && planAction === 'rage_quit_disconnect') {
        botPsych.triggerRageQuitDisconnect(rageQuitSec);
        return;
      }
      if (!lockedJumpPos && planAction === 'resign') {
        finishMatch('win', '對手認輸獲勝', `${oppDisplayName} 見子力懸殊主動認輸`, moves);
        return;
      }
      if (!lockedJumpPos && shouldOfferDraw) {
        botPsych.triggerProposeDraw();
      }
      const mv = pickAiCheckersMove(board, lockedJumpPos, effectiveSkill, aiSide);
      if (!mv) {
        finishMatch('win', '封鎖制勝！', `${oppDisplayName} 無子可動`, moves);
        return;
      }
      executeMove(aiSide, mv, board, moves, jumpCombo, false);
    }, delayMs);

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
    executeMove,
    finishMatch,
    gameOver,
    isPractice,
    jumpCombo,
    lockedJumpPos,
    moves,
    openingAbortedSide,
    oppDisplayName,
    turn,
  ]);

  const legalPlayerMoves =
    turn === playerSide && !gameOver && !openingAbortedSide
      ? getAllLegalCheckersMoves(board, playerSide, lockedJumpPos)
      : [];
  const mustCapture = legalPlayerMoves.some((m) => Boolean(m.captured));
  const selectedMoves = selected
    ? legalPlayerMoves.filter((m) => m.from.r === selected.r && m.from.c === selected.c)
    : [];

  const handleSquareClick = (r: number, c: number) => {
    if (turn !== playerSide || gameOver || openingAbortedSide) return;

    // 1. Click a legal destination for the selected piece
    const chosen = selectedMoves.find((m) => m.to.r === r && m.to.c === c);
    if (chosen) {
      // Check if moving our last piece walks straight into an immediate losing jump-capture
      const countsNow = countCheckersPieces(board);
      const myCount = playerSide === 'white' ? countsNow.white : countsNow.black;
      if (myCount === 1 && !lockedJumpPos) {
        const simRes = applyCheckersMove(board, chosen);
        const oppReplies = getAllLegalCheckersMoves(simRes.board, aiSide);
        const instantDeath = oppReplies.some((m) => Boolean(m.captured));
        if (instantDeath) {
          triggerShake();
          soundEngine.play('check', {
            enabled: settings.soundEnabled,
            volume: settings.volume,
            style: settings.soundStyle,
            gameType: 'checkers',
            boardTheme: settings.boardTheme,
          });
          setFatalWarning({
            title: '勝負警報：移動此步您將立即落敗！',
            message: '如果移動此步您僅存的棋子將立刻被對手跳吃出局，請重新移動！',
            detail: '請選擇能避開對手斜向跳吃路線的安全黑格。',
            onConfirmAnyway: () => {
              setFatalWarning(null);
              executeMove(playerSide, chosen, board, moves, jumpCombo, !lockedJumpPos);
            },
          });
          return;
        }
      }
      executeMove(playerSide, chosen, board, moves, jumpCombo, !lockedJumpPos);
      return;
    }

    // During a multi-jump chain, piece is locked
    if (lockedJumpPos) return;

    // 2. Select a player piece that has legal moves
    const clicked = board[r][c];
    if (clicked && clicked.side === playerSide) {
      const pieceMoves = legalPlayerMoves.filter((m) => m.from.r === r && m.from.c === c);
      if (pieceMoves.length === 0) {
        setStatusBanner(
          mustCapture ? '依國際跳棋規則「有吃必跳」，請選擇可跳吃的棋子！' : '該棋子目前無合法路徑'
        );
        return;
      }
      setSelected({ r, c });
      soundEngine.play('click', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'checkers',
        boardTheme: settings.boardTheme,
      });
    } else {
      setSelected(null);
    }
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
    setSelected(null);
    setLockedJumpPos(null);
    setJumpCombo(0);
    setLastMove(null);
    setLastJumpSegments([]);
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

    const botAdvantage = evaluateCheckersBotAdvantage(board, aiSide);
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
    finishMatch('loss', '己方認輸', '已結束本局國際跳棋對戰', moves);
  };

  const handleReset = () => {
    matchFinishedRef.current = false;
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
    const nextFirst = pickBalancedPlayerGoesFirst('checkers', undefined, { rematchFrom: playerGoesFirst });
    setPlayerGoesFirst(nextFirst);
    setBoard(createInitialCheckersBoard());
    setTurn('white');
    setSelected(null);
    setLockedJumpPos(null);
    setJumpCombo(0);
    setLastMove(null);
    setLastJumpSegments([]);
    setImpactVfx(null);
    setSeal(null);
    setHistory([]);
    setMoves([]);
    setUndoPending(false);
    setUndoCooldownUntilPly(0);
    setDrawPending(false);
    setDrawCooldownUntilPly(0);
    setStatusBanner(
      nextFirst
        ? '隨機抽籤：您執【象牙白・先手】，請先落子（開局第一步限時 1 分鐘）'
        : `隨機抽籤：您執【烏木黑・後手】，${oppName} 執白先行`
    );
    resetClocks();
    botPsych.resetPsychology();
    setGameOver(null);
  };

  const counts = countCheckersPieces(board);
  const playerCount = playerSide === 'white' ? counts.white : counts.black;
  const playerKings = playerSide === 'white' ? counts.whiteKings : counts.blackKings;
  const oppCount = aiSide === 'black' ? counts.black : counts.white;
  const oppKings = aiSide === 'black' ? counts.blackKings : counts.whiteKings;

  const cellSize = 40;
  const pad = 20;
  const boardPx = pad * 2 + cellSize * CHECKERS_SIZE;
  const toDisp = (idx: number) => (isFlipped ? CHECKERS_SIZE - 1 - idx : idx);
  const getCenter = (r: number, c: number) => ({
    x: pad + toDisp(c) * cellSize + cellSize / 2,
    y: pad + toDisp(r) * cellSize + cellSize / 2,
  });

  const forcedPieceKeys = new Set(
    mustCapture ? legalPlayerMoves.map((m) => `${m.from.r}-${m.from.c}`) : []
  );
  return (
    <>
      <MatchLayout
        title="routes.match-checkers"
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
            nameLine={`${oppDisplayName}（${aiColorLabel} · 餘 ${oppCount} 子${turn === aiSide ? ' · 思考中' : ''}）`}
            subLine={`${oppSubLinePrefix} · 王棋 ${oppKings} · ${playerGoesFirst ? '後手' : '先手'}`}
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
            nameLine={`${profile.name}（${playerColorLabel} · 餘 ${playerCount} 子${
              turn === playerSide ? ' · 輪到己方' : ''
            }）`}
            subLine={`${gameStats.rankTitle} · ${gameStats.elo} · 王棋 ${playerKings} · ${playerGoesFirst ? '先手' : '後手'}`}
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
            ariaLabel="國際跳棋棋盤"
            shaking={shaking}
            seal={seal}
            className={getBoardFitClass('checkers', 'match')}
          >
            <svg
              viewBox={`0 0 ${boardPx} ${boardPx}`}
              className="w-full h-auto block rounded-xl"
              role="img"
              aria-label="國際跳棋八乘八胡桃象牙棋盤"
            >
              <defs>
                <SharedVfxDefs prefix="chk" />
                <radialGradient id="chk-white-disc" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="58%" stopColor="#EFE1C6" />
                  <stop offset="100%" stopColor="#BDA176" />
                </radialGradient>
                <radialGradient id="chk-black-disc" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#655346" />
                  <stop offset="52%" stopColor="#2B211B" />
                  <stop offset="100%" stopColor="#120C09" />
                </radialGradient>
              </defs>

              {/* Mahogany border */}
              <rect x="0" y="0" width={boardPx} height={boardPx} rx="8" fill="#4B2E17" />

              {/* 8x8 Checkerboard */}
              {Array.from({ length: CHECKERS_SIZE }, (_, r) =>
                Array.from({ length: CHECKERS_SIZE }, (__, c) => {
                  const isDark = (r + c) % 2 === 1;
                  return (
                    <rect
                      key={`ck-sq-${r}-${c}`}
                      x={pad + toDisp(c) * cellSize}
                      y={pad + toDisp(r) * cellSize}
                      width={cellSize}
                      height={cellSize}
                      fill={isDark ? '#5C3A20' : '#F3E5CE'}
                      className={isDark ? 'cursor-pointer' : ''}
                      onClick={() => isDark && handleSquareClick(r, c)}
                    />
                  );
                })
              )}

              <rect
                x={pad}
                y={pad}
                width={cellSize * CHECKERS_SIZE}
                height={cellSize * CHECKERS_SIZE}
                fill="none"
                stroke="#D4A860"
                strokeWidth="1.6"
              />

              {/* Selection Halo */}
              {selected && (
                <RoyalSelectionHaloSvg
                  x={getCenter(selected.r, selected.c).x}
                  y={getCenter(selected.r, selected.c).y}
                  prefix="chk"
                  radius={18}
                />
              )}

              {/* Static Pieces */}
              {board.map((row, r) =>
                row.map((piece, c) => {
                  const { x, y } = getCenter(r, c);
                  const isSel = selected?.r === r && selected?.c === c;
                  const isJustMoved = Boolean(
                    lastMove && lastMove.to.r === r && lastMove.to.c === c
                  );

                  return (
                    <g key={`ck-cell-${r}-${c}`}>
                      {piece && !isJustMoved && (
                        <g
                          transform={`translate(${x}, ${isSel ? y - 3 : y})`}
                          className={piece.side === playerSide && turn === playerSide ? 'cursor-pointer' : ''}
                          onClick={() => handleSquareClick(r, c)}
                        >
                          {/* 3D shadow + ridged rim */}
                          <ellipse cx="1.2" cy="3.8" rx="15.5" ry="14.2" fill="#120904" opacity="0.45" />
                          <circle
                            cx="0"
                            cy="0"
                            r="15.2"
                            fill={piece.side === 'white' ? 'url(#chk-white-disc)' : 'url(#chk-black-disc)'}
                            stroke={piece.king ? '#F3C767' : piece.side === 'white' ? '#B59360' : '#856542'}
                            strokeWidth={piece.king ? '2.2' : '1.4'}
                          />
                          {/* Luxury concentric turned-wood ridges */}
                          <circle
                            cx="0"
                            cy="0"
                            r="11.2"
                            fill="none"
                            stroke={piece.side === 'white' ? '#CBB084' : '#6A5643'}
                            strokeWidth="1"
                            opacity="0.8"
                          />
                          <circle
                            cx="0"
                            cy="0"
                            r="7.4"
                            fill="none"
                            stroke={piece.side === 'white' ? '#D6BE96' : '#584635'}
                            strokeWidth="0.9"
                            opacity="0.7"
                          />
                          {piece.king && (
                            <text
                              y="0.8"
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize="14"
                              fill={piece.side === 'white' ? '#9C6B16' : '#F8D47C'}
                            >
                              ♛
                            </text>
                          )}
                        </g>
                      )}
                    </g>
                  );
                })
              )}

              {/* Just-Moved Sliding Checkers Piece rendered above all static pieces */}
              {lastMove &&
                (() => {
                  const movedPiece = board[lastMove.to.r]?.[lastMove.to.c];
                  if (!movedPiece) return null;
                  const fromCoord = getCenter(lastMove.from.r, lastMove.from.c);
                  const toCoord = getCenter(lastMove.to.r, lastMove.to.c);
                  const isSel = selected?.r === lastMove.to.r && selected?.c === lastMove.to.c;
                  return (
                    <g
                      transform={`translate(${toCoord.x}, ${isSel ? toCoord.y - 3 : toCoord.y})`}
                      className={
                        movedPiece.side === playerSide && turn === playerSide ? 'cursor-pointer' : ''
                      }
                      onClick={() => handleSquareClick(lastMove.to.r, lastMove.to.c)}
                    >
                      <SlidingPieceSvg
                        key={`chk-slide-${lastMoveId}`}
                        fromX={fromCoord.x}
                        fromY={fromCoord.y}
                        toX={toCoord.x}
                        toY={toCoord.y}
                        isCapture={Boolean(lastMove.captured)}
                      >
                        <ellipse cx="1.2" cy="3.8" rx="15.5" ry="14.2" fill="#120904" opacity="0.45" />
                        <circle
                          cx="0"
                          cy="0"
                          r="15.2"
                          fill={
                            movedPiece.side === 'white'
                              ? 'url(#chk-white-disc)'
                              : 'url(#chk-black-disc)'
                          }
                          stroke={
                            movedPiece.king
                              ? '#F3C767'
                              : movedPiece.side === 'white'
                              ? '#B59360'
                              : '#856542'
                          }
                          strokeWidth={movedPiece.king ? '2.2' : '1.4'}
                        />
                        <circle
                          cx="0"
                          cy="0"
                          r="11.2"
                          fill="none"
                          stroke={movedPiece.side === 'white' ? '#CBB084' : '#6A5643'}
                          strokeWidth="1"
                          opacity="0.8"
                        />
                        <circle
                          cx="0"
                          cy="0"
                          r="7.4"
                          fill="none"
                          stroke={movedPiece.side === 'white' ? '#D6BE96' : '#584635'}
                          strokeWidth="0.9"
                          opacity="0.7"
                        />
                        {movedPiece.king && (
                          <text
                            y="0.8"
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="14"
                            fill={movedPiece.side === 'white' ? '#9C6B16' : '#F8D47C'}
                          >
                            ♛
                          </text>
                        )}
                      </SlidingPieceSvg>
                    </g>
                  );
                })()}

              {/* High-contrast Move & Multi-Jump Trajectory rendered above pieces */}
              {lastJumpSegments.length > 0
                ? lastJumpSegments.map((seg, idx) => (
                    <MoveArcTrailSvg
                      key={`chk-seg-${seg.id}-${idx}`}
                      fromX={getCenter(seg.from.r, seg.from.c).x}
                      fromY={getCenter(seg.from.r, seg.from.c).y}
                      toX={getCenter(seg.to.r, seg.to.c).x}
                      toY={getCenter(seg.to.r, seg.to.c).y}
                      prefix={`chk${idx}`}
                      isCapture={seg.isCapture}
                      isOpponent={seg.isOpponent}
                    />
                  ))
                : lastMove && (
                    <MoveArcTrailSvg
                      key={`chk-trail-${lastMoveId}`}
                      fromX={getCenter(lastMove.from.r, lastMove.from.c).x}
                      fromY={getCenter(lastMove.from.r, lastMove.from.c).y}
                      toX={getCenter(lastMove.to.r, lastMove.to.c).x}
                      toY={getCenter(lastMove.to.r, lastMove.to.c).y}
                      prefix="chk"
                      isCapture={Boolean(lastMove.captured)}
                      isOpponent={board[lastMove.to.r]?.[lastMove.to.c]?.side === aiSide}
                    />
                  )}

              {/* Legal Move Nodes above pieces */}
              {selectedMoves.map((m) => {
                const { x, y } = getCenter(m.to.r, m.to.c);
                return (
                  <LegalTargetNodeSvg
                    key={`ck-leg-${m.to.r}-${m.to.c}`}
                    x={x}
                    y={y}
                    onClick={() => handleSquareClick(m.to.r, m.to.c)}
                  />
                );
              })}

              {/* Forced capture crimson-gold warning badges rendered ABOVE all pieces so zero text is covered */}
              {Array.from(forcedPieceKeys).map((key) => {
                const [rStr, cStr] = key.split('-');
                const r = Number(rStr);
                const c = Number(cStr);
                if (selected?.r === r && selected?.c === c) return null;
                const { x, y } = getCenter(r, c);
                return (
                  <CheckThreatHaloSvg
                    key={`ck-forced-${key}`}
                    x={x}
                    y={y}
                    prefix="chk"
                    radius={16.5}
                    label="必跳!"
                    boardWidth={boardPx}
                    boardHeight={boardPx}
                  />
                );
              })}

              {/* Capture / Crown VFX */}
              {impactVfx && (
                <g key={impactVfx.id} pointerEvents="none">
                  {impactVfx.dramatic ? (
                    <CaptureBurstSvg
                      x={getCenter(impactVfx.pos.r, impactVfx.pos.c).x}
                      y={getCenter(impactVfx.pos.r, impactVfx.pos.c).y}
                      prefix="chk"
                      radius={24}
                      variant="gold"
                    />
                  ) : (
                    <SubtleCaptureRippleSvg
                      x={getCenter(impactVfx.pos.r, impactVfx.pos.c).x}
                      y={getCenter(impactVfx.pos.r, impactVfx.pos.c).y}
                      prefix="chk"
                      radius={16}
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
        gameType="checkers"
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
