import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { hasSentBotFriendRequest, type BotPoolProfile } from '../../data/botPool';
import { useMatchOpponentIdentity } from '../../utils/practiceBot';
import { useBotPsychology } from '../../hooks/useBotPsychology';
import { useMatchClock } from '../../hooks/useMatchClock';
import {
  useActiveMatchPersistence,
  type PersistedClockSnapshot,
} from '../../utils/activeMatchPersistence';
import type { GameProfileStats, MatchRecord, ReviewMove, UserProfile, UserSettings } from '../../types';
import { evaluateBotDrawOffer } from '../../utils/botBehavior';
import { soundEngine } from '../../utils/sound';
import { pickBalancedPlayerGoesFirst } from '../../utils/turnRotation';
import {
  computeGoScore,
  createInitialGoBoard,
  evaluateGoBotAdvantage,
  formatGoCoord,
  getGroupAndLiberties,
  GO_SIZE,
  hashGoBoard,
  isGoBotSeverelyLost,
  isGoSideInAtari,
  pickAiGoMove,
  tryPlaceGoStone,
  type GoBoard,
  type GoPos,
  type GoSide,
  type GoTerritoryResult,
} from '../../games/goEngine';
import {
  ActionBeaconSvg,
  CaptureBurstSvg,
  FatalMoveWarningModal,
  getBoardFitClass,
  GoAtariGroupHaloSvg,
  OrnateBoardFrame,
  RippleBurstSvg,
  SharedVfxDefs,
  SubtleCaptureRippleSvg,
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

interface GoMatchProps {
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
    gameType: 'go';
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

interface GoBurstVfx {
  id: number;
  placed: GoPos;
  captured: GoPos[];
}

function checkAtariThreat(board: GoBoard, r: number, c: number, opp: 'black' | 'white'): boolean {
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < GO_SIZE && nc >= 0 && nc < GO_SIZE && board[nr][nc] === opp) {
      const grp = getGroupAndLiberties(board, nr, nc);
      if (grp.liberties === 1 && grp.stones.length >= 2) return true;
    }
  }
  return false;
}

