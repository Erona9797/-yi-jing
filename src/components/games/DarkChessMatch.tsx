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
  computeBotThinkDelayMs,
  evaluateBotDrawOffer,
} from '../../utils/botBehavior';
import type { GameProfileStats, MatchRecord, ReviewMove, UserProfile, UserSettings } from '../../types';
import { soundEngine } from '../../utils/sound';
import { pickBalancedPlayerGoesFirst } from '../../utils/turnRotation';
import { evaluateDarkChessLive } from '../../utils/liveEvaluation';
import {
  cloneDcBoard,
  countDcSidePieces,
  createInitialDarkChessBoard,
  evaluateDarkChessBotAdvantage,
  getAllDcActions,
  getDcLegalTargets,
  isAnyDcPieceThreatened,
  isDcBotSeverelyLost,
  pickSmartDcAction,
  type DcBoard,
  type DcPiece,
  type DcPos,
  type DcSide,
} from '../../games/darkChessEngine';
import {
  ActionBeaconSvg,
  CaptureBurstSvg,
  CaptureReticleSvg,
  CheckThreatHaloSvg,
  FatalMoveWarningModal,
  getBoardFitClass,
  LegalTargetNodeSvg,
  MoveArcTrailSvg,
  OrnateBoardFrame,
  RippleBurstSvg,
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

interface DarkChessMatchProps {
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
    gameType: 'dark-chess';
    opponentUid?: string;
    opponentName: string;
    opponentRank: string;
    opponentElo?: number;
    opponentAvatar: string;
    result: 'win' | 'loss' | 'draw';
    totalMoves: number;
    duration: string;
    elapsedSeconds?: number;
    darkChessTripleMajor?: boolean;
    moves: ReviewMove[];
  }) => MatchRecord;
}

interface DcMoveTrail {
  id: number;
  from: DcPos;
  to: DcPos;
  isCapture: boolean;
  isOpponent?: boolean;
}

interface DcLastFlip {
  id: number;
  r: number;
  c: number;
  isOpponent: boolean;
}

interface DcCaptureVfx {
  id: number;
  x: number;
  y: number;
  captured: DcPiece;
  dramatic: boolean;
}

interface DcFlipVfx {
  id: number;
  r: number;
  c: number;
  x: number;
  y: number;
}

