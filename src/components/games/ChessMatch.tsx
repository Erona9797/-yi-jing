import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BACKDROP_MOTION, CENTER_CARD_MOTION } from '../AnimatedOverlay';
import { ChessPieceDefs, ChessPieceG, ChessPieceIcon } from '../ChessPieceSvg';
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
import { evaluateChessLive } from '../../utils/liveEvaluation';
import {
  applyChessMove,
  createInitialChessState,
  evaluateChessBotAdvantage,
  formatChessAlgebraic,
  getAllLegalChessMoves,
  getChessCheckingAttackers,
  getLegalChessMovesForSquare,
  getPseudoMovesForPiece,
  isChessBotSeverelyLost,
  isChessKingInCheck,
  isInsufficientChessMaterial,
  pickAiChessMove,
  type ChessBoard,
  type ChessColor,
  type ChessMove,
  type ChessPiece,
  type ChessPieceType,
  type ChessPos,
  type ChessState,
} from '../../games/chessEngine';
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
  MatchLayout,
  MatchResultModal,
  PlayerStrip,
} from '../MatchChrome';

interface ChessMatchProps {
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
    gameType: 'chess';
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

const PIECE_ID_MAP: Record<ChessPieceType, string> = {
  p: 'pawn',
  r: 'rook',
  n: 'knight',
  b: 'bishop',
  q: 'queen',
  k: 'king',
};

const PIECE_ZH_MAP: Record<ChessPieceType, string> = {
  p: '兵',
  r: '城堡',
  n: '騎士',
  b: '主教',
  q: '皇后',
  k: '國王',
};

interface ChessCaptureVfx {
  id: number;
  r: number;
  c: number;
  captured: ChessPiece;
  dramatic: boolean;
}

function findChessKingPos(board: ChessBoard, color: ChessColor): ChessPos | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') return { r, c };
    }
  }
  return null;
}

