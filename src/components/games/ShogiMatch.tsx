import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BACKDROP_MOTION, CENTER_CARD_MOTION } from '../AnimatedOverlay';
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
import { pickBalancedPlayerGoesFirst } from '../../utils/turnRotation';
import { evaluateShogiLive } from '../../utils/liveEvaluation';
import type { GameProfileStats, MatchRecord, ReviewMove, UserProfile, UserSettings } from '../../types';
import { soundEngine } from '../../utils/sound';
import {
  applyShogiMove,
  canPromotePiece,
  cloneShogiBoard,
  cloneShogiHands,
  createInitialShogiBoard,
  createInitialShogiHands,
  evaluateShogiBotAdvantage,
  findShogiKing,
  formatShogiNotation,
  getAllLegalShogiMoves,
  getLegalShogiDrops,
  getLegalShogiMovesFrom,
  getPseudoShogiDrops,
  getPseudoTargets,
  getShogiCheckingAttackers,
  getShogiPieceLabel,
  isDropPawnMate,
  isShogiBotSeverelyLost,
  isShogiKingInCheck,
  mustPromotePiece,
  pickAiShogiMove,
  SHOGI_HAND_ORDER,
  SHOGI_KANJI,
  SHOGI_SIZE,
  type ShogiBoard,
  type ShogiHands,
  type ShogiPieceType,
  type ShogiPos,
  type ShogiSide,
} from '../../games/shogiEngine';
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

interface ShogiMatchProps {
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
    gameType: 'shogi';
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

interface ShogiHistoryEntry {
  board: ShogiBoard;
  hands: ShogiHands;
  moves: ReviewMove[];
}

export function ShogiMatch({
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
}: ShogiMatchProps) {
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
  } = useMatchOpponentIdentity('shogi', isPractice, matchedOpponent, gameStats.elo);

  const snap = (initialSnapshot ?? null) as {
    playerGoesFirst?: boolean;
    board?: ShogiBoard;
    hands?: ShogiHands;
    turn?: ShogiSide;
    lastMove?: { from?: ShogiPos; to: ShogiPos; isCapture?: boolean } | null;
    history?: ShogiHistoryEntry[];
    moves?: ReviewMove[];
    statusBanner?: string | null;
  } | null;

  const [playerGoesFirst, setPlayerGoesFirst] = useState<boolean>(
    () => snap?.playerGoesFirst ?? initialPlayerFirst ?? pickBalancedPlayerGoesFirst('shogi')
  );
  const playerSide: ShogiSide = playerGoesFirst ? 'sente' : 'gote';
  const aiSide: ShogiSide = playerGoesFirst ? 'gote' : 'sente';
  const isFlipped = playerSide === 'gote';
  const playerSideLabel = playerSide === 'sente' ? '先手 ▲' : '後手 △';
  const aiSideLabel = aiSide === 'sente' ? '先手 ▲' : '後手 △';