export function GoMatch({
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
}: GoMatchProps) {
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
  } = useMatchOpponentIdentity('go', isPractice, matchedOpponent, gameStats.elo);

  const snap = (initialSnapshot ?? null) as {
    playerGoesFirst?: boolean;
    board?: GoBoard;
    turn?: 'black' | 'white';
    lastMove?: GoPos | null;
    koForbiddenHash?: string | null;
    prevHash?: string;
    blackCaptures?: number;
    whiteCaptures?: number;
    consecutivePasses?: number;
    moves?: ReviewMove[];
    statusBanner?: string | null;
  } | null;

  const [playerGoesFirst, setPlayerGoesFirst] = useState<boolean>(
    () => snap?.playerGoesFirst ?? initialPlayerFirst ?? pickBalancedPlayerGoesFirst('go')
  );
  const playerSide: GoSide = playerGoesFirst ? 'black' : 'white';
  const aiSide: GoSide = playerGoesFirst ? 'white' : 'black';
  const playerColorLabel = playerSide === 'black' ? '黑' : '白';
  const aiColorLabel = aiSide === 'black' ? '黑' : '白';

  const [board, setBoard] = useState<GoBoard>(() => snap?.board ?? createInitialGoBoard());
  const [turn, setTurn] = useState<GoSide>(() => snap?.turn ?? 'black');
  const [lastMove, setLastMove] = useState<GoPos | null>(() => snap?.lastMove ?? null);
  const [lastMoveId, setLastMoveId] = useState(0);
  const [koForbiddenHash, setKoForbiddenHash] = useState<string | null>(
    () => snap?.koForbiddenHash ?? null
  );
  const [prevHash, setPrevHash] = useState<string>(
    () => snap?.prevHash ?? hashGoBoard(createInitialGoBoard())
  );
  const [blackCaptures, setBlackCaptures] = useState(() => snap?.blackCaptures ?? 0);
  const [whiteCaptures, setWhiteCaptures] = useState(() => snap?.whiteCaptures ?? 0);
  const [consecutivePasses, setConsecutivePasses] = useState(() => snap?.consecutivePasses ?? 0);
  const [territoryView, setTerritoryView] = useState<GoTerritoryResult | null>(null);
  const [burstVfx, setBurstVfx] = useState<GoBurstVfx | null>(null);
  const [seal, setSeal] = useState<BattleSeal | null>(null);
  const [shaking, setShaking] = useState(false);
  const [fatalWarning, setFatalWarning] = useState<FatalWarningState | null>(null);
  const [moves, setMoves] = useState<ReviewMove[]>(() => snap?.moves ?? []);
  const [statusBanner, setStatusBanner] = useState<string | null>(() =>
    snap?.statusBanner !== undefined
      ? snap.statusBanner
      : playerGoesFirst
      ? '隨機抽籤：您執【黑子・先手】，請先落子（開局第一步限時 1 分鐘）'
      : `隨機抽籤：您執【白子・後手】，${oppName} 執黑先落子（白方貼目 6.5）`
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
  const drawTimerRef = useRef<number | null>(null);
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
      koForbiddenHash,
      prevHash,
      blackCaptures,
      whiteCaptures,
      consecutivePasses,
      moves,
      statusBanner,
    }),
    [
      playerGoesFirst,
      board,
      turn,
      lastMove,
      koForbiddenHash,
      prevHash,
      blackCaptures,
      whiteCaptures,
      consecutivePasses,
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

  const triggerBurst = useCallback((placed: GoPos, captured: GoPos[]) => {
    const id = Date.now() + Math.random();
    setBurstVfx({ id, placed, captured });
    if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
    vfxTimerRef.current = window.setTimeout(() => setBurstVfx(null), 780);
  }, []);

  const matchFinishedRef = useRef(false);

  const finishMatch = useCallback(
    (result: 'win' | 'loss' | 'draw', title: string, subtitle: string, moveList: ReviewMove[]) => {
      if (matchFinishedRef.current) return;
      matchFinishedRef.current = true;
      const { durationText, playerSeconds } = getElapsedMetrics();
      const record = recordFinishedMatch({
        gameType: 'go',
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
        gameType: 'go',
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
        finishMatch('win', '對手單步超時', `${oppName} 單步思考超過 2 分鐘，您獲勝！`, moves);
      }
      return;
    }
    if (timedOutSide === 'player') {
      finishMatch('loss', '超時判負', `${playerColorLabel}方讀秒超時`, moves);
    } else {
      finishMatch('win', '對手超時獲勝', `${oppName} 思考時間已耗盡`, moves);
    }
  }, [finishMatch, gameOver, moves, oppName, playerColorLabel, timedOutSide, timeoutReason]);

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
      finishMatch('win', '對手離線超時獲勝', `${oppName} 離開對局且逾時未歸，您獲勝！`, movesRef.current),
  });

  // Opponent Turn
  useEffect(() => {
    if (turn !== aiSide || gameOver || openingAbortedSide) return;

    const isCritical = isGoSideInAtari(board, aiSide) || moves.length >= 68;
    const plan = botPsych.planTurn({
      baseSkill: botSkill,
      botAdvantage: evaluateGoBotAdvantage(board, aiSide),
      severelyLost: isGoBotSeverelyLost(board, moves.length, aiSide),
      plyCount: moves.length,
      isCritical,
      opponentClockSec: clocksRef.current.opp,
      playerClockSec: clocksRef.current.player,
      allowDrawOffer: moves.length >= 44,
    });

    aiTimerRef.current = window.setTimeout(() => {
      if (plan.action === 'rage_quit_disconnect') {
        botPsych.triggerRageQuitDisconnect(plan.rageQuitCountdownSec ?? 22);
        return;
      }
      if (plan.action === 'resign') {
        finishMatch('win', '對手認輸！', `${oppName} 中盤投子認負`, moves);
        return;
      }
      if (plan.proposeDraw) {
        botPsych.triggerProposeDraw();
      }

      const aiMove = pickAiGoMove(
        board,
        koForbiddenHash,
        moves.length,
        plan.effectiveSkill,
        aiSide,
        consecutivePasses > 0
      );
      if (!aiMove) {
        const nextPasses = consecutivePasses + 1;
        const nextMoves: ReviewMove[] = [
          ...moves,
          { ply: moves.length + 1, notation: `${aiColorLabel} 虛手`, actor: 'opponent' },
        ];
        setMoves(nextMoves);
        setConsecutivePasses(nextPasses);
        if (nextPasses >= 2) {
          const score = computeGoScore(board);
          const blackWins = score.blackTotal > score.whiteTotal;
          const playerWins = playerSide === 'black' ? blackWins : !blackWins;
          finishMatch(
            playerWins ? 'win' : 'loss',
            blackWins ? '數子黑勝！' : '數子白勝！',
            `黑 ${score.blackTotal} 目 vs 白 ${score.whiteTotal} 目（含貼目 6.5）`,
            nextMoves
          );
          return;
        }
        setStatusBanner(`${oppName} 選擇虛手，輪到${playerColorLabel}方落子`);
        setTurn(playerSide);
        return;
      }

      const attempt = tryPlaceGoStone(board, aiMove.r, aiMove.c, aiSide, koForbiddenHash);
      if (!attempt.valid) {
        setTurn(playerSide);
        return;
      }

      const currentHash = hashGoBoard(board);
      setKoForbiddenHash(attempt.capturedCount === 1 ? currentHash : null);
      setPrevHash(attempt.boardHash);
      setBoard(attempt.board);
      setLastMove(aiMove);
      setLastMoveId((n) => n + 1);
      setConsecutivePasses(0);
      setTerritoryView(null);
      triggerBurst(aiMove, attempt.capturedPositions);

      const putPlayerInAtari = checkAtariThreat(attempt.board, aiMove.r, aiMove.c, playerSide);

      if (attempt.capturedCount > 0) {
        if (aiSide === 'white') {
          setWhiteCaptures((c) => c + attempt.capturedCount);
        } else {
          setBlackCaptures((c) => c + attempt.capturedCount);
        }
        if (attempt.capturedCount >= 3) {
          triggerShake();
          triggerSeal({
            title: `屠 龍 提 ×${attempt.capturedCount}`,
            subtitle: `${aiColorLabel}方落子 ${formatGoCoord(aiMove.r, aiMove.c)} 斬斷大龍`,
            tone: 'check',
          });
        }
        setStatusBanner(`${aiColorLabel}方提走${playerColorLabel}棋 ${attempt.capturedCount} 子`);
        soundEngine.play(attempt.capturedCount >= 3 ? 'check' : 'capture', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'go',
          boardTheme: settings.boardTheme,
        });
      } else if (putPlayerInAtari) {
        triggerSeal({
          title: '叫 吃',
          subtitle: `己方${playerColorLabel}棋僅餘一氣！`,
          tone: 'check',
        });
        setStatusBanner(`叫吃警告！${aiColorLabel}方緊逼，${playerColorLabel}棋危急`);
        soundEngine.play(settings.alertSound ? 'check' : 'move', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'go',
          boardTheme: settings.boardTheme,
        });
      } else {
        setStatusBanner(null);
        soundEngine.play('move', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'go',
          boardTheme: settings.boardTheme,
        });
      }

      const nextMoves: ReviewMove[] = [
        ...moves,
        {
          ply: moves.length + 1,
          notation: `${aiColorLabel} ${formatGoCoord(aiMove.r, aiMove.c)}`,
          actor: 'opponent',
        },
      ];
      setMoves(nextMoves);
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
    consecutivePasses,
    finishMatch,
    gameOver,
    oppName,
    koForbiddenHash,
    moves,
    openingAbortedSide,
    playerColorLabel,
    playerSide,
    settings.alertSound,
    settings.boardTheme,
    settings.soundEnabled,
    settings.soundStyle,
    settings.volume,
    triggerBurst,
    triggerSeal,
    triggerShake,
    turn,
  ]);

  const handleIntersectionClick = (r: number, c: number) => {
    if (turn !== playerSide || gameOver || openingAbortedSide) return;
    if (board[r][c] !== null) return;

    const attempt = tryPlaceGoStone(board, r, c, playerSide, koForbiddenHash);
    if (!attempt.valid) {
      triggerShake();
      soundEngine.play('check', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'go',
        boardTheme: settings.boardTheme,
      });
      setFatalWarning({
        title: '禁著警告：落子即死／違反劫爭',
        message: '如果落在此處您的棋子將直接無氣陣亡（或違反打劫禁著），系統已拒絕此動作，請重新落子！',
        detail: attempt.reason ?? '圍棋禁止自殺手（落子後整塊無氣且無法提走敵子）與打劫立即回提。',
      });
      setStatusBanner(attempt.reason ?? '無法落子');
      return;
    }

    setKoForbiddenHash(attempt.capturedCount === 1 ? prevHash : null);
    setPrevHash(attempt.boardHash);
    setBoard(attempt.board);
    setLastMove({ r, c });
    setLastMoveId((n) => n + 1);
    setConsecutivePasses(0);
    setTerritoryView(null);
    triggerBurst({ r, c }, attempt.capturedPositions);

    const putAiInAtari = checkAtariThreat(attempt.board, r, c, aiSide);

    if (attempt.capturedCount > 0) {
      if (playerSide === 'black') {
        setBlackCaptures((cnt) => cnt + attempt.capturedCount);
      } else {
        setWhiteCaptures((cnt) => cnt + attempt.capturedCount);
      }
      if (attempt.capturedCount >= 3) {
        triggerShake();
        triggerSeal({
          title: `屠 龍 提 ×${attempt.capturedCount}`,
          subtitle: `${playerColorLabel}落 ${formatGoCoord(r, c)} 拔除${aiColorLabel}棋大龍`,
          tone: 'jade',
        });
      }
      setStatusBanner(`提走${aiColorLabel}棋 ${attempt.capturedCount} 子`);
      soundEngine.play(attempt.capturedCount >= 3 ? 'check' : 'capture', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'go',
        boardTheme: settings.boardTheme,
      });
    } else if (putAiInAtari) {
      triggerSeal({
        title: '叫 吃',
        subtitle: `${playerColorLabel}落 ${formatGoCoord(r, c)} 緊氣逼迫`,
        tone: 'royal',
      });
      setStatusBanner(`叫吃！${aiColorLabel}方僅餘一氣`);
      soundEngine.play('move', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'go',
        boardTheme: settings.boardTheme,
      });
    } else {
      setStatusBanner(null);
      soundEngine.play('move', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'go',
        boardTheme: settings.boardTheme,
      });
    }

    setMoves((prev) => [
      ...prev,
      { ply: prev.length + 1, notation: `${playerColorLabel} ${formatGoCoord(r, c)}`, actor: 'player' },
    ]);
    setTurn(aiSide);
  };

  const handlePass = () => {
    if (turn !== playerSide || gameOver || openingAbortedSide) return;
    const nextPasses = consecutivePasses + 1;
    const nextMoves: ReviewMove[] = [
      ...moves,
      { ply: moves.length + 1, notation: `${playerColorLabel} 虛手`, actor: 'player' },
    ];
    setMoves(nextMoves);
    setConsecutivePasses(nextPasses);
    soundEngine.play('click', {
      enabled: settings.soundEnabled,
      volume: settings.volume,
      style: settings.soundStyle,
      gameType: 'go',
      boardTheme: settings.boardTheme,
    });

    if (nextPasses >= 2) {
      const score = computeGoScore(board);
      const blackWins = score.blackTotal > score.whiteTotal;
      const playerWins = playerSide === 'black' ? blackWins : !blackWins;
      finishMatch(
        playerWins ? 'win' : 'loss',
        blackWins ? '終局數子：黑勝！' : '終局數子：白勝！',
        `黑 ${score.blackTotal} 目 vs 白 ${score.whiteTotal} 目（含貼目 6.5）`,
        nextMoves
      );
      return;
    }

    setStatusBanner(`己方虛手，輪到 ${oppName} 思考`);
    setTurn(aiSide);
  };

  const handleEstimateScore = () => {
    if (territoryView) {
      setTerritoryView(null);
      return;
    }
    const res = computeGoScore(board);
    setTerritoryView(res);
    soundEngine.play('click', {
      enabled: settings.soundEnabled,
      volume: settings.volume,
      style: settings.soundStyle,
      gameType: 'go',
      boardTheme: settings.boardTheme,
    });
  };

  const handleOfferDraw = () => {
    if (gameOver || drawPending) return;
    if (moves.length < 10) {
      setStatusBanner(`${oppName} 婉拒提和：開局尚未展開，請繼續對弈`);
      return;
    }
    if (moves.length < drawCooldownUntilPly) {
      setStatusBanner('對方剛婉拒和棋，請再行數步後再提和');
      return;
    }

    const botAdvantage = evaluateGoBotAdvantage(board, aiSide);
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
    finishMatch('loss', '己方投子認輸', '已結束本局十三路圍棋對弈', moves);
  };

  const handleReset = () => {
    matchFinishedRef.current = false;
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
    const nextFirst = pickBalancedPlayerGoesFirst('go', undefined, { rematchFrom: playerGoesFirst });
    setPlayerGoesFirst(nextFirst);
    const initial = createInitialGoBoard();
    setBoard(initial);
    setTurn('black');
    setLastMove(null);
    setKoForbiddenHash(null);
    setPrevHash(hashGoBoard(initial));
    setBlackCaptures(0);
    setWhiteCaptures(0);
    setConsecutivePasses(0);
    setTerritoryView(null);
    setBurstVfx(null);
    setSeal(null);
    setMoves([]);
    setDrawPending(false);
    setDrawCooldownUntilPly(0);
    setStatusBanner(
      nextFirst
        ? '隨機抽籤：您執【黑子・先手】，請先落子（開局第一步限時 1 分鐘）'
        : `隨機抽籤：您執【白子・後手】，${oppName} 執黑先落子（白方貼目 6.5）`
    );
    resetClocks();
    botPsych.resetPsychology();
    setGameOver(null);
  };

  const hoshiPoints = [
    { r: 3, c: 3 },
    { r: 3, c: 9 },
    { r: 6, c: 6 },
    { r: 9, c: 3 },
    { r: 9, c: 9 },
  ];

  const currentHand = moves.length + 1;
  const playerCaptures = playerSide === 'black' ? blackCaptures : whiteCaptures;
  const oppCaptures = aiSide === 'black' ? blackCaptures : whiteCaptures;

  // Find all player stone groups (size >= 2) currently in Atari (only 1 liberty left!)
  const atariGroups: GoPos[][] = [];
  if (!gameOver) {
    const seen = new Set<string>();
    for (let rr = 0; rr < GO_SIZE; rr++) {
      for (let cc = 0; cc < GO_SIZE; cc++) {
        if (board[rr][cc] !== playerSide) continue;
        const k = `${rr}-${cc}`;
        if (seen.has(k)) continue;
        const grp = getGroupAndLiberties(board, rr, cc);
        grp.stones.forEach((s) => seen.add(`${s.r}-${s.c}`));
        if (grp.liberties === 1 && grp.stones.length >= 2) {
          atariGroups.push(grp.stones);
        }
      }
    }
  }

  const extraNotices = [
    ...(territoryView
      ? (() => {
          const diff = Number((territoryView.blackTotal - territoryView.whiteTotal).toFixed(1));
          const leadStr =
            diff === 0
              ? '雙方平目'
              : diff > 0
              ? `黑領先 ${diff} 目`
              : `白領先 ${Math.abs(diff)} 目`;
          return [
            {
              id: 'go-territory',
              text: `點目：黑 ${territoryView.blackTotal} 目 · 白 ${territoryView.whiteTotal} 目（${leadStr}，含貼 6.5）`,
              icon: 'calculate',
              tone: 'accent' as const,
              onDismiss: () => setTerritoryView(null),
              dismissLabel: '隱藏點目',
            },
          ];
        })()
      : []),
    ...(botPsych.disconnectStatusBanner
      ? [
          {
            id: 'bot-disconnect',
            text: botPsych.disconnectStatusBanner,
            icon: 'wifi_off',
            tone: 'warning' as const,
          },
        ]
      : []),
  ];

  return (
    <>
      <MatchLayout
        title="routes.match-go"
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
        extraNotices={extraNotices}
        incomingDrawOffer={botPsych.incomingDrawOfferProps}
        externalOpponentBubble={botPsych.botBubble}
        moveLog={moves.map((m) => m.notation)}
        opponentStrip={
          <PlayerStrip
            nameLine={`${oppDisplayName}（執${aiColorLabel} · 提子 ${oppCaptures}${
              turn === aiSide ? ' · 思考中' : ''
            }）`}
            subLine={`${oppSubLinePrefix} · ${playerGoesFirst ? '後手' : '先手'}`}
            avatarUrl={oppAvatar}
            avatarAlt={oppName}
            badges={oppBadges}
            clockText={formatClock(opponentClock)}
            turnClockText={formatClock(turnClock)}
            turnClockUrgent={isOpeningFirstMove ? turnClock <= 10 : turnClock <= 30}
            isOpeningClock={isOpeningFirstMove}
            isActiveTurn={turn === aiSide && !gameOver && !openingAbortedSide}
          />
        }
        playerStrip={
          <PlayerStrip
            nameLine={`${profile.name}（執${playerColorLabel} · 第 ${currentHand} 手 · ${
              turn === playerSide ? '輪到己方' : '等待對手'
            }）`}
            subLine={`${gameStats.rankTitle} · ${gameStats.elo} · 提子 ${playerCaptures} · ${playerGoesFirst ? '先手' : '後手'}`}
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
            label: '虛手',
            icon: 'skip_next',
            variant: 'primary',
            disabled: turn !== playerSide || !!gameOver || !!openingAbortedSide,
            onClick: handlePass,
          },
          {
            label: territoryView ? '隱藏點目' : '點目',
            icon: 'calculate',
            variant: 'neutral',
            disabled: !!gameOver || !!openingAbortedSide,
            onClick: handleEstimateScore,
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
            ariaLabel="圍棋棋盤"
            shaking={shaking}
            seal={seal}
            className={getBoardFitClass('go', 'match')}
          >
            <svg
              viewBox="0 0 360 360"
              className="w-full h-auto block rounded-xl"
              role="img"
              aria-label="圍棋十三路華麗木質棋盤"
            >
              <defs>
                <SharedVfxDefs prefix="go" />
                <filter id="stone-shadow" x="-25%" y="-25%" width="150%" height="150%">
                  <feDropShadow dx="0" dy="2" stdDeviation="1.6" floodColor="#241A0B" floodOpacity="0.44" />
                </filter>
                <radialGradient id="stone-black" cx="32%" cy="28%" r="68%">
                  <stop offset="0%" stopColor="#776552" />
                  <stop offset="28%" stopColor="#352A1D" />
                  <stop offset="72%" stopColor="#1A130B" />
                  <stop offset="100%" stopColor="#0C0804" />
                </radialGradient>
                <radialGradient id="stone-white" cx="32%" cy="28%" r="68%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="48%" stopColor="#F8F2E9" />
                  <stop offset="84%" stopColor="#DDD0BD" />
                  <stop offset="100%" stopColor="#B5A48C" />
                </radialGradient>
                <pattern id="kaya-grain" width="120" height="40" patternUnits="userSpaceOnUse">
                  <rect width="120" height="40" fill={wood.base} />
                  <path
                    d="M0 9 Q30 7 65 10 T120 9"
                    fill="none"
                    stroke={wood.grainDark}
                    strokeWidth="1.2"
                    opacity="0.5"
                  />
                  <path
                    d="M0 24 Q45 27 80 23 T120 25"
                    fill="none"
                    stroke={wood.grainDark}
                    strokeWidth="1"
                    opacity="0.4"
                  />
                </pattern>
                <radialGradient id="go-spotlight" cx="44%" cy="40%" r="68%">
                  <stop offset="0%" stopColor="#FFF8EB" stopOpacity="0.22" />
                  <stop offset="68%" stopColor="#FFF8EB" stopOpacity="0" />
                  <stop offset="100%" stopColor="#241507" stopOpacity="0.24" />
                </radialGradient>
              </defs>

              <rect x="0" y="0" width="360" height="360" rx="8" fill="url(#kaya-grain)" />
              <rect x="0" y="0" width="360" height="360" rx="8" fill="url(#go-spotlight)" />
              <rect
                x="7"
                y="7"
                width="346"
                height="346"
                rx="5"
                fill="none"
                stroke="#5C3D1A"
                strokeWidth="2"
              />
              <rect
                x="11"
                y="11"
                width="338"
                height="338"
                rx="3"
                fill="none"
                stroke="#C59852"
                strokeWidth="1"
              />
              {/* Antique corner filigree */}
              <g fill="none" stroke="#5C3D1A" strokeWidth="1.3" strokeLinecap="round">
                <path d="M11 20 L20 20 L20 11" />
                <path d="M349 20 L340 20 L340 11" />
                <path d="M11 340 L20 340 L20 349" />
                <path d="M349 340 L340 340 L340 349" />
              </g>

              {/* 13x13 Grid */}
              <g stroke="#4E381C" strokeWidth="1">
                {Array.from({ length: GO_SIZE }, (_, i) => {
                  const pos = 24 + i * 26;
                  return (
                    <g key={`go-line-${i}`}>
                      <line x1="24" y1={pos} x2="336" y2={pos} />
                      <line x1={pos} y1="24" x2={pos} y2="336" />
                    </g>
                  );
                })}
              </g>

              {/* Star Points (Hoshi) with subtle brass ring */}
              <g>
                {hoshiPoints.map((pt) => (
                  <g key={`h-${pt.r}-${pt.c}`}>
                    <circle cx={24 + pt.c * 26} cy={24 + pt.r * 26} r="3.4" fill="#4E381C" />
                    <circle
                      cx={24 + pt.c * 26}
                      cy={24 + pt.r * 26}
                      r="5.2"
                      fill="none"
                      stroke="#A97E3D"
                      strokeWidth="0.7"
                      opacity="0.65"
                    />
                  </g>
                ))}
              </g>

              {/* Stones & Hitboxes */}
              {board.map((row, r) =>
                row.map((stone, c) => {
                  const cx = 24 + c * 26;
                  const cy = 24 + r * 26;
                  const isLast = lastMove?.r === r && lastMove?.c === c;
                  const terr = territoryView?.ownerGrid[r][c];

                  return (
                    <g
                      key={`go-${r}-${c}`}
                      className={stone === null && turn === playerSide && !gameOver ? 'cursor-pointer' : ''}
                      onClick={() => handleIntersectionClick(r, c)}
                    >
                      <rect x={cx - 13} y={cy - 13} width="26" height="26" fill="transparent" />

                      {stone && (
                        <g
                          key={isLast ? `stone-${lastMoveId}` : 'stone-static'}
                          className={isLast ? 'animate-piece-land' : ''}
                        >
                          {stone === 'black' ? (
                            <circle
                              cx={cx}
                              cy={cy}
                              r="11.5"
                              fill="url(#stone-black)"
                              filter="url(#stone-shadow)"
                            />
                          ) : (
                            <circle
                              cx={cx}
                              cy={cy}
                              r="11.5"
                              fill="url(#stone-white)"
                              stroke="#B0A08A"
                              strokeWidth="0.6"
                              filter="url(#stone-shadow)"
                            />
                          )}
                        </g>
                      )}

                      {territoryView && stone === null && terr === 'black' && (
                        <rect
                          x={cx - 4.2}
                          y={cy - 4.2}
                          width="8.4"
                          height="8.4"
                          rx="1.5"
                          fill="#1E160D"
                          stroke="#E5C07B"
                          strokeWidth="0.8"
                          opacity="0.82"
                        />
                      )}

                      {territoryView && stone === null && terr === 'white' && (
                        <rect
                          x={cx - 4.2}
                          y={cy - 4.2}
                          width="8.4"
                          height="8.4"
                          rx="1.5"
                          fill="#FFFFFF"
                          stroke="#8A6332"
                          strokeWidth="0.9"
                          opacity="0.94"
                        />
                      )}
                    </g>
                  );
                })
              )}

              {/* Persistent High-Contrast Last-Placed Stone Beacon (vermilion for opponent, sapphire for player) */}
              {lastMove && board[lastMove.r]?.[lastMove.c] && (
                <ActionBeaconSvg
                  key={`go-last-beacon-${lastMoveId}-${lastMove.r}-${lastMove.c}`}
                  x={24 + lastMove.c * 26}
                  y={24 + lastMove.r * 26}
                  radius={11.5}
                  isOpponent={board[lastMove.r]?.[lastMove.c] === aiSide}
                  showCenterDot
                />
              )}

              {/* Crimson Atari Warning Region covering EVERY stone in each endangered group */}
              {atariGroups.map((group, idx) => (
                <GoAtariGroupHaloSvg
                  key={`go-atari-grp-${idx}-${group[0].r}-${group[0].c}`}
                  stones={group.map((pt) => ({
                    r: pt.r,
                    c: pt.c,
                    x: 24 + pt.c * 26,
                    y: 24 + pt.r * 26,
                  }))}
                  prefix="go"
                  radius={12.5}
                  label="叫吃!"
                  boardWidth={360}
                  boardHeight={360}
                />
              ))}

              {/* Placement Ink-Gold Ripple & Subtle / Dramatic Capture Bursts */}
              {burstVfx && (
                <g key={burstVfx.id} pointerEvents="none">
                  <RippleBurstSvg
                    x={24 + burstVfx.placed.c * 26}
                    y={24 + burstVfx.placed.r * 26}
                    prefix="go"
                    radius={15}
                  />
                  {burstVfx.captured.map((pt, idx) =>
                    burstVfx.captured.length >= 3 ? (
                      <CaptureBurstSvg
                        key={`cap-${idx}-${pt.r}-${pt.c}`}
                        x={24 + pt.c * 26}
                        y={24 + pt.r * 26}
                        prefix="go"
                        radius={20}
                        variant="gold"
                      />
                    ) : (
                      <SubtleCaptureRippleSvg
                        key={`cap-${idx}-${pt.r}-${pt.c}`}
                        x={24 + pt.c * 26}
                        y={24 + pt.r * 26}
                        prefix="go"
                        radius={14}
                      />
                    )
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
        gameType="go"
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
