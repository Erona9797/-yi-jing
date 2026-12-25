import { useState, useEffect, useMemo, useRef, type CSSProperties } from 'react';
import type {
  DemoHighlight,
  DemoPiece,
  DemoStep,
  FullAcademyItem,
} from '../data/academyFullTypes';
import type { GameType, UserSettings } from '../types';
import { soundEngine } from '../utils/sound';
import {
  CaptureBurstSvg,
  CheckThreatHaloSvg,
  FatalMoveWarningModal,
  getBoardFitClass,
  MoveArcTrailSvg,
  OrnateBoardFrame,
  RippleBurstSvg,
  RoyalSelectionHaloSvg,
  SharedVfxDefs,
  SubtleCaptureRippleSvg,
  SvgSmartBadge,
  ThreatBeamSvg,
  type BattleSeal,
  type FatalWarningState,
} from './BoardEffects';
import { ChessPieceDefs, ChessPieceG } from './ChessPieceSvg';
import { getBoardWoodColors } from './MatchChrome';

interface FullBoardDemoPlayerProps {
  gameType: GameType;
  item: FullAcademyItem;
  settings: UserSettings;
  isCompleted: boolean;
  onComplete: () => void;
}

interface BoardSpec {
  rows: number;
  cols: number;
  svgW: number;
  svgH: number;
  padX: number;
  padY: number;
  isIntersection: boolean;
}

function getFullBoardSpec(gameType: GameType): BoardSpec {
  switch (gameType) {
    case 'xiangqi':
      return { rows: 10, cols: 9, svgW: 380, svgH: 422, padX: 28, padY: 28, isIntersection: true };
    case 'dark-chess':
      return { rows: 4, cols: 8, svgW: 416, svgH: 224, padX: 16, padY: 16, isIntersection: false };
    case 'go':
      return { rows: 13, cols: 13, svgW: 360, svgH: 360, padX: 24, padY: 24, isIntersection: true };
    case 'chess':
      return { rows: 8, cols: 8, svgW: 360, svgH: 360, padX: 20, padY: 20, isIntersection: false };
    case 'shogi':
      return { rows: 9, cols: 9, svgW: 360, svgH: 387, padX: 18, padY: 18, isIntersection: false };
    case 'checkers':
      return { rows: 8, cols: 8, svgW: 360, svgH: 360, padX: 20, padY: 20, isIntersection: false };
    case 'othello':
      return { rows: 8, cols: 8, svgW: 360, svgH: 360, padX: 20, padY: 20, isIntersection: false };
    case 'gomoku':
      return { rows: 15, cols: 15, svgW: 380, svgH: 380, padX: 24, padY: 24, isIntersection: true };
  }
}

function applyStepsUpTo(initialPieces: DemoPiece[], steps: DemoStep[], stepIndex: number): DemoPiece[] {
  let pieces = initialPieces.map((p) => ({ ...p }));
  for (let i = 0; i < stepIndex; i++) {
    const st = steps[i];
    if (!st) break;

    if (st.remove && st.remove.length > 0) {
      const rmSet = new Set(st.remove.map((p) => `${p.r}-${p.c}`));
      pieces = pieces.filter((p) => !rmSet.has(`${p.r}-${p.c}`));
    }

    if (st.kind === 'move' && st.from && st.to) {
      pieces = pieces.filter((p) => !(p.r === st.to!.r && p.c === st.to!.c));
      pieces = pieces.map((p) => {
        if (p.r === st.from!.r && p.c === st.from!.c) {
          return {
            ...p,
            r: st.to!.r,
            c: st.to!.c,
            label: st.promoteTo?.label ?? p.label,
            chessType: st.promoteTo?.chessType ?? p.chessType,
            promoted: st.promoteTo?.promoted ?? p.promoted,
            king: st.promoteTo?.king ?? p.king,
          };
        }
        return p;
      });
    } else if (st.kind === 'place' && st.placePiece) {
      pieces = pieces.filter(
        (p) => !(p.r === st.placePiece!.r && p.c === st.placePiece!.c)
      );
      pieces.push({ ...st.placePiece });
    } else if (st.kind === 'flip' && st.reveal) {
      pieces = pieces.map((p) =>
        p.r === st.reveal!.r && p.c === st.reveal!.c
          ? {
              ...p,
              hidden: false,
              label: st.reveal!.label,
              side: st.reveal!.side,
            }
          : p
      );
    }

    if (st.flipToSide && st.flipToSide.length > 0) {
      const flipMap = new Map(st.flipToSide.map((f) => [`${f.r}-${f.c}`, f.side]));
      pieces = pieces.map((p) => {
        const nextSide = flipMap.get(`${p.r}-${p.c}`);
        return nextSide ? { ...p, side: nextSide } : p;
      });
    }
  }
  return pieces;
}

