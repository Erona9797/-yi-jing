import { ReactNode, useId, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import type { GameType } from '../types';
import { BACKDROP_MOTION, CENTER_CARD_MOTION } from './AnimatedOverlay';

export interface BattleSeal {
  id: number;
  title: string;
  subtitle?: string;
  tone: 'check' | 'capture' | 'royal' | 'jade';
}

export type BoardFitContext = 'match' | 'academy' | 'spectate';

/**
 * Computes pure Tailwind viewport-height & aspect-ratio constrained max-width classes
 * so any game board fits completely inside the visible screen (both mobile and desktop)
 * without requiring vertical scrolling.
 */
export function getBoardFitClass(
  gameType: GameType,
  context: BoardFitContext = 'match'
): string {
  if (context === 'match') {
    switch (gameType) {
      case 'xiangqi':
        return 'w-full mx-auto max-w-[min(100%,480px,max(230px,calc((100dvh-204px)*0.90)))] md:max-w-[min(100%,640px,max(320px,calc((100dvh-118px)*0.90)))]';
      case 'shogi':
        return 'w-full mx-auto max-w-[min(100%,480px,max(230px,calc((100dvh-252px)*0.93)))] md:max-w-[min(100%,640px,max(320px,calc((100dvh-124px)*0.93)))]';
      case 'dark-chess':
        return 'w-full mx-auto max-w-[min(100%,560px,max(260px,calc((100dvh-204px)*1.63)))] md:max-w-[min(100%,760px,max(340px,calc((100dvh-124px)*1.63)))]';
      default:
        // Square boards: chess, go, othello, gomoku, checkers
        return 'w-full mx-auto max-w-[min(100%,520px,max(230px,calc(100dvh-204px)))] md:max-w-[min(100%,680px,max(320px,calc(100dvh-118px)))]';
    }
  }

  if (context === 'spectate') {
    switch (gameType) {
      case 'xiangqi':
        return 'w-full mx-auto max-w-[min(100%,420px,max(180px,calc((100dvh-370px)*0.90)))] lg:max-w-[min(100%,440px,max(220px,calc((100dvh-300px)*0.90)))]';
      case 'shogi':
        return 'w-full mx-auto max-w-[min(100%,420px,max(180px,calc((100dvh-370px)*0.93)))] lg:max-w-[min(100%,440px,max(220px,calc((100dvh-300px)*0.93)))]';
      case 'dark-chess':
        return 'w-full mx-auto max-w-[min(100%,480px,max(220px,calc((100dvh-370px)*1.84)))] lg:max-w-[min(100%,520px,max(260px,calc((100dvh-300px)*1.84)))]';
      default:
        return 'w-full mx-auto max-w-[min(100%,420px,max(180px,calc(100dvh-370px)))] lg:max-w-[min(100%,440px,max(220px,calc(100dvh-300px)))]';
    }
  }

  // Academy interactive boards (InteractiveTutorialPlayer, GuidedPlaythroughPlayer, FullBoardDemoPlayer)
  switch (gameType) {
    case 'xiangqi':
      return 'w-full mx-auto max-w-[min(100%,510px,max(240px,calc((100dvh-210px)*0.90)))] lg:max-w-[min(100%,560px,max(300px,calc((100dvh-150px)*0.90)))]';
    case 'shogi':
      return 'w-full mx-auto max-w-[min(100%,510px,max(240px,calc((100dvh-210px)*0.93)))] lg:max-w-[min(100%,560px,max(300px,calc((100dvh-150px)*0.93)))]';
    case 'dark-chess':
      return 'w-full mx-auto max-w-[min(100%,560px,max(260px,calc((100dvh-210px)*1.84)))] lg:max-w-[min(100%,660px,max(340px,calc((100dvh-150px)*1.84)))]';
    default:
      return 'w-full mx-auto max-w-[min(100%,510px,max(240px,calc(100dvh-210px)))] lg:max-w-[min(100%,560px,max(300px,calc(100dvh-150px)))]';
  }
}

interface OrnateBoardFrameProps {
  ariaLabel: string;
  shaking?: boolean;
  seal?: BattleSeal | null;
  className?: string;
  children: ReactNode;
}

/**
 * Heirloom carved mahogany & antique brass corner-filigree frame
 * with floating imperial calligraphic seal overlay for dramatic battle moments.
 */
export function OrnateBoardFrame({
  ariaLabel,
  shaking = false,
  seal,
  className = '',
  children,
}: OrnateBoardFrameProps) {
  const toneClasses =
    seal?.tone === 'check'
      ? 'from-[#7E1614] via-[#A62520] to-[#5B0F0E] border-[#F6D386] text-[#FFF6DE]'
      : seal?.tone === 'capture'
      ? 'from-[#5A3412] via-[#7A4A1C] to-[#3B210B] border-[#F3C167] text-[#FFF6DE]'
      : seal?.tone === 'jade'
      ? 'from-[#1F4A33] via-[#2B6444] to-[#143322] border-[#E7C67D] text-[#FFF9E8]'
      : 'from-[#4A2536] via-[#6D354D] to-[#2F1521] border-[#F3C167] text-[#FFF6DE]';

  return (
    <section
      aria-label={ariaLabel}
      className={`relative w-full overflow-hidden rounded-2xl p-1.5 sm:p-2.5 shadow-xl select-none border-2 border-[#B98C47] bg-gradient-to-br from-[#47321D] via-[#342313] to-[#24170B] ${
        shaking ? 'animate-board-shake' : ''
      } ${className}`}
    >
      {/* Antique Brass Corner Brackets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 left-1 w-4 h-4 border-t-2 border-l-2 border-[#E9C479]/85 rounded-tl-md"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 right-1 w-4 h-4 border-t-2 border-r-2 border-[#E9C479]/85 rounded-tr-md"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 left-1 w-4 h-4 border-b-2 border-l-2 border-[#E9C479]/85 rounded-bl-md"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 right-1 w-4 h-4 border-b-2 border-r-2 border-[#E9C479]/85 rounded-br-md"
      />

      {children}

      {/* Floating Imperial Seal / Calligraphic Drama Banner */}
      {seal && (
        <div
          key={seal.id}
          aria-live="assertive"
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4"
        >
          <div
            className={`animate-seal-stamp relative px-6 py-3 rounded-xl border-2 bg-gradient-to-b shadow-2xl flex flex-col items-center text-center gap-0.5 ${toneClasses}`}
          >
            {/* Inner gilded double border */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-1 rounded-lg border border-[#F6D386]/50"
            />
            {/* Decorative gold diamond crest */}
            <span
              aria-hidden="true"
              className="w-2 h-2 rotate-45 bg-[#F6D386] mb-0.5 shadow-sm"
            />
            <span
              className="font-bold tracking-[0.2em] text-2xl sm:text-3xl leading-tight drop-shadow"
              style={{ fontFamily: 'var(--font-board-serif)' }}
            >
              {seal.title}
            </span>
            {seal.subtitle && (
              <span className="font-label text-label-md tracking-wider text-[#F7DFAA]">
                {seal.subtitle}
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * Shared SVG gradient definitions for high-contrast sapphire/crimson board VFX (no yellow on board)
 */
export function SharedVfxDefs({ prefix }: { prefix: string }) {
  return (
    <>
      <radialGradient id={`${prefix}-vfx-gold`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#F0F9FF" stopOpacity="0.95" />
        <stop offset="38%" stopColor="#38BDF8" stopOpacity="0.72" />
        <stop offset="72%" stopColor="#1D4ED8" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${prefix}-vfx-crimson`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFE4E6" stopOpacity="0.94" />
        <stop offset="35%" stopColor="#EF4444" stopOpacity="0.76" />
        <stop offset="75%" stopColor="#991B1B" stopOpacity="0.30" />
        <stop offset="100%" stopColor="#991B1B" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${prefix}-trail-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.88" />
        <stop offset="52%" stopColor="#38BDF8" stopOpacity="0.98" />
        <stop offset="100%" stopColor="#E0F2FE" stopOpacity="1" />
      </linearGradient>
      <linearGradient id={`${prefix}-trail-capture-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#991B1B" stopOpacity="0.92" />
        <stop offset="55%" stopColor="#EF4444" stopOpacity="1" />
        <stop offset="100%" stopColor="#FFE4E6" stopOpacity="1" />
      </linearGradient>
    </>
  );
}

/**
 * Returns whether a displacement resembles an L-shaped Horse/Knight jump
 * (curves gracefully) vs an orthogonal/diagonal charge (flies straight & hard).
 */
function isKnightLikeLeap(dx: number, dy: number): boolean {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax < 10 || ay < 10) return false;
  const ratio = Math.max(ax, ay) / Math.min(ax, ay);
  return ratio > 1.35 && ratio < 2.8;
}

/**
 * Distance-proportional slide duration (ms): snappy on 1-square steps,
 * sweeping & dramatic on full-board chariot/rook/queen charges.
 */
export function getSlideDurationMs(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): number {
  const dist = Math.hypot(toX - fromX, toY - fromY);
  if (dist < 4) return 180;
  return Math.round(Math.min(400, Math.max(210, 175 + dist * 0.65)));
}

/**
 * GPU-composited sliding piece wrapper.
 * Mount inside `<g transform="translate(toX, toY)">` so local `(0, 0)` is the piece's center.
 * Animates the piece smoothly charging from `(fromX, fromY)` to `(toX, toY)` with
 * forward momentum overshoot and tactile board-slam settling.
 */
export function SlidingPieceSvg({
  fromX,
  fromY,
  toX,
  toY,
  isCapture = false,
  children,
}: {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  isCapture?: boolean;
  children: ReactNode;
}) {
  const groupRef = useRef<SVGGElement | null>(null);

  useLayoutEffect(() => {
    const el = groupRef.current;
    if (!el || typeof el.animate !== 'function') return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const dx = fromX - toX;
    const dy = fromY - toY;
    const dist = Math.hypot(dx, dy);
    const durMs = getSlideDurationMs(fromX, fromY, toX, toY);

    let keyframes: Keyframe[];
    if (dist < 2) {
      keyframes = [
        { transform: 'translate(0px, -4px) scale(1.18)', offset: 0 },
        { transform: 'translate(0px, 0px) scale(0.95)', offset: 0.65 },
        { transform: 'translate(0px, 0px) scale(1)', offset: 1 },
      ];
    } else {
      const ux = -dx / dist; // unit vector from origin -> destination
      const uy = -dy / dist;
      const overshoot = isCapture
        ? Math.min(5.6, 3.0 + dist * 0.013)
        : Math.min(3.8, 1.9 + dist * 0.008);
      const ox = ux * overshoot;
      const oy = uy * overshoot;
      const slamScale = isCapture ? 0.9 : 0.93;
      const knightLeap = isKnightLikeLeap(-dx, -dy);

      if (knightLeap) {
        const curve = Math.min(16, dist * 0.2);
        const mx = dx * 0.5 - uy * curve;
        const my = dy * 0.5 + ux * curve - 6;
        keyframes = [
          {
            transform: `translate(${dx}px, ${dy}px) scale(1.05)`,
            offset: 0,
            easing: 'cubic-bezier(0.25, 0.8, 0.35, 1)',
          },
          {
            transform: `translate(${mx}px, ${my}px) scale(1.18)`,
            offset: 0.44,
            easing: 'cubic-bezier(0.45, 0.05, 0.75, 0.95)',
          },
          {
            transform: `translate(${ox * 0.7}px, ${oy * 0.7}px) scale(1.06)`,
            offset: 0.78,
            easing: 'ease-out',
          },
          {
            transform: `translate(0px, 0px) scale(${slamScale})`,
            offset: 0.89,
            easing: 'ease-out',
          },
          { transform: 'translate(0px, 0px) scale(1)', offset: 1 },
        ];
      } else {
        // Direct high-speed charge (Chariot / Rook / Cannon / Queen / Bishop / etc.)
        const cruiseScale = dist >= 110 ? 1.15 : 1.11;
        keyframes = [
          {
            transform: `translate(${dx}px, ${dy}px) scale(1.04)`,
            offset: 0,
            easing: 'cubic-bezier(0.32, 0.02, 0.25, 1)',
          },
          {
            transform: `translate(${dx * 0.82}px, ${dy * 0.82}px) scale(${cruiseScale})`,
            offset: 0.16,
            easing: 'cubic-bezier(0.18, 0.86, 0.28, 1)',
          },
          {
            transform: `translate(${ox}px, ${oy}px) scale(${cruiseScale - 0.02})`,
            offset: 0.74,
            easing: 'ease-out',
          },
          {
            transform: `translate(0px, 0px) scale(${slamScale})`,
            offset: 0.87,
            easing: 'ease-out',
          },
          { transform: 'translate(0px, 0px) scale(1)', offset: 1 },
        ];
      }
    }

    const anim = el.animate(keyframes, {
      duration: durMs,
      fill: 'none',
    });

    return () => {
      anim.cancel();
    };
  }, [fromX, fromY, toX, toY, isCapture]);

  return <g ref={groupRef}>{children}</g>;
}

/**
 * Bold, high-contrast directional movement trajectory & synchronized arrival impact ring.
 * Straight moves render as an aggressive charge wake; Knight/Horse jumps curve smoothly.
 */
export function MoveArcTrailSvg({
  fromX,
  fromY,
  toX,
  toY,
  prefix,
  isCapture = false,
  isOpponent = false,
}: {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  prefix: string;
  isCapture?: boolean;
  isOpponent?: boolean;
}) {
  const casingRef = useRef<SVGPathElement | null>(null);
  const bodyRef = useRef<SVGPathElement | null>(null);
  const coreRef = useRef<SVGPathElement | null>(null);
  const impactRingRef = useRef<SVGCircleElement | null>(null);
  const impactOuterRef = useRef<SVGCircleElement | null>(null);

  const dx = toX - fromX;
  const dy = toY - fromY;
  const dist = Math.hypot(dx, dy) || 1;
  const durMs = getSlideDurationMs(fromX, fromY, toX, toY);
  const knightLeap = isKnightLikeLeap(dx, dy);

  // Stop the beam cleanly at the rim of the landed piece so glyphs remain crisp when rendered on top
  const trimDist = dist > 24 ? Math.min(13, dist * 0.28) : 0;
  const beamEndX = toX - (dx / dist) * trimDist;
  const beamEndY = toY - (dy / dist) * trimDist;
  const beamDx = beamEndX - fromX;
  const beamDy = beamEndY - fromY;
  const beamDist = Math.hypot(beamDx, beamDy) || 1;

  const curve = knightLeap ? Math.min(18, beamDist * 0.22) : 0;
  const mx = (fromX + beamEndX) / 2 - (beamDy / beamDist) * curve;
  const my = (fromY + beamEndY) / 2 + (beamDx / beamDist) * curve;
  const d = knightLeap
    ? `M ${fromX} ${fromY} Q ${mx} ${my} ${beamEndX} ${beamEndY}`
    : `M ${fromX} ${fromY} L ${beamEndX} ${beamEndY}`;

  // Sample point and tangent angle along the beam at normalized fraction t in [0, 1]
  const sampleAt = (t: number) => {
    if (!knightLeap) {
      return {
        x: fromX + beamDx * t,
        y: fromY + beamDy * t,
        angleDeg: (Math.atan2(beamDy, beamDx) * 180) / Math.PI,
      };
    }
    const u = 1 - t;
    const x = u * u * fromX + 2 * u * t * mx + t * t * beamEndX;
    const y = u * u * fromY + 2 * u * t * my + t * t * beamEndY;
    const tx = 2 * u * (mx - fromX) + 2 * t * (beamEndX - mx);
    const ty = 2 * u * (my - fromY) + 2 * t * (beamEndY - my);
    return { x, y, angleDeg: (Math.atan2(ty, tx) * 180) / Math.PI };
  };

  // Place primary arrowhead right near the rim of the landed piece (even for 1-square moves), plus chevrons on long charges
  const chevronSamples: Array<{ x: number; y: number; angleDeg: number; scale: number }> = [];
  if (dist >= 14) {
    const headT = beamDist >= 42 ? Math.max(0.55, 1 - 10 / beamDist) : 0.62;
    chevronSamples.push({ ...sampleAt(headT), scale: dist >= 32 ? 1.04 : 0.88 });
  }
  if (dist >= 105 && dist < 210) {
    chevronSamples.push({ ...sampleAt(0.42), scale: 0.78 });
  } else if (dist >= 210) {
    chevronSamples.push({ ...sampleAt(0.32), scale: 0.78 });
    chevronSamples.push({ ...sampleAt(0.6), scale: 0.84 });
  }

  useLayoutEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const anims: Animation[] = [];
    const drawDur = Math.max(150, Math.round(durMs * 0.78));
    const paths = [casingRef.current, bodyRef.current, coreRef.current];

    for (const p of paths) {
      if (p && typeof p.animate === 'function') {
        anims.push(
          p.animate(
            [
              { strokeDashoffset: 100, opacity: 0.5 },
              { strokeDashoffset: 0, opacity: 1 },
            ],
            {
              duration: drawDur,
              easing: 'cubic-bezier(0.2, 0.85, 0.3, 1)',
              fill: 'none',
            }
          )
        );
      }
    }

    const impactDelay = Math.round(durMs * 0.68);
    const isHeavyImpact = isCapture || dist >= 105;
    if (impactRingRef.current && typeof impactRingRef.current.animate === 'function') {
      anims.push(
        impactRingRef.current.animate(
          [
            { opacity: 0, transform: 'scale(0.55)' },
            { opacity: isHeavyImpact ? 0.96 : 0.84, transform: 'scale(1.05)', offset: 0.22 },
            { opacity: 0, transform: `scale(${isHeavyImpact ? 2.05 : 1.72})` },
          ],
          {
            delay: impactDelay,
            duration: isHeavyImpact ? 440 : 360,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'both',
          }
        )
      );
    }
    if (impactOuterRef.current && typeof impactOuterRef.current.animate === 'function') {
      anims.push(
        impactOuterRef.current.animate(
          [
            { opacity: 0, transform: 'scale(0.65)' },
            { opacity: isHeavyImpact ? 0.82 : 0.58, transform: 'scale(1.12)', offset: 0.28 },
            { opacity: 0, transform: `scale(${isHeavyImpact ? 2.45 : 2.0})` },
          ],
          {
            delay: impactDelay + 45,
            duration: isHeavyImpact ? 520 : 410,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'both',
          }
        )
      );
    }

    return () => {
      for (const a of anims) a.cancel();
    };
  }, [fromX, fromY, toX, toY, durMs, isCapture, dist]);

  const rawId = useId();
  const safeGradId = `${prefix}-trail-u-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  // Vivid vermilion-amber for opponent moves so enemy actions pop unmistakably;
  // sapphire-cyan for player moves; blazing crimson for captures.
  const casingColor = isCapture ? '#4A0808' : isOpponent ? '#431407' : '#0B2545';
  const accentColor = isCapture ? '#EF4444' : isOpponent ? '#F97316' : '#2563EB';
  const ringStroke = isCapture ? '#EF4444' : isOpponent ? '#FB923C' : '#38BDF8';
  const originFill = isCapture ? '#B91C1C' : isOpponent ? '#EA580C' : '#1D4ED8';
  const highlightColor = isCapture ? '#FFE4E6' : isOpponent ? '#FEF3C7' : '#E0F2FE';

  return (
    <g pointerEvents="none">
      <defs>
        <linearGradient
          id={safeGradId}
          gradientUnits="userSpaceOnUse"
          x1={fromX}
          y1={fromY}
          x2={beamEndX}
          y2={beamEndY}
        >
          {isCapture ? (
            <>
              <stop offset="0%" stopColor="#991B1B" stopOpacity="0.92" />
              <stop offset="52%" stopColor="#EF4444" stopOpacity="1" />
              <stop offset="100%" stopColor="#FFE4E6" stopOpacity="1" />
            </>
          ) : isOpponent ? (
            <>
              <stop offset="0%" stopColor="#C2410C" stopOpacity="0.92" />
              <stop offset="52%" stopColor="#FB923C" stopOpacity="1" />
              <stop offset="100%" stopColor="#FEF3C7" stopOpacity="1" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.9" />
              <stop offset="52%" stopColor="#38BDF8" stopOpacity="1" />
              <stop offset="100%" stopColor="#F0F9FF" stopOpacity="1" />
            </>
          )}
        </linearGradient>
      </defs>

      {/* High-contrast origin ring + directional diamond at vacated square */}
      <circle
        cx={fromX}
        cy={fromY}
        r="8.5"
        fill={originFill}
        fillOpacity="0.28"
        stroke={casingColor}
        strokeWidth="4"
        opacity="0.62"
      />
      <circle
        cx={fromX}
        cy={fromY}
        r="8.5"
        fill="none"
        stroke={accentColor}
        strokeWidth="2.4"
        opacity="0.98"
      />
      <polygon
        points={`${fromX},${fromY - 4.4} ${fromX + 4.4},${fromY} ${fromX},${fromY + 4.4} ${fromX - 4.4},${fromY}`}
        fill={highlightColor}
        stroke={casingColor}
        strokeWidth="1"
      />

      {/* 1. Dark high-contrast ink under-casing so trail pops on light wood & dark tiles */}
      <path
        ref={casingRef}
        d={d}
        pathLength={100}
        fill="none"
        stroke={casingColor}
        strokeWidth={isCapture ? 9.4 : 8}
        strokeLinecap="round"
        strokeDasharray="100"
        opacity="0.54"
      />

      {/* 2. Vivid opponent vermilion / player sapphire / capture crimson charge beam */}
      <path
        ref={bodyRef}
        d={d}
        pathLength={100}
        fill="none"
        stroke={`url(#${safeGradId})`}
        strokeWidth={isCapture ? 5.8 : 4.8}
        strokeLinecap="round"
        strokeDasharray="100"
        opacity="0.9"
      />

      {/* 3. Hot luminous center speed streak */}
      <path
        ref={coreRef}
        d={d}
        pathLength={100}
        fill="none"
        stroke={highlightColor}
        strokeWidth={isCapture ? 2.2 : 1.9}
        strokeLinecap="round"
        strokeDasharray="100"
        opacity="0.92"
      />

      {/* Directional speed chevrons / arrowhead along trajectory */}
      {chevronSamples.map((ch, idx) => (
        <g
          key={idx}
          transform={`translate(${ch.x}, ${ch.y}) rotate(${ch.angleDeg}) scale(${ch.scale})`}
        >
          <path
            d="M -6.5 -6.2 L 5 0 L -6.5 6.2"
            fill="none"
            stroke={casingColor}
            strokeWidth="4.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.78"
          />
          <path
            d="M -6.5 -6.2 L 5 0 L -6.5 6.2"
            fill="none"
            stroke={highlightColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}

      {/* Synchronized landing impact shockwave rings at destination */}
      <g transform={`translate(${toX}, ${toY})`}>
        <circle
          ref={impactRingRef}
          cx="0"
          cy="0"
          r={isCapture ? 18 : 15}
          fill="none"
          stroke={ringStroke}
          strokeWidth={isCapture ? 3.2 : 2.6}
          opacity="0"
        />
        <circle
          ref={impactOuterRef}
          cx="0"
          cy="0"
          r={isCapture ? 21 : 17}
          fill="none"
          stroke={highlightColor}
          strokeWidth="1.5"
          strokeDasharray="5 4"
          opacity="0"
        />
      </g>

      {/* Bold double-layered destination corner brackets framing the landed piece */}
      <g
        stroke={casingColor}
        strokeWidth="4.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.62"
      >
        <path d={`M${toX - 17} ${toY - 10} L${toX - 17} ${toY - 17} L${toX - 10} ${toY - 17}`} />
        <path d={`M${toX + 17} ${toY - 10} L${toX + 17} ${toY - 17} L${toX + 10} ${toY - 17}`} />
        <path d={`M${toX - 17} ${toY + 10} L${toX - 17} ${toY + 17} L${toX - 10} ${toY + 17}`} />
        <path d={`M${toX + 17} ${toY + 10} L${toX + 17} ${toY + 17} L${toX + 10} ${toY + 17}`} />
      </g>
      <g
        stroke={ringStroke}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
        opacity="0.98"
      >
        <path d={`M${toX - 17} ${toY - 10} L${toX - 17} ${toY - 17} L${toX - 10} ${toY - 17}`} />
        <path d={`M${toX + 17} ${toY - 10} L${toX + 17} ${toY - 17} L${toX + 10} ${toY - 17}`} />
        <path d={`M${toX - 17} ${toY + 10} L${toX - 17} ${toY + 17} L${toX - 10} ${toY + 17}`} />
        <path d={`M${toX + 17} ${toY + 10} L${toX + 17} ${toY + 17} L${toX + 10} ${toY + 17}`} />
      </g>
    </g>
  );
}

/**
 * Persistent high-contrast arrival beacon for non-sliding actions:
 * - Stone placements (Go, Gomoku, Othello)
 * - Face-down tile flips (Dark Chess)
 * - Captured piece drops (Shogi)
 * Color-coded unmistakably: vivid vermilion-orange for opponent actions, sapphire-cyan for player actions.
 */
export function ActionBeaconSvg({
  x,
  y,
  radius = 15,
  isOpponent = false,
  showCenterDot = false,
}: {
  x: number;
  y: number;
  radius?: number;
  isOpponent?: boolean;
  showCenterDot?: boolean;
}) {
  const pulseRef = useRef<SVGCircleElement | null>(null);
  const outerPulseRef = useRef<SVGCircleElement | null>(null);

  useLayoutEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const anims: Animation[] = [];
    if (pulseRef.current && typeof pulseRef.current.animate === 'function') {
      anims.push(
        pulseRef.current.animate(
          [
            { opacity: 0.95, transform: 'scale(0.65)' },
            { opacity: 0.72, transform: 'scale(1.18)', offset: 0.4 },
            { opacity: 0, transform: 'scale(1.85)' },
          ],
          {
            duration: 520,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'both',
          }
        )
      );
    }
    if (outerPulseRef.current && typeof outerPulseRef.current.animate === 'function') {
      anims.push(
        outerPulseRef.current.animate(
          [
            { opacity: 0.7, transform: 'scale(0.8)' },
            { opacity: 0, transform: 'scale(2.15)' },
          ],
          {
            delay: 70,
            duration: 600,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'both',
          }
        )
      );
    }
    return () => {
      for (const a of anims) a.cancel();
    };
  }, [x, y, radius, isOpponent]);

  const casingColor = isOpponent ? '#431407' : '#0B2545';
  const mainStroke = isOpponent ? '#FB923C' : '#38BDF8';
  const brightStroke = isOpponent ? '#FEF3C7' : '#E0F2FE';
  const b = Math.max(9, Math.round(radius + 2.5));
  const arm = Math.max(4.5, Math.round(b * 0.42));

  return (
    <g pointerEvents="none" transform={`translate(${x}, ${y})`}>
      {/* One-shot landing shockwave */}
      <circle
        ref={pulseRef}
        cx="0"
        cy="0"
        r={radius}
        fill="none"
        stroke={mainStroke}
        strokeWidth="2.8"
        opacity="0"
      />
      <circle
        ref={outerPulseRef}
        cx="0"
        cy="0"
        r={radius + 2}
        fill="none"
        stroke={brightStroke}
        strokeWidth="1.5"
        strokeDasharray="4 3"
        opacity="0"
      />

      {/* Persistent high-contrast outer halo ring */}
      <circle
        cx="0"
        cy="0"
        r={radius + 1.2}
        fill="none"
        stroke={casingColor}
        strokeWidth="3.6"
        opacity="0.58"
      />
      <circle
        cx="0"
        cy="0"
        r={radius + 1.2}
        fill="none"
        stroke={mainStroke}
        strokeWidth="2.1"
        opacity="0.96"
      />

      {/* Persistent double-layered corner reticles */}
      <g stroke={casingColor} strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.58">
        <path d={`M${-b} ${-b + arm} L${-b} ${-b} L${-b + arm} ${-b}`} />
        <path d={`M${b} ${-b + arm} L${b} ${-b} L${b - arm} ${-b}`} />
        <path d={`M${-b} ${b - arm} L${-b} ${b} L${-b + arm} ${b}`} />
        <path d={`M${b} ${b - arm} L${b} ${b} L${b - arm} ${b}`} />
      </g>
      <g stroke={brightStroke} strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.95">
        <path d={`M${-b} ${-b + arm} L${-b} ${-b} L${-b + arm} ${-b}`} />
        <path d={`M${b} ${-b + arm} L${b} ${-b} L${b - arm} ${-b}`} />
        <path d={`M${-b} ${b - arm} L${-b} ${b} L${-b + arm} ${b}`} />
        <path d={`M${b} ${b - arm} L${b} ${b} L${b - arm} ${b}`} />
      </g>

      {/* Optional crisp center indicator dot (for Go/Gomoku/Othello stones) */}
      {showCenterDot && (
        <>
          <circle cx="0" cy="0" r={Math.max(3, radius * 0.28)} fill={casingColor} opacity="0.72" />
          <circle cx="0" cy="0" r={Math.max(2.1, radius * 0.2)} fill={mainStroke} />
        </>
      )}
    </g>
  );
}

/**
 * Dramatic gilded & crimson radial shockwave + sparks on capture
 */
export function CaptureBurstSvg({
  x,
  y,
  prefix,
  radius = 24,
  variant = 'gold',
}: {
  x: number;
  y: number;
  prefix: string;
  radius?: number;
  variant?: 'gold' | 'crimson';
}) {
  const sparkAngles = [0, 35, 72, 112, 148, 190, 228, 265, 305, 338];
  const primaryStroke = variant === 'crimson' ? '#EF4444' : '#38BDF8';
  const accentStroke = variant === 'crimson' ? '#FFE4E6' : '#E0F2FE';

  return (
    <g pointerEvents="none" transform={`translate(${x}, ${y})`}>
      {/* Core radial flash */}
      <circle
        cx="0"
        cy="0"
        r={radius}
        fill={`url(#${prefix}-vfx-${variant})`}
        className="animate-gilded-ring"
      />
      {/* Expanding shockwave rings */}
      <circle
        cx="0"
        cy="0"
        r={radius * 0.72}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        className="animate-gilded-ring"
      />
      <circle
        cx="0"
        cy="0"
        r={radius * 0.85}
        fill="none"
        stroke={accentStroke}
        strokeWidth="1.5"
        strokeDasharray="6 4"
        className="animate-gilded-ring-delay"
      />
      {/* Radiating sparks & diamond motes */}
      <g className="animate-spark-burst">
        {sparkAngles.map((deg, idx) => {
          const rad = (deg * Math.PI) / 180;
          const r1 = radius * (idx % 2 === 0 ? 0.55 : 0.45);
          const r2 = radius * (idx % 2 === 0 ? 1.18 : 0.92);
          return (
            <g key={deg}>
              <line
                x1={Math.cos(rad) * r1}
                y1={Math.sin(rad) * r1}
                x2={Math.cos(rad) * r2}
                y2={Math.sin(rad) * r2}
                stroke={idx % 2 === 0 ? primaryStroke : accentStroke}
                strokeWidth={idx % 2 === 0 ? 1.8 : 1.3}
                strokeLinecap="round"
              />
              {idx % 2 === 0 && (
                <circle
                  cx={Math.cos(rad) * (r2 + 3)}
                  cy={Math.sin(rad) * (r2 + 3)}
                  r="1.4"
                  fill="#FFFFFF"
                />
              )}
            </g>
          );
        })}
      </g>
    </g>
  );
}

/**
 * Crisp sky-blue sparkle ripple on revealing a Dark Chess piece or placing a Go stone
 */
export function RippleBurstSvg({
  x,
  y,
  prefix,
  radius = 18,
}: {
  x: number;
  y: number;
  prefix: string;
  radius?: number;
}) {
  return (
    <g pointerEvents="none" transform={`translate(${x}, ${y})`}>
      <circle
        cx="0"
        cy="0"
        r={radius}
        fill={`url(#${prefix}-vfx-gold)`}
        className="animate-gilded-ring"
      />
      <circle
        cx="0"
        cy="0"
        r={radius * 0.7}
        fill="none"
        stroke="#38BDF8"
        strokeWidth="2"
        className="animate-gilded-ring"
      />
      <path
        d="M0 -14 L3 -3 L14 0 L3 3 L0 14 L-3 3 L-14 0 L-3 -3 Z"
        fill="#E0F2FE"
        opacity="0.92"
        className="animate-spark-burst"
      />
    </g>
  );
}

/**
 * Crisp crimson shimmer ring for routine captures (clear, non-yellow)
 */
export function SubtleCaptureRippleSvg({
  x,
  y,
  prefix,
  radius = 16,
}: {
  x: number;
  y: number;
  prefix: string;
  radius?: number;
}) {
  return (
    <g pointerEvents="none" transform={`translate(${x}, ${y})`}>
      <circle
        cx="0"
        cy="0"
        r={radius}
        fill={`url(#${prefix}-vfx-crimson)`}
        opacity="0.58"
        className="animate-gilded-ring"
      />
      <circle
        cx="0"
        cy="0"
        r={radius * 0.78}
        fill="none"
        stroke="#EF4444"
        strokeWidth="1.8"
        opacity="0.9"
        className="animate-gilded-ring"
      />
    </g>
  );
}

/**
 * Rotating cobalt-sapphire selection halo beneath a selected piece (high contrast on all boards)
 */
export function RoyalSelectionHaloSvg({
  x,
  y,
  prefix,
  radius = 20,
}: {
  x: number;
  y: number;
  prefix: string;
  radius?: number;
}) {
  return (
    <g pointerEvents="none" transform={`translate(${x}, ${y})`}>
      <circle cx="0" cy="0" r={radius + 4} fill={`url(#${prefix}-vfx-gold)`} opacity="0.88" />
      <g className="animate-royal-spin">
        <circle
          cx="0"
          cy="0"
          r={radius}
          fill="none"
          stroke="#2563EB"
          strokeWidth="2.1"
          strokeDasharray="6 4"
        />
        <polygon
          points={`0,${-radius - 2.2} 2.4,${-radius + 2} 0,${-radius + 4.2} -2.4,${-radius + 2}`}
          fill="#FFFFFF"
          stroke="#1D4ED8"
          strokeWidth="0.7"
        />
        <polygon
          points={`0,${radius + 2.2} 2.4,${radius - 2} 0,${radius - 4.2} -2.4,${radius - 2}`}
          fill="#FFFFFF"
          stroke="#1D4ED8"
          strokeWidth="0.7"
        />
        <polygon
          points={`${radius + 2.2},0 ${radius - 2},2.4 ${radius - 4.2},0 ${radius - 2},-2.4`}
          fill="#FFFFFF"
          stroke="#1D4ED8"
          strokeWidth="0.7"
        />
        <polygon
          points={`${-radius - 2.2},0 ${-radius + 2},2.4 ${-radius + 4.2},0 ${-radius + 2},-2.4`}
          fill="#FFFFFF"
          stroke="#1D4ED8"
          strokeWidth="0.7"
        />
      </g>
    </g>
  );
}

/**
 * High-contrast emerald & white marker for valid empty move destinations (no yellow)
 */
export function LegalTargetNodeSvg({
  x,
  y,
  onClick,
}: {
  x: number;
  y: number;
  onClick: () => void;
}) {
  return (
    <g transform={`translate(${x}, ${y})`} className="cursor-pointer" onClick={onClick}>
      <circle cx="0" cy="0" r="14" fill="transparent" />
      <polygon
        points="0,-8.8 8.8,0 0,8.8 -8.8,0"
        fill="#16A34A"
        fillOpacity="0.24"
        stroke="#15803D"
        strokeWidth="1.3"
      />
      <circle
        cx="0"
        cy="0"
        r="5.4"
        fill="#16A34A"
        stroke="#FFFFFF"
        strokeWidth="1.6"
      />
      <circle cx="-1.3" cy="-1.3" r="1.4" fill="#DCFCE7" opacity="0.95" />
    </g>
  );
}

/**
 * Unmistakable high-contrast vivid crimson & white lock-on reticle around capturable enemy pieces
 */
export function CaptureReticleSvg({
  x,
  y,
  radius = 18,
  onClick,
}: {
  x: number;
  y: number;
  radius?: number;
  onClick: () => void;
}) {
  const r = radius;
  const c = r * 0.56;
  return (
    <g transform={`translate(${x}, ${y})`} className="cursor-pointer" onClick={onClick}>
      <circle cx="0" cy="0" r={r + 3} fill="transparent" />
      <circle
        cx="0"
        cy="0"
        r={r}
        fill="#DC2626"
        fillOpacity="0.22"
        stroke="#FFFFFF"
        strokeWidth="4"
        opacity="0.9"
      />
      <circle
        cx="0"
        cy="0"
        r={r}
        fill="none"
        stroke="#DC2626"
        strokeWidth="2.5"
        className="animate-danger-beacon"
      />
      {/* Four high-contrast white-cased crimson lock-on corners */}
      <g stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" fill="none" opacity="0.92">
        <path d={`M${-r} ${-c} L${-r} ${-r} L${-c} ${-r}`} />
        <path d={`M${r} ${-c} L${r} ${-r} L${c} ${-r}`} />
        <path d={`M${-r} ${c} L${-r} ${r} L${-c} ${r}`} />
        <path d={`M${r} ${c} L${r} ${r} L${c} ${r}`} />
      </g>
      <g stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" fill="none">
        <path d={`M${-r} ${-c} L${-r} ${-r} L${-c} ${-r}`} />
        <path d={`M${r} ${-c} L${r} ${-r} L${c} ${-r}`} />
        <path d={`M${-r} ${c} L${-r} ${r} L${-c} ${r}`} />
        <path d={`M${r} ${c} L${r} ${r} L${c} ${r}`} />
      </g>
    </g>
  );
}

/**
 * Computes visual width of a short Chinese/ASCII label so pill backgrounds never clip text.
 */
function measureBadgeWidth(label: string, fontSize = 9.2): number {
  let units = 0;
  for (const ch of label) {
    units += /[\u0000-\u00ff]/.test(ch) ? 0.58 : 1.05;
  }
  return Math.max(36, Math.ceil(units * fontSize) + 14);
}

/**
 * Edge-safe SVG floating badge that automatically flips above/below the target
 * and clamps horizontally inside the SVG viewBox so every single character is always visible.
 */
export function SvgSmartBadge({
  x,
  y,
  label,
  offsetY = 22,
  preferBelow = false,
  fill = '#B91C1C',
  stroke = '#FFFFFF',
  textColor = '#FFFFFF',
  fontSize = 9.2,
  boardWidth,
  boardHeight,
}: {
  x: number;
  y: number;
  label: string;
  offsetY?: number;
  preferBelow?: boolean;
  fill?: string;
  stroke?: string;
  textColor?: string;
  fontSize?: number;
  boardWidth?: number;
  boardHeight?: number;
}) {
  const badgeH = 16;
  const halfH = badgeH / 2;
  const badgeW = measureBadgeWidth(label, fontSize);
  const halfW = badgeW / 2;
  const margin = 4;

  // Decide vertical placement (above vs below) so badge NEVER clips top or bottom edge
  const aboveCenterY = y - offsetY;
  const belowCenterY = y + offsetY;
  const canPlaceAbove = aboveCenterY - halfH >= margin;
  const canPlaceBelow = boardHeight ? belowCenterY + halfH <= boardHeight - margin : true;

  let centerY: number;
  if (preferBelow) {
    centerY = canPlaceBelow ? belowCenterY : aboveCenterY;
  } else {
    centerY = canPlaceAbove ? aboveCenterY : belowCenterY;
  }
  if (centerY - halfH < margin) centerY = halfH + margin;
  if (boardHeight && centerY + halfH > boardHeight - margin) {
    centerY = boardHeight - halfH - margin;
  }

  // Clamp horizontal center so badge NEVER clips left or right edge
  let centerX = x;
  if (centerX - halfW < margin) centerX = halfW + margin;
  if (boardWidth && centerX + halfW > boardWidth - margin) {
    centerX = boardWidth - halfW - margin;
  }

  return (
    <g pointerEvents="none" transform={`translate(${centerX}, ${centerY})`}>
      <rect
        x={-halfW}
        y={-halfH}
        width={badgeW}
        height={badgeH}
        rx="4.5"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.15"
      />
      <text
        y="0.5"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={fontSize}
        fontWeight="800"
        fill={textColor}
        letterSpacing="0.04em"
      >
        {label}
      </text>
    </g>
  );
}

/**
 * Unmistakable pulsing crimson-gold imperial warning circle ("把將軍圈起來")
 * around a King in Check, endangered General, or 1-move lethal threat point.
 * Automatically flips its label below the piece when near the top board edge so text is never clipped!
 */
export function CheckThreatHaloSvg({
  x,
  y,
  prefix,
  radius = 22,
  label = '將軍',
  showLabel = true,
  boardWidth,
  boardHeight,
}: {
  x: number;
  y: number;
  prefix: string;
  radius?: number;
  label?: string;
  showLabel?: boolean;
  boardWidth?: number;
  boardHeight?: number;
}) {
  return (
    <g pointerEvents="none">
      <g transform={`translate(${x}, ${y})`}>
        {/* Pulsing crimson aura */}
        <circle
          cx="0"
          cy="0"
          r={radius + 5}
          fill={`url(#${prefix}-vfx-crimson)`}
          className="animate-danger-beacon"
        />
        {/* Solid vivid outer warning ring */}
        <circle
          cx="0"
          cy="0"
          r={radius + 1.5}
          fill="none"
          stroke="#E62E25"
          strokeWidth="2.8"
          className="animate-danger-beacon"
        />
        {/* Rotating white-crimson dashed lock-on reticle */}
        <g className="animate-royal-spin">
          <circle
            cx="0"
            cy="0"
            r={radius + 4.5}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeDasharray="6 4"
          />
          <polygon
            points={`0,${-radius - 6.5} 2.4,${-radius - 2.5} -2.4,${-radius - 2.5}`}
            fill="#EF4444"
          />
          <polygon
            points={`0,${radius + 6.5} 2.4,${radius + 2.5} -2.4,${radius + 2.5}`}
            fill="#EF4444"
          />
          <polygon
            points={`${radius + 6.5},0 ${radius + 2.5},2.4 ${radius + 2.5},-2.4`}
            fill="#EF4444"
          />
          <polygon
            points={`${-radius - 6.5},0 ${-radius - 2.5},2.4 ${-radius - 2.5},-2.4`}
            fill="#EF4444"
          />
        </g>
      </g>

      {/* Edge-aware floating crisp warning badge (auto-flips below on top row!) */}
      {showLabel && label && (
        <SvgSmartBadge
          x={x}
          y={y}
          label={label}
          offsetY={radius + 12}
          fill="#B91C1C"
          stroke="#FFFFFF"
          textColor="#FFFFFF"
          fontSize={9.2}
          boardWidth={boardWidth}
          boardHeight={boardHeight}
        />
      )}
    </g>
  );
}

/**
 * Unified Go Atari (叫吃) danger highlight that wraps EVERY stone in an
 * endangered 1-liberty group with connected crimson aura links and individual
 * red warning rings, plus a single edge-aware group label ("叫吃·N子").
 */
export function GoAtariGroupHaloSvg({
  stones,
  prefix,
  radius = 12.5,
  label = '叫吃!',
  showLabel = true,
  boardWidth,
  boardHeight,
}: {
  stones: { x: number; y: number; r: number; c: number }[];
  prefix: string;
  radius?: number;
  label?: string;
  showLabel?: boolean;
  boardWidth?: number;
  boardHeight?: number;
}) {
  if (stones.length === 0) return null;

  // Deduplicated orthogonal neighbor links so connected stones form one unmistakable red region
  const coordMap = new Map<string, { x: number; y: number; r: number; c: number }>();
  for (const s of stones) {
    coordMap.set(`${s.r}-${s.c}`, s);
  }
  const links: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
  for (const s of stones) {
    const right = coordMap.get(`${s.r}-${s.c + 1}`);
    if (right) {
      links.push({ x1: s.x, y1: s.y, x2: right.x, y2: right.y, key: `h-${s.r}-${s.c}` });
    }
    const down = coordMap.get(`${s.r + 1}-${s.c}`);
    if (down) {
      links.push({ x1: s.x, y1: s.y, x2: down.x, y2: down.y, key: `v-${s.r}-${s.c}` });
    }
  }

  // Pick a clean outer anchor for the single group badge (topmost stone, or bottommost if touching top edge)
  const avgX = stones.reduce((sum, s) => sum + s.x, 0) / stones.length;
  const minY = Math.min(...stones.map((s) => s.y));
  const maxY = Math.max(...stones.map((s) => s.y));
  const offsetY = radius + 12;
  const preferBelow = minY - offsetY - 8 < 4;
  const targetY = preferBelow ? maxY : minY;
  const edgeStones = stones.filter((s) => Math.abs(s.y - targetY) < 0.5);
  const anchor = edgeStones.reduce((best, cur) =>
    Math.abs(cur.x - avgX) < Math.abs(best.x - avgX) ? cur : best
  );

  const displayLabel =
    stones.length >= 2 && label === '叫吃!' ? `叫吃·${stones.length}子` : label;

  return (
    <g pointerEvents="none">
      {/* 1. Continuous crimson danger glow linking the entire threatened group */}
      <g className="animate-danger-beacon">
        {links.map((lk) => (
          <line
            key={`glow-${lk.key}`}
            x1={lk.x1}
            y1={lk.y1}
            x2={lk.x2}
            y2={lk.y2}
            stroke="#E62E25"
            strokeOpacity="0.34"
            strokeWidth={radius * 1.85}
            strokeLinecap="round"
          />
        ))}
        {stones.map((s) => (
          <circle
            key={`aura-${s.r}-${s.c}`}
            cx={s.x}
            cy={s.y}
            r={radius + 4.2}
            fill={`url(#${prefix}-vfx-crimson)`}
            opacity="0.78"
          />
        ))}
      </g>

      {/* 2. Crisp red connector bridges between orthogonally adjacent stones */}
      {links.map((lk) => (
        <line
          key={`bridge-${lk.key}`}
          x1={lk.x1}
          y1={lk.y1}
          x2={lk.x2}
          y2={lk.y2}
          stroke="#E62E25"
          strokeOpacity="0.82"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}

      {/* 3. Individual red warning rings on EVERY stone in the group */}
      {stones.map((s) => (
        <g key={`ring-${s.r}-${s.c}`} transform={`translate(${s.x}, ${s.y})`}>
          <circle
            cx="0"
            cy="0"
            r={radius + 1}
            fill="#E62E25"
            fillOpacity="0.16"
          />
          <circle
            cx="0"
            cy="0"
            r={radius + 1.2}
            fill="none"
            stroke="#E62E25"
            strokeWidth="2.4"
            className="animate-danger-beacon"
          />
          <circle
            cx="0"
            cy="0"
            r={radius + 3.2}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeOpacity="0.86"
            strokeDasharray="4 3"
          />
        </g>
      ))}

      {/* 4. Single edge-safe group badge */}
      {showLabel && displayLabel && (
        <SvgSmartBadge
          x={anchor.x}
          y={anchor.y}
          label={displayLabel}
          offsetY={offsetY}
          preferBelow={preferBelow}
          fill="#B91C1C"
          stroke="#FFFFFF"
          textColor="#FFFFFF"
          fontSize={9.2}
          boardWidth={boardWidth}
          boardHeight={boardHeight}
        />
      )}
    </g>
  );
}

/**
 * Glowing crimson threat line linking an attacker (or opposing General) to the threatened King.
 */
export function ThreatBeamSvg({
  fromX,
  fromY,
  toX,
  toY,
}: {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}) {
  return (
    <g pointerEvents="none">
      <line
        x1={fromX}
        y1={fromY}
        x2={toX}
        y2={toY}
        stroke="#C41E18"
        strokeWidth="5.5"
        strokeLinecap="round"
        opacity="0.28"
      />
      <line
        x1={fromX}
        y1={fromY}
        x2={toX}
        y2={toY}
        stroke="#FF4A3D"
        strokeWidth="2.4"
        strokeDasharray="6 4"
        strokeLinecap="round"
        className="animate-danger-beacon"
      />
      <circle cx={fromX} cy={fromY} r="15" fill="none" stroke="#FF5A4E" strokeWidth="2" strokeDasharray="4 3" />
    </g>
  );
}

export interface FatalWarningState {
  title: string;
  message: string;
  detail?: string;
  /** If provided, allows user to explicitly override a non-illegal strategic blunder; omit to strictly refuse the move. */
  onConfirmAnyway?: () => void;
}

/**
 * Aristocratic imperial crimson-gold warning modal that rejects or intercepts
 * suicidal / fatal moves ("如果移動此步您將死亡，請重新移動").
 */
export function FatalMoveWarningModal({
  warning,
  onDismiss,
}: {
  warning: FatalWarningState | null;
  onDismiss: () => void;
}) {
  const { t } = useTranslation();

  return (
    <AnimatePresence>
      {warning && (
        <motion.div
          key="fatal-move-backdrop"
          initial={BACKDROP_MOTION.initial}
          animate={BACKDROP_MOTION.animate}
          exit={BACKDROP_MOTION.exit}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="fatal-move-title"
          aria-describedby="fatal-move-desc"
        >
          <motion.div
            initial={CENTER_CARD_MOTION.initial}
            animate={CENTER_CARD_MOTION.animate}
            exit={CENTER_CARD_MOTION.exit}
            className="w-full max-w-sm bg-surface border-2 border-[#C83B32] rounded-2xl p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex flex-col items-center text-center gap-2">
              <div className="w-12 h-12 rounded-full bg-[#FCECEB] border-2 border-[#D9473D] flex items-center justify-center text-[#B31F1A]">
                <span className="material-symbols-outlined material-symbols-filled text-[28px]">
                  warning
                </span>
              </div>
              <h2 id="fatal-move-title" className="font-headline text-headline-sm text-[#9C1915]">
                {warning.title}
              </h2>
              <p id="fatal-move-desc" className="font-title text-title-sm text-ink leading-relaxed">
                {warning.message}
              </p>
              {warning.detail && (
                <p className="font-body text-body-md text-ink-2 leading-relaxed">
                  {warning.detail}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={onDismiss}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-gradient-to-b from-[#B9332B] to-[#8F1E18] text-[#FFF8E8] border border-[#F2BE72]/50 font-title text-title-sm shadow-md hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer"
              >
                {t('match.fatalRetryBtn')}
              </button>
              {warning.onConfirmAnyway && (
                <button
                  type="button"
                  onClick={warning.onConfirmAnyway}
                  className="w-full min-h-[44px] py-2 px-4 rounded-xl bg-surface-2 border border-line text-ink-2 font-label text-label-md hover:text-ink transition-colors cursor-pointer"
                >
                  {t('match.fatalConfirmAnywayBtn')}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