export function DarkChessMatch({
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
}: DarkChessMatchProps) {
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
  } = useMatchOpponentIdentity('dark-chess', isPractice, matchedOpponent, gameStats.elo);

  const snap = (initialSnapshot ?? null) as {
    playerGoesFirst?: boolean;
    board?: DcBoard;
    playerSide?: DcSide | null;
    turn?: 'player' | 'opponent';
    lastTrail?: DcMoveTrail | null;
    capturedByPlayer?: DcPiece[];
    capturedByOpp?: DcPiece[];
    moves?: ReviewMove[];
    quietPlies?: number;
    statusBanner?: string | null;
  } | null;

  const [playerGoesFirst, setPlayerGoesFirst] = useState<boolean>(
    () => snap?.playerGoesFirst ?? initialPlayerFirst ?? pickBalancedPlayerGoesFirst('dark-chess')
  );
  const [board, setBoard] = useState<DcBoard>(() => snap?.board ?? createInitialDarkChessBoard());
  const [playerSide, setPlayerSide] = useState<DcSide | null>(() => snap?.playerSide ?? null);
  const [turn, setTurn] = useState<'player' | 'opponent'>(
    () => snap?.turn ?? (playerGoesFirst ? 'player' : 'opponent')
  );
  const [selected, setSelected] = useState<DcPos | null>(null);
  const [legalTargets, setLegalTargets] = useState<DcPos[]>([]);
  const [hintPos, setHintPos] = useState<DcPos | null>(null);
  const [lastTrail, setLastTrail] = useState<DcMoveTrail | null>(() => snap?.lastTrail ?? null);
  const [lastFlip, setLastFlip] = useState<DcLastFlip | null>(null);
  const [captureVfx, setCaptureVfx] = useState<DcCaptureVfx | null>(null);
  const [flipVfx, setFlipVfx] = useState<DcFlipVfx | null>(null);
  const [seal, setSeal] = useState<BattleSeal | null>(null);
  const [shaking, setShaking] = useState(false);
  const [fatalWarning, setFatalWarning] = useState<FatalWarningState | null>(null);
  const [capturedByPlayer, setCapturedByPlayer] = useState<DcPiece[]>(
    () => snap?.capturedByPlayer ?? []
  );
  const [capturedByOpp, setCapturedByOpp] = useState<DcPiece[]>(() => snap?.capturedByOpp ?? []);
  const [moves, setMoves] = useState<ReviewMove[]>(() => snap?.moves ?? []);
  const [quietPlies, setQuietPlies] = useState(() => snap?.quietPlies ?? 0);
  const [statusBanner, setStatusBanner] = useState<string | null>(() =>
    snap?.statusBanner !== undefined
      ? snap.statusBanner
      : playerGoesFirst
      ? '隨機抽籤：您為【先手】，請翻開任一暗棋決定陣營（開局第一步限時 1 分鐘）'
      : `隨機抽籤：${oppName} 為【先手】，等待對手首翻決定陣營`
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
  const flipTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const endModalTimerRef = useRef<number | null>(null);
  const drawTimerRef = useRef<number | null>(null);
  const openingMajorFlipsRef = useRef<{ flips: number; majorHits: number; achieved: boolean }>({
    flips: 0,
    majorHits: 0,
    achieved: false,
  });
  const [finishing, setFinishing] = useState(false);
  const [drawPending, setDrawPending] = useState(false);
  const [drawCooldownUntilPly, setDrawCooldownUntilPly] = useState(0);
  const wood = getBoardWoodColors(settings.boardTheme);
  const oppSide: DcSide | null = playerSide ? (playerSide === 'red' ? 'black' : 'red') : null;

  const {
    playerClock,
    opponentClock: oppClock,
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
    isPlayerTurn: turn === 'player',
    active: !gameOver && !finishing,
    moves,
    sessionId: isPractice ? undefined : sessionId,
    initialClock: isPractice ? null : initialClock,
  });

  const persistedPayload = useMemo(
    () => ({
      playerGoesFirst,
      board,
      playerSide,
      turn,
      lastTrail,
      capturedByPlayer,
      capturedByOpp,
      moves,
      quietPlies,
      statusBanner,
    }),
    [
      playerGoesFirst,
      board,
      playerSide,
      turn,
      lastTrail,
      capturedByPlayer,
      capturedByOpp,
      moves,
      quietPlies,
      statusBanner,
    ]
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
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      if (endModalTimerRef.current) window.clearTimeout(endModalTimerRef.current);
      if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
    };
  }, []);

  const triggerSeal = useCallback((nextSeal: Omit<BattleSeal, 'id'>) => {
    const id = Date.now() + Math.random();
    setSeal({ ...nextSeal, id });
    if (sealTimerRef.current) window.clearTimeout(sealTimerRef.current);
    sealTimerRef.current = window.setTimeout(() => setSeal(null), 1320);
  }, []);

  const triggerShake = useCallback(() => {
    setShaking(false);
    window.requestAnimationFrame(() => {
      setShaking(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShaking(false), 360);
    });
  }, []);

  const triggerCaptureVfx = useCallback(
    (r: number, c: number, captured: DcPiece, dramatic: boolean) => {
      const id = Date.now() + Math.random();
      setCaptureVfx({ id, x: 36.5 + c * 41, y: 39.5 + r * 47, captured, dramatic });
      if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
      vfxTimerRef.current = window.setTimeout(() => setCaptureVfx(null), dramatic ? 950 : 520);
    },
    []
  );

  const triggerFlipVfx = useCallback((r: number, c: number) => {
    const id = Date.now() + Math.random();
    setFlipVfx({ id, r, c, x: 36.5 + c * 41, y: 39.5 + r * 47 });
    if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    flipTimerRef.current = window.setTimeout(() => setFlipVfx(null), 700);
  }, []);

  const matchFinishedRef = useRef(false);

  const finishMatch = useCallback(
    (result: 'win' | 'loss' | 'draw', title: string, subtitle: string, moveList: ReviewMove[]) => {
      if (matchFinishedRef.current) return;
      matchFinishedRef.current = true;
      if (drawTimerRef.current) {
        window.clearTimeout(drawTimerRef.current);
        drawTimerRef.current = null;
      }
      setDrawPending(false);
      const { durationText, playerSeconds } = getElapsedMetrics();
      const record = recordFinishedMatch({
        gameType: 'dark-chess',
        opponentUid: oppId,
        opponentName: oppName,
        opponentRank: oppRank,
        opponentElo: oppElo,
        opponentAvatar: oppAvatar,
        result,
        totalMoves: moveList.length,
        duration: durationText,
        elapsedSeconds: playerSeconds,
        darkChessTripleMajor: openingMajorFlipsRef.current.achieved,
        moves: moveList,
      });
      soundEngine.play(result === 'win' ? 'win' : result === 'draw' ? 'draw' : 'lose', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'dark-chess',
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
        finishMatch('loss', '單步超時判負', '單步思考超過 2 分鐘，依規則判負', moves);
      } else {
        finishMatch('win', '對手單步超時', `${oppName} 單步思考超過 2 分鐘，您獲勝！`, moves);
      }
      return;
    }
    if (timedOutSide === 'player') {
      finishMatch('loss', '思考超時', '己方時間已耗盡', moves);
    } else {
      finishMatch('win', '對手超時獲勝', `${oppName} 時間已耗盡`, moves);
    }
  }, [finishMatch, finishing, gameOver, moves, oppName, timedOutSide, timeoutReason]);

  const clocksRef = useRef({ player: playerClock, opp: oppClock });
  clocksRef.current = { player: playerClock, opp: oppClock };
  const movesRef = useRef(moves);
  movesRef.current = moves;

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

  // AI turn
  useEffect(() => {
    if (turn !== 'opponent' || gameOver || finishing || openingAbortedSide) return;

    // Opponent goes first on ply 0 before colors are assigned: flip a random unrevealed tile
    if (!oppSide || !playerSide) {
      const openingDelayMs = computeBotThinkDelayMs({
        isCritical: false,
        isPractice,
        moveCount: moves.length,
        botId: oppId ?? oppName,
      });
      aiTimerRef.current = window.setTimeout(() => {
        const hiddenCells: DcPos[] = [];
        for (let rr = 0; rr < 4; rr++) {
          for (let cc = 0; cc < 8; cc++) {
            const cell = board[rr][cc];
            if (cell && !cell.revealed) hiddenCells.push({ r: rr, c: cc });
          }
        }
        if (hiddenCells.length === 0) return;
        const pick = hiddenCells[Math.floor(Math.random() * hiddenCells.length)];
        const next = cloneDcBoard(board);
        const flipped = next[pick.r][pick.c]!;
        flipped.revealed = true;
        const nextOppSide: DcSide = flipped.side;
        const nextPlayerSide: DcSide = flipped.side === 'red' ? 'black' : 'red';
        setPlayerSide(nextPlayerSide);
        triggerFlipVfx(pick.r, pick.c);
        setLastTrail(null);
        setLastFlip({ id: Date.now() + Math.random(), r: pick.r, c: pick.c, isOpponent: true });
        triggerSeal({
          title: nextOppSide === 'red' ? '對手執紅先行' : '對手執黑先行',
          subtitle: `${oppName} 首翻 ${flipped.label}，您執${nextPlayerSide === 'red' ? '紅棋' : '黑棋'}`,
          tone: 'royal',
        });
        soundEngine.play('royalFlip', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'dark-chess',
          boardTheme: settings.boardTheme,
        });
        const notation = `翻開 ${flipped.side === 'red' ? '紅' : '黑'}${flipped.label} (${pick.r + 1},${pick.c + 1})`;
        setBoard(next);
        setMoves([...moves, { ply: moves.length + 1, notation, actor: 'opponent' }]);
        setQuietPlies(0);
        setStatusBanner(
          `${oppName} 首翻${flipped.side === 'red' ? '紅' : '黑'}${flipped.label}，您執${
            nextPlayerSide === 'red' ? '紅棋' : '黑棋'
          }，輪到您落子`
        );
        setTurn('player');
      }, openingDelayMs);
      return () => {
        if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
      };
    }

    const totalRemaining =
      countDcSidePieces(board, 'red') + countDcSidePieces(board, 'black');
    const isCritical = isAnyDcPieceThreatened(board, oppSide) || totalRemaining <= 10;
    const { advantage, hiddenCount } = evaluateDarkChessBotAdvantage(board, oppSide);
    const plan = botPsych.planTurn({
      baseSkill: botSkill,
      botAdvantage: advantage,
      severelyLost: isDcBotSeverelyLost(board, oppSide),
      plyCount: moves.length,
      isCritical,
      opponentClockSec: clocksRef.current.opp,
      playerClockSec: clocksRef.current.player,
      allowDrawOffer: hiddenCount < 10,
    });

    aiTimerRef.current = window.setTimeout(() => {
      if (plan.action === 'rage_quit_disconnect') {
        botPsych.triggerRageQuitDisconnect(plan.rageQuitCountdownSec ?? 22);
        return;
      }
      if (plan.action === 'resign') {
        finishMatch('win', '對手認輸！', `${oppName} 投子認負`, moves);
        return;
      }
      if (plan.proposeDraw) {
        botPsych.triggerProposeDraw();
      }

      const action = pickSmartDcAction(board, oppSide, plan.effectiveSkill);
      if (!action) {
        finishMatch('win', '暗棋獲勝！', '對手已無棋可走', moves);
        return;
      }

      const next = cloneDcBoard(board);
      let notation = '';

      let didFlipOrCapture = false;
      if (action.kind === 'flip') {
        didFlipOrCapture = true;
        const piece = next[action.from.r][action.from.c]!;
        piece.revealed = true;
        notation = `翻開 ${piece.side === 'red' ? '紅' : '黑'}${piece.label} (${action.from.r + 1},${action.from.c + 1})`;
        triggerFlipVfx(action.from.r, action.from.c);
        setLastTrail(null);
        setLastFlip({
          id: Date.now() + Math.random(),
          r: action.from.r,
          c: action.from.c,
          isOpponent: true,
        });
        if (piece.type === 'king') {
          triggerSeal({
            title: piece.side === 'red' ? '紅 帥 現 世' : '黑 將 臨 陣',
            subtitle: '主帥翻出，局勢驟變',
            tone: 'royal',
          });
          soundEngine.play('royalFlip', {
            enabled: settings.soundEnabled,
            volume: settings.volume,
            style: settings.soundStyle,
            gameType: 'dark-chess',
            boardTheme: settings.boardTheme,
          });
        } else {
          soundEngine.play('flip', {
            enabled: settings.soundEnabled,
            volume: settings.volume,
            style: settings.soundStyle,
            gameType: 'dark-chess',
            boardTheme: settings.boardTheme,
          });
        }
      } else if (action.to) {
        const mover = next[action.from.r][action.from.c]!;
        const cap = next[action.to.r][action.to.c];
        if (cap) didFlipOrCapture = true;
        next[action.to.r][action.to.c] = mover;
        next[action.from.r][action.from.c] = null;
        setLastFlip(null);
        setLastTrail({
          id: Date.now() + Math.random(),
          from: action.from,
          to: action.to,
          isCapture: !!cap,
          isOpponent: true,
        });

        const playerWiped = countDcSidePieces(next, playerSide) === 0;
        const playerStuck = !playerWiped && getAllDcActions(next, playerSide).length === 0;
        const isFinisher = playerWiped || playerStuck;

        if (cap) {
          setCapturedByOpp((prev) => [...prev, cap]);
          notation = `${mover.label}吃${cap.label} (${action.to.r + 1},${action.to.c + 1})`;
          const isKingSlain = cap.type === 'king';
          const isDramatic = isKingSlain || isFinisher;
          triggerCaptureVfx(action.to.r, action.to.c, cap, isDramatic);

          if (isDramatic) {
            triggerShake();
            const isRegicide = mover.type === 'pawn' && isKingSlain;
            triggerSeal({
              title: isFinisher
                ? '絕 殺 清 盤'
                : isRegicide
                ? '小 卒 弒 帥'
                : cap.side === 'red'
                ? '紅 帥 陣 亡'
                : '黑 將 陣 亡',
              subtitle: `對手 ${mover.label} 斬 ${cap.label}`,
              tone: 'check',
            });
            soundEngine.play('check', {
              enabled: settings.soundEnabled,
              volume: settings.volume,
              style: settings.soundStyle,
              gameType: 'dark-chess',
              boardTheme: settings.boardTheme,
            });
          } else {
            soundEngine.play('capture', {
              enabled: settings.soundEnabled,
              volume: settings.volume,
              style: settings.soundStyle,
              gameType: 'dark-chess',
              boardTheme: settings.boardTheme,
            });
          }
        } else {
          notation = `${mover.label}移至 (${action.to.r + 1},${action.to.c + 1})`;
          soundEngine.play('move', {
            enabled: settings.soundEnabled,
            volume: settings.volume,
            style: settings.soundStyle,
            gameType: 'dark-chess',
            boardTheme: settings.boardTheme,
          });
        }
      }

      const nextMoves: ReviewMove[] = [
        ...moves,
        { ply: moves.length + 1, notation, actor: 'opponent' },
      ];
      const nextQuiet = didFlipOrCapture ? 0 : quietPlies + 1;
      setBoard(next);
      setMoves(nextMoves);
      setQuietPlies(nextQuiet);
      setHintPos(null);

      if (countDcSidePieces(next, playerSide) === 0) {
        setFinishing(true);
        endModalTimerRef.current = window.setTimeout(() => {
          finishMatch('loss', '對局結束', `${oppName} 吃光了您所有棋子`, nextMoves);
        }, 1100);
        return;
      }
      if (getAllDcActions(next, playerSide).length === 0) {
        setFinishing(true);
        endModalTimerRef.current = window.setTimeout(() => {
          finishMatch('loss', '對局結束', '己方已無合法著法', nextMoves);
        }, 1100);
        return;
      }
      if (nextQuiet >= 50) {
        finishMatch('draw', '50 步和局', '連續 50 步未翻子亦未吃子，依暗棋規則判和', nextMoves);
        return;
      }
      setTurn('player');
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
    isPractice,
    oppId,
    oppName,
    finishMatch,
    finishing,
    gameOver,
    moves,
    openingAbortedSide,
    oppSide,
    playerSide,
    quietPlies,
    settings.boardTheme,
    settings.soundEnabled,
    settings.soundStyle,
    settings.volume,
    triggerCaptureVfx,
    triggerFlipVfx,
    triggerSeal,
    triggerShake,
    turn,
  ]);

  const handleSquareClick = (r: number, c: number) => {
    if (turn !== 'player' || gameOver || finishing || openingAbortedSide) return;
    setHintPos(null);

    const cell = board[r][c];
    const isTarget = legalTargets.some((t) => t.r === r && t.c === c);

    // Move or capture
    if (selected && isTarget) {
      const executePlayerMove = () => {
        const next = cloneDcBoard(board);
        const mover = next[selected.r][selected.c]!;
        const cap = next[r][c];
        next[r][c] = mover;
        next[selected.r][selected.c] = null;

        setLastFlip(null);
        setLastTrail({
          id: Date.now() + Math.random(),
          from: selected,
          to: { r, c },
          isCapture: !!cap,
          isOpponent: false,
        });

        const oppWiped = !!oppSide && countDcSidePieces(next, oppSide) === 0;
        const oppStuck = !!oppSide && !oppWiped && getAllDcActions(next, oppSide).length === 0;
        const isFinisher = oppWiped || oppStuck;
        const isKingSlain = cap?.type === 'king';
        const isDramatic = !!cap && (isKingSlain || isFinisher);

        if (cap) {
          setCapturedByPlayer((prev) => [...prev, cap]);
          triggerCaptureVfx(r, c, cap, isDramatic);
          if (isDramatic) {
            triggerShake();
            const isRegicide = mover.type === 'pawn' && isKingSlain;
            triggerSeal({
              title: isFinisher
                ? '絕 殺 清 盤'
                : isRegicide
                ? '奇 襲 弒 將'
                : cap.side === 'red'
                ? '斬 獲 紅 帥'
                : '斬 獲 黑 將',
              subtitle: `${mover.label} 斬落 ${cap.label}`,
              tone: 'check',
            });
          }
        }

        const notation = cap
          ? `${mover.label}吃${cap.label} (${r + 1},${c + 1})`
          : `${mover.label}移至 (${r + 1},${c + 1})`;
        const nextMoves: ReviewMove[] = [
          ...moves,
          { ply: moves.length + 1, notation, actor: 'player' },
        ];

        soundEngine.play(isDramatic ? 'check' : cap ? 'capture' : 'move', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'dark-chess',
          boardTheme: settings.boardTheme,
        });

        const nextQuiet = cap ? 0 : quietPlies + 1;
        setBoard(next);
        setMoves(nextMoves);
        setQuietPlies(nextQuiet);
        setSelected(null);
        setLegalTargets([]);
        setStatusBanner(cap ? `${mover.label}吃${cap.label}` : null);

        if (oppWiped) {
          setFinishing(true);
          endModalTimerRef.current = window.setTimeout(() => {
            finishMatch('win', '翻棋全殲勝！', '您成功吃光對手所有暗棋', nextMoves);
          }, 1100);
          return;
        }
        if (oppStuck) {
          setFinishing(true);
          endModalTimerRef.current = window.setTimeout(() => {
            finishMatch('win', '暗棋獲勝！', '對手已無棋可走', nextMoves);
          }, 1100);
          return;
        }
        if (nextQuiet >= 50) {
          finishMatch('draw', '50 步和局', '連續 50 步未翻子亦未吃子，依暗棋規則判和', nextMoves);
          return;
        }

        setTurn('opponent');
      };

      // Check if this move puts our King (帥/將) or our last surviving piece into immediate lethal capture!
      if (playerSide && oppSide) {
        const sim = cloneDcBoard(board);
        const mover = sim[selected.r][selected.c]!;
        sim[r][c] = mover;
        sim[selected.r][selected.c] = null;
        const oppAfter = getAllDcActions(sim, oppSide);
        const oppWipedAfter = countDcSidePieces(sim, oppSide) === 0;
        if (!oppWipedAfter) {
          // Find own revealed King position after move
          let myKingAfter: DcPos | null = null;
          for (let rr = 0; rr < 4; rr++) {
            for (let cc = 0; cc < 8; cc++) {
              const p = sim[rr][cc];
              if (p && p.revealed && p.side === playerSide && p.type === 'king') {
                myKingAfter = { r: rr, c: cc };
              }
            }
          }
          const kingSlainNext =
            myKingAfter &&
            oppAfter.some(
              (a) => a.kind === 'move' && a.to?.r === myKingAfter!.r && a.to?.c === myKingAfter!.c
            );
          const lastPieceSlainNext =
            countDcSidePieces(sim, playerSide) === 1 &&
            oppAfter.some((a) => a.kind === 'move' && a.to?.r === r && a.to?.c === c);

          if (lastPieceSlainNext || kingSlainNext) {
            triggerShake();
            soundEngine.play('check', {
              enabled: settings.soundEnabled,
              volume: settings.volume,
              style: settings.soundStyle,
              gameType: 'dark-chess',
              boardTheme: settings.boardTheme,
            });
            setFatalWarning({
              title: lastPieceSlainNext
                ? '勝負警報：移動此步您將全軍覆沒！'
                : '致命警告：主帥將立即陣亡！',
              message: lastPieceSlainNext
                ? '如果移動此步您最後一顆棋子將立即被吃掉而落敗，請重新移動！'
                : '如果移動此步您的主帥（帥／將）將立刻遭敵方小卒或砲斬殺，請重新移動！',
              detail: lastPieceSlainNext
                ? '系統偵測到對手下一手可直接吃掉您僅存的棋子。'
                : '暗棋中兵卒能吃將帥、砲可隔山打牛，請先避開危險或解除威脅。',
              onConfirmAnyway: () => {
                setFatalWarning(null);
                executePlayerMove();
              },
            });
            return;
          }
        }
      }

      executePlayerMove();
      return;
    }

    // Flip unrevealed piece
    if (cell && !cell.revealed) {
      const next = cloneDcBoard(board);
      const flipped = next[r][c]!;
      flipped.revealed = true;
      triggerFlipVfx(r, c);
      setLastTrail(null);
      setLastFlip({ id: Date.now() + Math.random(), r, c, isOpponent: false });

      let activePlayerSide = playerSide;
      if (!activePlayerSide) {
        activePlayerSide = flipped.side;
        setPlayerSide(activePlayerSide);
        setStatusBanner(
          `您首翻為${activePlayerSide === 'red' ? '紅棋（帥仕相俥傌炮兵）' : '黑棋（將士象車馬砲卒）'}`
        );
        triggerSeal({
          title: activePlayerSide === 'red' ? '執 紅 先 行' : '執 黑 先 行',
          subtitle: `首翻 ${flipped.label} 定陣營`,
          tone: 'royal',
        });
        soundEngine.play('royalFlip', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'dark-chess',
          boardTheme: settings.boardTheme,
        });
      } else if (flipped.type === 'king') {
        setStatusBanner(`${flipped.side === 'red' ? '紅帥' : '黑將'}現身棋盤！`);
        triggerSeal({
          title: flipped.side === 'red' ? '紅 帥 現 世' : '黑 將 臨 陣',
          subtitle: '御駕親征，威震全場',
          tone: 'royal',
        });
        soundEngine.play('royalFlip', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'dark-chess',
          boardTheme: settings.boardTheme,
        });
      } else {
        setStatusBanner(null);
        soundEngine.play('flip', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'dark-chess',
          boardTheme: settings.boardTheme,
        });
      }

      if (openingMajorFlipsRef.current.flips < 3) {
        openingMajorFlipsRef.current.flips += 1;
        if (flipped.side === activePlayerSide && flipped.rank >= 5) {
          openingMajorFlipsRef.current.majorHits += 1;
          if (openingMajorFlipsRef.current.majorHits === 3) {
            openingMajorFlipsRef.current.achieved = true;
            triggerSeal({
              title: '暗 棋 賭 神',
              subtitle: '開局連翻三顆己方大子！',
              tone: 'royal',
            });
          }
        }
      }

      const notation = `翻開 ${flipped.side === 'red' ? '紅' : '黑'}${flipped.label} (${r + 1},${c + 1})`;
      const nextMoves: ReviewMove[] = [
        ...moves,
        { ply: moves.length + 1, notation, actor: 'player' },
      ];

      setBoard(next);
      setMoves(nextMoves);
      setQuietPlies(0);
      setSelected(null);
      setLegalTargets([]);
      setTurn('opponent');
      return;
    }

    // Select own revealed piece
    if (cell && cell.revealed && playerSide && cell.side === playerSide) {
      if (selected && selected.r === r && selected.c === c) {
        setSelected(null);
        setLegalTargets([]);
      } else {
        setSelected({ r, c });
        setLegalTargets(getDcLegalTargets(board, r, c));
        soundEngine.play('click', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'dark-chess',
          boardTheme: settings.boardTheme,
        });
      }
      return;
    }

    setSelected(null);
    setLegalTargets([]);
  };

  const handleHint = () => {
    if (turn !== 'player' || gameOver || finishing) return;
    const side = playerSide ?? 'red';
    const rec = pickSmartDcAction(board, side);
    if (!rec) return;
    setHintPos(rec.to ?? rec.from);
    if (rec.kind === 'flip') {
      setStatusBanner(`錦囊妙計：建議翻開第 ${rec.from.r + 1} 列第 ${rec.from.c + 1} 格暗棋`);
    } else if (rec.captured) {
      setStatusBanner(
        `錦囊妙計：可用 ${board[rec.from.r][rec.from.c]?.label} 奇襲吃掉 ${rec.captured.label}`
      );
    } else {
      setStatusBanner(
        `錦囊妙計：調度 ${board[rec.from.r][rec.from.c]?.label} 避險進逼`
      );
    }
    soundEngine.play('click', {
      enabled: settings.soundEnabled,
      volume: settings.volume,
      style: settings.soundStyle,
      gameType: 'dark-chess',
      boardTheme: settings.boardTheme,
    });
  };

  const handleOfferDraw = () => {
    if (gameOver || finishing || drawPending) return;
    if (moves.length < 10 || !oppSide) {
      setStatusBanner(`${oppName} 婉拒提和：尚有大量暗棋未翻，請繼續翻弈`);
      return;
    }
    if (moves.length < drawCooldownUntilPly) {
      setStatusBanner('對方剛婉拒和棋，請再行數步後再提和');
      return;
    }

    const { advantage, hiddenCount } = evaluateDarkChessBotAdvantage(board, oppSide);
    const decision = evaluateBotDrawOffer({
      botAdvantage: advantage,
      plyCount: moves.length,
      botElo: oppElo,
      hiddenPieces: hiddenCount,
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
    if (gameOver || finishing) return;
    finishMatch('loss', '己方認輸', '已結束本局暗棋對戰', moves);
  };

  const handleReset = () => {
    matchFinishedRef.current = false;
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    if (endModalTimerRef.current) window.clearTimeout(endModalTimerRef.current);
    if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
    const nextFirst = pickBalancedPlayerGoesFirst('dark-chess', undefined, { rematchFrom: playerGoesFirst });
    setPlayerGoesFirst(nextFirst);
    setBoard(createInitialDarkChessBoard());
    setPlayerSide(null);
    setTurn(nextFirst ? 'player' : 'opponent');
    setSelected(null);
    setLegalTargets([]);
    setQuietPlies(0);
    setHintPos(null);
    setLastTrail(null);
    setLastFlip(null);
    setCaptureVfx(null);
    setFlipVfx(null);
    setDrawPending(false);
    setDrawCooldownUntilPly(0);
    setSeal(null);
    setFinishing(false);
    setCapturedByPlayer([]);
    setCapturedByOpp([]);
    setMoves([]);
    setStatusBanner(
      nextFirst
        ? '隨機抽籤：您為【先手】，請翻開任一暗棋決定陣營（開局第一步限時 1 分鐘）'
        : `隨機抽籤：${oppName} 為【先手】，等待對手首翻決定陣營`
    );
    resetClocks();
    botPsych.resetPsychology();
    openingMajorFlipsRef.current = { flips: 0, majorHits: 0, achieved: false };
    setGameOver(null);
  };

  const redCapturedLabels = [...capturedByPlayer, ...capturedByOpp]
    .filter((p) => p.side === 'red')
    .map((p) => p.label);
  const blackCapturedLabels = [...capturedByPlayer, ...capturedByOpp]
    .filter((p) => p.side === 'black')
    .map((p) => p.label);

  const playerSideText = playerSide
    ? playerSide === 'red'
      ? '執紅'
      : '執黑'
    : '待首翻';
  const oppSideText = oppSide ? (oppSide === 'red' ? '執紅' : '執黑') : '待定';

  // Detect if player's revealed King (帥/將) is currently threatened by an enemy piece
  let endangeredKingPos: DcPos | null = null;
  let kingThreatAttackers: DcPos[] = [];
  if (playerSide && oppSide && !gameOver) {
    for (let rr = 0; rr < 4; rr++) {
      for (let cc = 0; cc < 8; cc++) {
        const p = board[rr][cc];
        if (p && p.revealed && p.side === playerSide && p.type === 'king') {
          const attackers = getAllDcActions(board, oppSide)
            .filter((a) => a.kind === 'move' && a.to?.r === rr && a.to?.c === cc)
            .map((a) => a.from);
          if (attackers.length > 0) {
            endangeredKingPos = { r: rr, c: cc };
            kingThreatAttackers = attackers;
          }
        }
      }
    }
  }

  const liveEvaluation = useMemo(
    () => evaluateDarkChessLive(board, playerSide),
    [board, playerSide]
  );

  return (
    <>
      <MatchLayout
        title="routes.match-dark-chess"
        profile={profile}
        settings={settings}
        onToggleSound={onToggleSound}
        onBack={onBack}
        onAbort={onAbort}
        openingCountdown={{
          active: isOpeningFirstMove && !gameOver && !finishing && !openingAbortedSide,
          secondsLeft: turnClock,
          isPlayerTurn: turn === 'player',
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
        liveEvaluation={liveEvaluation}
        opponentStrip={
          <PlayerStrip
            nameLine={`${oppDisplayName}（${oppSideText}${turn === 'opponent' ? ' · 思考中' : ''}）`}
            subLine={`${oppSubLinePrefix} · ${playerGoesFirst ? '後手' : '先手'}`}
            avatarUrl={oppAvatar}
            avatarAlt={oppName}
            badges={oppBadges}
            clockText={formatClock(oppClock)}
            turnClockText={formatClock(turnClock)}
            turnClockUrgent={isOpeningFirstMove ? turnClock <= 10 : turnClock <= 30}
            isOpeningClock={isOpeningFirstMove}
            isActiveTurn={turn === 'opponent' && !gameOver && !finishing && !openingAbortedSide}
          />
        }
        playerStrip={
          <PlayerStrip
            nameLine={`${profile.name}（${playerSideText} · ${
              turn === 'player' ? '輪到己方' : '等待對手'
            }）`}
            subLine={`${gameStats.rankTitle} · ${gameStats.elo} · ${playerGoesFirst ? '先手' : '後手'}`}
            avatarUrl={profile.avatarUrl}
            avatarAlt={profile.name}
            clockText={formatClock(playerClock)}
            turnClockText={formatClock(turnClock)}
            turnClockUrgent={isOpeningFirstMove ? turnClock <= 10 : turnClock <= 30}
            isOpeningClock={isOpeningFirstMove}
            isActiveTurn={turn === 'player' && !gameOver && !finishing && !openingAbortedSide}
          />
        }
        extraTray={
          <section
            aria-label="已吃棋子"
            className="bg-surface border border-line rounded-xl px-gutter-md py-2 flex items-center justify-between gap-gutter-sm"
          >
            <span className="font-label text-label-md text-ink-2 shrink-0">已吃棋子</span>
            <div className="flex items-center gap-2 font-label text-label-md tabular-nums flex-wrap justify-end">
              <span className="text-danger">
                紅：{redCapturedLabels.length > 0 ? redCapturedLabels.join(' · ') : '無'}
              </span>
              <span aria-hidden="true" className="text-line">
                /
              </span>
              <span className="text-ink">
                黑：{blackCapturedLabels.length > 0 ? blackCapturedLabels.join(' · ') : '無'}
              </span>
            </div>
          </section>
        }
        actions={[
          {
            label: '長捉提示',
            icon: 'lightbulb',
            variant: 'primary',
            disabled: turn !== 'player' || !!gameOver || finishing || !!openingAbortedSide,
            onClick: handleHint,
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
            ariaLabel="暗棋棋盤"
            shaking={shaking}
            seal={seal}
            className={getBoardFitClass('dark-chess', 'match')}
          >
            <svg
              viewBox="0 0 360 220"
              className="w-full h-auto block rounded-xl"
              role="img"
              aria-label="翻棋暗棋4x8華麗立體木質棋盤"
            >
              <defs>
                <SharedVfxDefs prefix="dc" />
                <filter id="dc-soft-shadow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="1.7" />
                </filter>
                <pattern id="dc-wood-grain" width="120" height="60" patternUnits="userSpaceOnUse">
                  <rect width="120" height="60" fill={wood.base} />
                  <path
                    d="M0 10 Q35 6 70 11 T120 9 M0 28 Q45 33 85 27 T120 29 M0 48 Q25 44 70 49 T120 47"
                    fill="none"
                    stroke={wood.grainDark}
                    strokeWidth="1.1"
                    opacity="0.45"
                  />
                  <path
                    d="M0 19 Q30 22 75 18 T120 20"
                    fill="none"
                    stroke={wood.grainLight}
                    strokeWidth="0.6"
                    opacity="0.3"
                  />
                </pattern>
                <radialGradient id="dc-spotlight" cx="45%" cy="42%" r="65%">
                  <stop offset="0%" stopColor="#FFF8EB" stopOpacity="0.24" />
                  <stop offset="65%" stopColor="#FFF8EB" stopOpacity="0" />
                  <stop offset="100%" stopColor="#241507" stopOpacity="0.28" />
                </radialGradient>
                <linearGradient id="dc-side" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#7A562E" />
                  <stop offset="25%" stopColor="#C9A272" />
                  <stop offset="55%" stopColor="#9A7244" />
                  <stop offset="85%" stopColor="#573B1C" />
                  <stop offset="100%" stopColor="#6E4D27" />
                </linearGradient>
                <radialGradient id="dc-top" cx="32%" cy="28%" r="72%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="32%" stopColor="#FAF0DF" />
                  <stop offset="72%" stopColor="#DEC6A2" />
                  <stop offset="100%" stopColor="#B8976B" />
                </radialGradient>
                <radialGradient id="dc-back-top" cx="32%" cy="28%" r="72%">
                  <stop offset="0%" stopColor="#C49357" />
                  <stop offset="40%" stopColor="#8A5E30" />
                  <stop offset="85%" stopColor="#543617" />
                  <stop offset="100%" stopColor="#3D260E" />
                </radialGradient>
                <linearGradient id="dc-back-side" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#3D260E" />
                  <stop offset="28%" stopColor="#7D5429" />
                  <stop offset="68%" stopColor="#38220C" />
                  <stop offset="100%" stopColor="#241507" />
                </linearGradient>

                <g id="dc-disc-back">
                  <ellipse
                    cx="2"
                    cy="4.2"
                    rx="16.2"
                    ry="15.2"
                    fill="#1A0E04"
                    opacity="0.46"
                    filter="url(#dc-soft-shadow)"
                  />
                  <path
                    d="M-16 0 A16 15 0 0 0 16 0 L16 3.5 A16 15 0 0 1 -16 3.5 Z"
                    fill="url(#dc-back-side)"
                  />
                  <ellipse cx="0" cy="0" rx="16" ry="15" fill="url(#dc-back-top)" />
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="12.2"
                    ry="11.4"
                    fill="none"
                    stroke="#F1CF86"
                    strokeWidth="1.1"
                    opacity="0.78"
                  />
                  <path
                    d="M0 -5.8 L1.8 -1.8 L5.8 0 L1.8 1.8 L0 5.8 L-1.8 1.8 L-5.8 0 L-1.8 -1.8 Z"
                    fill="#F3D186"
                    opacity="0.86"
                  />
                </g>
                <g id="dc-disc-black">
                  <ellipse
                    cx="2"
                    cy="4.2"
                    rx="16.2"
                    ry="15.2"
                    fill="#1A0E04"
                    opacity="0.44"
                    filter="url(#dc-soft-shadow)"
                  />
                  <path
                    d="M-16 0 A16 15 0 0 0 16 0 L16 3.5 A16 15 0 0 1 -16 3.5 Z"
                    fill="url(#dc-side)"
                  />
                  <ellipse cx="0" cy="0" rx="16" ry="15" fill="url(#dc-top)" />
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="13.2"
                    ry="12.3"
                    fill="none"
                    stroke="#2B1E10"
                    strokeWidth="1.25"
                    opacity="0.8"
                  />
                  <ellipse
                    cx="0"
                    cy="-0.4"
                    rx="12.2"
                    ry="11.3"
                    fill="none"
                    stroke="#FFF4DA"
                    strokeWidth="0.65"
                    opacity="0.7"
                  />
                </g>
                <g id="dc-disc-red">
                  <ellipse
                    cx="2"
                    cy="4.2"
                    rx="16.2"
                    ry="15.2"
                    fill="#1A0E04"
                    opacity="0.44"
                    filter="url(#dc-soft-shadow)"
                  />
                  <path
                    d="M-16 0 A16 15 0 0 0 16 0 L16 3.5 A16 15 0 0 1 -16 3.5 Z"
                    fill="url(#dc-side)"
                  />
                  <ellipse cx="0" cy="0" rx="16" ry="15" fill="url(#dc-top)" />
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="13.2"
                    ry="12.3"
                    fill="none"
                    stroke="#9E2B25"
                    strokeWidth="1.25"
                    opacity="0.86"
                  />
                  <ellipse
                    cx="0"
                    cy="-0.4"
                    rx="12.2"
                    ry="11.3"
                    fill="none"
                    stroke="#FFF4DA"
                    strokeWidth="0.65"
                    opacity="0.7"
                  />
                </g>
              </defs>

              <rect x="0" y="0" width="360" height="220" rx="10" fill="url(#dc-wood-grain)" />
              <rect x="0" y="0" width="360" height="220" rx="10" fill="url(#dc-spotlight)" />
              <rect
                x="8"
                y="8"
                width="344"
                height="204"
                rx="6"
                fill="none"
                stroke="#5C3D1A"
                strokeWidth="2.2"
              />
              <rect
                x="12"
                y="12"
                width="336"
                height="196"
                rx="4"
                fill="none"
                stroke="#C59852"
                strokeWidth="1.15"
              />
              <g fill="none" stroke="#5C3D1A" strokeWidth="1.4" strokeLinecap="round">
                <path d="M12 22 L22 22 L22 12" />
                <path d="M348 22 L338 22 L338 12" />
                <path d="M12 198 L22 198 L22 208" />
                <path d="M348 198 L338 198 L338 208" />
              </g>

              <g stroke="#4E3416" strokeWidth="1.2">
                <line x1="16" y1="63" x2="344" y2="63" />
                <line x1="16" y1="110" x2="344" y2="110" />
                <line x1="16" y1="157" x2="344" y2="157" />
                {Array.from({ length: 7 }, (_, i) => (
                  <line key={`dc-v-${i}`} x1={57 + i * 41} y1="16" x2={57 + i * 41} y2="204" />
                ))}
              </g>

              {/* Selected Rotating Gold Filigree Halo */}
              {selected && (
                <RoyalSelectionHaloSvg
                  x={36.5 + selected.c * 41}
                  y={39.5 + selected.r * 47 - 2}
                  prefix="dc"
                  radius={20}
                />
              )}

              <g
                fontFamily="serif"
                fontWeight="700"
                fontSize="15.5"
                textAnchor="middle"
                dominantBaseline="central"
              >
                {board.map((row, r) =>
                  row.map((piece, c) => {
                    const cx = 36.5 + c * 41;
                    const cy = 39.5 + r * 47;
                    const isSel = selected?.r === r && selected?.c === c;
                    const isHint = hintPos?.r === r && hintPos?.c === c;
                    const isJustFlipped = flipVfx?.r === r && flipVfx?.c === c;
                    const isJustMoved = Boolean(
                      lastTrail && lastTrail.to.r === r && lastTrail.to.c === c && !isJustFlipped
                    );

                    return (
                      <g
                        key={`dc-${r}-${c}`}
                        className="cursor-pointer"
                        onClick={() => handleSquareClick(r, c)}
                      >
                        <rect
                          x={16 + c * 41}
                          y={16 + r * 47}
                          width="41"
                          height="47"
                          fill="transparent"
                        />

                        {isHint && (
                          <g pointerEvents="none">
                            <circle
                              cx={cx}
                              cy={cy}
                              r="22"
                              fill="url(#dc-vfx-gold)"
                              className="animate-danger-beacon"
                            />
                            <rect
                              x={18 + c * 41}
                              y={18 + r * 47}
                              width="37"
                              height="43"
                              rx="6"
                              fill="none"
                              stroke="#38BDF8"
                              strokeWidth="2.4"
                            />
                          </g>
                        )}

                        {piece && !piece.revealed && (
                          <use href="#dc-disc-back" x={cx} y={cy} />
                        )}

                        {piece && piece.revealed && !isJustMoved && (
                          <g
                            transform={`translate(${cx}, ${isSel ? cy - 3.5 : cy})`}
                            fill={piece.side === 'red' ? '#9E2B25' : '#1F150B'}
                          >
                            <g
                              key={isJustFlipped ? `flip-${flipVfx.id}` : 'idle'}
                              className={isJustFlipped ? 'animate-piece-flip' : ''}
                            >
                              <use
                                href={piece.side === 'red' ? '#dc-disc-red' : '#dc-disc-black'}
                              />
                              <text y="-0.5">{piece.label}</text>
                            </g>
                          </g>
                        )}
                      </g>
                    );
                  })
                )}

                {/* Just-Moved Sliding Piece rendered above all static pieces */}
                {lastTrail &&
                  (() => {
                    const isJustFlipped =
                      flipVfx?.r === lastTrail.to.r && flipVfx?.c === lastTrail.to.c;
                    const movedPiece = board[lastTrail.to.r]?.[lastTrail.to.c];
                    if (!movedPiece || !movedPiece.revealed || isJustFlipped) return null;
                    const fromX = 36.5 + lastTrail.from.c * 41;
                    const fromY = 39.5 + lastTrail.from.r * 47;
                    const toX = 36.5 + lastTrail.to.c * 41;
                    const toY = 39.5 + lastTrail.to.r * 47;
                    const isSel =
                      selected?.r === lastTrail.to.r && selected?.c === lastTrail.to.c;
                    return (
                      <g
                        transform={`translate(${toX}, ${isSel ? toY - 3.5 : toY})`}
                        className="cursor-pointer"
                        onClick={() => handleSquareClick(lastTrail.to.r, lastTrail.to.c)}
                        fill={movedPiece.side === 'red' ? '#9E2B25' : '#1F150B'}
                      >
                        <SlidingPieceSvg
                          key={`dc-slide-${lastTrail.id}`}
                          fromX={fromX}
                          fromY={fromY}
                          toX={toX}
                          toY={toY}
                          isCapture={lastTrail.isCapture}
                        >
                          <use
                            href={movedPiece.side === 'red' ? '#dc-disc-red' : '#dc-disc-black'}
                          />
                          <text y="-0.5">{movedPiece.label}</text>
                        </SlidingPieceSvg>
                      </g>
                    );
                  })()}

                {/* High-contrast Move Trajectory & Persistent Flip Beacon rendered above pieces */}
                {lastTrail && (
                  <MoveArcTrailSvg
                    key={`dc-trail-${lastTrail.id}`}
                    fromX={36.5 + lastTrail.from.c * 41}
                    fromY={39.5 + lastTrail.from.r * 47}
                    toX={36.5 + lastTrail.to.c * 41}
                    toY={39.5 + lastTrail.to.r * 47}
                    prefix="dc"
                    isCapture={lastTrail.isCapture}
                    isOpponent={
                      lastTrail.isOpponent ??
                      Boolean(oppSide && board[lastTrail.to.r]?.[lastTrail.to.c]?.side === oppSide)
                    }
                  />
                )}
                {lastFlip && (
                  <ActionBeaconSvg
                    key={`dc-flip-beacon-${lastFlip.id}`}
                    x={36.5 + lastFlip.c * 41}
                    y={39.5 + lastFlip.r * 47}
                    radius={17}
                    isOpponent={lastFlip.isOpponent}
                  />
                )}

                {/* Legal Move Nodes & Capture Reticles above pieces */}
                {legalTargets.map((t) => {
                  const cx = 36.5 + t.c * 41;
                  const cy = 39.5 + t.r * 47;
                  const targetPiece = board[t.r]?.[t.c];
                  return targetPiece ? (
                    <CaptureReticleSvg
                      key={`dc-cap-${t.r}-${t.c}`}
                      x={cx}
                      y={cy}
                      radius={18}
                      onClick={() => handleSquareClick(t.r, t.c)}
                    />
                  ) : (
                    <LegalTargetNodeSvg
                      key={`dc-leg-${t.r}-${t.c}`}
                      x={cx}
                      y={cy}
                      onClick={() => handleSquareClick(t.r, t.c)}
                    />
                  );
                })}
              </g>

              {/* Endangered General Crimson Circle & Attacker Threat Beam */}
              {endangeredKingPos && (
                <g pointerEvents="none">
                  {kingThreatAttackers.map((atk, idx) => (
                    <ThreatBeamSvg
                      key={`dc-katk-${idx}`}
                      fromX={36.5 + atk.c * 41}
                      fromY={39.5 + atk.r * 47}
                      toX={36.5 + endangeredKingPos!.c * 41}
                      toY={39.5 + endangeredKingPos!.r * 47}
                    />
                  ))}
                  <CheckThreatHaloSvg
                    x={36.5 + endangeredKingPos.c * 41}
                    y={39.5 + endangeredKingPos.r * 47}
                    prefix="dc"
                    radius={18}
                    label="主帥危!"
                    boardWidth={360}
                    boardHeight={220}
                  />
                </g>
              )}

              {/* Flip Golden Lotus Sparkle */}
              {flipVfx && (
                <RippleBurstSvg
                  key={flipVfx.id}
                  x={flipVfx.x}
                  y={flipVfx.y}
                  prefix="dc"
                  radius={22}
                />
              )}

              {/* Subtle ripple on normal capture; dramatic shockwave + flying ghost when King/General falls or final blow */}
              {captureVfx && (
                <g key={captureVfx.id} pointerEvents="none">
                  {captureVfx.dramatic ? (
                    <>
                      <g
                        transform={`translate(${captureVfx.x}, ${captureVfx.y})`}
                        fontFamily="serif"
                        fontWeight="700"
                        fontSize="15.5"
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={captureVfx.captured.side === 'red' ? '#9E2B25' : '#1F150B'}
                      >
                        <g className="animate-knocked-ghost">
                          <use
                            href={
                              captureVfx.captured.side === 'red' ? '#dc-disc-red' : '#dc-disc-black'
                            }
                          />
                          <text y="-0.5">{captureVfx.captured.label}</text>
                        </g>
                      </g>
                      <CaptureBurstSvg
                        x={captureVfx.x}
                        y={captureVfx.y}
                        prefix="dc"
                        radius={28}
                        variant="crimson"
                      />
                    </>
                  ) : (
                    <SubtleCaptureRippleSvg
                      x={captureVfx.x}
                      y={captureVfx.y}
                      prefix="dc"
                      radius={17}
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
        gameType="dark-chess"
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
