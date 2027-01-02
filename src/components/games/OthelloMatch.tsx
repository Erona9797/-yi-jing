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
  applyOthelloMove,
  cloneOthelloBoard,
  countOthelloDiscs,
  createInitialOthelloBoard,
  evaluateOthelloBotAdvantage,
  formatOthelloCoord,
  getLegalOthelloMoves,
  isOthelloBotSeverelyLost,
  isOthelloCorner,
  OTHELLO_SIZE,
  pickAiOthelloMove,
  type OthelloBoard,
  type OthelloPos,
  type OthelloSide,
} from '../../games/othelloEngine';
import {
  ActionBeaconSvg,
  CaptureBurstSvg,
  FatalMoveWarningModal,
  getBoardFitClass,
  OrnateBoardFrame,
  RippleBurstSvg,
  SharedVfxDefs,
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

interface OthelloMatchProps {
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
    gameType: 'othello';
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

export function OthelloMatch({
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
}: OthelloMatchProps) {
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
  } = useMatchOpponentIdentity('othello', isPractice, matchedOpponent, gameStats.elo);

  const snap = (initialSnapshot ?? null) as {
    playerGoesFirst?: boolean;
    board?: OthelloBoard;
    turn?: OthelloSide;
    lastMove?: OthelloPos | null;
    history?: { board: OthelloBoard; moves: ReviewMove[] }[];
    moves?: ReviewMove[];
    statusBanner?: string | null;
  } | null;

  const [playerGoesFirst, setPlayerGoesFirst] = useState<boolean>(
    () => snap?.playerGoesFirst ?? initialPlayerFirst ?? pickBalancedPlayerGoesFirst('othello')
  );
  const playerSide: OthelloSide = playerGoesFirst ? 'black' : 'white';
  const aiSide: OthelloSide = playerGoesFirst ? 'white' : 'black';
  const playerColorLabel = playerSide === 'black' ? '黑' : '白';
  const aiColorLabel = aiSide === 'black' ? '黑' : '白';

  const [board, setBoard] = useState<OthelloBoard>(
    () => snap?.board ?? createInitialOthelloBoard()
  );
  const [turn, setTurn] = useState<OthelloSide>(() => snap?.turn ?? 'black');
  const [lastMove, setLastMove] = useState<OthelloPos | null>(() => snap?.lastMove ?? null);
  const [lastFlipped, setLastFlipped] = useState<OthelloPos[]>([]);
  const [flipVfx, setFlipVfx] = useState<{
    id: number;
    placed: OthelloPos;
    flips: OthelloPos[];
    isCorner: boolean;
  } | null>(null);
  const [seal, setSeal] = useState<BattleSeal | null>(null);
  const [shaking, setShaking] = useState(false);
  const [fatalWarning, setFatalWarning] = useState<FatalWarningState | null>(null);
  const [history, setHistory] = useState<{ board: OthelloBoard; moves: ReviewMove[] }[]>(
    () => snap?.history ?? []
  );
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

  const triggerFlipVfx = useCallback(
    (placed: OthelloPos, flips: OthelloPos[], isCorner: boolean) => {
      const id = Date.now() + Math.random();
      setFlipVfx({ id, placed, flips, isCorner });
      if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
      vfxTimerRef.current = window.setTimeout(() => setFlipVfx(null), 740);
    },
    []
  );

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
        gameType: 'othello',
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
        gameType: 'othello',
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

  const commitTurn = useCallback(
    (
      side: OthelloSide,
      r: number,
      c: number,
      curBoard: OthelloBoard,
      curMoves: ReviewMove[],
      saveSnap: boolean
    ) => {
      const applied = applyOthelloMove(curBoard, r, c, side);
      if (!applied) return;

      if (saveSnap) {
        setHistory((prev) => [
          ...prev,
          { board: cloneOthelloBoard(curBoard), moves: [...curMoves] },
        ]);
      }

      const corner = isOthelloCorner(r, c);
      const sideLabel = side === 'black' ? '黑' : '白';
      const nextMoves: ReviewMove[] = [
        ...curMoves,
        {
          ply: curMoves.length + 1,
          notation: `${sideLabel} ${formatOthelloCoord(r, c)} (翻${applied.flips.length})`,
          actor: side === playerSide ? 'player' : 'opponent',
        },
      ];

      setBoard(applied.board);
      setMoves(nextMoves);
      setLastMove({ r, c });
      setLastFlipped(applied.flips);
      triggerFlipVfx({ r, c }, applied.flips, corner);

      if (corner) {
        triggerSeal({
          title: '奪 佔 金 角',
          subtitle: `${sideLabel}落 ${formatOthelloCoord(r, c)} 穩固角隅`,
          tone: 'jade',
        });
        soundEngine.play('royalFlip', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'othello',
          boardTheme: settings.boardTheme,
        });
      } else if (applied.flips.length >= 5) {
        triggerShake();
        triggerSeal({
          title: `逆 轉 翻 ×${applied.flips.length}`,
          subtitle: `${sideLabel}落 ${formatOthelloCoord(r, c)} 大幅翻盤`,
          tone: 'royal',
        });
        soundEngine.play('capture', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'othello',
          boardTheme: settings.boardTheme,
        });
      } else {
        soundEngine.play(applied.flips.length >= 3 ? 'capture' : 'move', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'othello',
          boardTheme: settings.boardTheme,
        });
      }

      const opp: OthelloSide = side === 'black' ? 'white' : 'black';
      const oppMoves = getLegalOthelloMoves(applied.board, opp);
      const selfMoves = getLegalOthelloMoves(applied.board, side);

      if (oppMoves.length === 0 && selfMoves.length === 0) {
        const counts = countOthelloDiscs(applied.board);
        const playerCount = counts[playerSide];
        const oppCount = counts[aiSide];
        const result =
          playerCount > oppCount
            ? 'win'
            : playerCount < oppCount
            ? 'loss'
            : 'draw';
        const title =
          counts.black > counts.white
            ? '終局結算：黑勝！'
            : counts.white > counts.black
            ? '終局結算：白勝！'
            : '雙方弈和！';
        finishMatch(
          result,
          title,
          `黑子 ${counts.black} 枚 vs 白子 ${counts.white} 枚`,
          nextMoves
        );
        return;
      }

      if (oppMoves.length === 0) {
        setStatusBanner(
          opp === aiSide
            ? `對手無合法落點，自動跳過！輪到${playerColorLabel}方繼續落子`
            : `己方無合法落點，自動跳過！輪到${aiColorLabel}方落子`
        );
        setTurn(side);
        return;
      }

      setStatusBanner(null);
      setTurn(opp);
    },
    [
      aiColorLabel,
      aiSide,
      finishMatch,
      playerColorLabel,
      playerSide,
      settings.boardTheme,
      settings.soundEnabled,
      settings.soundStyle,
      settings.volume,
      triggerFlipVfx,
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

  // Opponent Turn
  useEffect(() => {
    if (turn !== aiSide || gameOver || openingAbortedSide) return;
    const legalAi = getLegalOthelloMoves(board, aiSide);
    const discCounts = countOthelloDiscs(board);
    const isCritical =
      discCounts.empty <= 14 || legalAi.some((m) => isOthelloCorner(m.r, m.c));
    const plan = botPsych.planTurn({
      baseSkill: botSkill,
      botAdvantage: evaluateOthelloBotAdvantage(board, aiSide),
      severelyLost: isOthelloBotSeverelyLost(board, aiSide),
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
        finishMatch('win', '對手認輸獲勝', `${oppDisplayName} 見局面無力回天主動認輸`, moves);
        return;
      }
      if (plan.proposeDraw) {
        botPsych.triggerProposeDraw();
      }
      const mv = pickAiOthelloMove(board, plan.effectiveSkill, aiSide);
      if (!mv) {
        setTurn(playerSide);
        return;
      }
      commitTurn(aiSide, mv.r, mv.c, board, moves, false);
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
    commitTurn,
    finishMatch,
    gameOver,
    moves,
    openingAbortedSide,
    oppDisplayName,
    playerSide,
    turn,
  ]);

  const legalPlayerMoves =
    turn === playerSide && !gameOver && !openingAbortedSide
      ? getLegalOthelloMoves(board, playerSide)
      : [];
  const counts = countOthelloDiscs(board);
  const totalDiscs = Math.max(1, counts.black + counts.white);
  const blackPct = Math.round((counts.black / totalDiscs) * 100);

  const handleCellClick = (r: number, c: number) => {
    if (turn !== playerSide || gameOver || openingAbortedSide) return;
    const legal = legalPlayerMoves.find((m) => m.r === r && m.c === c);
    if (!legal) return;

    // Detect if this move allows Opponent to wipe out ALL Player discs next turn (instant defeat!)
    const sim = applyOthelloMove(board, r, c, playerSide);
    if (sim) {
      const oppReplies = getLegalOthelloMoves(sim.board, aiSide);
      const wipeoutNext = oppReplies.some((om) => {
        const afterOpp = applyOthelloMove(sim.board, om.r, om.c, aiSide);
        return afterOpp ? countOthelloDiscs(afterOpp.board)[playerSide] === 0 : false;
      });
      if (wipeoutNext) {
        triggerShake();
        soundEngine.play('check', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'othello',
          boardTheme: settings.boardTheme,
        });
        setFatalWarning({
          title: '勝負警報：落子於此將遭全滅！',
          message: `如果落在此處，對手下一手將翻光您所有${playerColorLabel}子直接獲勝，請重新移動！`,
          detail: '系統已偵測到此步將直接決定勝負，建議另擇安全落點保住棋子。',
          onConfirmAnyway: () => {
            setFatalWarning(null);
            commitTurn(playerSide, r, c, board, moves, true);
          },
        });
        return;
      }
    }

    commitTurn(playerSide, r, c, board, moves, true);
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
    setLastMove(null);
    setLastFlipped([]);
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

    const botAdvantage = evaluateOthelloBotAdvantage(board, aiSide);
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
    finishMatch('loss', '己方認輸', `認輸時黑 ${counts.black} : 白 ${counts.white}`, moves);
  };

  const handleReset = () => {
    matchFinishedRef.current = false;
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
    const nextFirst = pickBalancedPlayerGoesFirst('othello', undefined, { rematchFrom: playerGoesFirst });
    setPlayerGoesFirst(nextFirst);
    setBoard(createInitialOthelloBoard());
    setTurn('black');
    setLastMove(null);
    setLastFlipped([]);
    setFlipVfx(null);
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

  const cellSize = 40;
  const pad = 20;
  const boardPx = pad * 2 + cellSize * OTHELLO_SIZE;
  const getCenter = (r: number, c: number) => ({
    x: pad + c * cellSize + cellSize / 2,
    y: pad + r * cellSize + cellSize / 2,
  });

  const scoreTray = (
    <section
      aria-label="黑白棋即時盤面比數"
      className="bg-surface border border-line rounded-xl p-3 flex flex-col gap-2 shadow-sm"
    >
      <div className="flex items-center justify-between font-title text-title-sm tabular-nums">
        <span className="text-ink">黑子 {counts.black}</span>
        <span className="font-label text-label-sm text-ink-2">剩餘空位 {counts.empty}</span>
        <span className="text-ink">白子 {counts.white}</span>
      </div>
      <div className="w-full h-2.5 rounded-full bg-[#ECE3D3] border border-line overflow-hidden flex">
        <div
          className="h-full bg-[#241B12] transition-all duration-300"
          style={{ width: `${blackPct}%` }}
        />
        <div
          className="h-full bg-[#FFFDF8] transition-all duration-300 flex-1"
        />
      </div>
    </section>
  );

  return (
    <>
      <MatchLayout
        title="routes.match-othello"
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
        extraTray={scoreTray}
        opponentStrip={
          <PlayerStrip
            nameLine={`${oppDisplayName}（執${aiColorLabel} · ${counts[aiSide]} 枚${turn === aiSide ? ' · 思考中' : ''}）`}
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
            nameLine={`${profile.name}（執${playerColorLabel} · ${counts[playerSide]} 枚${
              turn === playerSide ? ' · 輪到己方' : ''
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
            ariaLabel="黑白棋棋盤"
            shaking={shaking}
            seal={seal}
            className={getBoardFitClass('othello', 'match')}
          >
            <svg
              viewBox={`0 0 ${boardPx} ${boardPx}`}
              className="w-full h-auto block rounded-xl"
              role="img"
              aria-label="黑白棋八乘八翡翠絨面棋盤"
            >
              <defs>
                <SharedVfxDefs prefix="oth" />
                <radialGradient id="oth-felt" cx="46%" cy="42%" r="70%">
                  <stop offset="0%" stopColor="#1E5F3E" />
                  <stop offset="68%" stopColor="#14452C" />
                  <stop offset="100%" stopColor="#0D2F1E" />
                </radialGradient>
                <radialGradient id="oth-black-disc" cx="32%" cy="28%" r="68%">
                  <stop offset="0%" stopColor="#6E655D" />
                  <stop offset="35%" stopColor="#2A2420" />
                  <stop offset="100%" stopColor="#0D0A08" />
                </radialGradient>
                <radialGradient id="oth-white-disc" cx="32%" cy="28%" r="68%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="56%" stopColor="#F5EFE3" />
                  <stop offset="100%" stopColor="#C1B299" />
                </radialGradient>
              </defs>

              {/* Mahogany outer rim + Emerald velvet surface */}
              <rect x="0" y="0" width={boardPx} height={boardPx} rx="8" fill="#3C2512" />
              <rect
                x={pad}
                y={pad}
                width={cellSize * OTHELLO_SIZE}
                height={cellSize * OTHELLO_SIZE}
                fill="url(#oth-felt)"
              />

              {/* Subtle golden corner accents on the 4 golden corners */}
              {[
                [0, 0],
                [0, 7],
                [7, 0],
                [7, 7],
              ].map(([r, c]) => (
                <rect
                  key={`corner-${r}-${c}`}
                  x={pad + c * cellSize + 1}
                  y={pad + r * cellSize + 1}
                  width={cellSize - 2}
                  height={cellSize - 2}
                  fill="#38BDF8"
                  fillOpacity="0.16"
                />
              ))}

              {/* Brass Grid Lines */}
              <g stroke="#C8A054" strokeWidth="1" opacity="0.72">
                {Array.from({ length: OTHELLO_SIZE + 1 }, (_, i) => (
                  <g key={`oth-g-${i}`}>
                    <line
                      x1={pad}
                      y1={pad + i * cellSize}
                      x2={pad + cellSize * OTHELLO_SIZE}
                      y2={pad + i * cellSize}
                    />
                    <line
                      x1={pad + i * cellSize}
                      y1={pad}
                      x2={pad + i * cellSize}
                      y2={pad + cellSize * OTHELLO_SIZE}
                    />
                  </g>
                ))}
              </g>

              {/* 4 Othello reference dots */}
              {[
                [2, 2],
                [2, 6],
                [6, 2],
                [6, 6],
              ].map(([r, c]) => (
                <circle
                  key={`od-${r}-${c}`}
                  cx={pad + c * cellSize}
                  cy={pad + r * cellSize}
                  r="2.4"
                  fill="#E4BE72"
                  opacity="0.75"
                />
              ))}

              {/* Discs & Legal Move Preview Nodes */}
              {board.map((row, r) =>
                row.map((disc, c) => {
                  const { x, y } = getCenter(r, c);
                  const legal = legalPlayerMoves.find((m) => m.r === r && m.c === c);

                  return (
                    <g
                      key={`oth-c-${r}-${c}`}
                      className={legal ? 'cursor-pointer' : ''}
                      onClick={() => handleCellClick(r, c)}
                    >
                      <rect
                        x={pad + c * cellSize}
                        y={pad + r * cellSize}
                        width={cellSize}
                        height={cellSize}
                        fill="transparent"
                      />

                      {disc && (
                        <g>
                          <ellipse cx={x + 1.4} cy={y + 2.8} rx="14.5" ry="14" fill="#06170E" opacity="0.52" />
                          <circle
                            cx={x}
                            cy={y}
                            r="14.5"
                            fill={disc === 'black' ? 'url(#oth-black-disc)' : 'url(#oth-white-disc)'}
                            stroke={disc === 'black' ? '#C89B54' : '#B79C71'}
                            strokeWidth="1.2"
                          />
                        </g>
                      )}

                      {legal && (
                        <g pointerEvents="none">
                          <circle
                            cx={x}
                            cy={y}
                            r="11.5"
                            fill="#38BDF8"
                            fillOpacity="0.22"
                            stroke="#38BDF8"
                            strokeWidth="1.6"
                            strokeDasharray="3 2"
                          />
                          <text
                            x={x}
                            y={y + 0.5}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="11"
                            fontWeight="700"
                            fill="#FFF3C8"
                          >
                            +{legal.flips.length}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })
              )}

              {/* Persistent Last-Move Beacon + Flipped-Disc Sweep Trajectory (vermilion for opponent, sapphire for player) */}
              {lastMove &&
                board[lastMove.r]?.[lastMove.c] &&
                (() => {
                  const isOppMove = board[lastMove.r]?.[lastMove.c] === aiSide;
                  const placedPt = getCenter(lastMove.r, lastMove.c);
                  const strokeCol = isOppMove ? '#FB923C' : '#38BDF8';
                  const casingCol = isOppMove ? '#431407' : '#0B2545';
                  return (
                    <g
                      key={`oth-last-trail-${lastMove.r}-${lastMove.c}-${moves.length}`}
                      pointerEvents="none"
                    >
                      {lastFlipped.map((pt, idx) => {
                        const fp = getCenter(pt.r, pt.c);
                        return (
                          <g key={`oth-fl-line-${idx}-${pt.r}-${pt.c}`}>
                            <line
                              x1={placedPt.x}
                              y1={placedPt.y}
                              x2={fp.x}
                              y2={fp.y}
                              stroke={casingCol}
                              strokeWidth="4.2"
                              strokeLinecap="round"
                              opacity="0.38"
                            />
                            <line
                              x1={placedPt.x}
                              y1={placedPt.y}
                              x2={fp.x}
                              y2={fp.y}
                              stroke={strokeCol}
                              strokeWidth="2.1"
                              strokeDasharray="5 3"
                              strokeLinecap="round"
                              opacity="0.88"
                            />
                            <circle
                              cx={fp.x}
                              cy={fp.y}
                              r="14.8"
                              fill="none"
                              stroke={strokeCol}
                              strokeWidth="1.9"
                              strokeDasharray="4 2.5"
                              opacity="0.9"
                            />
                          </g>
                        );
                      })}
                      <ActionBeaconSvg
                        x={placedPt.x}
                        y={placedPt.y}
                        radius={14.5}
                        isOpponent={isOppMove}
                        showCenterDot
                      />
                    </g>
                  );
                })()}

              {/* Flip & Corner VFX */}
              {flipVfx && (
                <g key={flipVfx.id} pointerEvents="none">
                  {flipVfx.isCorner || flipVfx.flips.length >= 5 ? (
                    <CaptureBurstSvg
                      x={getCenter(flipVfx.placed.r, flipVfx.placed.c).x}
                      y={getCenter(flipVfx.placed.r, flipVfx.placed.c).y}
                      prefix="oth"
                      radius={24}
                      variant="gold"
                    />
                  ) : (
                    <RippleBurstSvg
                      x={getCenter(flipVfx.placed.r, flipVfx.placed.c).x}
                      y={getCenter(flipVfx.placed.r, flipVfx.placed.c).y}
                      prefix="oth"
                      radius={18}
                    />
                  )}
                  {flipVfx.flips.map((pt, idx) => (
                    <SubtleCaptureRippleSvg
                      key={`fl-${idx}-${pt.r}-${pt.c}`}
                      x={getCenter(pt.r, pt.c).x}
                      y={getCenter(pt.r, pt.c).y}
                      prefix="oth"
                      radius={15}
                    />
                  ))}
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
        gameType="othello"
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