export function ChessMatch({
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
}: ChessMatchProps) {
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
  } = useMatchOpponentIdentity('chess', isPractice, matchedOpponent, gameStats.elo);

  const snap = (initialSnapshot ?? null) as {
    playerGoesFirst?: boolean;
    gameState?: ChessState;
    lastMove?: ChessMove | null;
    history?: { state: ChessState; lastMove: ChessMove | null }[];
    moves?: ReviewMove[];
    statusBanner?: string | null;
  } | null;

  const [playerGoesFirst, setPlayerGoesFirst] = useState<boolean>(
    () => snap?.playerGoesFirst ?? initialPlayerFirst ?? pickBalancedPlayerGoesFirst('chess')
  );
  const playerColor: ChessColor = playerGoesFirst ? 'w' : 'b';
  const aiColor: ChessColor = playerGoesFirst ? 'b' : 'w';
  const isFlipped = playerColor === 'b';
  const playerColorLabel = playerColor === 'w' ? '白' : '黑';
  const aiColorLabel = aiColor === 'w' ? '白' : '黑';

  const [gameState, setGameState] = useState<ChessState>(
    () => snap?.gameState ?? createInitialChessState()
  );
  const [selected, setSelected] = useState<ChessPos | null>(null);
  const [legalMoves, setLegalMoves] = useState<ChessMove[]>([]);
  const [lastMove, setLastMove] = useState<ChessMove | null>(() => snap?.lastMove ?? null);
  const [lastMoveId, setLastMoveId] = useState(0);
  const [history, setHistory] = useState<{ state: ChessState; lastMove: ChessMove | null }[]>(
    () => snap?.history ?? []
  );
  const [moves, setMoves] = useState<ReviewMove[]>(() => snap?.moves ?? []);
  const [statusBanner, setStatusBanner] = useState<string | null>(() =>
    snap?.statusBanner !== undefined
      ? snap.statusBanner
      : playerGoesFirst
      ? '隨機抽籤：您執【白棋・先手】，請先落子（開局第一步限時 1 分鐘）'
      : `隨機抽籤：您執【黑棋・後手】，${oppName} 執白先行`
  );
  const [captureVfx, setCaptureVfx] = useState<ChessCaptureVfx | null>(null);
  const [seal, setSeal] = useState<BattleSeal | null>(null);
  const [shaking, setShaking] = useState(false);
  const [fatalWarning, setFatalWarning] = useState<FatalWarningState | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<ChessMove | null>(null);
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
    isPlayerTurn: gameState.turn === playerColor,
    active: !gameOver && !finishing,
    moves,
    sessionId: isPractice ? undefined : sessionId,
    initialClock: isPractice ? null : initialClock,
  });

  const persistedPayload = useMemo(
    () => ({
      playerGoesFirst,
      gameState,
      lastMove,
      history,
      moves,
      statusBanner,
    }),
    [playerGoesFirst, gameState, lastMove, history, moves, statusBanner]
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

  const lightSquareColor =
    settings.boardTheme === 'kaya'
      ? '#F7EBCE'
      : settings.boardTheme === 'walnut'
      ? '#EFE0C2'
      : '#F6E9D2';
  const darkSquareColor =
    settings.boardTheme === 'kaya'
      ? '#9A6F42'
      : settings.boardTheme === 'walnut'
      ? '#8E653D'
      : '#9B6C43';

  const triggerSeal = useCallback((nextSeal: Omit<BattleSeal, 'id'>) => {
    const id = Date.now() + Math.random();
    setSeal({ ...nextSeal, id });
    if (sealTimerRef.current) window.clearTimeout(sealTimerRef.current);
    sealTimerRef.current = window.setTimeout(() => setSeal(null), 1350);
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
    (r: number, c: number, captured: ChessPiece, dramatic: boolean) => {
      const id = Date.now() + Math.random();
      setCaptureVfx({ id, r, c, captured, dramatic });
      if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
      vfxTimerRef.current = window.setTimeout(() => setCaptureVfx(null), dramatic ? 950 : 520);
    },
    []
  );

  const matchFinishedRef = useRef(false);

  const finishMatch = useCallback(
    (result: 'win' | 'loss' | 'draw', title: string, subtitle: string, moveList: ReviewMove[]) => {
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
        gameType: 'chess',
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
        gameType: 'chess',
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
      finishMatch('loss', '超時判負', `${playerColorLabel}方思考時間已耗盡`, moves);
    } else {
      finishMatch('win', '對手超時獲勝', `${oppName} 思考時間已耗盡`, moves);
    }
  }, [finishMatch, finishing, gameOver, moves, oppName, playerColorLabel, timedOutSide, timeoutReason]);

  const clocksRef = useRef({ player: playerClock, opp: opponentClock });
  clocksRef.current = { player: playerClock, opp: opponentClock };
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

  // Opponent Turn
  useEffect(() => {
    if (gameState.turn !== aiColor || gameOver || finishing || openingAbortedSide) return;

    const isCritical =
      isChessKingInCheck(gameState.board, aiColor) ||
      moves.length >= 46 ||
      Boolean(lastMove?.captured);

    const plan = botPsych.planTurn({
      baseSkill: botSkill,
      botAdvantage: evaluateChessBotAdvantage(gameState, aiColor),
      severelyLost: isChessBotSeverelyLost(gameState, aiColor),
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
        finishMatch('win', '對手認輸！', `${oppName} 投子認負`, moves);
        return;
      }
      if (plan.proposeDraw) {
        botPsych.triggerProposeDraw();
      }

      const move = pickAiChessMove(gameState, plan.effectiveSkill);
      if (!move) {
        const inCheck = isChessKingInCheck(gameState.board, aiColor);
        finishMatch(
          inCheck ? 'win' : 'draw',
          inCheck ? '將殺勝！' : '逼和局',
          inCheck ? `${playerColorLabel}方完成將殺` : `${aiColorLabel}方無子可動形成逼和`,
          moves
        );
        return;
      }

      const mover = gameState.board[move.from.r][move.from.c]!;
      const notation = formatChessAlgebraic(mover, move);
      const nextState = applyChessMove(gameState, move);
      const nextMoves: ReviewMove[] = [
        ...moves,
        { ply: moves.length + 1, notation, actor: 'opponent' },
      ];

      setHistory((prev) => [...prev, { state: gameState, lastMove }]);
      setGameState(nextState);
      setLastMove(move);
      setLastMoveId((n) => n + 1);
      setMoves(nextMoves);

      const playerLegal = getAllLegalChessMoves(nextState);
      const playerInCheck = isChessKingInCheck(nextState.board, playerColor);

      if (playerLegal.length === 0) {
        if (playerInCheck) {
          const pKing = findChessKingPos(nextState.board, playerColor);
          if (pKing) {
            triggerCaptureVfx(pKing.r, pKing.c, { color: playerColor, type: 'k' }, true);
          }
          triggerSeal({ title: '將 殺', subtitle: `CHECKMATE · ${playerColorLabel}王落幕`, tone: 'check' });
          triggerShake();
          soundEngine.play('check', {
            enabled: settings.soundEnabled,
            volume: settings.volume,
            style: settings.soundStyle,
            gameType: 'chess',
            boardTheme: settings.boardTheme,
          });
          setFinishing(true);
          endModalTimerRef.current = window.setTimeout(() => {
            finishMatch('loss', `${aiColorLabel}方將殺`, `${oppName} 完成將殺，再接再厲`, nextMoves);
          }, 1150);
          return;
        }
        finishMatch('draw', '逼和局', `${playerColorLabel}方無子可動形成逼和`, nextMoves);
        return;
      }

      if (isInsufficientChessMaterial(nextState.board)) {
        finishMatch('draw', '子力不足和局', '雙方剩餘子力均無法將殺，依國際棋聯規則判和', nextMoves);
        return;
      }

      if (move.captured) {
        triggerCaptureVfx(move.to.r, move.to.c, move.captured, false);
      }

      if (playerInCheck) {
        setStatusBanner(`將軍！${playerColorLabel}王受到攻擊，請立即護王`);
        if (settings.alertSound) {
          soundEngine.play('check', {
            enabled: settings.soundEnabled,
            volume: settings.volume,
            style: settings.soundStyle,
            gameType: 'chess',
            boardTheme: settings.boardTheme,
          });
        }
      } else if (move.captured) {
        setStatusBanner(`${oppName} ${notation}（${aiColorLabel}${PIECE_ZH_MAP[mover.type]}吃${playerColorLabel}${PIECE_ZH_MAP[move.captured.type]}）`);
        soundEngine.play('capture', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'chess',
          boardTheme: settings.boardTheme,
        });
      } else if (move.isCastle) {
        triggerSeal({ title: '王 車 易 位', subtitle: notation, tone: 'royal' });
        soundEngine.play('royalFlip', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'chess',
          boardTheme: settings.boardTheme,
        });
      } else {
        setStatusBanner(null);
        soundEngine.play('move', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'chess',
          boardTheme: settings.boardTheme,
        });
      }
    }, plan.delayMs);

    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, [
    aiColor,
    aiColorLabel,
    botPsych.planTurn,
    botPsych.triggerProposeDraw,
    botPsych.triggerRageQuitDisconnect,
    botSkill,
    finishMatch,
    finishing,
    gameOver,
    gameState,
    oppName,
    lastMove,
    moves,
    openingAbortedSide,
    playerColor,
    playerColorLabel,
    settings.alertSound,
    settings.boardTheme,
    settings.soundEnabled,
    settings.soundStyle,
    settings.volume,
    triggerCaptureVfx,
    triggerSeal,
    triggerShake,
  ]);

  const executePlayerMove = (chosenMove: ChessMove) => {
    const mover = gameState.board[chosenMove.from.r][chosenMove.from.c]!;
    const notation = formatChessAlgebraic(mover, chosenMove);
    const nextState = applyChessMove(gameState, chosenMove);
    const nextMoves: ReviewMove[] = [
      ...moves,
      { ply: moves.length + 1, notation, actor: 'player' },
    ];

    setHistory((prev) => [...prev, { state: gameState, lastMove }]);
    setGameState(nextState);
    setLastMove(chosenMove);
    setLastMoveId((n) => n + 1);
    setMoves(nextMoves);
    setSelected(null);
    setLegalMoves([]);
    setPendingPromotion(null);

    const oppLegal = getAllLegalChessMoves(nextState);
    const oppInCheck = isChessKingInCheck(nextState.board, aiColor);

    if (oppLegal.length === 0) {
      if (oppInCheck) {
        const oppKing = findChessKingPos(nextState.board, aiColor);
        if (oppKing) {
          triggerCaptureVfx(oppKing.r, oppKing.c, { color: aiColor, type: 'k' }, true);
        }
        triggerSeal({ title: '將 殺', subtitle: 'CHECKMATE · 榮耀勝出', tone: 'check' });
        triggerShake();
        soundEngine.play('check', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'chess',
          boardTheme: settings.boardTheme,
        });
        setFinishing(true);
        endModalTimerRef.current = window.setTimeout(() => {
          finishMatch('win', `${playerColorLabel}方將殺勝！`, '精彩的將殺定局', nextMoves);
        }, 1150);
        return;
      }
      finishMatch('draw', '逼和局', `${aiColorLabel}方無合法著法形成逼和`, nextMoves);
      return;
    }

    if (isInsufficientChessMaterial(nextState.board)) {
      finishMatch('draw', '子力不足和局', '雙方剩餘子力均無法將殺，依國際棋聯規則判和', nextMoves);
      return;
    }

    if (chosenMove.captured) {
      triggerCaptureVfx(chosenMove.to.r, chosenMove.to.c, chosenMove.captured, false);
    }

    if (oppInCheck) {
      setStatusBanner(`將軍！${aiColorLabel}王告急，${oppName} 應對中`);
      if (settings.alertSound) {
        soundEngine.play('check', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'chess',
          boardTheme: settings.boardTheme,
        });
      }
    } else if (chosenMove.promotion) {
      triggerSeal({
        title: `兵 升 ${PIECE_ZH_MAP[chosenMove.promotion]}`,
        subtitle: `底線升變 · ${notation}`,
        tone: 'royal',
      });
      soundEngine.play('royalFlip', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'chess',
        boardTheme: settings.boardTheme,
      });
    } else if (chosenMove.isCastle) {
      triggerSeal({ title: '王 車 易 位', subtitle: `御駕移宮 · ${notation}`, tone: 'royal' });
      soundEngine.play('royalFlip', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'chess',
        boardTheme: settings.boardTheme,
      });
    } else if (chosenMove.captured) {
      setStatusBanner(`妙手 ${notation}（${playerColorLabel}${PIECE_ZH_MAP[mover.type]}吃${aiColorLabel}${PIECE_ZH_MAP[chosenMove.captured.type]}）`);
      soundEngine.play('capture', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'chess',
        boardTheme: settings.boardTheme,
      });
    } else {
      setStatusBanner(null);
      soundEngine.play('move', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'chess',
        boardTheme: settings.boardTheme,
      });
    }
  };

  const handleSquareClick = (r: number, c: number) => {
    if (gameState.turn !== playerColor || gameOver || finishing || openingAbortedSide || pendingPromotion) return;

    const targetMove = legalMoves.find((m) => m.to.r === r && m.to.c === c);
    if (selected && targetMove) {
      if (targetMove.promotion) {
        setPendingPromotion(targetMove);
        setSelected(null);
        setLegalMoves([]);
        return;
      }
      executePlayerMove(targetMove);
      return;
    }

    const clicked = gameState.board[r][c];
    if (clicked && clicked.color === playerColor) {
      if (selected && selected.r === r && selected.c === c) {
        setSelected(null);
        setLegalMoves([]);
      } else {
        setSelected({ r, c });
        setLegalMoves(getLegalChessMovesForSquare(gameState, r, c));
        soundEngine.play('click', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'chess',
          boardTheme: settings.boardTheme,
        });
      }
      return;
    }

    // Intercept pseudo-legal suicidal moves that ignore check or expose own King
    if (selected) {
      const pseudo = getPseudoMovesForPiece(gameState, selected.r, selected.c);
      if (pseudo.some((m) => m.to.r === r && m.to.c === c)) {
        const alreadyInCheck = isChessKingInCheck(gameState.board, playerColor);
        triggerShake();
        soundEngine.play('check', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'chess',
          boardTheme: settings.boardTheme,
        });
        setFatalWarning({
          title: '致命警告：移動此步您將死亡！',
          message: `如果移動此步您將死亡（${playerColorLabel}王將遭斬殺），系統已拒絕此動作，請重新移動！`,
          detail: alreadyInCheck
            ? `${playerColorLabel}王目前正遭將軍（紅圈標示），此步無法解除將軍，請以避王、格擋或吃掉攻擊子的方式解將。`
            : `此步將導致己方${playerColorLabel}王暴露在敵方攻擊線（或違反牽制規則）下，移動後將立即被吃掉！`,
        });
        setStatusBanner('系統已攔截致命錯誤：如果移動此步您將死亡，請重新移動！');
        return;
      }
    }

    setSelected(null);
    setLegalMoves([]);
  };

  const handleUndo = () => {
    if (gameOver || finishing) return;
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
    if (history.length < 2 || gameState.turn !== playerColor) {
      setStatusBanner('至少完成一回合後才能悔棋');
      return;
    }
    const prevIdx = history.length - 2;
    const snap = history[prevIdx];
    setGameState(snap.state);
    setLastMove(snap.lastMove);
    setHistory((prev) => prev.slice(0, prevIdx));
    setMoves((prev) => prev.slice(0, -2));
    setSelected(null);
    setLegalMoves([]);
    setPendingPromotion(null);
    setCaptureVfx(null);
    setSeal(null);
    setStatusBanner('已悔棋退回上一手');
  };

  const handleOfferDraw = () => {
    if (gameOver || finishing || drawPending) return;
    if (moves.length < 10) {
      setStatusBanner(`${oppName} 婉拒提和：開局階段請先展開攻防`);
      return;
    }
    if (moves.length < drawCooldownUntilPly) {
      setStatusBanner('對方剛婉拒和棋，請再行數步後再提和');
      return;
    }

    const botAdvantage = evaluateChessBotAdvantage(gameState, aiColor);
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
    if (gameOver || finishing) return;
    finishMatch('loss', '己方認輸', '已結束本局西洋棋對戰', moves);
  };

  const handleReset = () => {
    matchFinishedRef.current = false;
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    if (endModalTimerRef.current) window.clearTimeout(endModalTimerRef.current);
    if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    const nextFirst = pickBalancedPlayerGoesFirst('chess', undefined, { rematchFrom: playerGoesFirst });
    setPlayerGoesFirst(nextFirst);
    setGameState(createInitialChessState());
    setSelected(null);
    setLegalMoves([]);
    setPendingPromotion(null);
    setLastMove(null);
    setDrawPending(false);
    setDrawCooldownUntilPly(0);
    setUndoPending(false);
    setUndoCooldownUntilPly(0);
    setHistory([]);
    setMoves([]);
    setStatusBanner(
      nextFirst
        ? '隨機抽籤：您執【白棋・先手】，請先落子（開局第一步限時 1 分鐘）'
        : `隨機抽籤：您執【黑棋・後手】，${oppName} 執白先行`
    );
    setCaptureVfx(null);
    setSeal(null);
    setFinishing(false);
    resetClocks();
    botPsych.resetPsychology();
    setGameOver(null);
  };

  const toDisp = (idx: number) => (isFlipped ? 7 - idx : idx);
  const sqX = (c: number) => 20 + toDisp(c) * 40;
  const sqY = (r: number) => 20 + toDisp(r) * 40;
  const sqCx = (c: number) => 40 + toDisp(c) * 40;
  const sqCy = (r: number) => 40 + toDisp(r) * 40;

  const currentHand = Math.floor(moves.length / 2) + 1;
  const whiteKingCheckPos = isChessKingInCheck(gameState.board, 'w')
    ? findChessKingPos(gameState.board, 'w')
    : null;
  const blackKingCheckPos = isChessKingInCheck(gameState.board, 'b')
    ? findChessKingPos(gameState.board, 'b')
    : null;
  const whiteCheckAttackers = whiteKingCheckPos ? getChessCheckingAttackers(gameState, 'w') : [];
  const blackCheckAttackers = blackKingCheckPos ? getChessCheckingAttackers(gameState, 'b') : [];
  const liveEvaluation = useMemo(
    () => evaluateChessLive(gameState, playerColor),
    [gameState, playerColor]
  );

  return (
    <>
      <MatchLayout
        title="routes.match-chess"
        profile={profile}
        settings={settings}
        onToggleSound={onToggleSound}
        onBack={onBack}
        onAbort={onAbort}
        openingCountdown={{
          active: isOpeningFirstMove && !gameOver && !finishing && !openingAbortedSide,
          secondsLeft: turnClock,
          isPlayerTurn: gameState.turn === playerColor,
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
            nameLine={`${oppDisplayName}（執${aiColorLabel}${gameState.turn === aiColor ? ' · 思考中' : ''}）`}
            subLine={`${oppSubLinePrefix} · ${playerGoesFirst ? '後手' : '先手'}`}
            avatarUrl={oppAvatar}
            avatarAlt={oppName}
            badges={oppBadges}
            clockText={formatClock(opponentClock)}
            turnClockText={formatClock(turnClock)}
            turnClockUrgent={isOpeningFirstMove ? turnClock <= 10 : turnClock <= 30}
            isOpeningClock={isOpeningFirstMove}
            isActiveTurn={gameState.turn === aiColor && !gameOver && !finishing && !openingAbortedSide}
          />
        }
        playerStrip={
          <PlayerStrip
            nameLine={`${profile.name}（執${playerColorLabel} · 第 ${currentHand} 手 · ${
              gameState.turn === playerColor ? '輪到己方' : '等待對手'
            }）`}
            subLine={`${gameStats.rankTitle} · ${gameStats.elo} · ${playerGoesFirst ? '先手' : '後手'}`}
            avatarUrl={profile.avatarUrl}
            avatarAlt={profile.name}
            clockText={formatClock(playerClock)}
            turnClockText={formatClock(turnClock)}
            turnClockUrgent={isOpeningFirstMove ? turnClock <= 10 : turnClock <= 30}
            isOpeningClock={isOpeningFirstMove}
            isActiveTurn={gameState.turn === playerColor && !gameOver && !finishing && !openingAbortedSide}
          />
        }
        actions={[
          {
            label: undoPending ? '請求悔棋中…' : '悔棋',
            icon: 'undo',
            variant: 'primary',
            disabled: isPractice
              ? history.length < 2 || gameState.turn !== playerColor || !!gameOver || finishing || !!openingAbortedSide
              : moves.length === 0 || !!gameOver || finishing || !!openingAbortedSide || undoPending,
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
            ariaLabel="西洋棋棋盤"
            shaking={shaking}
            seal={seal}
            className={getBoardFitClass('chess', 'match')}
          >
            <svg
              viewBox="0 0 360 360"
              className="w-full h-auto block rounded-xl"
              role="img"
              aria-label="西洋棋8x8寫實立體木質棋盤與棋子"
            >
              <defs>
                <SharedVfxDefs prefix="ch" />
                <pattern id="chess-wood-grain" width="80" height="80" patternUnits="userSpaceOnUse">
                  <path
                    d="M0 12 Q22 7 45 13 T80 11 M0 29 Q25 34 50 28 T80 30 M0 48 Q20 42 44 49 T80 47 M0 66 Q28 71 54 65 T80 67"
                    fill="none"
                    stroke="#1A0E05"
                    strokeWidth="0.7"
                    opacity="0.12"
                  />
                  <path
                    d="M0 20 Q30 16 60 21 T80 19 M0 57 Q25 61 55 56 T80 58"
                    fill="none"
                    stroke="#FFF4E0"
                    strokeWidth="0.5"
                    opacity="0.06"
                  />
                </pattern>
                <filter id="soft-shadow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="1.6" />
                </filter>
                <radialGradient id="board-spotlight" cx="42%" cy="38%" r="65%">
                  <stop offset="0%" stopColor="#FFF8EB" stopOpacity="0.12" />
                  <stop offset="72%" stopColor="#FFF8EB" stopOpacity="0" />
                  <stop offset="100%" stopColor="#0D0703" stopOpacity="0.14" />
                </radialGradient>
                <ChessPieceDefs prefix="chp" />
              </defs>

              {/* Outer Carved Mahogany-Walnut Frame */}
              <rect x="0" y="0" width="360" height="360" rx="10" fill="#5A361B" />
              <rect x="0" y="0" width="360" height="360" rx="10" fill="url(#chess-wood-grain)" opacity="0.55" />
              <rect
                x="18"
                y="18"
                width="324"
                height="324"
                rx="2"
                fill="none"
                stroke="#D4A860"
                strokeWidth="1.4"
                opacity="0.85"
              />

              {/* 8x8 Squares */}
              <g>
                {Array.from({ length: 8 }, (_, r) =>
                  Array.from({ length: 8 }, (__, c) => {
                    const isDark = (r + c) % 2 === 1;
                    const x = sqX(c);
                    const y = sqY(r);
                    return (
                      <rect
                        key={`sq-${r}-${c}`}
                        x={x}
                        y={y}
                        width="40"
                        height="40"
                        fill={isDark ? darkSquareColor : lightSquareColor}
                      />
                    );
                  })
                )}
                <rect x="20" y="20" width="320" height="320" fill="url(#chess-wood-grain)" pointerEvents="none" />
                <rect x="20" y="20" width="320" height="320" fill="url(#board-spotlight)" pointerEvents="none" />
              </g>

              {/* Coordinates */}
              <g
                fill="#F0DFC2"
                fontSize="9.5"
                fontWeight="600"
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily="sans-serif"
                pointerEvents="none"
              >
                {(isFlipped
                  ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a']
                  : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
                ).map((f, i) => (
                  <text key={f} x={40 + i * 40} y={351}>
                    {f}
                  </text>
                ))}
                {(isFlipped
                  ? ['1', '2', '3', '4', '5', '6', '7', '8']
                  : ['8', '7', '6', '5', '4', '3', '2', '1']
                ).map((rk, i) => (
                  <text key={rk} x={10} y={40 + i * 40}>
                    {rk}
                  </text>
                ))}
              </g>

              {/* Rotating Royal Gold Filigree Halo on Selected Square */}
              {selected && (
                <RoyalSelectionHaloSvg
                  x={sqCx(selected.c)}
                  y={sqCy(selected.r)}
                  prefix="ch"
                  radius={18}
                />
              )}

              {/* Render Static Pieces + Square Hit Targets */}
              {gameState.board.map((row, r) =>
                row.map((piece, c) => {
                  const cx = sqCx(c);
                  const cy = sqCy(r);
                  const isJustMoved = Boolean(
                    lastMove && lastMove.to.r === r && lastMove.to.c === c
                  );
                  const isSelected = selected?.r === r && selected?.c === c;

                  return (
                    <g
                      key={`ch-${r}-${c}`}
                      className="cursor-pointer"
                      onClick={() => handleSquareClick(r, c)}
                    >
                      <rect
                        x={sqX(c)}
                        y={sqY(r)}
                        width="40"
                        height="40"
                        fill="transparent"
                      />
                      {piece && !isJustMoved && (
                        <g transform={`translate(${cx}, ${cy})`}>
                          <ChessPieceG
                            type={piece.type}
                            color={piece.color}
                            cx={0}
                            cy={isSelected ? -3 : 0}
                            size={37}
                            prefix="chp"
                          />
                        </g>
                      )}
                    </g>
                  );
                })
              )}

              {/* Just-Moved Sliding Chess Piece rendered above all static pieces */}
              {lastMove &&
                (() => {
                  const movedPiece = gameState.board[lastMove.to.r]?.[lastMove.to.c];
                  if (!movedPiece) return null;
                  const fromX = sqCx(lastMove.from.c);
                  const fromY = sqCy(lastMove.from.r);
                  const toX = sqCx(lastMove.to.c);
                  const toY = sqCy(lastMove.to.r);
                  const isSelected =
                    selected?.r === lastMove.to.r && selected?.c === lastMove.to.c;
                  return (
                    <g
                      transform={`translate(${toX}, ${toY})`}
                      className="cursor-pointer"
                      onClick={() => handleSquareClick(lastMove.to.r, lastMove.to.c)}
                    >
                      <SlidingPieceSvg
                        key={`ch-slide-${lastMoveId}`}
                        fromX={fromX}
                        fromY={fromY}
                        toX={toX}
                        toY={toY}
                        isCapture={!!lastMove.captured}
                      >
                        <ChessPieceG
                          type={movedPiece.type}
                          color={movedPiece.color}
                          cx={0}
                          cy={isSelected ? -3 : 0}
                          size={37}
                          prefix="chp"
                        />
                      </SlidingPieceSvg>
                    </g>
                  );
                })()}

              {/* High-contrast Move Trajectory rendered above pieces (vermilion for opponent, sapphire for player) */}
              {lastMove && (
                <MoveArcTrailSvg
                  key={`ch-trail-${lastMoveId}`}
                  fromX={sqCx(lastMove.from.c)}
                  fromY={sqCy(lastMove.from.r)}
                  toX={sqCx(lastMove.to.c)}
                  toY={sqCy(lastMove.to.r)}
                  prefix="ch"
                  isCapture={!!lastMove.captured}
                  isOpponent={gameState.board[lastMove.to.r]?.[lastMove.to.c]?.color === aiColor}
                />
              )}

              {/* Legal Move Nodes & Capture Reticles above pieces */}
              {legalMoves.map((m) => {
                const cx = sqCx(m.to.c);
                const cy = sqCy(m.to.r);
                const targetPiece = gameState.board[m.to.r]?.[m.to.c];
                return targetPiece ? (
                  <CaptureReticleSvg
                    key={`ch-cap-${m.to.r}-${m.to.c}`}
                    x={cx}
                    y={cy}
                    radius={18}
                    onClick={() => handleSquareClick(m.to.r, m.to.c)}
                  />
                ) : (
                  <LegalTargetNodeSvg
                    key={`ch-leg-${m.to.r}-${m.to.c}`}
                    x={cx}
                    y={cy}
                    onClick={() => handleSquareClick(m.to.r, m.to.c)}
                  />
                );
              })}

              {/* Unmistakable Crimson Check Ring & Attacker Threat Beams above pieces */}
              {whiteKingCheckPos && (
                <g pointerEvents="none">
                  {whiteCheckAttackers.map((atk, idx) => (
                    <ThreatBeamSvg
                      key={`ch-watk-${idx}`}
                      fromX={sqCx(atk.c)}
                      fromY={sqCy(atk.r)}
                      toX={sqCx(whiteKingCheckPos.c)}
                      toY={sqCy(whiteKingCheckPos.r)}
                    />
                  ))}
                  <CheckThreatHaloSvg
                    x={sqCx(whiteKingCheckPos.c)}
                    y={sqCy(whiteKingCheckPos.r)}
                    prefix="ch"
                    radius={19}
                    label="將軍!"
                    boardWidth={360}
                    boardHeight={360}
                  />
                </g>
              )}
              {blackKingCheckPos && (
                <g pointerEvents="none">
                  {blackCheckAttackers.map((atk, idx) => (
                    <ThreatBeamSvg
                      key={`ch-batk-${idx}`}
                      fromX={sqCx(atk.c)}
                      fromY={sqCy(atk.r)}
                      toX={sqCx(blackKingCheckPos.c)}
                      toY={sqCy(blackKingCheckPos.r)}
                    />
                  ))}
                  <CheckThreatHaloSvg
                    x={sqCx(blackKingCheckPos.c)}
                    y={sqCy(blackKingCheckPos.r)}
                    prefix="ch"
                    radius={19}
                    label="將軍!"
                    boardWidth={360}
                    boardHeight={360}
                  />
                </g>
              )}

              {/* Subtle ripple on routine captures; dramatic shockwave + falling King ghost on Checkmate */}
              {captureVfx && (
                <g key={captureVfx.id} pointerEvents="none">
                  {captureVfx.dramatic ? (
                    <>
                      <g
                        transform={`translate(${sqCx(captureVfx.c)}, ${sqCy(captureVfx.r)})`}
                      >
                        <g className="animate-knocked-ghost">
                          <ChessPieceG
                            type={captureVfx.captured.type}
                            color={captureVfx.captured.color}
                            cx={0}
                            cy={0}
                            size={37}
                            prefix="chp"
                          />
                        </g>
                      </g>
                      <CaptureBurstSvg
                        x={sqCx(captureVfx.c)}
                        y={sqCy(captureVfx.r)}
                        prefix="ch"
                        radius={28}
                        variant="crimson"
                      />
                    </>
                  ) : (
                    <SubtleCaptureRippleSvg
                      x={sqCx(captureVfx.c)}
                      y={sqCy(captureVfx.r)}
                      prefix="ch"
                      radius={17}
                    />
                  )}
                </g>
              )}
            </svg>
          </OrnateBoardFrame>
        }
      />

      <AnimatePresence>
        {pendingPromotion && (
          <motion.div
            key="chess-promotion-backdrop"
            initial={BACKDROP_MOTION.initial}
            animate={BACKDROP_MOTION.animate}
            exit={BACKDROP_MOTION.exit}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
            aria-label="選擇小兵升變棋子"
          >
            <motion.div
              initial={CENTER_CARD_MOTION.initial}
              animate={CENTER_CARD_MOTION.animate}
              exit={CENTER_CARD_MOTION.exit}
              className="w-full max-w-sm rounded-2xl bg-surface border-2 border-accent/60 shadow-2xl p-5 text-center"
            >
              <h3 className="font-display text-title-lg text-ink">兵底升變（Promotion）</h3>
              <p className="font-body text-body-md text-ink-2 mt-1">
                {playerColorLabel}兵已抵達敵方底線，請選擇要升變成的棋子：
              </p>
              <div className="grid grid-cols-4 gap-2.5 mt-4">
                {(
                  [
                    { type: 'q', name: '皇后' },
                    { type: 'r', name: '城堡' },
                    { type: 'b', name: '主教' },
                    { type: 'n', name: '騎士' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => executePlayerMove({ ...pendingPromotion, promotion: opt.type })}
                    className="flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-xl bg-surface-2 hover:bg-primary hover:text-on-primary border border-line hover:border-primary transition-all cursor-pointer"
                  >
                    <ChessPieceIcon type={opt.type} color={playerColor} className="w-10 h-10" />
                    <span className="font-label text-label-md">{opt.name}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPendingPromotion(null)}
                className="mt-3 text-label-md text-ink-2 hover:text-ink underline cursor-pointer"
              >
                取消此步
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
        gameType="chess"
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