  const [board, setBoard] = useState<ShogiBoard>(() => snap?.board ?? createInitialShogiBoard());
  const [hands, setHands] = useState<ShogiHands>(() => snap?.hands ?? createInitialShogiHands());
  const [turn, setTurn] = useState<ShogiSide>(() => snap?.turn ?? 'sente');
  const [selected, setSelected] = useState<ShogiPos | null>(null);
  const [selectedDrop, setSelectedDrop] = useState<Exclude<ShogiPieceType, 'K'> | null>(null);
  const [legalTargets, setLegalTargets] = useState<ShogiPos[]>([]);
  const [pendingPromote, setPendingPromote] = useState<{
    from: ShogiPos;
    to: ShogiPos;
    pieceType: ShogiPieceType;
  } | null>(null);
  const [lastMove, setLastMove] = useState<{ from?: ShogiPos; to: ShogiPos; isCapture?: boolean } | null>(
    () => snap?.lastMove ?? null
  );
  const [lastMoveId, setLastMoveId] = useState(0);
  const [impactVfx, setImpactVfx] = useState<{ id: number; pos: ShogiPos; dramatic: boolean; isDrop?: boolean } | null>(null);
  const [seal, setSeal] = useState<BattleSeal | null>(null);
  const [shaking, setShaking] = useState(false);
  const [fatalWarning, setFatalWarning] = useState<FatalWarningState | null>(null);
  const [history, setHistory] = useState<ShogiHistoryEntry[]>(() => snap?.history ?? []);
  const [moves, setMoves] = useState<ReviewMove[]>(() => snap?.moves ?? []);
  const [statusBanner, setStatusBanner] = useState<string | null>(() =>
    snap?.statusBanner !== undefined
      ? snap.statusBanner
      : playerGoesFirst
      ? '隨機抽籤：您執【先手 ▲】，請先落子（開局第一步限時 1 分鐘）'
      : `隨機抽籤：您執【後手 △】，${oppName} 執先手落子`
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
      hands,
      turn,
      lastMove,
      history,
      moves,
      statusBanner,
    }),
    [playerGoesFirst, board, hands, turn, lastMove, history, moves, statusBanner]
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

  const triggerImpact = useCallback((pos: ShogiPos, dramatic: boolean, isDrop = false) => {
    const id = Date.now() + Math.random();
    setImpactVfx({ id, pos, dramatic, isDrop });
    if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
    vfxTimerRef.current = window.setTimeout(() => setImpactVfx(null), 760);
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
        gameType: 'shogi',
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
        gameType: 'shogi',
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
      finishMatch('loss', '超時判負', '己方讀秒時間已耗盡', moves);
    } else {
      finishMatch('win', '對手超時獲勝', `${oppDisplayName} 思考時間已耗盡`, moves);
    }
  }, [finishMatch, gameOver, moves, oppDisplayName, timedOutSide, timeoutReason]);

  // Execute a move for either side
  const commitMove = useCallback(
    (
      side: ShogiSide,
      move: { from?: ShogiPos; dropType?: Exclude<ShogiPieceType, 'K'>; to: ShogiPos; promote?: boolean },
      curBoard: ShogiBoard,
      curHands: ShogiHands,
      curMoves: ReviewMove[],
      saveSnapshot: boolean
    ) => {
      const pieceType: ShogiPieceType = move.dropType
        ? move.dropType
        : curBoard[move.from!.r][move.from!.c]!.type;
      const promotedBefore = move.from ? curBoard[move.from.r][move.from.c]!.promoted : false;

      if (saveSnapshot) {
        setHistory((prev) => [
          ...prev,
          { board: cloneShogiBoard(curBoard), hands: cloneShogiHands(curHands), moves: [...curMoves] },
        ]);
      }

      const res = applyShogiMove(curBoard, curHands, side, move);
      const notation = formatShogiNotation(
        side,
        pieceType,
        promotedBefore,
        move.to,
        Boolean(move.promote),
        Boolean(move.dropType)
      );
      const isPlayer = side === playerSide;
      const nextMoves: ReviewMove[] = [
        ...curMoves,
        { ply: curMoves.length + 1, notation, actor: isPlayer ? 'player' : 'opponent' },
      ];

      setBoard(res.board);
      setHands(res.hands);
      setMoves(nextMoves);
      setLastMove({ from: move.from, to: move.to, isCapture: Boolean(res.captured) });
      setLastMoveId((id) => id + 1);
      setSelected(null);
      setSelectedDrop(null);
      setLegalTargets([]);

      const opp: ShogiSide = side === 'sente' ? 'gote' : 'sente';
      const oppInCheck = isShogiKingInCheck(res.board, opp);
      const oppLegal = getAllLegalShogiMoves(res.board, res.hands, opp);

      if (oppLegal.length === 0) {
        triggerImpact(move.to, true);
        triggerShake();
        triggerSeal({
          title: '詰 み · 絕 殺',
          subtitle: isPlayer ? `${notation} 斬落敵王` : `${notation} 玉將無路可退`,
          tone: 'check',
        });
        soundEngine.play('check', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'shogi',
          boardTheme: settings.boardTheme,
        });
        finishMatch(
          isPlayer ? 'win' : 'loss',
          isPlayer ? '詰み！將殺獲勝' : '玉將遭詰み',
          isPlayer ? `以 ${notation} 將死 ${oppDisplayName} 王將` : `${oppDisplayName} 以 ${notation} 完成將殺`,
          nextMoves
        );
        return;
      }

      if (oppInCheck) {
        triggerImpact(move.to, false, Boolean(move.dropType));
        setStatusBanner(opp === playerSide ? '王手警告！己方玉將正被將軍' : '王手！對手王將受脅');
        soundEngine.play(settings.alertSound ? 'check' : 'capture', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'shogi',
          boardTheme: settings.boardTheme,
        });
      } else if (move.promote && (pieceType === 'R' || pieceType === 'B')) {
        triggerImpact(move.to, false);
        triggerSeal({
          title: pieceType === 'R' ? '龍 王 成 駒' : '龍 馬 成 駒',
          subtitle: `${notation} 威震全盤`,
          tone: 'royal',
        });
        setStatusBanner(`${notation} 升變成駒！`);
        soundEngine.play('royalFlip', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'shogi',
          boardTheme: settings.boardTheme,
        });
      } else if (res.captured) {
        triggerImpact(move.to, false);
        setStatusBanner(`${isPlayer ? '收入駒台' : '對手俘獲'}：${SHOGI_KANJI[res.captured].normal}`);
        soundEngine.play('capture', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'shogi',
          boardTheme: settings.boardTheme,
        });
      } else {
        if (move.dropType) {
          triggerImpact(move.to, false, true);
          setStatusBanner(`${notation} 打入戰場`);
        } else {
          setStatusBanner(null);
        }
        soundEngine.play('move', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'shogi',
          boardTheme: settings.boardTheme,
        });
      }

      setTurn(opp);
    },
    [
      finishMatch,
      oppDisplayName,
      playerSide,
      settings.alertSound,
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

  // Opponent Turn
  useEffect(() => {
    if (turn !== aiSide || gameOver || openingAbortedSide) return;
    const isCritical =
      isShogiKingInCheck(board, aiSide) || moves.length >= 48 || Boolean(lastMove?.isCapture);
    const plan = botPsych.planTurn({
      baseSkill: botSkill,
      botAdvantage: evaluateShogiBotAdvantage(board, hands, aiSide),
      severelyLost: isShogiBotSeverelyLost(board, hands, aiSide),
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
        finishMatch('win', '對手投了認輸', `${oppDisplayName} 見大勢已去主動投了認輸`, moves);
        return;
      }
      if (plan.proposeDraw) {
        botPsych.triggerProposeDraw();
      }
      const mv = pickAiShogiMove(board, hands, plan.effectiveSkill, aiSide);
      if (!mv) {
        finishMatch('win', '對手無子可動！', `${oppDisplayName} 無合法應手`, moves);
        return;
      }
      commitMove(aiSide, mv, board, hands, moves, false);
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
    commitMove,
    finishMatch,
    gameOver,
    hands,
    lastMove?.isCapture,
    moves,
    openingAbortedSide,
    oppDisplayName,
    turn,
  ]);

  const handleSelectDrop = (pieceType: Exclude<ShogiPieceType, 'K'>) => {
    if (turn !== playerSide || gameOver || openingAbortedSide || hands[playerSide][pieceType] <= 0) return;
    if (selectedDrop === pieceType) {
      setSelectedDrop(null);
      setLegalTargets([]);
      return;
    }
    const targets = getLegalShogiDrops(board, hands, playerSide, pieceType);
    setSelected(null);
    setSelectedDrop(pieceType);
    setLegalTargets(targets);
    setStatusBanner(
      targets.length > 0
        ? `已選取駒台「${SHOGI_KANJI[pieceType].normal}」，請點擊盤面空位打入`
        : `「${SHOGI_KANJI[pieceType].normal}」目前沒有可打入的合法空位`
    );
    soundEngine.play('click', {
      enabled: settings.soundEnabled,
      volume: settings.volume,
      style: settings.soundStyle,
      gameType: 'shogi',
      boardTheme: settings.boardTheme,
    });
  };

  const handleSquareClick = (r: number, c: number) => {
    if (turn !== playerSide || gameOver || openingAbortedSide || pendingPromote) return;

    // 1. Completing a Drop
    if (selectedDrop) {
      if (legalTargets.some((t) => t.r === r && t.c === c)) {
        commitMove(playerSide, { dropType: selectedDrop, to: { r, c } }, board, hands, moves, true);
        return;
      }
      const pseudoDrops = getPseudoShogiDrops(board, hands, playerSide, selectedDrop);
      if (pseudoDrops.some((t) => t.r === r && t.c === c)) {
        triggerShake();
        soundEngine.play('check', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType: 'shogi',
          boardTheme: settings.boardTheme,
        });
        if (selectedDrop === 'P' && isDropPawnMate(board, hands, playerSide, r, c)) {
          setFatalWarning({
            title: '禁手攔截：違反「打步詰」規則！',
            message: '日本將棋嚴禁「打步詰」（不可直接打入步兵一步將死敵王）！系統已拒絕此動作，請改選其他著法。',
            detail: '若以盤面上原有的步兵前推將死（突步詰）則合法，唯獨從駒台「打入步兵」直接詰み屬禁手。',
          });
          setStatusBanner('禁手攔截：違反將棋「打步詰」規則！');
        } else {
          setFatalWarning({
            title: '王手警告：此處打入您將死亡！',
            message: '如果打入此處您將死亡，系統已拒絕此動作，請重新移動！',
            detail: '己方玉將正遭受王手（紅圈標示），打入此格無法遮擋敵方攻擊，請改於合駒位置打入或避王。',
          });
        }
        return;
      }
      setSelectedDrop(null);
      setLegalTargets([]);
    }

    const clicked = board[r][c];

    // 2. Completing a Board Move
    if (selected && legalTargets.some((t) => t.r === r && t.c === c)) {
      const moving = board[selected.r][selected.c];
      if (!moving) return;
      const mustP = mustPromotePiece(moving, r);
      const canP = canPromotePiece(moving, selected.r, r);
      if (mustP) {
        commitMove(playerSide, { from: selected, to: { r, c }, promote: true }, board, hands, moves, true);
      } else if (canP) {
        setPendingPromote({ from: selected, to: { r, c }, pieceType: moving.type });
      } else {
        commitMove(playerSide, { from: selected, to: { r, c }, promote: false }, board, hands, moves, true);
      }
      return;
    }

    // 3. Selecting a player piece
    if (clicked && clicked.side === playerSide) {
      if (selected && selected.r === r && selected.c === c) {
        setSelected(null);
        setLegalTargets([]);
        return;
      }
      const nextLegal = getLegalShogiMovesFrom(board, hands, r, c);
      setSelected({ r, c });
      setSelectedDrop(null);
      setLegalTargets(nextLegal);
      soundEngine.play('click', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType: 'shogi',
        boardTheme: settings.boardTheme,
      });
    } else {
      if (selected) {
        const pseudo = getPseudoTargets(board, selected.r, selected.c);
        if (pseudo.some((t) => t.r === r && t.c === c)) {
          const alreadyInCheck = isShogiKingInCheck(board, playerSide);
          triggerShake();
          soundEngine.play('check', {
            enabled: settings.soundEnabled,
            volume: settings.volume,
            style: settings.soundStyle,
            gameType: 'shogi',
            boardTheme: settings.boardTheme,
          });
          setFatalWarning({
            title: '致命警告：移動此步您將死亡！',
            message: '如果移動此步您將死亡（玉將將遭詰殺），系統已拒絕此動作，請重新移動！',
            detail: alreadyInCheck
              ? '己方玉將正遭受王手（紅圈標示），此步無法解除王手威脅，請重新選擇應手。'
              : '此步將導致己方玉將暴露於敵軍火力下，移動後將立刻陣亡！',
          });
          setStatusBanner('系統已攔截致命錯誤：如果移動此步您將死亡，請重新移動！');
          return;
        }
      }
      setSelected(null);
      setLegalTargets([]);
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
    setHands(prev.hands);
    setMoves(prev.moves);
    setSelected(null);
    setSelectedDrop(null);
    setLegalTargets([]);
    setLastMove(null);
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

    const botAdvantage = evaluateShogiBotAdvantage(board, hands, aiSide);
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
    finishMatch('loss', '己方投了認輸', '已結束本局日本將棋對戰', moves);
  };

  const handleReset = () => {
    matchFinishedRef.current = false;
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
    const nextFirst = pickBalancedPlayerGoesFirst('shogi', undefined, { rematchFrom: playerGoesFirst });
    setPlayerGoesFirst(nextFirst);
    setBoard(createInitialShogiBoard());
    setHands(createInitialShogiHands());
    setTurn('sente');
    setSelected(null);
    setSelectedDrop(null);
    setLegalTargets([]);
    setPendingPromote(null);
    setLastMove(null);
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
        ? '隨機抽籤：您執【先手 ▲】，請先落子（開局第一步限時 1 分鐘）'
        : `隨機抽籤：您執【後手 △】，${oppName} 執先手落子`
    );
    resetClocks();
    botPsych.resetPsychology();
    setGameOver(null);
  };

  // Board geometry (9x9 cells)
  const cellW = 36;
  const cellH = 39;
  const padX = 18;
  const padY = 18;
  const svgW = padX * 2 + cellW * SHOGI_SIZE;
  const svgH = padY * 2 + cellH * SHOGI_SIZE;
  const toDisp = (idx: number) => (isFlipped ? SHOGI_SIZE - 1 - idx : idx);
  const getCenter = (r: number, c: number) => ({
    x: padX + toDisp(c) * cellW + cellW / 2,
    y: padY + toDisp(r) * cellH + cellH / 2,
  });

  const senteInCheck = isShogiKingInCheck(board, 'sente');
  const goteInCheck = isShogiKingInCheck(board, 'gote');
  const senteKing = findShogiKing(board, 'sente');
  const goteKing = findShogiKing(board, 'gote');
  const senteAttackers = senteInCheck ? getShogiCheckingAttackers(board, 'sente') : [];
  const goteAttackers = goteInCheck ? getShogiCheckingAttackers(board, 'gote') : [];

  const komadaiTray = (
    <section
      aria-label="雙方駒台持子"
      className="bg-surface border border-line rounded-xl p-3 flex flex-col gap-2.5 shadow-sm"
    >
      {/* Opponent Hand */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-label-sm text-ink-2 shrink-0">對手駒台</span>
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {SHOGI_HAND_ORDER.filter((t) => hands[aiSide][t] > 0).length === 0 ? (
            <span className="font-label text-label-sm text-ink-2/70">無持子</span>
          ) : (
            SHOGI_HAND_ORDER.filter((t) => hands[aiSide][t] > 0).map((t) => (
              <span
                key={`opp-h-${t}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-2 border border-line font-headline text-sm text-ink tabular-nums"
              >
                <span>{SHOGI_KANJI[t].normal}</span>
                {hands[aiSide][t] > 1 && <span className="text-xs text-ink-2">×{hands[aiSide][t]}</span>}
              </span>
            ))
          )}
        </div>
      </div>

      {/* Player Interactive Drop Hand */}
      <div className="pt-2 border-t border-line flex items-center justify-between gap-2">
        <span className="font-label text-label-sm text-primary shrink-0">己方駒台（點擊打入）</span>
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {SHOGI_HAND_ORDER.filter((t) => hands[playerSide][t] > 0).length === 0 ? (
            <span className="font-label text-label-sm text-ink-2/70">吃子後可於此打入</span>
          ) : (
            SHOGI_HAND_ORDER.filter((t) => hands[playerSide][t] > 0).map((t) => {
              const active = selectedDrop === t;
              return (
                <button
                  key={`player-h-${t}`}
                  type="button"
                  disabled={turn !== playerSide || !!gameOver || !!openingAbortedSide}
                  onClick={() => handleSelectDrop(t)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-headline text-sm transition-all cursor-pointer tabular-nums ${
                    active
                      ? 'bg-primary text-on-primary border-[#E9C479] shadow-sm scale-105'
                      : 'bg-[#FAF0D7] text-[#2A1B0D] border-[#C9A05B] hover:brightness-95'
                  }`}
                >
                  <span>{SHOGI_KANJI[t].normal}</span>
                  {hands[playerSide][t] > 1 && <span className="text-xs opacity-80">×{hands[playerSide][t]}</span>}
                </button>
              );
            })
          )}
        </div>
      </div>
    </section>
  );

  const liveEvaluation = useMemo(
    () => evaluateShogiLive(board, hands, playerSide),
    [board, hands, playerSide]
  );

  return (
    <>
      <MatchLayout
        title="routes.match-shogi"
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
        liveEvaluation={liveEvaluation}
        extraTray={komadaiTray}
        opponentStrip={
          <PlayerStrip
            nameLine={`${oppDisplayName}（${aiSideLabel}${turn === aiSide ? ' · 思考中' : ''}）`}
            subLine={`${oppSubLinePrefix}`}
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
            nameLine={`${profile.name}（${playerSideLabel}${turn === playerSide ? ' · 輪到己方' : ''}）`}
            subLine={`${gameStats.rankTitle} · ${gameStats.elo}`}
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
            label: '投了',
            icon: 'flag',
            variant: 'danger',
            disabled: !!gameOver || !!openingAbortedSide,
            onClick: handleResign,
          },
        ]}
        board={
          <OrnateBoardFrame
            ariaLabel="日本將棋棋盤"
            shaking={shaking}
            seal={seal}
            className={getBoardFitClass('shogi', 'match')}
          >
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto block rounded-xl"
              role="img"
              aria-label="日本將棋九乘九榧木棋盤"
            >
              <defs>
                <SharedVfxDefs prefix="shogi" />
                <linearGradient id="shogi-koma-wood" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFF7E2" />
                  <stop offset="52%" stopColor="#F0D4A0" />
                  <stop offset="100%" stopColor="#CFA768" />
                </linearGradient>
                <filter id="shogi-piece-shadow" x="-25%" y="-25%" width="150%" height="150%">
                  <feDropShadow dx="0" dy="2" stdDeviation="1.4" floodColor="#1D1106" floodOpacity="0.46" />
                </filter>
              </defs>

              {/* Kaya wood board base */}
              <rect x="0" y="0" width={svgW} height={svgH} rx="8" fill={wood.base} />
              <rect
                x="6"
                y="6"
                width={svgW - 12}
                height={svgH - 12}
                rx="5"
                fill="none"
                stroke="#5C3D1A"
                strokeWidth="2"
              />
              <rect
                x="10"
                y="10"
                width={svgW - 20}
                height={svgH - 20}
                rx="3"
                fill="none"
                stroke="#C59852"
                strokeWidth="1"
              />

              {/* Subtle Promotion Zone Tints (Enemy Camp top 3 rows / Home Camp bottom 3 rows) */}
              <rect
                x={padX}
                y={padY}
                width={cellW * SHOGI_SIZE}
                height={cellH * 3}
                fill="#A62520"
                fillOpacity="0.05"
              />
              <rect
                x={padX}
                y={padY + cellH * 6}
                width={cellW * SHOGI_SIZE}
                height={cellH * 3}
                fill="#2E6B47"
                fillOpacity="0.05"
              />

              {/* 9x9 Grid Lines */}
              <g stroke="#4E3416" strokeWidth="1.1">
                {Array.from({ length: SHOGI_SIZE + 1 }, (_, i) => (
                  <g key={`sg-line-${i}`}>
                    <line
                      x1={padX}
                      y1={padY + i * cellH}
                      x2={padX + cellW * SHOGI_SIZE}
                      y2={padY + i * cellH}
                    />
                    <line
                      x1={padX + i * cellW}
                      y1={padY}
                      x2={padX + i * cellW}
                      y2={padY + cellH * SHOGI_SIZE}
                    />
                  </g>
                ))}
              </g>

              {/* 4 Traditional Shogi Star Dots marking Promotion Zones */}
              {[
                { r: 3, c: 3 },
                { r: 3, c: 6 },
                { r: 6, c: 3 },
                { r: 6, c: 6 },
              ].map((dot) => (
                <circle
                  key={`sd-${dot.r}-${dot.c}`}
                  cx={padX + dot.c * cellW}
                  cy={padY + dot.r * cellH}
                  r="2.4"
                  fill="#4E3416"
                />
              ))}

              {/* Selection Halo */}
              {selected && (
                <RoyalSelectionHaloSvg
                  x={getCenter(selected.r, selected.c).x}
                  y={getCenter(selected.r, selected.c).y}
                  prefix="shogi"
                  radius={17}
                />
              )}

              {/* Static Pentagon Shogi Pieces & Square Hit Targets */}
              {board.map((row, r) =>
                row.map((piece, c) => {
                  const { x, y } = getCenter(r, c);
                  const isSel = selected?.r === r && selected?.c === c;
                  const isLastTo = Boolean(lastMove && lastMove.to.r === r && lastMove.to.c === c);
                  const isOppDropTint =
                    isLastTo && !lastMove?.from && board[r]?.[c]?.side === aiSide;

                  return (
                    <g key={`sq-${r}-${c}`}>
                      <rect
                        x={padX + toDisp(c) * cellW}
                        y={padY + toDisp(r) * cellH}
                        width={cellW}
                        height={cellH}
                        fill={
                          isLastTo && !lastMove?.from
                            ? isOppDropTint
                              ? '#FB923C'
                              : '#38BDF8'
                            : 'transparent'
                        }
                        fillOpacity={isLastTo && !lastMove?.from ? 0.26 : 0}
                        className="cursor-pointer"
                        onClick={() => handleSquareClick(r, c)}
                      />

                      {piece && !isLastTo && (
                        <g
                          transform={`translate(${x}, ${isSel ? y - 2.5 : y}) rotate(${
                            piece.side !== playerSide ? 180 : 0
                          })`}
                          className={piece.side === playerSide && turn === playerSide ? 'cursor-pointer' : ''}
                          onClick={() => handleSquareClick(r, c)}
                          filter="url(#shogi-piece-shadow)"
                        >
                          {/* Authentic Shogi Pentagon Koma */}
                          <polygon
                            points="0,-16 12,-11 14,15 -14,15 -12,-11"
                            fill="url(#shogi-koma-wood)"
                            stroke={piece.promoted ? '#A62520' : '#7D572A'}
                            strokeWidth="1.2"
                          />
                          <polygon
                            points="0,-13.5 9.8,-9.2 11.5,12.5 -11.5,12.5 -9.8,-9.2"
                            fill="none"
                            stroke={piece.promoted ? '#D96459' : '#E6C282'}
                            strokeWidth="0.6"
                            opacity="0.7"
                          />
                          <text
                            y="2"
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontFamily="serif"
                            fontWeight="800"
                            fontSize="16"
                            fill={piece.promoted ? '#B31F1A' : '#1E140B'}
                          >
                            {getShogiPieceLabel(piece)}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })
              )}

              {/* Just-Moved Sliding (or Dropped) Shogi Piece rendered above all static pieces */}
              {lastMove &&
                (() => {
                  const movedPiece = board[lastMove.to.r]?.[lastMove.to.c];
                  if (!movedPiece) return null;
                  const toCoord = getCenter(lastMove.to.r, lastMove.to.c);
                  const fromCoord = lastMove.from
                    ? getCenter(lastMove.from.r, lastMove.from.c)
                    : toCoord;
                  const isSel = selected?.r === lastMove.to.r && selected?.c === lastMove.to.c;
                  const komaBody = (
                    <g
                      transform={`rotate(${movedPiece.side !== playerSide ? 180 : 0})`}
                      filter="url(#shogi-piece-shadow)"
                    >
                      <polygon
                        points="0,-16 12,-11 14,15 -14,15 -12,-11"
                        fill="url(#shogi-koma-wood)"
                        stroke={movedPiece.promoted ? '#A62520' : '#7D572A'}
                        strokeWidth="1.2"
                      />
                      <polygon
                        points="0,-13.5 9.8,-9.2 11.5,12.5 -11.5,12.5 -9.8,-9.2"
                        fill="none"
                        stroke={movedPiece.promoted ? '#D96459' : '#E6C282'}
                        strokeWidth="0.6"
                        opacity="0.7"
                      />
                      <text
                        y="2"
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontFamily="serif"
                        fontWeight="800"
                        fontSize="16"
                        fill={movedPiece.promoted ? '#B31F1A' : '#1E140B'}
                      >
                        {getShogiPieceLabel(movedPiece)}
                      </text>
                    </g>
                  );
                  return (
                    <g
                      transform={`translate(${toCoord.x}, ${isSel ? toCoord.y - 2.5 : toCoord.y})`}
                      className={
                        movedPiece.side === playerSide && turn === playerSide ? 'cursor-pointer' : ''
                      }
                      onClick={() => handleSquareClick(lastMove.to.r, lastMove.to.c)}
                    >
                      <SlidingPieceSvg
                        key={`shogi-slide-${lastMoveId}`}
                        fromX={fromCoord.x}
                        fromY={fromCoord.y}
                        toX={toCoord.x}
                        toY={toCoord.y}
                        isCapture={Boolean(lastMove.isCapture)}
                      >
                        {komaBody}
                      </SlidingPieceSvg>
                    </g>
                  );
                })()}

              {/* High-contrast Move & Drop Trajectory rendered above pieces (vermilion for opponent, sapphire for player) */}
              {lastMove &&
                (() => {
                  const isOppMove = board[lastMove.to.r]?.[lastMove.to.c]?.side === aiSide;
                  const toCoord = getCenter(lastMove.to.r, lastMove.to.c);
                  if (lastMove.from) {
                    const fromCoord = getCenter(lastMove.from.r, lastMove.from.c);
                    return (
                      <MoveArcTrailSvg
                        key={`shogi-trail-${lastMoveId}`}
                        fromX={fromCoord.x}
                        fromY={fromCoord.y}
                        toX={toCoord.x}
                        toY={toCoord.y}
                        prefix="shogi"
                        isCapture={lastMove.isCapture}
                        isOpponent={isOppMove}
                      />
                    );
                  }
                  return (
                    <g key={`shogi-drop-trail-${lastMoveId}`}>
                      <MoveArcTrailSvg
                        fromX={toCoord.x}
                        fromY={isOppMove ? 6 : svgH - 6}
                        toX={toCoord.x}
                        toY={toCoord.y}
                        prefix="shogi"
                        isCapture={false}
                        isOpponent={isOppMove}
                      />
                      <ActionBeaconSvg
                        x={toCoord.x}
                        y={toCoord.y}
                        radius={16}
                        isOpponent={isOppMove}
                      />
                    </g>
                  );
                })()}

              {/* Legal Targets (Empty Jewel vs Capture Reticle) above pieces */}
              {legalTargets.map((t) => {
                const { x, y } = getCenter(t.r, t.c);
                const targetPiece = board[t.r]?.[t.c];
                return targetPiece ? (
                  <CaptureReticleSvg
                    key={`sg-cap-${t.r}-${t.c}`}
                    x={x}
                    y={y}
                    radius={16}
                    onClick={() => handleSquareClick(t.r, t.c)}
                  />
                ) : (
                  <LegalTargetNodeSvg
                    key={`sg-leg-${t.r}-${t.c}`}
                    x={x}
                    y={y}
                    onClick={() => handleSquareClick(t.r, t.c)}
                  />
                );
              })}

              {/* Unmistakable Crimson Check Ring & Attacker Threat Beams above pieces */}
              {senteInCheck && senteKing && (
                <g pointerEvents="none">
                  {senteAttackers.map((atk, idx) => (
                    <ThreatBeamSvg
                      key={`sg-satk-${idx}`}
                      fromX={getCenter(atk.r, atk.c).x}
                      fromY={getCenter(atk.r, atk.c).y}
                      toX={getCenter(senteKing.r, senteKing.c).x}
                      toY={getCenter(senteKing.r, senteKing.c).y}
                    />
                  ))}
                  <CheckThreatHaloSvg
                    x={getCenter(senteKing.r, senteKing.c).x}
                    y={getCenter(senteKing.r, senteKing.c).y}
                    prefix="shogi"
                    radius={18}
                    label="王手!"
                    boardWidth={svgW}
                    boardHeight={svgH}
                  />
                </g>
              )}
              {goteInCheck && goteKing && (
                <g pointerEvents="none">
                  {goteAttackers.map((atk, idx) => (
                    <ThreatBeamSvg
                      key={`sg-gatk-${idx}`}
                      fromX={getCenter(atk.r, atk.c).x}
                      fromY={getCenter(atk.r, atk.c).y}
                      toX={getCenter(goteKing.r, goteKing.c).x}
                      toY={getCenter(goteKing.r, goteKing.c).y}
                    />
                  ))}
                  <CheckThreatHaloSvg
                    x={getCenter(goteKing.r, goteKing.c).x}
                    y={getCenter(goteKing.r, goteKing.c).y}
                    prefix="shogi"
                    radius={18}
                    label="王手!"
                    boardWidth={svgW}
                    boardHeight={svgH}
                  />
                </g>
              )}

              {/* Impact VFX */}
              {impactVfx && (
                <g key={impactVfx.id} pointerEvents="none">
                  {impactVfx.dramatic ? (
                    <CaptureBurstSvg
                      x={getCenter(impactVfx.pos.r, impactVfx.pos.c).x}
                      y={getCenter(impactVfx.pos.r, impactVfx.pos.c).y}
                      prefix="shogi"
                      radius={24}
                      variant="crimson"
                    />
                  ) : impactVfx.isDrop ? (
                    <RippleBurstSvg
                      x={getCenter(impactVfx.pos.r, impactVfx.pos.c).x}
                      y={getCenter(impactVfx.pos.r, impactVfx.pos.c).y}
                      prefix="shogi"
                      radius={18}
                    />
                  ) : (
                    <SubtleCaptureRippleSvg
                      x={getCenter(impactVfx.pos.r, impactVfx.pos.c).x}
                      y={getCenter(impactVfx.pos.r, impactVfx.pos.c).y}
                      prefix="shogi"
                      radius={16}
                    />
                  )}
                </g>
              )}
            </svg>
          </OrnateBoardFrame>
        }
      />

      {/* Promotion Choice Modal */}
      <AnimatePresence>
        {pendingPromote && (
          <motion.div
            key="shogi-promote-backdrop"
            initial={BACKDROP_MOTION.initial}
            animate={BACKDROP_MOTION.animate}
            exit={BACKDROP_MOTION.exit}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="shogi-promote-title"
          >
            <motion.div
              initial={CENTER_CARD_MOTION.initial}
              animate={CENTER_CARD_MOTION.animate}
              exit={CENTER_CARD_MOTION.exit}
              className="w-full max-w-xs bg-surface border-2 border-[#C9A05B] rounded-2xl p-5 shadow-xl flex flex-col gap-4 text-center"
            >
              <h2 id="shogi-promote-title" className="font-headline text-headline-sm text-ink">
                進入敵陣！是否升變成駒？
              </h2>
              <p className="font-body text-body-md text-ink-2">
                「{SHOGI_KANJI[pendingPromote.pieceType].normal}」可升變為「
                <span className="text-danger font-bold">
                  {SHOGI_KANJI[pendingPromote.pieceType].promoted}
                </span>
                」，大幅強化移動力。
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const p = pendingPromote;
                    setPendingPromote(null);
                    commitMove(playerSide, { from: p.from, to: p.to, promote: true }, board, hands, moves, true);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-primary text-on-primary font-label text-label-lg cursor-pointer"
                >
                  成駒（{SHOGI_KANJI[pendingPromote.pieceType].promoted}）
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const p = pendingPromote;
                    setPendingPromote(null);
                    commitMove(playerSide, { from: p.from, to: p.to, promote: false }, board, hands, moves, true);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-lg cursor-pointer"
                >
                  不成（{SHOGI_KANJI[pendingPromote.pieceType].normal}）
                </button>
              </div>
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
        gameType="shogi"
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
