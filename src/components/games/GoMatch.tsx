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
import { soundEngine } from '../../utils/sound';
import {
  computeGoScore,
  createInitialGoBoard,
  evaluateGoBotAdvantage,
  formatGoCoord,
  getGroupAndLiberties,
  GO_SIZE,
  hashGoBoard,
  isGoBotSeverelyLost,
  isGoWhiteInAtari,
  pickAiGoMove,
  tryPlaceGoStone,
  type GoBoard,
  type GoPos,
  type GoTerritoryResult,
} from '../../games/goEngine';
import {
  CaptureBurstSvg,
  CheckThreatHaloSvg,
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
    () => snap?.playerGoesFirst ?? initialPlayerFirst ?? Math.random() < 0.5
  );
  const [board, setBoard] = useState<GoBoard>(() => snap?.board ?? createInitialGoBoard());
  const [turn, setTurn] = useState<'black' | 'white'>(
    () => snap?.turn ?? (playerGoesFirst ? 'black' : 'white')
  );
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
      ? '隨機抽籤：您為【先手】，請先落子（單步限時 2 分鐘）'
      : `隨機抽籤：${oppName} 為【先手】，請等待對手落子`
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
  const wood = getBoardWoodColors(settings.boardTheme);

  const {
    playerClock: blackClock,
    opponentClock: whiteClock,
    turnClock,
    timedOutSide,
    timeoutReason,
    resetClocks,
    getElapsedMetrics,
    getClockSnapshot,
  } = useMatchClock({
    timeControl: settings.timeControl,
    isPlayerTurn: turn === 'black',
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
    finished: Boolean(gameOver),
    payload: persistedPayload,
    getClockSnapshot,
  });

  useEffect(() => {
    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
      if (sealTimerRef.current) window.clearTimeout(sealTimerRef.current);
      if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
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
    if (!timedOutSide || gameOver) return;
    if (timeoutReason === 'move') {
      if (timedOutSide === 'player') {
        finishMatch('loss', '單步超時判負', '單步思考超過 2 分鐘，依規則判負', moves);
      } else {
        finishMatch('win', '對手單步超時', `${oppName} 單步思考超過 2 分鐘，您獲勝！`, moves);
      }
      return;
    }
    if (timedOutSide === 'player') {
      finishMatch('loss', '超時判負', '黑方讀秒超時', moves);
    } else {
      finishMatch('win', '對手超時獲勝', `${oppName} 思考時間已耗盡`, moves);
    }
  }, [finishMatch, gameOver, moves, oppName, timedOutSide, timeoutReason]);

  const clocksRef = useRef({ player: blackClock, opp: whiteClock });
  clocksRef.current = { player: blackClock, opp: whiteClock };
  const movesRef = useRef(moves);
  movesRef.current = moves;

  const botPsych = useBotPsychology({
    botId: oppId ?? oppName,
    opponentName: oppName,
    isPractice,
    gameEnded: Boolean(gameOver),
    onAcceptDraw: () =>
      finishMatch('draw', '協議和棋', `雙方同意握手言和（共 ${movesRef.current.length} 手）`, movesRef.current),
    onRageQuitTimeout: () =>
      finishMatch('win', '對手離線超時獲勝', `${oppName} 離開對局且逾時未歸，您獲勝！`, movesRef.current),
  });

  // AI Turn (White)
  useEffect(() => {
    if (turn !== 'white' || gameOver) return;

    const isCritical = isGoWhiteInAtari(board) || moves.length >= 68;
    const plan = botPsych.planTurn({
      baseSkill: botSkill,
      botAdvantage: evaluateGoBotAdvantage(board),
      severelyLost: isGoBotSeverelyLost(board, moves.length),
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

      const aiMove = pickAiGoMove(board, koForbiddenHash, moves.length, plan.effectiveSkill);
      if (!aiMove) {
        const nextPasses = consecutivePasses + 1;
        const nextMoves: ReviewMove[] = [
          ...moves,
          { ply: moves.length + 1, notation: '白 虛手', actor: 'opponent' },
        ];
        setMoves(nextMoves);
        setConsecutivePasses(nextPasses);
        if (nextPasses >= 2) {
          const score = computeGoScore(board);
          const blackWins = score.blackTotal > score.whiteTotal;
          finishMatch(
            blackWins ? 'win' : 'loss',
            blackWins ? '數子黑勝！' : '數子白勝',
            `黑 ${score.blackTotal} 目 vs 白 ${score.whiteTotal} 目（含貼目 6.5）`,
            nextMoves
          );
          return;
        }
        setStatusBanner(`${oppName} 選擇虛手，輪到黑方落子`);
        setTurn('black');
        return;
      }

      const attempt = tryPlaceGoStone(board, aiMove.r, aiMove.c, 'white', koForbiddenHash);
      if (!attempt.valid) {
        setTurn('black');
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

      const putBlackInAtari = checkAtariThreat(attempt.board, aiMove.r, aiMove.c, 'black');

      if (attempt.capturedCount > 0) {
        setWhiteCaptures((c) => c + attempt.capturedCount);
        if (attempt.capturedCount >= 3) {
          triggerShake();
          triggerSeal({
            title: `屠 龍 提 ×${attempt.capturedCount}`,
            subtitle: `白方落子 ${formatGoCoord(aiMove.r, aiMove.c)} 斬斷大龍`,
            tone: 'check',
          });
        }
        setStatusBanner(`白方提走黑棋 ${attempt.capturedCount} 子`);
        soundEngine.play(attempt.capturedCount >= 3 ? 'check' : 'capture', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'go',
          boardTheme: settings.boardTheme,
        });
      } else if (putBlackInAtari) {
        triggerSeal({
          title: '叫 吃',
          subtitle: '己方黑棋僅餘一氣！',
          tone: 'check',
        });
        setStatusBanner('叫吃警告！白方緊逼，黑棋危急');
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
        { ply: moves.length + 1, notation: `白 ${formatGoCoord(aiMove.r, aiMove.c)}`, actor: 'opponent' },
      ];
      setMoves(nextMoves);
      setTurn('black');
    }, plan.delayMs);

    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, [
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
    if (turn !== 'black' || gameOver) return;
    if (board[r][c] !== null) return;

    const attempt = tryPlaceGoStone(board, r, c, 'black', koForbiddenHash);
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

    const putWhiteInAtari = checkAtariThreat(attempt.board, r, c, 'white');

    if (attempt.capturedCount > 0) {
      setBlackCaptures((cnt) => cnt + attempt.capturedCount);
      if (attempt.capturedCount >= 3) {
        triggerShake();
        triggerSeal({
          title: `屠 龍 提 ×${attempt.capturedCount}`,
          subtitle: `黑落 ${formatGoCoord(r, c)} 拔除白棋大龍`,
          tone: 'jade',
        });
      }
      setStatusBanner(`提走白棋 ${attempt.capturedCount} 子`);
      soundEngine.play(attempt.capturedCount >= 3 ? 'check' : 'capture', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'go',
        boardTheme: settings.boardTheme,
      });
    } else if (putWhiteInAtari) {
      triggerSeal({
        title: '叫 吃',
        subtitle: `黑落 ${formatGoCoord(r, c)} 緊氣逼迫`,
        tone: 'royal',
      });
      setStatusBanner('叫吃！白方僅餘一氣');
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
      { ply: prev.length + 1, notation: `黑 ${formatGoCoord(r, c)}`, actor: 'player' },
    ]);
    setTurn('white');
  };

  const handlePass = () => {
    if (turn !== 'black' || gameOver) return;
    const nextPasses = consecutivePasses + 1;
    const nextMoves: ReviewMove[] = [
      ...moves,
      { ply: moves.length + 1, notation: '黑 虛手', actor: 'player' },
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
      finishMatch(
        blackWins ? 'win' : 'loss',
        blackWins ? '終局數子：黑勝！' : '終局數子：白勝',
        `黑 ${score.blackTotal} 目 vs 白 ${score.whiteTotal} 目（含貼目 6.5）`,
        nextMoves
      );
      return;
    }

    setStatusBanner(`己方虛手，輪到 ${oppName} 思考`);
    setTurn('white');
  };

  const handleEstimateScore = () => {
    if (territoryView) {
      setTerritoryView(null);
      setStatusBanner(null);
      return;
    }
    const res = computeGoScore(board);
    setTerritoryView(res);
    setStatusBanner(
      `即時點目預估：黑 ${res.blackTotal} 目 / 白 ${res.whiteTotal} 目（含貼 6.5 目）`
    );
    soundEngine.play('click', {
      enabled: settings.soundEnabled,
      volume: settings.volume,
      style: settings.soundStyle,
      gameType: 'go',
      boardTheme: settings.boardTheme,
    });
  };

  const handleResign = () => {
    if (gameOver) return;
    finishMatch('loss', '己方投子認輸', '已結束本局十三路圍棋對弈', moves);
  };

  const handleReset = () => {
    matchFinishedRef.current = false;
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    const nextFirst = Math.random() < 0.5;
    setPlayerGoesFirst(nextFirst);
    const initial = createInitialGoBoard();
    setBoard(initial);
    setTurn(nextFirst ? 'black' : 'white');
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
    setStatusBanner(
      nextFirst
        ? '隨機抽籤：您為【先手】，請先落子（單步限時 2 分鐘）'
        : `隨機抽籤：${oppName} 為【先手】，請等待對手落子`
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

  // Find any Black stone group (size >= 2) currently in Atari (only 1 liberty left!)
  const atariMarkers: GoPos[] = [];
  if (!gameOver) {
    const seen = new Set<string>();
    for (let rr = 0; rr < GO_SIZE; rr++) {
      for (let cc = 0; cc < GO_SIZE; cc++) {
        if (board[rr][cc] !== 'black') continue;
        const k = `${rr}-${cc}`;
        if (seen.has(k)) continue;
        const grp = getGroupAndLiberties(board, rr, cc);
        grp.stones.forEach((s) => seen.add(`${s.r}-${s.c}`));
        if (grp.liberties === 1 && grp.stones.length >= 2) {
          atariMarkers.push(grp.stones[0]);
        }
      }
    }
  }

  return (
    <>
      <MatchLayout
        title="routes.match-go"
        profile={profile}
        settings={settings}
        onToggleSound={onToggleSound}
        onBack={onBack}
        onAbort={onAbort}
        statusBanner={botPsych.disconnectStatusBanner ?? statusBanner}
        incomingDrawOffer={botPsych.incomingDrawOfferProps}
        externalOpponentBubble={botPsych.botBubble}
        moveLog={moves.map((m) => m.notation)}
        opponentStrip={
          <PlayerStrip
            nameLine={`${oppDisplayName}（執白 · 提子 ${whiteCaptures}${
              turn === 'white' ? ' · 思考中' : ''
            }）`}
            subLine={`${oppSubLinePrefix} · ${playerGoesFirst ? '後手' : '先手'}`}
            avatarUrl={oppAvatar}
            avatarAlt={oppName}
            badges={oppBadges}
            clockText={formatClock(whiteClock)}
            turnClockText={formatClock(turnClock)}
            turnClockUrgent={turnClock <= 30}
            isActiveTurn={turn === 'white' && !gameOver}
          />
        }
        playerStrip={
          <PlayerStrip
            nameLine={`${profile.name}（第 ${currentHand} 手 · ${
              turn === 'black' ? '輪到黑方' : '等待對手'
            }）`}
            subLine={`${gameStats.rankTitle} · ${gameStats.elo} · 提子 ${blackCaptures} · ${playerGoesFirst ? '先手' : '後手'}`}
            avatarUrl={profile.avatarUrl}
            avatarAlt={profile.name}
            clockText={formatClock(blackClock)}
            turnClockText={formatClock(turnClock)}
            turnClockUrgent={turnClock <= 30}
            isActiveTurn={turn === 'black' && !gameOver}
          />
        }
        actions={[
          {
            label: '虛手',
            icon: 'skip_next',
            variant: 'primary',
            disabled: turn !== 'black' || !!gameOver,
            onClick: handlePass,
          },
          {
            label: territoryView ? '隱藏點目' : '點目',
            icon: 'calculate',
            variant: 'neutral',
            disabled: !!gameOver,
            onClick: handleEstimateScore,
          },
          {
            label: '認輸',
            icon: 'flag',
            variant: 'danger',
            disabled: !!gameOver,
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
                      className={stone === null && turn === 'black' && !gameOver ? 'cursor-pointer' : ''}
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

                      {/* Ornate Gilded Crimson Marker on Last Placed Stone */}
                      {isLast && stone && (
                        <g pointerEvents="none">
                          <circle
                            cx={cx}
                            cy={cy}
                            r="5.2"
                            fill="none"
                            stroke="#38BDF8"
                            strokeWidth="1.8"
                          />
                          <circle
                            cx={cx}
                            cy={cy}
                            r="2.6"
                            fill="#C4322B"
                            stroke="#FFF4DA"
                            strokeWidth="0.8"
                          />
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

              {/* Crimson Atari Warning Circles on Endangered Black Groups */}
              {atariMarkers.map((pt, idx) => (
                <CheckThreatHaloSvg
                  key={`go-atari-${idx}-${pt.r}-${pt.c}`}
                  x={24 + pt.c * 26}
                  y={24 + pt.r * 26}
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