export function FullBoardDemoPlayer({
  gameType,
  item,
  settings,
  onComplete,
}: FullBoardDemoPlayerProps) {
  const [mode, setMode] = useState<'demo' | 'practice'>('demo');
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<'verySlow' | 'slow' | 'normal'>('slow');
  const [seal, setSeal] = useState<BattleSeal | null>(null);
  const [shaking, setShaking] = useState(false);

  // Practice state
  const [practicePieces, setPracticePieces] = useState<DemoPiece[]>(
    () => item.practice?.pieces.map((p) => ({ ...p })) ?? []
  );
  const [selected, setSelected] = useState<{ r: number; c: number } | null>(null);
  const [solved, setSolved] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [practiceTrail, setPracticeTrail] = useState<{
    fromR: number;
    fromC: number;
    toR: number;
    toC: number;
  } | null>(null);
  const [practiceFeedback, setPracticeFeedback] = useState<{
    tone: 'info' | 'error' | 'success';
    text: string;
  }>({
    tone: 'info',
    text: item.practice?.prompt ?? '',
  });
  const [vfxTick, setVfxTick] = useState(0);
  const [practiceRunId, setPracticeRunId] = useState(0);
  const [practiceReady, setPracticeReady] = useState(true);
  const [fatalWarning, setFatalWarning] = useState<FatalWarningState | null>(null);

  const sealTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const setupTimerRef = useRef<number | null>(null);
  const wood = getBoardWoodColors(settings.boardTheme);
  const spec = useMemo(() => getFullBoardSpec(gameType), [gameType]);

  const cellW = spec.isIntersection
    ? (spec.svgW - spec.padX * 2) / (spec.cols - 1)
    : (spec.svgW - spec.padX * 2) / spec.cols;
  const cellH = spec.isIntersection
    ? (spec.svgH - spec.padY * 2) / (spec.rows - 1)
    : (spec.svgH - spec.padY * 2) / spec.rows;

  const getCoord = (r: number, c: number) => {
    if (spec.isIntersection) {
      return { x: spec.padX + c * cellW, y: spec.padY + r * cellH };
    }
    return {
      x: spec.padX + c * cellW + cellW / 2,
      y: spec.padY + r * cellH + cellH / 2,
    };
  };

  // Reset cleanly whenever item or game changes -> auto-play system demonstration!
  useEffect(() => {
    if (setupTimerRef.current) window.clearTimeout(setupTimerRef.current);
    setMode('demo');
    setStepIdx(0);
    setIsPlaying(true);
    setSeal(null);
    setShaking(false);
    setFatalWarning(null);
    setPracticePieces(item.practice?.pieces.map((p) => ({ ...p })) ?? []);
    setSelected(null);
    setSolved(false);
    setShowHint(false);
    setPracticeTrail(null);
    setPracticeReady(true);
    setPracticeFeedback({ tone: 'info', text: item.practice?.prompt ?? '' });
  }, [item, gameType]);

  // In Practice Mode, if there is a preceding setupMove ("前一步"), play it first so the learner sees how the threat arose!
  useEffect(() => {
    if (mode !== 'practice' || !item.practice) return;
    if (setupTimerRef.current) window.clearTimeout(setupTimerRef.current);
    const pr = item.practice;
    setSelected(null);
    setSolved(false);
    setShowHint(false);
    setFatalWarning(null);

    if (!pr.setupMove) {
      setPracticePieces(pr.pieces.map((p) => ({ ...p })));
      setPracticeTrail(null);
      setPracticeReady(true);
      setPracticeFeedback({ tone: 'info', text: pr.prompt });
      return;
    }

    // Start on the board BEFORE the preceding move
    setPracticePieces(pr.pieces.map((p) => ({ ...p })));
    setPracticeTrail(null);
    setPracticeReady(false);
    setPracticeFeedback({
      tone: 'info',
      text: `前一步演練中：${pr.setupMove.caption}`,
    });

    setupTimerRef.current = window.setTimeout(() => {
      const nextPieces = applyStepsUpTo(pr.pieces, [pr.setupMove!], 1);
      setPracticePieces(nextPieces);
      if (pr.setupMove!.kind === 'move' && pr.setupMove!.from && pr.setupMove!.to) {
        setPracticeTrail({
          fromR: pr.setupMove!.from.r,
          fromC: pr.setupMove!.from.c,
          toR: pr.setupMove!.to.r,
          toC: pr.setupMove!.to.c,
        });
      }
      soundEngine.play(pr.setupMove!.dramatic ? 'check' : 'move', {
        enabled: settings.soundEnabled,
        volume: Math.min(settings.volume, 65),
        style: settings.soundStyle,
        gameType,
        boardTheme: settings.boardTheme,
      });
      setPracticeReady(true);
      setPracticeFeedback({ tone: 'info', text: pr.prompt });
    }, 1350);

    return () => {
      if (setupTimerRef.current) window.clearTimeout(setupTimerRef.current);
    };
  }, [mode, item, practiceRunId, settings.soundEnabled, settings.soundStyle, settings.volume]);

  // Auto-playback timer for System Live Demonstration (unhurried pacing so every move & caption is clear)
  useEffect(() => {
    if (mode !== 'demo' || !isPlaying) return;
    if (stepIdx >= item.steps.length) {
      setIsPlaying(false);
      return;
    }
    const stepDelayMap = {
      verySlow: { first: 2000, step: 4800 },
      slow: { first: 1500, step: 3400 },
      normal: { first: 1000, step: 2200 },
    } as const;
    const { first, step } = stepDelayMap[playbackSpeed];
    const delay = stepIdx === 0 ? first : step;
    const id = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(item.steps.length, prev + 1));
    }, delay);
    return () => window.clearTimeout(id);
  }, [isPlaying, item.steps.length, mode, playbackSpeed, stepIdx]);

  // Play subtle sound & seal when stepping in demo mode
  const activeStep: DemoStep | null = mode === 'demo' && stepIdx > 0 ? item.steps[stepIdx - 1] ?? null : null;

  useEffect(() => {
    if (!activeStep || mode !== 'demo') return;

    if (activeStep.kind === 'move' || activeStep.kind === 'place' || activeStep.kind === 'flip') {
      const sfx = activeStep.dramatic
        ? 'check'
        : activeStep.remove?.length || activeStep.flipToSide?.length
        ? 'capture'
        : activeStep.kind === 'flip'
        ? 'royalFlip'
        : 'move';
      soundEngine.play(sfx, {
        enabled: settings.soundEnabled,
        volume: Math.min(settings.volume, 65),
        style: settings.soundStyle,
        gameType,
        boardTheme: settings.boardTheme,
      });
    }

    if (activeStep.seal && activeStep.seal.tone !== 'check') {
      setSeal({ ...activeStep.seal, id: Date.now() + Math.random() });
      if (sealTimerRef.current) window.clearTimeout(sealTimerRef.current);
      sealTimerRef.current = window.setTimeout(() => setSeal(null), 1350);
    }
  }, [activeStep, mode, settings.soundEnabled, settings.soundStyle, settings.volume]);

  const demoPieces = useMemo(
    () => applyStepsUpTo(item.initialPieces, item.steps, stepIdx),
    [item.initialPieces, item.steps, stepIdx]
  );

  const visiblePieces = mode === 'demo' ? demoPieces : practicePieces;

  const resetPractice = () => {
    setPracticeRunId((n) => n + 1);
  };

  const handlePracticeClick = (r: number, c: number) => {
    if (mode !== 'practice' || solved || !practiceReady || !item.practice) return;
    const pr = item.practice;
    const clickedPiece = practicePieces.find((p) => p.r === r && p.c === c);

    // 1. Flip mode
    if (pr.mode === 'flip') {
      if (r === pr.expectedTo.r && c === pr.expectedTo.c) {
        setPracticePieces((prev) =>
          prev.map((p) =>
            p.r === r && p.c === c
              ? {
                  ...p,
                  hidden: false,
                  label: pr.revealOnSuccess?.label ?? '帥',
                  side: pr.revealOnSuccess?.side ?? 'red',
                }
              : p
          )
        );
        setSolved(true);
        setVfxTick((n) => n + 1);
        setPracticeFeedback({ tone: 'success', text: pr.successText });
        soundEngine.play('royalFlip', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType,
          boardTheme: settings.boardTheme,
        });
        onComplete();
      } else {
        setPracticeFeedback({ tone: 'error', text: pr.wrongHint });
      }
      return;
    }

    // 2. Place mode
    if (pr.mode === 'place') {
      if (clickedPiece) return;
      const forbidden = pr.forbiddenMoves?.find((fm) => fm.to.r === r && fm.to.c === c);
      if (forbidden) {
        setShaking(true);
        if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
        shakeTimerRef.current = window.setTimeout(() => setShaking(false), 360);
        soundEngine.play('check', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType,
          boardTheme: settings.boardTheme,
        });
        setFatalWarning({
          title: forbidden.title ?? '致命警告：落子於此您將死亡！',
          message: forbidden.message,
          detail: forbidden.detail,
        });
        setPracticeFeedback({ tone: 'error', text: forbidden.message });
        return;
      }
      if (r === pr.expectedTo.r && c === pr.expectedTo.c) {
        const rmSet = new Set((pr.removeOnSuccess ?? []).map((pt) => `${pt.r}-${pt.c}`));
        const flSet = new Set((pr.flipOnSuccess ?? []).map((pt) => `${pt.r}-${pt.c}`));
        const placedSide = pr.placePiece?.side ?? 'black';
        setPracticePieces((prev) => [
          ...prev
            .filter((p) => !rmSet.has(`${p.r}-${p.c}`))
            .map((p) => (flSet.has(`${p.r}-${p.c}`) ? { ...p, side: placedSide } : p)),
          {
            id: `pr-placed-${Date.now()}`,
            r,
            c,
            label: pr.placePiece?.label ?? '',
            side: placedSide,
            chessType: pr.placePiece?.chessType,
          },
        ]);
        setSolved(true);
        setVfxTick((n) => n + 1);
        setPracticeFeedback({ tone: 'success', text: pr.successText });
        soundEngine.play(pr.dramatic ? 'check' : 'win', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType,
          boardTheme: settings.boardTheme,
        });
        onComplete();
      } else {
        setPracticeFeedback({ tone: 'error', text: pr.wrongHint });
      }
      return;
    }

    // 3. Move mode
    const isPlayerSide = (p: DemoPiece) =>
      gameType === 'chess' || gameType === 'checkers' ? p.side === 'white' : p.side === 'red';

    if (!selected) {
      if (clickedPiece && !clickedPiece.hidden && isPlayerSide(clickedPiece)) {
        setSelected({ r, c });
        soundEngine.play('click', {
          enabled: settings.soundEnabled,
          volume: settings.volume,
          style: settings.soundStyle,
          gameType,
          boardTheme: settings.boardTheme,
        });
      } else {
        setPracticeFeedback({
          tone: 'error',
          text:
            gameType === 'chess' || gameType === 'checkers'
              ? '請先點擊己方白棋，再點目標位置！'
              : gameType === 'shogi'
              ? '請先點擊尖端朝上的己方將棋，再點目標格！'
              : '請先點擊己方紅棋，再點目標位置！',
        });
      }
      return;
    }

    if (selected.r === r && selected.c === c) {
      setSelected(null);
      return;
    }

    if (clickedPiece && !clickedPiece.hidden && isPlayerSide(clickedPiece)) {
      setSelected({ r, c });
      return;
    }

    // Check forbidden suicidal moves first so learner gets explicit lethal warning ("如果移動此步您將死亡")!
    const forbidden = pr.forbiddenMoves?.find(
      (fm) =>
        fm.to.r === r &&
        fm.to.c === c &&
        (!fm.from || (fm.from.r === selected.r && fm.from.c === selected.c))
    );
    if (forbidden) {
      setShaking(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShaking(false), 360);
      soundEngine.play('check', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType,
        boardTheme: settings.boardTheme,
      });
      setFatalWarning({
        title: forbidden.title ?? '致命警告：移動此步您將死亡！',
        message: forbidden.message,
        detail: forbidden.detail,
      });
      setPracticeFeedback({ tone: 'error', text: forbidden.message });
      setSelected(null);
      return;
    }

    if (
      pr.expectedFrom &&
      selected.r === pr.expectedFrom.r &&
      selected.c === pr.expectedFrom.c &&
      r === pr.expectedTo.r &&
      c === pr.expectedTo.c
    ) {
      const rmSet = new Set((pr.removeOnSuccess ?? []).map((pt) => `${pt.r}-${pt.c}`));
      setPracticePieces((prev) =>
        prev
          .filter((p) => !(p.r === r && p.c === c) && !rmSet.has(`${p.r}-${p.c}`))
          .map((p) => {
            if (p.r === selected.r && p.c === selected.c) {
              return {
                ...p,
                r,
                c,
                label: pr.promoteTo?.label ?? p.label,
                chessType: pr.promoteTo?.chessType ?? p.chessType,
                promoted: pr.promoteTo?.promoted ?? p.promoted,
                king: pr.promoteTo?.king ?? p.king,
              };
            }
            if (
              pr.extraMoveOnSuccess &&
              p.r === pr.extraMoveOnSuccess.from.r &&
              p.c === pr.extraMoveOnSuccess.from.c
            ) {
              return {
                ...p,
                r: pr.extraMoveOnSuccess.to.r,
                c: pr.extraMoveOnSuccess.to.c,
              };
            }
            return p;
          })
      );
      setPracticeTrail({ fromR: selected.r, fromC: selected.c, toR: r, toC: c });
      setSelected(null);
      setSolved(true);
      setVfxTick((n) => n + 1);
      setPracticeFeedback({ tone: 'success', text: pr.successText });
      soundEngine.play(pr.dramatic ? 'check' : 'win', {
        enabled: settings.soundEnabled,
        volume: settings.volume,
        style: settings.soundStyle,
        gameType,
        boardTheme: settings.boardTheme,
      });
      onComplete();
    } else {
      setPracticeFeedback({ tone: 'error', text: pr.wrongHint });
      setSelected(null);
    }
  };

  // Dynamic piece radius scaled cleanly to each full-size board's cell size
  const pieceRadius = Math.min(cellW, cellH) * 0.43;

  const renderBoardSurface = () => {
    if (gameType === 'xiangqi') {
      const left = spec.padX;
      const right = spec.svgW - spec.padX;
      const top = spec.padY;
      const bottom = spec.svgH - spec.padY;
      const y4 = top + 4 * cellH;
      const y5 = top + 5 * cellH;
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
          <rect x="8" y="8" width={spec.svgW - 16} height={spec.svgH - 16} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
          <rect x="12" y="12" width={spec.svgW - 24} height={spec.svgH - 24} rx="3" fill="none" stroke="#C59852" strokeWidth="1" />
          {/* Chu River */}
          <rect x={left} y={y4} width={right - left} height={y5 - y4} fill={wood.river} />
          <g stroke="#4E3416" strokeWidth="1.1">
            {Array.from({ length: 10 }, (_, r) => (
              <line key={`xq-h-${r}`} x1={left} y1={top + r * cellH} x2={right} y2={top + r * cellH} />
            ))}
            {Array.from({ length: 9 }, (_, c) => {
              const x = left + c * cellW;
              if (c === 0 || c === 8) {
                return <line key={`xq-v-${c}`} x1={x} y1={top} x2={x} y2={bottom} />;
              }
              return (
                <g key={`xq-v-${c}`}>
                  <line x1={x} y1={top} x2={x} y2={y4} />
                  <line x1={x} y1={y5} x2={x} y2={bottom} />
                </g>
              );
            })}
            {/* Top & Bottom 9-Palace Diagonals */}
            <line x1={left + 3 * cellW} y1={top} x2={left + 5 * cellW} y2={top + 2 * cellH} />
            <line x1={left + 5 * cellW} y1={top} x2={left + 3 * cellW} y2={top + 2 * cellH} />
            <line x1={left + 3 * cellW} y1={top + 7 * cellH} x2={left + 5 * cellW} y2={bottom} />
            <line x1={left + 5 * cellW} y1={top + 7 * cellH} x2={left + 3 * cellW} y2={bottom} />
          </g>
          <text
            x={left + 2 * cellW}
            y={(y4 + y5) / 2 + 1}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="serif"
            fontSize="16"
            fontWeight="700"
            fill="#5C3D1A"
            opacity="0.82"
          >
            楚 河
          </text>
          <text
            x={left + 6 * cellW}
            y={(y4 + y5) / 2 + 1}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="serif"
            fontSize="16"
            fontWeight="700"
            fill="#5C3D1A"
            opacity="0.82"
          >
            漢 界
          </text>
        </>
      );
    }

    if (gameType === 'chess' || gameType === 'checkers') {
      const files = 'abcdefgh';
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill="#4B2E17" />
          {Array.from({ length: 8 }, (_, r) =>
            Array.from({ length: 8 }, (__, c) => {
              const isDark = (r + c) % 2 === 1;
              return (
                <rect
                  key={`sq-${r}-${c}`}
                  x={spec.padX + c * cellW}
                  y={spec.padY + r * cellH}
                  width={cellW}
                  height={cellH}
                  fill={isDark ? '#9B6C43' : '#F3E5CE'}
                />
              );
            })
          )}
          <rect
            x={spec.padX}
            y={spec.padY}
            width={cellW * 8}
            height={cellH * 8}
            fill="none"
            stroke="#D4A860"
            strokeWidth="1.5"
          />
          {/* File & Rank coordinates */}
          {Array.from({ length: 8 }, (_, i) => (
            <g key={`coord-${i}`} fill="#E8C988" fontSize="9.5" fontWeight="600" opacity="0.88">
              <text x={spec.padX + i * cellW + cellW / 2} y={spec.svgH - 6} textAnchor="middle">
                {files[i]}
              </text>
              <text x={9} y={spec.padY + i * cellH + cellH / 2 + 3} textAnchor="middle">
                {8 - i}
              </text>
            </g>
          ))}
        </>
      );
    }

    if (gameType === 'othello') {
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill="#3C2512" />
          <rect
            x={spec.padX}
            y={spec.padY}
            width={cellW * 8}
            height={cellH * 8}
            fill="#164B30"
          />
          <g stroke="#C8A054" strokeWidth="1" opacity="0.74">
            {Array.from({ length: 9 }, (_, i) => (
              <g key={`ot-l-${i}`}>
                <line
                  x1={spec.padX}
                  y1={spec.padY + i * cellH}
                  x2={spec.padX + cellW * 8}
                  y2={spec.padY + i * cellH}
                />
                <line
                  x1={spec.padX + i * cellW}
                  y1={spec.padY}
                  x2={spec.padX + i * cellW}
                  y2={spec.padY + cellH * 8}
                />
              </g>
            ))}
          </g>
          {[
            [2, 2],
            [2, 6],
            [6, 2],
            [6, 6],
          ].map(([r, c]) => (
            <circle
              key={`ot-d-${r}-${c}`}
              cx={spec.padX + c * cellW}
              cy={spec.padY + r * cellH}
              r="2.4"
              fill="#E5C075"
            />
          ))}
        </>
      );
    }

    if (gameType === 'shogi') {
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
          <rect x="6" y="6" width={spec.svgW - 12} height={spec.svgH - 12} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
          <rect x="10" y="10" width={spec.svgW - 20} height={spec.svgH - 20} rx="3" fill="none" stroke="#C59852" strokeWidth="1" />
          {/* Enemy / Home Promotion Zone subtle tint */}
          <rect x={spec.padX} y={spec.padY} width={cellW * 9} height={cellH * 3} fill="#A62520" fillOpacity="0.06" />
          <rect x={spec.padX} y={spec.padY + cellH * 6} width={cellW * 9} height={cellH * 3} fill="#2E6B47" fillOpacity="0.05" />
          <g stroke="#4E3416" strokeWidth="1.05">
            {Array.from({ length: 10 }, (_, i) => (
              <g key={`sg-l-${i}`}>
                <line
                  x1={spec.padX}
                  y1={spec.padY + i * cellH}
                  x2={spec.padX + cellW * 9}
                  y2={spec.padY + i * cellH}
                />
                <line
                  x1={spec.padX + i * cellW}
                  y1={spec.padY}
                  x2={spec.padX + i * cellW}
                  y2={spec.padY + cellH * 9}
                />
              </g>
            ))}
          </g>
          {[
            [3, 3],
            [3, 6],
            [6, 3],
            [6, 6],
          ].map(([r, c]) => (
            <circle
              key={`sg-d-${r}-${c}`}
              cx={spec.padX + c * cellW}
              cy={spec.padY + r * cellH}
              r="2.4"
              fill="#4E3416"
            />
          ))}
        </>
      );
    }

    if (gameType === 'go' || gameType === 'gomoku') {
      const n = spec.rows;
      const stars =
        gameType === 'go'
          ? [
              [3, 3],
              [3, 9],
              [6, 6],
              [9, 3],
              [9, 9],
            ]
          : [
              [3, 3],
              [3, 11],
              [7, 7],
              [11, 3],
              [11, 11],
            ];
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
          <rect x="7" y="7" width={spec.svgW - 14} height={spec.svgH - 14} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
          <rect x="11" y="11" width={spec.svgW - 22} height={spec.svgH - 22} rx="3" fill="none" stroke="#C59852" strokeWidth="1" />
          <g stroke="#4E381C" strokeWidth="0.95">
            {Array.from({ length: n }, (_, i) => (
              <g key={`gg-l-${i}`}>
                <line
                  x1={spec.padX}
                  y1={spec.padY + i * cellH}
                  x2={spec.svgW - spec.padX}
                  y2={spec.padY + i * cellH}
                />
                <line
                  x1={spec.padX + i * cellW}
                  y1={spec.padY}
                  x2={spec.padX + i * cellW}
                  y2={spec.svgH - spec.padY}
                />
              </g>
            ))}
          </g>
          {stars.map(([r, c]) => (
            <circle
              key={`gg-s-${r}-${c}`}
              cx={spec.padX + c * cellW}
              cy={spec.padY + r * cellH}
              r="2.8"
              fill="#4E381C"
            />
          ))}
        </>
      );
    }

    // Dark Chess 4x8 full board
    return (
      <>
        <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
        <rect x="6" y="6" width={spec.svgW - 12} height={spec.svgH - 12} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
        <g stroke="#4E3416" strokeWidth="1.2">
          {Array.from({ length: 5 }, (_, r) => (
            <line
              key={`dc-h-${r}`}
              x1={spec.padX}
              y1={spec.padY + r * cellH}
              x2={spec.padX + cellW * 8}
              y2={spec.padY + r * cellH}
            />
          ))}
          {Array.from({ length: 9 }, (_, c) => (
            <line
              key={`dc-v-${c}`}
              x1={spec.padX + c * cellW}
              y1={spec.padY}
              x2={spec.padX + c * cellW}
              y2={spec.padY + cellH * 4}
            />
          ))}
        </g>
      </>
    );
  };

  const renderPiece = (p: DemoPiece, idx: number) => {
    const { x, y } = getCoord(p.r, p.c);
    const isSel = mode === 'practice' && selected?.r === p.r && selected?.c === p.c;
    const r = pieceRadius;

    if (gameType === 'go' || gameType === 'gomoku' || gameType === 'othello') {
      const sr = gameType === 'othello' ? r * 0.88 : r * 0.96;
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
          <circle cx="1.2" cy="2" r={sr} fill="#140B04" opacity="0.38" />
          <circle
            cx="0"
            cy="0"
            r={sr}
            fill={p.side === 'black' ? 'url(#fb-stone-black)' : 'url(#fb-stone-white)'}
            stroke={gameType === 'othello' ? '#C89B54' : p.side === 'white' ? '#B0A08A' : 'none'}
            strokeWidth={gameType === 'othello' ? '1.2' : '0.7'}
          />
        </g>
      );
    }

    if (gameType === 'chess') {
      const pieceType = p.chessType ?? 'p';
      const pieceColor = p.side === 'white' ? 'w' : 'b';
      return (
        <g
          key={p.id || idx}
          transform={`translate(${x}, ${isSel ? y - 3 : y})`}
          className={mode === 'practice' ? 'cursor-pointer' : ''}
        >
          <ChessPieceG
            type={pieceType}
            color={pieceColor}
            cx={0}
            cy={0}
            size={Math.min(cellW, cellH) * 0.92}
            prefix="fb"
          />
        </g>
      );
    }

    if (gameType === 'checkers') {
      return (
        <g
          key={p.id || idx}
          transform={`translate(${x}, ${isSel ? y - 3 : y})`}
          className={mode === 'practice' ? 'cursor-pointer' : ''}
        >
          <ellipse cx="1.2" cy="3.4" rx={r * 0.92} ry={r * 0.84} fill="#120904" opacity="0.45" />
          <circle
            cx="0"
            cy="0"
            r={r * 0.9}
            fill={p.side === 'white' ? 'url(#fb-ivory)' : 'url(#fb-ebony)'}
            stroke={p.king ? '#F3C767' : p.side === 'white' ? '#B59360' : '#856542'}
            strokeWidth={p.king ? '2.2' : '1.4'}
          />
          <circle
            cx="0"
            cy="0"
            r={r * 0.65}
            fill="none"
            stroke={p.side === 'white' ? '#CBB084' : '#6A5643'}
            strokeWidth="1"
            opacity="0.8"
          />
          {p.king && (
            <text
              y="0.8"
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={r * 0.85}
              fill={p.side === 'white' ? '#9C6B16' : '#F8D47C'}
            >
              ♛
            </text>
          )}
        </g>
      );
    }

    if (gameType === 'shogi') {
      const rot = p.side === 'black' ? 180 : 0;
      return (
        <g
          key={p.id || idx}
          transform={`translate(${x}, ${isSel ? y - 2.5 : y}) rotate(${rot})`}
          className={mode === 'practice' ? 'cursor-pointer' : ''}
        >
          <polygon
            points="0,-16 12,-11 14,15 -14,15 -12,-11"
            fill="#1D1106"
            opacity="0.34"
            transform="translate(1, 2.2)"
          />
          <polygon
            points="0,-16 12,-11 14,15 -14,15 -12,-11"
            fill="url(#fb-wood-disc)"
            stroke={p.promoted ? '#A62520' : '#7D572A'}
            strokeWidth="1.2"
          />
          <text
            y="2"
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="serif"
            fontWeight="800"
            fontSize="15"
            fill={p.promoted ? '#B31F1A' : '#1E140B'}
          >
            {p.label}
          </text>
        </g>
      );
    }

    // Xiangqi & Dark Chess face-down tile
    if (p.hidden) {
      return (
        <g
          key={p.id || idx}
          transform={`translate(${x}, ${y})`}
          className={mode === 'practice' ? 'cursor-pointer' : ''}
        >
          <ellipse cx="1.6" cy="3.2" rx={r} ry={r * 0.92} fill="#1A0E04" opacity="0.42" />
          <ellipse cx="0" cy="0" rx={r} ry={r * 0.92} fill="url(#fb-back-disc)" />
          <ellipse cx="0" cy="0" rx={r * 0.76} ry={r * 0.7} fill="none" stroke="#F1CF86" strokeWidth="1.1" opacity="0.82" />
          <path d="M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2 Z" fill="#F3D186" opacity="0.88" />
        </g>
      );
    }

    // Xiangqi & Dark Chess revealed wooden disc
    const isXiangqi = gameType === 'xiangqi';
    const dr = isXiangqi ? r * 1.1 : r;
    return (
      <g
        key={p.id || idx}
        transform={`translate(${x}, ${isSel ? y - 3 : y})`}
        className={mode === 'practice' ? 'cursor-pointer' : ''}
      >
        <ellipse cx="1.5" cy="3.2" rx={dr} ry={dr * 0.94} fill="#1A0E04" opacity="0.4" />
        <ellipse cx="0" cy="0" rx={dr} ry={dr * 0.94} fill="url(#fb-wood-disc)" />
        <ellipse
          cx="0"
          cy="0"
          rx={dr * 0.84}
          ry={dr * 0.79}
          fill="none"
          stroke={p.side === 'red' ? '#9E2B25' : '#25180B'}
          strokeWidth="1.4"
          opacity="0.88"
        />
        <text
          y="0.2"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="serif"
          fontWeight="800"
          fontSize={isXiangqi ? dr * 1.24 : dr * 1.12}
          fill={p.side === 'red' ? '#9E2B25' : '#1E140A'}
        >
          {p.label}
        </text>
      </g>
    );
  };

  const renderHighlight = (h: DemoHighlight, idx: number) => {
    const { x, y } = getCoord(h.r, h.c);
    const hr = pieceRadius * 0.86;
    if (h.tone === 'legal') {
      return (
        <g key={`hl-${idx}`} pointerEvents="none">
          <g transform={`translate(${x}, ${y})`}>
            <circle cx="0" cy="0" r={hr * 0.88} fill="#2E8B57" fillOpacity="0.22" stroke="#2E8B57" strokeWidth="1.6" />
            <circle cx="0" cy="0" r={Math.max(3.6, hr * 0.34)} fill="#2E8B57" stroke="#FFF8E2" strokeWidth="1" />
          </g>
        </g>
      );
    }
    if (h.tone === 'capture') {
      return (
        <g key={`hl-${idx}`} pointerEvents="none">
          <g transform={`translate(${x}, ${y})`}>
            <circle cx="0" cy="0" r={hr * 1.08} fill="#D93829" fillOpacity="0.2" stroke="#E04338" strokeWidth="1.8" strokeDasharray="4 2" />
          </g>
        </g>
      );
    }
    if (h.tone === 'blocked') {
      return (
        <g key={`hl-${idx}`} pointerEvents="none">
          <g transform={`translate(${x}, ${y})`}>
            <circle cx="0" cy="0" r={hr * 0.82} fill="#A62520" fillOpacity="0.86" stroke="#FFF4DA" strokeWidth="1.2" />
            <text y="0.5" textAnchor="middle" dominantBaseline="central" fontSize="9.5" fontWeight="700" fill="#FFF6DE">
              ✕
            </text>
          </g>
        </g>
      );
    }
    if (h.tone === 'zone') {
      return (
        <g key={`hl-${idx}`} pointerEvents="none">
          <g transform={`translate(${x}, ${y})`}>
            <circle cx="0" cy="0" r={hr * 1.05} fill="#10B981" fillOpacity="0.24" stroke="#059669" strokeWidth="2.1" strokeDasharray="4 3" />
          </g>
        </g>
      );
    }
    return (
      <g key={`hl-${idx}`} transform={`translate(${x}, ${y})`} pointerEvents="none">
        <circle cx="0" cy="0" r={hr * 1.1} fill="none" stroke="#2563EB" strokeWidth="2.4" />
      </g>
    );
  };

  const renderHighlightLabel = (h: DemoHighlight, idx: number) => {
    if (!h.label) return null;
    const { x, y } = getCoord(h.r, h.c);
    const hr = pieceRadius;
    if (h.tone === 'legal') {
      return (
        <SvgSmartBadge
          key={`hl-lbl-${idx}`}
          x={x}
          y={y}
          label={h.label}
          offsetY={hr + 11}
          fill="#1F633C"
          stroke="#C9F2D7"
          textColor="#FFF9EC"
          fontSize={8.8}
          boardWidth={spec.svgW}
          boardHeight={spec.svgH}
        />
      );
    }
    if (h.tone === 'capture') {
      return (
        <SvgSmartBadge
          key={`hl-lbl-${idx}`}
          x={x}
          y={y}
          label={h.label}
          offsetY={hr + 11}
          fill="#B91C1C"
          stroke="#FFFFFF"
          textColor="#FFFFFF"
          fontSize={8.8}
          boardWidth={spec.svgW}
          boardHeight={spec.svgH}
        />
      );
    }
    if (h.tone === 'blocked') {
      return (
        <SvgSmartBadge
          key={`hl-lbl-${idx}`}
          x={x}
          y={y}
          label={h.label}
          offsetY={hr + 11}
          preferBelow
          fill="#991B1B"
          stroke="#FFFFFF"
          textColor="#FFFFFF"
          fontSize={8.6}
          boardWidth={spec.svgW}
          boardHeight={spec.svgH}
        />
      );
    }
    if (h.tone === 'zone') {
      return (
        <SvgSmartBadge
          key={`hl-lbl-${idx}`}
          x={x}
          y={y}
          label={h.label}
          offsetY={hr + 11}
          preferBelow
          fill="#047857"
          stroke="#FFFFFF"
          textColor="#FFFFFF"
          fontSize={8.8}
          boardWidth={spec.svgW}
          boardHeight={spec.svgH}
        />
      );
    }
    return null;
  };

  const activeWinLine =
    mode === 'demo'
      ? activeStep?.winLine
      : solved
      ? item.practice?.winLine
      : undefined;

  const captionText =
    mode === 'demo'
      ? activeStep?.caption ?? item.initialCaption
      : practiceFeedback.text;

  const demoDestination =
    mode === 'demo' && activeStep
      ? activeStep.to ?? activeStep.placePiece ?? activeStep.reveal
      : null;

  return (
    <div className="flex flex-col gap-3.5">
      {/* Mode Switcher: Live System Demo vs Hands-on Practice */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex p-1 rounded-xl bg-surface-2 border border-line gap-1">
          <button
            type="button"
            onClick={() => {
              setMode('demo');
              setIsPlaying(true);
              if (stepIdx >= item.steps.length) setStepIdx(0);
            }}
            className={`px-3.5 py-1.5 rounded-lg font-label text-label-md inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              mode === 'demo'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-ink-2 hover:text-ink'
            }`}
          >
            <span className="material-symbols-outlined material-symbols-filled text-[17px]">
              smart_display
            </span>
            <span>系統實況示範</span>
          </button>
          {item.practice && (
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setMode('practice');
              }}
              className={`px-3.5 py-1.5 rounded-lg font-label text-label-md inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                mode === 'practice'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <span className="material-symbols-outlined material-symbols-filled text-[17px]">
                touch_app
              </span>
              <span>輪到我動手演練</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'demo' && (
            <div
              className="inline-flex items-center p-0.5 rounded-lg bg-surface-2 border border-line gap-0.5"
              role="group"
              aria-label="示範速度"
            >
              {(
                [
                  { id: 'verySlow', label: '極慢' },
                  { id: 'slow', label: '慢速' },
                  { id: 'normal', label: '正常' },
                ] as const
              ).map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setPlaybackSpeed(sp.id)}
                  className={`px-2 py-1 rounded-md font-label text-[11.5px] transition-colors cursor-pointer whitespace-nowrap ${
                    playbackSpeed === sp.id
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          )}
          <span className="font-label text-label-md text-ink-2 tabular-nums">
            {mode === 'demo'
              ? `演練步驟 ${stepIdx} / ${item.steps.length}`
              : solved
              ? '走法正確'
              : '請於完整棋盤動手操作'}
          </span>
        </div>
      </div>

      {/* Synchronized Narration / Feedback Box (fixed height so step/feedback changes never shift the board) */}
      <div
        role="status"
        className={`h-[70px] sm:h-[78px] overflow-y-auto overscroll-contain rounded-xl border px-3.5 pt-2 pb-3.5 flex items-start gap-2.5 ${
          mode === 'practice' && practiceFeedback.tone === 'success'
            ? 'bg-[#E7F4EC] border-[#6FA783] text-[#1D4E31]'
            : mode === 'practice' && practiceFeedback.tone === 'error'
            ? 'bg-[#FCECEB] border-[#D9827B] text-[#7D221D]'
            : 'bg-primary-soft/55 border-line text-ink'
        }`}
      >
        <span
          className="material-symbols-outlined material-symbols-filled text-[20px] text-primary shrink-0"
          aria-hidden="true"
        >
          {mode === 'demo'
            ? isPlaying
              ? 'play_circle'
              : 'menu_book'
            : practiceFeedback.tone === 'success'
            ? 'auto_awesome'
            : practiceFeedback.tone === 'error'
            ? 'error_outline'
            : 'touch_app'}
        </span>
        <p className="font-body text-body-md leading-relaxed flex-1">{captionText}</p>
      </div>

      {/* REAL FULL-SIZE BOARD (viewport-fit for desktop & mobile) */}
      <div className={getBoardFitClass(gameType, 'academy')}>
        <OrnateBoardFrame
          ariaLabel={`${item.title}完整棋盤示範`}
          shaking={shaking}
          seal={mode === 'demo' ? seal : null}
        >
          <svg
            viewBox={`0 0 ${spec.svgW} ${spec.svgH}`}
            className="w-full h-auto block rounded-xl"
            role="img"
            aria-label={`${item.title}完整尺寸互動棋盤`}
          >
            <defs>
              <SharedVfxDefs prefix="fb" />
              <ChessPieceDefs prefix="fb" />
              <radialGradient id="fb-wood-disc" cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="38%" stopColor="#FAF0DF" />
                <stop offset="80%" stopColor="#DEC6A2" />
                <stop offset="100%" stopColor="#B8976B" />
              </radialGradient>
              <radialGradient id="fb-back-disc" cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#C49357" />
                <stop offset="45%" stopColor="#8A5E30" />
                <stop offset="100%" stopColor="#3D260E" />
              </radialGradient>
              <radialGradient id="fb-stone-black" cx="32%" cy="28%" r="68%">
                <stop offset="0%" stopColor="#776552" />
                <stop offset="32%" stopColor="#32271B" />
                <stop offset="100%" stopColor="#0C0804" />
              </radialGradient>
              <radialGradient id="fb-stone-white" cx="32%" cy="28%" r="68%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="56%" stopColor="#F5EFE5" />
                <stop offset="100%" stopColor="#B9A78E" />
              </radialGradient>
              <radialGradient id="fb-ivory" cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#FFFDF8" />
                <stop offset="65%" stopColor="#EDE0C9" />
                <stop offset="100%" stopColor="#BDA682" />
              </radialGradient>
              <radialGradient id="fb-ebony" cx="32%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#5D6472" />
                <stop offset="55%" stopColor="#272C36" />
                <stop offset="100%" stopColor="#12141A" />
              </radialGradient>
            </defs>

            {renderBoardSurface()}

            {/* Step Highlights (legal move grids, blocked points, danger zones) */}
            {mode === 'demo' &&
              activeStep?.highlights?.map((h, idx) => renderHighlight(h, idx))}

            {/* Demo Move Arc Trail */}
            {mode === 'demo' && activeStep?.kind === 'move' && activeStep.from && activeStep.to && (
              <MoveArcTrailSvg
                fromX={getCoord(activeStep.from.r, activeStep.from.c).x}
                fromY={getCoord(activeStep.from.r, activeStep.from.c).y}
                toX={getCoord(activeStep.to.r, activeStep.to.c).x}
                toY={getCoord(activeStep.to.r, activeStep.to.c).y}
                prefix="fb"
                isCapture={Boolean(activeStep.remove?.length || activeStep.dramatic)}
              />
            )}

            {/* Practice Hint Glow */}
            {mode === 'practice' && !solved && item.practice && (showHint || item.practice.mode === 'flip') && (
              <g pointerEvents="none">
                {item.practice.expectedFrom && showHint && (
                  <RoyalSelectionHaloSvg
                    x={getCoord(item.practice.expectedFrom.r, item.practice.expectedFrom.c).x}
                    y={getCoord(item.practice.expectedFrom.r, item.practice.expectedFrom.c).y}
                    prefix="fb"
                    radius={pieceRadius + 4}
                  />
                )}
                <circle
                  cx={getCoord(item.practice.expectedTo.r, item.practice.expectedTo.c).x}
                  cy={getCoord(item.practice.expectedTo.r, item.practice.expectedTo.c).y}
                  r={pieceRadius + 3}
                  fill="#38BDF8"
                  fillOpacity="0.22"
                  className="animate-danger-beacon"
                />
                <circle
                  cx={getCoord(item.practice.expectedTo.r, item.practice.expectedTo.c).x}
                  cy={getCoord(item.practice.expectedTo.r, item.practice.expectedTo.c).y}
                  r={pieceRadius + 2}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="2.2"
                  strokeDasharray="4 3"
                />
              </g>
            )}

            {/* Practice Selected Piece Halo */}
            {mode === 'practice' && selected && (
              <RoyalSelectionHaloSvg
                x={getCoord(selected.r, selected.c).x}
                y={getCoord(selected.r, selected.c).y}
                prefix="fb"
                radius={pieceRadius + 4}
              />
            )}

            {/* Practice Success Move Trail */}
            {mode === 'practice' && practiceTrail && (
              <MoveArcTrailSvg
                fromX={getCoord(practiceTrail.fromR, practiceTrail.fromC).x}
                fromY={getCoord(practiceTrail.fromR, practiceTrail.fromC).y}
                toX={getCoord(practiceTrail.toR, practiceTrail.toC).x}
                toY={getCoord(practiceTrail.toR, practiceTrail.toC).y}
                prefix="fb"
                isCapture={Boolean(item.practice?.dramatic)}
              />
            )}

            {/* All Pieces (moving demo piece smoothly glides from origin to destination) */}
            {visiblePieces.map((p, idx) => {
              const isMovedDemoPiece =
                mode === 'demo' &&
                activeStep?.kind === 'move' &&
                activeStep.from &&
                activeStep.to &&
                p.r === activeStep.to.r &&
                p.c === activeStep.to.c;

              if (isMovedDemoPiece && activeStep.from && activeStep.to) {
                const fromPt = getCoord(activeStep.from.r, activeStep.from.c);
                const toPt = getCoord(activeStep.to.r, activeStep.to.c);
                const glideStyle = {
                  '--glide-x': `${fromPt.x - toPt.x}px`,
                  '--glide-y': `${fromPt.y - toPt.y}px`,
                } as CSSProperties;
                return (
                  <g
                    key={`glide-${stepIdx}-${p.id || idx}`}
                    className="animate-demo-glide"
                    style={glideStyle}
                  >
                    {renderPiece(p, idx)}
                  </g>
                );
              }
              return renderPiece(p, idx);
            })}

            {/* Highlight Labels rendered ABOVE pieces so callout pills are never occluded */}
            {mode === 'demo' &&
              activeStep?.highlights?.map((h, idx) => renderHighlightLabel(h, idx))}

            {/* Crimson Threat Beams & Check Warning Circles (Demo & Practice) */}
            {(mode === 'demo'
              ? activeStep?.threatLines
              : practiceReady && !solved
              ? item.practice?.threatLines
              : undefined
            )?.map((line, idx) => (
              <ThreatBeamSvg
                key={`fb-tbeam-${idx}`}
                fromX={getCoord(line.from.r, line.from.c).x}
                fromY={getCoord(line.from.r, line.from.c).y}
                toX={getCoord(line.to.r, line.to.c).x}
                toY={getCoord(line.to.r, line.to.c).y}
              />
            ))}
            {(mode === 'demo'
              ? activeStep?.checkRings
              : practiceReady && !solved
              ? item.practice?.checkRings
              : undefined
            )?.map((ring, idx) => (
              <CheckThreatHaloSvg
                key={`fb-cring-${idx}-${ring.r}-${ring.c}`}
                x={getCoord(ring.r, ring.c).x}
                y={getCoord(ring.r, ring.c).y}
                prefix="fb"
                radius={pieceRadius + 2.5}
                label={ring.label ?? '將軍!'}
                boardWidth={spec.svgW}
                boardHeight={spec.svgH}
              />
            ))}

            {/* Gomoku 5-in-a-row Victory Beam */}
            {activeWinLine && activeWinLine.length >= 2 && (
              <g pointerEvents="none">
                <line
                  x1={getCoord(activeWinLine[0].r, activeWinLine[0].c).x}
                  y1={getCoord(activeWinLine[0].r, activeWinLine[0].c).y}
                  x2={getCoord(activeWinLine[activeWinLine.length - 1].r, activeWinLine[activeWinLine.length - 1].c).x}
                  y2={getCoord(activeWinLine[activeWinLine.length - 1].r, activeWinLine[activeWinLine.length - 1].c).y}
                  stroke="#EF4444"
                  strokeWidth="6"
                  strokeLinecap="round"
                  opacity="0.5"
                />
                <line
                  x1={getCoord(activeWinLine[0].r, activeWinLine[0].c).x}
                  y1={getCoord(activeWinLine[0].r, activeWinLine[0].c).y}
                  x2={getCoord(activeWinLine[activeWinLine.length - 1].r, activeWinLine[activeWinLine.length - 1].c).x}
                  y2={getCoord(activeWinLine[activeWinLine.length - 1].r, activeWinLine[activeWinLine.length - 1].c).y}
                  stroke="#FFF7DA"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Demo Step VFX */}
            {mode === 'demo' && demoDestination && activeStep && (
              <g key={`demo-vfx-${stepIdx}`} pointerEvents="none">
                {activeStep.dramatic ? (
                  <CaptureBurstSvg
                    x={getCoord(demoDestination.r, demoDestination.c).x}
                    y={getCoord(demoDestination.r, demoDestination.c).y}
                    prefix="fb"
                    radius={pieceRadius + 7}
                    variant="crimson"
                  />
                ) : activeStep.kind === 'flip' || activeStep.kind === 'place' ? (
                  <RippleBurstSvg
                    x={getCoord(demoDestination.r, demoDestination.c).x}
                    y={getCoord(demoDestination.r, demoDestination.c).y}
                    prefix="fb"
                    radius={pieceRadius + 3}
                  />
                ) : (
                  <SubtleCaptureRippleSvg
                    x={getCoord(demoDestination.r, demoDestination.c).x}
                    y={getCoord(demoDestination.r, demoDestination.c).y}
                    prefix="fb"
                    radius={pieceRadius + 2}
                  />
                )}
              </g>
            )}

            {/* Practice Success VFX */}
            {mode === 'practice' && solved && vfxTick > 0 && item.practice && (
              <g key={`pr-vfx-${vfxTick}`} pointerEvents="none">
                {item.practice.dramatic ? (
                  <CaptureBurstSvg
                    x={getCoord(item.practice.expectedTo.r, item.practice.expectedTo.c).x}
                    y={getCoord(item.practice.expectedTo.r, item.practice.expectedTo.c).y}
                    prefix="fb"
                    radius={pieceRadius + 7}
                    variant="crimson"
                  />
                ) : (
                  <RippleBurstSvg
                    x={getCoord(item.practice.expectedTo.r, item.practice.expectedTo.c).x}
                    y={getCoord(item.practice.expectedTo.r, item.practice.expectedTo.c).y}
                    prefix="fb"
                    radius={pieceRadius + 4}
                  />
                )}
              </g>
            )}

            {/* Interactive Hitboxes in Practice Mode */}
            {mode === 'practice' &&
              Array.from({ length: spec.rows }, (_, r) =>
                Array.from({ length: spec.cols }, (__, c) => {
                  const { x, y } = getCoord(r, c);
                  return (
                    <rect
                      key={`hit-${r}-${c}`}
                      x={x - cellW / 2}
                      y={y - cellH / 2}
                      width={cellW}
                      height={cellH}
                      fill="transparent"
                      className="cursor-pointer"
                      onClick={() => handlePracticeClick(r, c)}
                    />
                  );
                })
              )}
          </svg>
        </OrnateBoardFrame>
      </div>

      {/* Controls Bar */}
      {mode === 'demo' ? (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setStepIdx(0);
            }}
            disabled={stepIdx === 0}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-surface-2 border border-line text-ink disabled:opacity-40 font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">replay</span>
            <span>重頭開始</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setStepIdx((s) => Math.max(0, s - 1));
            }}
            disabled={stepIdx === 0}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-surface-2 border border-line text-ink disabled:opacity-40 font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            <span>上一步</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (stepIdx >= item.steps.length) {
                setStepIdx(0);
                setIsPlaying(true);
              } else {
                setIsPlaying((p) => !p);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary font-label text-label-md shadow-sm cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined material-symbols-filled text-[19px]">
              {isPlaying ? 'pause' : 'play_arrow'}
            </span>
            <span>
              {isPlaying
                ? '暫停示範'
                : stepIdx >= item.steps.length
                ? '重新自動演練'
                : '自動播放演練'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setStepIdx((s) => Math.min(item.steps.length, s + 1));
            }}
            disabled={stepIdx >= item.steps.length}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-surface-2 border border-line text-ink disabled:opacity-40 font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            <span>下一步</span>
            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
          </button>
          {item.practice && (
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setMode('practice');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-soft text-on-primary-soft font-label text-label-md hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">touch_app</span>
              <span>換我試試</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {!solved && item.practice && (
            <button
              type="button"
              onClick={() => {
                setShowHint(true);
                setPracticeFeedback({ tone: 'info', text: `提示：${item.practice!.hint}` });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-md cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[17px] text-primary">lightbulb</span>
              <span>顯示走法提示</span>
            </button>
          )}
          <button
            type="button"
            onClick={resetPractice}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[17px]">refresh</span>
            <span>{solved ? '再演練一次' : '重置盤面'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('demo');
              setStepIdx(0);
              setIsPlaying(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-soft text-on-primary-soft font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[17px]">smart_display</span>
            <span>看系統示範一次</span>
          </button>
        </div>
      )}

      {/* Key Takeaway Strip */}
      <div className="rounded-xl bg-background border border-line px-4 py-2.5 flex items-start gap-2">
        <span className="font-label text-label-md text-primary shrink-0">核心口訣</span>
        <span className="font-body text-body-md text-ink-2">{item.keyTakeaway}</span>
      </div>

      <FatalMoveWarningModal
        warning={fatalWarning}
        onDismiss={() => setFatalWarning(null)}
      />
    </div>
  );
}
