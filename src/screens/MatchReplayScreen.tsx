import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CaptureBurstSvg,
  CheckThreatHaloSvg,
  getBoardFitClass,
  getSlideDurationMs,
  GoAtariGroupHaloSvg,
  MoveArcTrailSvg,
  OrnateBoardFrame,
  RippleBurstSvg,
  SharedVfxDefs,
  SlidingPieceSvg,
  SubtleCaptureRippleSvg,
  ThreatBeamSvg,
  type BattleSeal,
} from '../components/BoardEffects';
import { ChessPieceDefs, ChessPieceG } from '../components/ChessPieceSvg';
import { formatClock, getBoardWoodColors } from '../components/MatchChrome';
import { HeaderActionIcon } from '../components/NavTabIcon';
import { ResilientImage } from '../components/ResilientImage';
import type { DemoPiece } from '../data/academyFullTypes';
import { GAME_META, IMAGES } from '../data/initialData';
import type { GomokuPos } from '../games/gomokuEngine';
import type { ShogiHand, ShogiHands, ShogiPieceType } from '../games/shogiEngine';
import {
  createSpectateMatchState,
  evaluateSpectateAdvantage,
  getSpectateCheckRings,
  getSpectatePieces,
  getSpectateScoreSummary,
  stepSpectateMatch,
  type SpectateMatchState,
  type SpectateTrail,
} from '../games/spectateEngine';
import { getLocalizedRankTitle } from '../i18n/gameTerms';
import type { GameType, MatchRecord, UserSettings } from '../types';
import { analyzeMatchRecord } from '../utils/matchReviewAnalyzer';
import { soundEngine } from '../utils/sound';

export interface ReplaySubjectInfo {
  name: string;
  avatarUrl: string;
  rankTitle: string;
  elo?: number;
}

interface MatchReplayHeaderProps {
  record: MatchRecord;
  soundEnabled: boolean;
  onBack: () => void;
  onToggleSound: () => void;
}

export function MatchReplayHeader({
  record,
  soundEnabled,
  onBack,
  onToggleSound,
}: MatchReplayHeaderProps) {
  const { t } = useTranslation();
  const gameName = t(`games.${record.gameType}.name`, {
    defaultValue: GAME_META[record.gameType].name,
  });

  return (
    <header className="sticky top-0 z-30 imperial-topbar backdrop-blur-md px-page-margin sm:px-5 md:px-6 py-2.5 flex items-center justify-between gap-2.5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-4 h-[1px] bg-gradient-to-r from-transparent via-[#D7A74E]/80 to-transparent"
      />
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label={t('common.back')}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer shrink-0"
        >
          <HeaderActionIcon kind="back" className="w-[20px] h-[20px]" />
        </button>
        <span
          aria-hidden="true"
          className="w-[3px] h-8 rounded-full bg-gradient-to-b from-[#E7BC66] via-[#B88028] to-[#8C5B14] shrink-0"
        />
        <div className="flex flex-col min-w-0">
          <h1 className="font-serif text-[19px] sm:text-[21px] font-bold tracking-[0.06em] text-[#231507] truncate leading-tight">
            {t('replay.headerTitle', { name: gameName, defaultValue: `${gameName} · 對局重播` })}
          </h1>
          <span className="font-label text-[11.5px] sm:text-label-md text-[#855C22] tracking-[0.03em] truncate mt-0.5">
            {t('replay.headerSub', { defaultValue: '歷史對局實況重播' })} · {record.date}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleSound}
        aria-label={soundEnabled ? t('match.toggleSoundOff') : t('match.toggleSoundOn')}
        className="inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer shrink-0"
      >
        <span className="material-symbols-outlined text-[20px]">
          {soundEnabled ? 'volume_up' : 'volume_off'}
        </span>
      </button>
    </header>
  );
}

interface MatchReplayScreenProps {
  record: MatchRecord;
  subject: ReplaySubjectInfo;
  settings: UserSettings;
  onBack: () => void;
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

interface ReplayCheckRing {
  r: number;
  c: number;
  label: string;
  attackers: { r: number; c: number }[];
  groupStones?: { r: number; c: number }[];
}

interface ReplayLogItem {
  ply: number;
  side: 'first' | 'second';
  sideLabel: string;
  notation: string;
  note?: string;
}

interface ReplayFrame {
  ply: number;
  turn: 'first' | 'second';
  finished: boolean;
  pieces: DemoPiece[];
  lastTrail: SpectateTrail | null;
  checkRings: ReplayCheckRing[];
  winLine: GomokuPos[] | null;
  shogiHands?: ShogiHands;
  firstWinPct: number;
  secondWinPct: number;
  advantageLabel: string;
  scoreSummary: string;
  statusText: string;
  sfx: 'move' | 'capture' | 'check' | 'royalFlip' | 'win' | 'draw';
  seal: { title: string; tone: 'capture' | 'check' | 'jade' | 'royal' } | null;
  bottomClockSec: number;
  topClockSec: number;
}

interface ReplayPlayerSeat {
  name: string;
  avatar: string;
  rankTitle: string;
  elo?: number;
  sideLabel: string;
  isSubject: boolean;
}

interface ReplayTimeline {
  frames: ReplayFrame[];
  logs: ReplayLogItem[];
  bottomPlayer: ReplayPlayerSeat;
  topPlayer: ReplayPlayerSeat;
}

const SHOGI_HAND_ORDER: Exclude<ShogiPieceType, 'K'>[] = ['R', 'B', 'G', 'S', 'N', 'L', 'P'];
const SHOGI_HAND_LABELS: Record<Exclude<ShogiPieceType, 'K'>, string> = {
  R: '飛',
  B: '角',
  G: '金',
  S: '銀',
  N: '桂',
  L: '香',
  P: '歩',
};

function renderShogiHandStrip(hand: ShogiHand) {
  const items = SHOGI_HAND_ORDER.filter((k) => (hand[k] ?? 0) > 0);
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-1 pt-1">
      {items.map((k) => (
        <span
          key={k}
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#F8EDD6] border border-[#CFA76A] text-[#2B1B0D] font-serif text-[11px] font-bold leading-none"
        >
          <span>{SHOGI_HAND_LABELS[k]}</span>
          {(hand[k] ?? 0) > 1 && (
            <span className="font-mono text-[10px] text-[#8A5A1A]">×{hand[k]}</span>
          )}
        </span>
      ))}
    </div>
  );
}

function getSpecForGame(gameType: GameType): BoardSpec {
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

const SIDE_LABELS: Record<GameType, { first: string; second: string; firstShort: string; secondShort: string }> = {
  xiangqi: { first: '紅方先行', second: '黑方後行', firstShort: '紅方', secondShort: '黑方' },
  'dark-chess': { first: '先手方', second: '後手方', firstShort: '先手', secondShort: '後手' },
  go: { first: '黑棋先行', second: '白棋貼目', firstShort: '黑棋', secondShort: '白棋' },
  chess: { first: '白方先行', second: '黑方後行', firstShort: '白方', secondShort: '黑方' },
  shogi: { first: '先手（下方）', second: '後手（上方）', firstShort: '先手', secondShort: '後手' },
  checkers: { first: '白棋先行', second: '黑棋後行', firstShort: '白棋', secondShort: '黑棋' },
  othello: { first: '黑棋先行', second: '白棋後行', firstShort: '黑棋', secondShort: '白棋' },
  gomoku: { first: '黑棋先行', second: '白棋後行', firstShort: '黑棋', secondShort: '白棋' },
};

function isSubjectFirstMover(record: MatchRecord): boolean {
  const label = (record.playerSideLabel || '').toLowerCase();
  if (record.gameType === 'go' || record.gameType === 'othello' || record.gameType === 'gomoku') {
    if (label.includes('白') || label.includes('white') || label.includes('後')) return false;
    return true;
  }
  if (
    label.includes('黑') ||
    label.includes('後手') ||
    label.includes('black') ||
    label.includes('gote') ||
    label.includes('second')
  ) {
    return false;
  }
  return true;
}

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseDurationSeconds(duration: string): number {
  const parts = duration.split(':').map((n) => parseInt(n, 10));
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return Math.max(60, parts[0] * 60 + parts[1]);
  }
  return 360;
}

function buildAdvantageDescriptor(
  firstWinPct: number,
  firstShort: string,
  secondShort: string
): string {
  if (Math.abs(firstWinPct - 50) <= 3) return '勢均力敵';
  const leadFirst = firstWinPct > 50;
  const margin = Math.abs(firstWinPct - 50);
  const tier = margin >= 24 ? '大優' : margin >= 12 ? '優勢' : '微優';
  return `${leadFirst ? firstShort : secondShort}${tier}`;
}

function buildReplayTimeline(
  record: MatchRecord,
  subject: ReplaySubjectInfo,
  formatScoreKey: (key: string, params?: Record<string, string | number>) => string
): ReplayTimeline {
  const labels = SIDE_LABELS[record.gameType];
  const subjectIsFirst = isSubjectFirstMover(record);
  const totalSec = parseDurationSeconds(record.duration);
  const baseClock = 600;

  const subjectSeat: ReplayPlayerSeat = {
    name: subject.name,
    avatar: subject.avatarUrl || IMAGES.avatar_lin,
    rankTitle: subject.rankTitle,
    elo: subject.elo,
    sideLabel: subjectIsFirst ? labels.first : labels.second,
    isSubject: true,
  };
  const opponentSeat: ReplayPlayerSeat = {
    name: record.opponentName,
    avatar: record.opponentAvatar || IMAGES.avatar_wang,
    rankTitle: record.opponentRank,
    sideLabel: subjectIsFirst ? labels.second : labels.first,
    isSubject: false,
  };

  const bottomPlayer = subjectIsFirst ? subjectSeat : opponentSeat;
  const topPlayer = subjectIsFirst ? opponentSeat : subjectSeat;

  const hasSnapshots = record.moves.some((m) => Boolean(m.boardSnapshot));
  if (hasSnapshots) {
    const analysis = analyzeMatchRecord(record);
    const totalPlies = Math.max(1, analysis.frames.length - 1);
    const perMoveSec = Math.max(4, Math.round(totalSec / (totalPlies + 2)));

    let bottomClock = baseClock;
    let topClock = baseClock;

    const frames: ReplayFrame[] = analysis.frames.map((frame, idx) => {
      const isLast = idx === analysis.frames.length - 1;
      const moveSide: 'first' | 'second' =
        frame.move?.actor === 'player'
          ? subjectIsFirst
            ? 'first'
            : 'second'
          : subjectIsFirst
          ? 'second'
          : 'first';

      if (idx > 0) {
        if (moveSide === 'first') {
          bottomClock = Math.max(15, bottomClock - perMoveSec);
        } else {
          topClock = Math.max(15, topClock - perMoveSec);
        }
      }

      const nextTurn: 'first' | 'second' =
        idx === 0 ? 'first' : moveSide === 'first' ? 'second' : 'first';

      const firstWinPct = subjectIsFirst ? frame.playerWinPct : 100 - frame.playerWinPct;
      const secondWinPct = 100 - firstWinPct;

      const trail: SpectateTrail | null = frame.trail
        ? {
            kind:
              frame.trail.fromR === frame.trail.toR && frame.trail.fromC === frame.trail.toC
                ? record.gameType === 'dark-chess'
                  ? 'flip'
                  : 'place'
                : frame.trail.isCapture
                ? 'capture'
                : 'move',
            fromR: frame.trail.fromR,
            fromC: frame.trail.fromC,
            toR: frame.trail.toR,
            toC: frame.trail.toC,
            isCapture: frame.trail.isCapture,
          }
        : null;

      const hasCheck = frame.checkRings.length > 0;
      const sfx: ReplayFrame['sfx'] = isLast
        ? record.result === 'draw'
          ? 'draw'
          : 'win'
        : hasCheck
        ? 'check'
        : trail?.isCapture
        ? 'capture'
        : trail?.kind === 'flip'
        ? 'royalFlip'
        : 'move';

      const winnerName =
        record.result === 'draw'
          ? null
          : record.result === 'win'
          ? subject.name
          : record.opponentName;

      const statusText =
        idx === 0
          ? '對局開局，雙方就位'
          : isLast
          ? winnerName
            ? `對局結束 · ${winnerName} 獲勝`
            : '對局結束 · 雙方弈和'
          : `${moveSide === 'first' ? labels.firstShort : labels.secondShort} 落子：${
              frame.move?.notation ?? ''
            }`;

      return {
        ply: idx,
        turn: nextTurn,
        finished: isLast,
        pieces: frame.pieces,
        lastTrail: trail,
        checkRings: frame.checkRings.map((cr) => ({
          r: cr.r,
          c: cr.c,
          label: cr.label,
          attackers: [],
        })),
        winLine: frame.winLine,
        firstWinPct,
        secondWinPct,
        advantageLabel: isLast
          ? record.result === 'draw'
            ? '和局收場'
            : `${
                (record.result === 'win' && subjectIsFirst) ||
                (record.result === 'loss' && !subjectIsFirst)
                  ? labels.firstShort
                  : labels.secondShort
              }勝局`
          : buildAdvantageDescriptor(firstWinPct, labels.firstShort, labels.secondShort),
        scoreSummary: formatScoreKey(
          frame.scoreSummaryKey.key,
          frame.scoreSummaryKey.params
        ),
        statusText,
        sfx,
        seal: isLast
          ? { title: record.result === 'draw' ? '和局' : '終局', tone: 'royal' }
          : hasCheck
          ? { title: '將軍', tone: 'check' }
          : trail?.isCapture
          ? { title: '吃子', tone: 'capture' }
          : null,
        bottomClockSec: bottomClock,
        topClockSec: topClock,
      };
    });

    const logs: ReplayLogItem[] = analysis.frames
      .slice(1)
      .map((frame, i) => {
        const side: 'first' | 'second' =
          frame.move?.actor === 'player'
            ? subjectIsFirst
              ? 'first'
              : 'second'
            : subjectIsFirst
            ? 'second'
            : 'first';
        return {
          ply: i + 1,
          side,
          sideLabel: side === 'first' ? labels.firstShort : labels.secondShort,
          notation: frame.move?.notation ?? `#${i + 1}`,
          note: frame.move?.note,
        };
      });

    return { frames, logs, bottomPlayer, topPlayer };
  }

  // Deterministic full-game simulation using spectateEngine under a seeded PRNG
  const rng = createMulberry32(hashSeed(`replay::${record.id}::${record.gameType}`));
  const origRandom = Math.random;
  const targetPlies = Math.max(24, Math.min(58, record.totalMoves || 38));
  const rawStates: SpectateMatchState[] = [];

  try {
    Math.random = rng;
    let state = createSpectateMatchState(record.gameType, 0);
    rawStates.push(state);
    for (let i = 0; i < targetPlies; i++) {
      if (state.finished) break;
      state = stepSpectateMatch(state);
      rawStates.push(state);
    }
  } finally {
    Math.random = origRandom;
  }

  const finalRaw = rawStates[rawStates.length - 1];
  const perMoveSec = Math.max(5, Math.round(totalSec / Math.max(1, rawStates.length)));
  let bottomClock = baseClock;
  let topClock = baseClock;

  const winnerName =
    record.result === 'draw'
      ? null
      : record.result === 'win'
      ? subject.name
      : record.opponentName;

  const frames: ReplayFrame[] = rawStates.map((st, idx) => {
    const isLast = idx === rawStates.length - 1;
    if (idx > 0) {
      const movedSide = rawStates[idx - 1].turn;
      if (movedSide === 'first') {
        bottomClock = Math.max(15, bottomClock - perMoveSec);
      } else {
        topClock = Math.max(15, topClock - perMoveSec);
      }
    }

    const adv = evaluateSpectateAdvantage(st);
    const pieces = getSpectatePieces(st);
    const checkRings = getSpectateCheckRings(st);
    const scoreSummary = getSpectateScoreSummary(st);
    const winLine =
      st.gameType === 'gomoku' && st.gomokuWinLine && st.gomokuWinLine.length >= 2
        ? [st.gomokuWinLine[0], st.gomokuWinLine[st.gomokuWinLine.length - 1]]
        : null;

    const statusText = isLast
      ? winnerName
        ? `對局結束 · ${winnerName} 獲勝`
        : '對局結束 · 雙方弈和'
      : st.statusText;

    return {
      ply: idx,
      turn: st.turn,
      finished: isLast || st.finished,
      pieces,
      lastTrail: st.lastTrail,
      checkRings,
      winLine,
      shogiHands: st.gameType === 'shogi' ? st.shogiHands : undefined,
      firstWinPct: isLast
        ? record.result === 'draw'
          ? 50
          : (record.result === 'win' && subjectIsFirst) ||
            (record.result === 'loss' && !subjectIsFirst)
          ? 100
          : 0
        : adv.firstWinPct,
      secondWinPct: isLast
        ? record.result === 'draw'
          ? 50
          : (record.result === 'win' && subjectIsFirst) ||
            (record.result === 'loss' && !subjectIsFirst)
          ? 0
          : 100
        : adv.secondWinPct,
      advantageLabel: isLast
        ? record.result === 'draw'
          ? '和局收場'
          : `${
              (record.result === 'win' && subjectIsFirst) ||
              (record.result === 'loss' && !subjectIsFirst)
                ? labels.firstShort
                : labels.secondShort
            }勝局`
        : adv.label,
      scoreSummary,
      statusText,
      sfx: isLast ? (record.result === 'draw' ? 'draw' : 'win') : st.lastSfx,
      seal: isLast
        ? { title: record.result === 'draw' ? '和局' : '終局', tone: 'royal' }
        : st.lastSeal,
      bottomClockSec: bottomClock,
      topClockSec: topClock,
    };
  });

  const logs: ReplayLogItem[] = finalRaw.logs.map((entry) => ({
    ply: entry.ply,
    side: entry.side,
    sideLabel: entry.sideLabel,
    notation: entry.notation,
    note: entry.note,
  }));

  return { frames, logs, bottomPlayer, topPlayer };
}

const SPEED_OPTIONS = [1, 1.5, 2] as const;
type ReplaySpeed = (typeof SPEED_OPTIONS)[number];

export function MatchReplayScreen({
  record,
  subject,
  settings,
  onBack,
}: MatchReplayScreenProps) {
  const { t } = useTranslation();
  const activeGameType = record.gameType;
  const activeGameName = t(`games.${activeGameType}.name`, {
    defaultValue: GAME_META[activeGameType].name,
  });
  const wood = getBoardWoodColors(settings.boardTheme);

  const formatScoreKey = useCallback(
    (key: string, params?: Record<string, string | number>) =>
      t(key, { ...(params ?? {}), defaultValue: '' }),
    [t]
  );

  const timeline = useMemo(
    () => buildReplayTimeline(record, subject, formatScoreKey),
    [record, subject, formatScoreKey]
  );

  const maxPly = Math.max(0, timeline.frames.length - 1);
  const [currentPly, setCurrentPly] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<ReplaySpeed>(1);
  const [animateMotion, setAnimateMotion] = useState(false);
  const [seal, setSeal] = useState<BattleSeal | null>(null);
  const [impactVfx, setImpactVfx] = useState<{
    id: number;
    kind: 'ripple' | 'capture' | 'subtle' | 'multi';
    x: number;
    y: number;
    variant: 'gold' | 'crimson';
    extraCoords?: { x: number; y: number }[];
  } | null>(null);

  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const impactTimerRef = useRef<number | null>(null);
  const impactClearTimerRef = useRef<number | null>(null);

  const clearImpactTimers = useCallback(() => {
    if (impactTimerRef.current !== null) {
      window.clearTimeout(impactTimerRef.current);
      impactTimerRef.current = null;
    }
    if (impactClearTimerRef.current !== null) {
      window.clearTimeout(impactClearTimerRef.current);
      impactClearTimerRef.current = null;
    }
  }, []);

  // Reset replay to ply 0 and auto-play whenever record changes
  useEffect(() => {
    clearImpactTimers();
    setCurrentPly(0);
    setIsPlaying(maxPly > 0);
    setAnimateMotion(false);
    setSeal(null);
    setImpactVfx(null);
  }, [record.id, maxPly, clearImpactTimers]);

  useEffect(() => clearImpactTimers, [clearImpactTimers]);

  const spec = getSpecForGame(activeGameType);
  const cellW = spec.isIntersection
    ? (spec.svgW - spec.padX * 2) / (spec.cols - 1)
    : (spec.svgW - spec.padX * 2) / spec.cols;
  const cellH = spec.isIntersection
    ? (spec.svgH - spec.padY * 2) / (spec.rows - 1)
    : (spec.svgH - spec.padY * 2) / spec.rows;

  const getCoord = useCallback(
    (r: number, c: number) => ({
      x: spec.isIntersection ? spec.padX + c * cellW : spec.padX + c * cellW + cellW / 2,
      y: spec.isIntersection ? spec.padY + r * cellH : spec.padY + r * cellH + cellH / 2,
    }),
    [spec.isIntersection, spec.padX, spec.padY, cellW, cellH]
  );

  const pieceRadius =
    activeGameType === 'gomoku'
      ? Math.min(cellW, cellH) * 0.43
      : activeGameType === 'go'
      ? Math.min(cellW, cellH) * 0.44
      : Math.min(cellW, cellH) * 0.42;

  const triggerStepFeedback = useCallback(
    (frame: ReplayFrame) => {
      soundEngine.play(frame.sfx, {
        enabled: settings.soundEnabled,
        volume: Math.min(settings.volume, 60),
        style: settings.soundStyle,
        gameType: activeGameType,
        boardTheme: settings.boardTheme,
      });

      if (frame.seal) {
        setSeal({
          id: Date.now(),
          title: frame.seal.title,
          tone: frame.seal.tone,
        });
      }

      clearImpactTimers();
      const trail = frame.lastTrail;
      if (!trail) {
        setImpactVfx(null);
        return;
      }

      const fromPt = getCoord(trail.fromR, trail.fromC);
      const toPt = getCoord(trail.toR, trail.toC);
      const isSlide =
        (trail.kind === 'move' || trail.kind === 'capture') &&
        (trail.fromR !== trail.toR || trail.fromC !== trail.toC);
      const slideDelayMs = isSlide
        ? Math.round(getSlideDurationMs(fromPt.x, fromPt.y, toPt.x, toPt.y) * 0.88)
        : 30;
      const vfxId = Date.now();
      const extraCoords = trail.affectedCoords?.map((pt) => getCoord(pt.r, pt.c));

      impactTimerRef.current = window.setTimeout(() => {
        setImpactVfx({
          id: vfxId,
          kind:
            trail.kind === 'capture' || trail.isCapture
              ? trail.affectedCoords && trail.affectedCoords.length > 0
                ? 'multi'
                : 'capture'
              : trail.affectedCoords && trail.affectedCoords.length > 0
              ? 'multi'
              : 'ripple',
          x: toPt.x,
          y: toPt.y,
          variant: trail.isCapture ? 'crimson' : 'gold',
          extraCoords,
        });
        impactClearTimerRef.current = window.setTimeout(() => setImpactVfx(null), 580);
      }, slideDelayMs);
    },
    [
      activeGameType,
      clearImpactTimers,
      getCoord,
      settings.boardTheme,
      settings.soundEnabled,
      settings.soundStyle,
      settings.volume,
    ]
  );

  // Automatic replay loop
  useEffect(() => {
    if (!isPlaying) return;
    if (currentPly >= maxPly) {
      setIsPlaying(false);
      return;
    }
    const baseDelay = currentPly === 0 ? 750 : 1250;
    const delayMs = Math.max(380, Math.round(baseDelay / speed));
    const timer = window.setTimeout(() => {
      const nextPly = Math.min(maxPly, currentPly + 1);
      setAnimateMotion(true);
      setCurrentPly(nextPly);
      const nextFrame = timeline.frames[nextPly];
      if (nextFrame) {
        triggerStepFeedback(nextFrame);
      }
      if (nextPly >= maxPly) {
        setIsPlaying(false);
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, currentPly, maxPly, speed, timeline.frames, triggerStepFeedback]);

  // Smoothly keep active ply visible inside move log container
  useEffect(() => {
    const el = logContainerRef.current;
    if (!el || currentPly <= 0) return;
    const targetBtn = el.querySelector<HTMLButtonElement>(`[data-replay-ply="${currentPly}"]`);
    if (targetBtn) {
      targetBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [currentPly]);

  const displayedFrame = timeline.frames[currentPly] ?? timeline.frames[0];

  const handleJumpToPly = (target: number) => {
    const clamped = Math.max(0, Math.min(maxPly, target));
    const isForwardOne = clamped === currentPly + 1;
    setIsPlaying(false);
    setAnimateMotion(isForwardOne);
    setCurrentPly(clamped);
    if (isForwardOne && timeline.frames[clamped]) {
      triggerStepFeedback(timeline.frames[clamped]);
    } else {
      clearImpactTimers();
      setImpactVfx(null);
      setSeal(null);
    }
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (currentPly >= maxPly) {
      setCurrentPly(0);
      setAnimateMotion(false);
      setSeal(null);
      setImpactVfx(null);
    }
    setIsPlaying(true);
  };

  const resultLabel =
    record.result === 'win'
      ? t('common.win')
      : record.result === 'loss'
      ? t('common.loss')
      : t('common.draw');
  const resultTone =
    record.result === 'win'
      ? 'text-success bg-success/10 border-success/30'
      : record.result === 'loss'
      ? 'text-danger bg-danger/10 border-danger/30'
      : 'text-warning bg-warning/10 border-warning/30';

  const renderBoardSurface = () => {
    if (activeGameType === 'xiangqi') {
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
            <line x1={left + 3 * cellW} y1={top} x2={left + 5 * cellW} y2={top + 2 * cellH} />
            <line x1={left + 5 * cellW} y1={top} x2={left + 3 * cellW} y2={top + 2 * cellH} />
            <line x1={left + 3 * cellW} y1={top + 7 * cellH} x2={left + 5 * cellW} y2={bottom} />
            <line x1={left + 5 * cellW} y1={top + 7 * cellH} x2={left + 3 * cellW} y2={bottom} />
          </g>
          <text x={left + 2 * cellW} y={(y4 + y5) / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontSize="16" fontWeight="700" fill="#5C3D1A" opacity="0.82">
            楚 河
          </text>
          <text x={left + 6 * cellW} y={(y4 + y5) / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontSize="16" fontWeight="700" fill="#5C3D1A" opacity="0.82">
            漢 界
          </text>
        </>
      );
    }

    if (activeGameType === 'chess' || activeGameType === 'checkers') {
      const files = 'abcdefgh';
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill="#4B2E17" />
          {Array.from({ length: 8 }, (_, r) =>
            Array.from({ length: 8 }, (__, c) => (
              <rect
                key={`sq-${r}-${c}`}
                x={spec.padX + c * cellW}
                y={spec.padY + r * cellH}
                width={cellW}
                height={cellH}
                fill={(r + c) % 2 === 1 ? '#9B6C43' : '#F4E7CF'}
              />
            ))
          )}
          <rect x={spec.padX} y={spec.padY} width={cellW * 8} height={cellH * 8} fill="none" stroke="#D4A860" strokeWidth="1.5" />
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

    if (activeGameType === 'othello') {
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill="#3C2512" />
          <rect x={spec.padX} y={spec.padY} width={cellW * 8} height={cellH * 8} fill="#164B30" />
          <g stroke="#C8A054" strokeWidth="1" opacity="0.74">
            {Array.from({ length: 9 }, (_, i) => (
              <g key={`ot-l-${i}`}>
                <line x1={spec.padX} y1={spec.padY + i * cellH} x2={spec.padX + cellW * 8} y2={spec.padY + i * cellH} />
                <line x1={spec.padX + i * cellW} y1={spec.padY} x2={spec.padX + i * cellW} y2={spec.padY + cellH * 8} />
              </g>
            ))}
          </g>
          {[
            [2, 2],
            [2, 6],
            [6, 2],
            [6, 6],
          ].map(([r, c]) => (
            <circle key={`ot-d-${r}-${c}`} cx={spec.padX + c * cellW} cy={spec.padY + r * cellH} r="2.4" fill="#E5C075" />
          ))}
        </>
      );
    }

    if (activeGameType === 'shogi') {
      return (
        <>
          <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
          <rect x="6" y="6" width={spec.svgW - 12} height={spec.svgH - 12} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
          <rect x="10" y="10" width={spec.svgW - 20} height={spec.svgH - 20} rx="3" fill="none" stroke="#C59852" strokeWidth="1" />
          <rect x={spec.padX} y={spec.padY} width={cellW * 9} height={cellH * 3} fill="#A62520" fillOpacity="0.07" />
          <rect x={spec.padX} y={spec.padY + cellH * 6} width={cellW * 9} height={cellH * 3} fill="#2E6B47" fillOpacity="0.06" />
          <g stroke="#4E3416" strokeWidth="1.05">
            {Array.from({ length: 10 }, (_, i) => (
              <g key={`sg-l-${i}`}>
                <line x1={spec.padX} y1={spec.padY + i * cellH} x2={spec.padX + cellW * 9} y2={spec.padY + i * cellH} />
                <line x1={spec.padX + i * cellW} y1={spec.padY} x2={spec.padX + i * cellW} y2={spec.padY + cellH * 9} />
              </g>
            ))}
          </g>
        </>
      );
    }

    if (activeGameType === 'go' || activeGameType === 'gomoku') {
      const n = spec.rows;
      const stars =
        activeGameType === 'go'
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
                <line x1={spec.padX} y1={spec.padY + i * cellH} x2={spec.svgW - spec.padX} y2={spec.padY + i * cellH} />
                <line x1={spec.padX + i * cellW} y1={spec.padY} x2={spec.padX + i * cellW} y2={spec.svgH - spec.padY} />
              </g>
            ))}
          </g>
          {stars.map(([r, c]) => (
            <circle key={`gg-s-${r}-${c}`} cx={spec.padX + c * cellW} cy={spec.padY + r * cellH} r="2.8" fill="#4E381C" />
          ))}
        </>
      );
    }

    // Dark Chess 4x8
    return (
      <>
        <rect x="0" y="0" width={spec.svgW} height={spec.svgH} rx="8" fill={wood.base} />
        <rect x="6" y="6" width={spec.svgW - 12} height={spec.svgH - 12} rx="5" fill="none" stroke="#5C3D1A" strokeWidth="2" />
        <g stroke="#4E3416" strokeWidth="1.2">
          {Array.from({ length: 5 }, (_, r) => (
            <line key={`dc-h-${r}`} x1={spec.padX} y1={spec.padY + r * cellH} x2={spec.padX + cellW * 8} y2={spec.padY + r * cellH} />
          ))}
          {Array.from({ length: 9 }, (_, c) => (
            <line key={`dc-v-${c}`} x1={spec.padX + c * cellW} y1={spec.padY} x2={spec.padX + c * cellW} y2={spec.padY + cellH * 4} />
          ))}
        </g>
      </>
    );
  };

  const renderPiece = (p: DemoPiece, idx: number) => {
    const { x, y } = getCoord(p.r, p.c);
    const r = pieceRadius;
    const trail = displayedFrame.lastTrail;
    const isTargetSquare = Boolean(trail && trail.toR === p.r && trail.toC === p.c && !p.hidden);
    const isSlideTrail = Boolean(
      trail &&
        (trail.kind === 'move' || trail.kind === 'capture') &&
        (trail.fromR !== trail.toR || trail.fromC !== trail.toC)
    );
    const isMovedTarget = Boolean(animateMotion && isTargetSquare && isSlideTrail);
    const isSpotTarget = Boolean(animateMotion && isTargetSquare && trail && !isSlideTrail);

    const wrapMotion = (content: ReactNode) => {
      if (isMovedTarget && trail) {
        const fromCoord = getCoord(trail.fromR, trail.fromC);
        return (
          <SlidingPieceSvg
            key={`rp-slide-${displayedFrame.ply}`}
            fromX={fromCoord.x}
            fromY={fromCoord.y}
            toX={x}
            toY={y}
            isCapture={Boolean(trail.isCapture)}
          >
            {content}
          </SlidingPieceSvg>
        );
      }
      if (isSpotTarget) {
        return (
          <g key={`rp-land-${displayedFrame.ply}`} className="animate-piece-land">
            {content}
          </g>
        );
      }
      return content;
    };

    if (activeGameType === 'go' || activeGameType === 'gomoku' || activeGameType === 'othello') {
      const sr = activeGameType === 'othello' ? r * 0.88 : r * 0.96;
      const isFlippedDisc = Boolean(
        activeGameType === 'othello' &&
          trail?.affectedCoords?.some((pt) => pt.r === p.r && pt.c === p.c)
      );
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
          {wrapMotion(
            <>
              <circle cx="1.2" cy="2" r={sr} fill="#140B04" opacity="0.38" />
              <circle
                cx="0"
                cy="0"
                r={sr}
                fill={p.side === 'black' ? 'url(#rp-stone-black)' : 'url(#rp-stone-white)'}
                stroke={
                  isFlippedDisc
                    ? '#38BDF8'
                    : activeGameType === 'othello'
                    ? '#C89B54'
                    : p.side === 'white'
                    ? '#B0A08A'
                    : 'none'
                }
                strokeWidth={isFlippedDisc ? '2.1' : activeGameType === 'othello' ? '1.2' : '0.7'}
              />
              {isFlippedDisc && (
                <circle
                  cx="0"
                  cy="0"
                  r={sr * 0.45}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="1.5"
                  opacity="0.9"
                />
              )}
            </>
          )}
        </g>
      );
    }

    if (activeGameType === 'chess') {
      const pieceType = p.chessType ?? 'p';
      const pieceColor = p.side === 'white' ? 'w' : 'b';
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
          {wrapMotion(
            <ChessPieceG
              type={pieceType}
              color={pieceColor}
              cx={0}
              cy={0}
              size={Math.min(cellW, cellH) * 0.94}
              prefix="rpcp"
            />
          )}
        </g>
      );
    }

    if (activeGameType === 'checkers') {
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
          {wrapMotion(
            <>
              <ellipse cx="1.2" cy="3.4" rx={r * 0.92} ry={r * 0.84} fill="#120904" opacity="0.45" />
              <circle
                cx="0"
                cy="0"
                r={r * 0.9}
                fill={p.side === 'white' ? 'url(#rp-ivory)' : 'url(#rp-ebony)'}
                stroke={p.king ? '#F3C767' : p.side === 'white' ? '#B59360' : '#856542'}
                strokeWidth={p.king ? '2.2' : '1.4'}
              />
              <circle cx="0" cy="0" r={r * 0.65} fill="none" stroke={p.side === 'white' ? '#CBB084' : '#6A5643'} strokeWidth="1" opacity="0.8" />
              {p.king && (
                <text y="0.8" textAnchor="middle" dominantBaseline="central" fontSize={r * 0.85} fill={p.side === 'white' ? '#9C6B16' : '#F8D47C'}>
                  ♛
                </text>
              )}
            </>
          )}
        </g>
      );
    }

    if (activeGameType === 'shogi') {
      const rot = p.side === 'black' ? 180 : 0;
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
          {wrapMotion(
            <g transform={`rotate(${rot})`}>
              <polygon points="0,-16 12,-11 14,15 -14,15 -12,-11" fill="#1D1106" opacity="0.34" transform="translate(1, 2.2)" />
              <polygon
                points="0,-16 12,-11 14,15 -14,15 -12,-11"
                fill="url(#rp-wood-disc)"
                stroke={p.promoted ? '#A62520' : '#7D572A'}
                strokeWidth="1.2"
              />
              <text y="2" textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontWeight="800" fontSize="15" fill={p.promoted ? '#B31F1A' : '#1E140B'}>
                {p.label}
              </text>
            </g>
          )}
        </g>
      );
    }

    if (p.hidden) {
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
          <ellipse cx="1.6" cy="3.2" rx={r} ry={r * 0.92} fill="#1A0E04" opacity="0.42" />
          <ellipse cx="0" cy="0" rx={r} ry={r * 0.92} fill="url(#rp-back-disc)" />
          <ellipse cx="0" cy="0" rx={r * 0.76} ry={r * 0.7} fill="none" stroke="#F1CF86" strokeWidth="1.1" opacity="0.82" />
          <path d="M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2 Z" fill="#F3D186" opacity="0.88" />
        </g>
      );
    }

    return (
      <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
        {wrapMotion(
          <>
            <ellipse cx="1.5" cy="3.2" rx={r} ry={r * 0.92} fill="#1A0E04" opacity="0.4" />
            <ellipse cx="0" cy="0" rx={r} ry={r * 0.92} fill="url(#rp-wood-disc)" />
            <ellipse
              cx="0"
              cy="0"
              rx={r * 0.8}
              ry={r * 0.74}
              fill="none"
              stroke={p.side === 'red' ? '#9E2B25' : '#25180B'}
              strokeWidth="1.35"
              opacity="0.92"
            />
            <text y="0.5" textAnchor="middle" dominantBaseline="central" fontFamily="serif" fontWeight="700" fontSize={r * 1.08} fill={p.side === 'red' ? '#9E2B25' : '#1E140A'}>
              {p.label}
            </text>
          </>
        )}
      </g>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Compact Replay Top Strip (No viewer count) */}
      <div className="imperial-card rounded-2xl px-3 sm:px-3.5 py-2.5 flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 font-label text-label-sm sm:text-label-md transition-colors cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>{t('replay.backToProfile', { defaultValue: '返回主頁' })}</span>
        </button>

        <div className="flex items-center gap-2 font-label text-caption text-ink-2 tabular-nums min-w-0">
          <span className="truncate text-ink font-semibold">{activeGameName}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0 text-gold-deep font-semibold">
            {t('replay.badge', { defaultValue: '對局重播' })}
          </span>
        </div>

        <span
          className={`px-2.5 py-1 rounded-xl border font-label text-caption font-semibold shrink-0 tabular-nums ${resultTone}`}
        >
          {subject.name} {resultLabel}
        </span>
      </div>

      {/* Main Broadcast-Style Replay Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left: Broadcast Board + Advantage Bar + Top/Bottom Player Bars (NO cheer buttons / NO bubbles) */}
        <div className="lg:col-span-7 imperial-card rounded-2xl p-3.5 sm:p-5 flex flex-col gap-3 relative overflow-hidden">
          {/* Top Player Bar */}
          <div
            className={`rounded-xl border-2 px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
              !displayedFrame.finished && displayedFrame.turn === 'second'
                ? 'border-primary bg-primary-soft/45'
                : 'border-line bg-surface-2/40'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ResilientImage
                src={timeline.topPlayer.avatar}
                alt={timeline.topPlayer.name}
                className="w-9 h-9 rounded-full object-cover border border-line shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-title text-title-md text-ink truncate">
                    {timeline.topPlayer.name}
                  </span>
                  <span className="font-label text-caption text-gold-deep shrink-0">
                    {getLocalizedRankTitle(t, timeline.topPlayer.rankTitle, timeline.topPlayer.elo)}
                  </span>
                </div>
                <span className="font-label text-caption text-ink-2 tabular-nums">
                  {timeline.topPlayer.sideLabel}
                  {!displayedFrame.finished && displayedFrame.turn === 'second'
                    ? ` · ${t('spectate.thinking')}`
                    : ''}
                </span>
                {activeGameType === 'shogi' &&
                  displayedFrame.shogiHands &&
                  renderShogiHandStrip(displayedFrame.shogiHands.gote)}
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg font-mono text-label-md tabular-nums shrink-0 ${
                !displayedFrame.finished && displayedFrame.turn === 'second'
                  ? 'btn-imperial-walnut'
                  : 'bg-surface border border-line text-ink-2'
              }`}
            >
              {formatClock(displayedFrame.topClockSec)}
            </span>
          </div>

          {/* Mobile Horizontal Advantage Bar */}
          <div className="sm:hidden flex flex-col gap-1 px-1">
            <div className="flex items-center justify-between font-label text-[11px] text-ink-2 tabular-nums">
              <span>{t('spectate.firstSidePct', { pct: displayedFrame.firstWinPct })}</span>
              <span className="text-gold-deep font-semibold">{displayedFrame.advantageLabel}</span>
              <span>{t('spectate.secondSidePct', { pct: displayedFrame.secondWinPct })}</span>
            </div>
            <div className="h-2.5 w-full rounded-full overflow-hidden bg-[#2C241D] border border-line/80 flex">
              <div
                className="h-full bg-gradient-to-r from-[#B8372F] to-[#E5B85B] transition-all duration-500"
                style={{ width: `${displayedFrame.firstWinPct}%` }}
              />
            </div>
          </div>

          {/* Board + Desktop Vertical Advantage Bar */}
          <div className="flex items-stretch justify-center gap-3">
            <div
              aria-label={t('spectate.advantageAria', { label: displayedFrame.advantageLabel })}
              className="hidden sm:flex flex-col items-center justify-between w-9 shrink-0 py-1"
            >
              <span className="font-mono text-[11px] font-semibold text-ink-2 tabular-nums">
                {displayedFrame.secondWinPct}%
              </span>
              <div className="relative flex-1 w-3.5 my-1.5 rounded-full overflow-hidden bg-[#2A2018] border border-[#C89B4C]/65 flex flex-col justify-end shadow-inner">
                <div
                  className="w-full bg-gradient-to-t from-[#A92D26] via-[#D88B38] to-[#F3CE79] transition-all duration-500"
                  style={{ height: `${displayedFrame.firstWinPct}%` }}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-1/2 h-[1.5px] bg-white/75"
                />
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#9E2B25] tabular-nums">
                {displayedFrame.firstWinPct}%
              </span>
            </div>

            <div className={`${getBoardFitClass(activeGameType, 'spectate')} select-none pointer-events-none`}>
              <OrnateBoardFrame
                ariaLabel={t('spectate.boardAria', { name: activeGameName })}
                seal={seal}
              >
                <svg
                  viewBox={`0 0 ${spec.svgW} ${spec.svgH}`}
                  className="w-full h-auto block rounded-xl"
                  role="img"
                  aria-label={t('spectate.boardAria', { name: activeGameName })}
                >
                  <defs>
                    <SharedVfxDefs prefix="rp" />
                    <ChessPieceDefs prefix="rpcp" />
                    <radialGradient id="rp-wood-disc" cx="32%" cy="28%" r="72%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="38%" stopColor="#FAF0DF" />
                      <stop offset="80%" stopColor="#DEC6A2" />
                      <stop offset="100%" stopColor="#B8976B" />
                    </radialGradient>
                    <radialGradient id="rp-back-disc" cx="32%" cy="28%" r="72%">
                      <stop offset="0%" stopColor="#C49357" />
                      <stop offset="45%" stopColor="#8A5E30" />
                      <stop offset="100%" stopColor="#3D260E" />
                    </radialGradient>
                    <radialGradient id="rp-stone-black" cx="32%" cy="28%" r="68%">
                      <stop offset="0%" stopColor="#776552" />
                      <stop offset="32%" stopColor="#32271B" />
                      <stop offset="100%" stopColor="#0C0804" />
                    </radialGradient>
                    <radialGradient id="rp-stone-white" cx="32%" cy="28%" r="68%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="56%" stopColor="#F5EFE5" />
                      <stop offset="100%" stopColor="#B9A78E" />
                    </radialGradient>
                    <radialGradient id="rp-ivory" cx="32%" cy="28%" r="72%">
                      <stop offset="0%" stopColor="#FFFDF8" />
                      <stop offset="65%" stopColor="#EDE0C9" />
                      <stop offset="100%" stopColor="#BDA682" />
                    </radialGradient>
                    <radialGradient id="rp-ebony" cx="32%" cy="28%" r="72%">
                      <stop offset="0%" stopColor="#5D6472" />
                      <stop offset="55%" stopColor="#272C36" />
                      <stop offset="100%" stopColor="#12141A" />
                    </radialGradient>
                  </defs>

                  {renderBoardSurface()}

                  {/* Layer 1: Move Highlights & Directional Trail */}
                  {displayedFrame.lastTrail &&
                    (() => {
                      const trail = displayedFrame.lastTrail;
                      const fromPt = getCoord(trail.fromR, trail.fromC);
                      const toPt = getCoord(trail.toR, trail.toC);
                      const isSlideMove =
                        (trail.kind === 'move' || trail.kind === 'capture') &&
                        (trail.fromR !== trail.toR || trail.fromC !== trail.toC);
                      const isCaptureTrail = Boolean(trail.isCapture && isSlideMove);
                      const cellTintColor = isCaptureTrail ? '#EF4444' : '#38BDF8';

                      return (
                        <g pointerEvents="none">
                          {!spec.isIntersection && (
                            <>
                              {isSlideMove && (
                                <rect
                                  x={spec.padX + trail.fromC * cellW + 1}
                                  y={spec.padY + trail.fromR * cellH + 1}
                                  width={cellW - 2}
                                  height={cellH - 2}
                                  rx="3"
                                  fill={cellTintColor}
                                  fillOpacity="0.18"
                                  stroke={cellTintColor}
                                  strokeOpacity="0.55"
                                  strokeWidth="1.2"
                                />
                              )}
                              <rect
                                x={spec.padX + trail.toC * cellW + 1}
                                y={spec.padY + trail.toR * cellH + 1}
                                width={cellW - 2}
                                height={cellH - 2}
                                rx="3"
                                fill={cellTintColor}
                                fillOpacity="0.26"
                                stroke={cellTintColor}
                                strokeOpacity="0.72"
                                strokeWidth="1.4"
                              />
                            </>
                          )}

                          {activeGameType === 'othello' &&
                            trail.affectedCoords &&
                            trail.affectedCoords.length > 0 && (
                              <g>
                                {trail.affectedCoords.map((pt, fIdx) => {
                                  const fp = getCoord(pt.r, pt.c);
                                  return (
                                    <g key={`rp-ot-ray-${displayedFrame.ply}-${fIdx}`}>
                                      <rect
                                        x={spec.padX + pt.c * cellW + 1.5}
                                        y={spec.padY + pt.r * cellH + 1.5}
                                        width={cellW - 3}
                                        height={cellH - 3}
                                        rx="3"
                                        fill="#38BDF8"
                                        fillOpacity="0.18"
                                      />
                                      <line
                                        x1={toPt.x}
                                        y1={toPt.y}
                                        x2={fp.x}
                                        y2={fp.y}
                                        stroke="#0B2545"
                                        strokeWidth="4.6"
                                        strokeLinecap="round"
                                        opacity="0.55"
                                      />
                                      <line
                                        x1={toPt.x}
                                        y1={toPt.y}
                                        x2={fp.x}
                                        y2={fp.y}
                                        stroke="#38BDF8"
                                        strokeWidth="2.4"
                                        strokeLinecap="round"
                                        opacity="0.92"
                                      />
                                    </g>
                                  );
                                })}
                              </g>
                            )}

                          {isSlideMove && (
                            <MoveArcTrailSvg
                              key={`rp-trail-${displayedFrame.ply}`}
                              fromX={fromPt.x}
                              fromY={fromPt.y}
                              toX={toPt.x}
                              toY={toPt.y}
                              prefix="rp"
                              isCapture={Boolean(trail.isCapture)}
                            />
                          )}
                        </g>
                      );
                    })()}

                  {/* Layer 2: Pieces */}
                  {[...displayedFrame.pieces]
                    .sort((a, b) => {
                      const aMoved =
                        displayedFrame.lastTrail &&
                        displayedFrame.lastTrail.toR === a.r &&
                        displayedFrame.lastTrail.toC === a.c
                          ? 1
                          : 0;
                      const bMoved =
                        displayedFrame.lastTrail &&
                        displayedFrame.lastTrail.toR === b.r &&
                        displayedFrame.lastTrail.toC === b.c
                          ? 1
                          : 0;
                      return aMoved - bMoved;
                    })
                    .map((p, i) => renderPiece(p, i))}

                  {/* Layer 3: Landing Corner Brackets & Stone Markers */}
                  {displayedFrame.lastTrail &&
                    (() => {
                      const trail = displayedFrame.lastTrail;
                      const toPt = getCoord(trail.toR, trail.toC);
                      const isSlideMove =
                        (trail.kind === 'move' || trail.kind === 'capture') &&
                        (trail.fromR !== trail.toR || trail.fromC !== trail.toC);
                      const useCrimson = Boolean(isSlideMove && trail.isCapture);
                      const casingCol = useCrimson ? '#4A0808' : '#0B2545';
                      const strokeCol = useCrimson ? '#EF4444' : '#38BDF8';
                      const bHalf = Math.min(Math.min(cellW, cellH) * 0.48, pieceRadius + 3);
                      const arm = Math.max(4.5, Math.min(8.5, bHalf * 0.42));
                      const isStoneGame =
                        activeGameType === 'go' ||
                        activeGameType === 'gomoku' ||
                        activeGameType === 'othello';

                      return (
                        <g key={`rp-top-trace-${displayedFrame.ply}`} pointerEvents="none">
                          <g
                            stroke={casingCol}
                            strokeWidth="3.8"
                            strokeLinecap="round"
                            fill="none"
                            opacity="0.65"
                          >
                            <path d={`M${toPt.x - bHalf} ${toPt.y - bHalf + arm} L${toPt.x - bHalf} ${toPt.y - bHalf} L${toPt.x - bHalf + arm} ${toPt.y - bHalf}`} />
                            <path d={`M${toPt.x + bHalf} ${toPt.y - bHalf + arm} L${toPt.x + bHalf} ${toPt.y - bHalf} L${toPt.x + bHalf - arm} ${toPt.y - bHalf}`} />
                            <path d={`M${toPt.x - bHalf} ${toPt.y + bHalf - arm} L${toPt.x - bHalf} ${toPt.y + bHalf} L${toPt.x - bHalf + arm} ${toPt.y + bHalf}`} />
                            <path d={`M${toPt.x + bHalf} ${toPt.y + bHalf - arm} L${toPt.x + bHalf} ${toPt.y + bHalf} L${toPt.x + bHalf - arm} ${toPt.y + bHalf}`} />
                          </g>
                          <g
                            stroke={strokeCol}
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            fill="none"
                            opacity="0.98"
                          >
                            <path d={`M${toPt.x - bHalf} ${toPt.y - bHalf + arm} L${toPt.x - bHalf} ${toPt.y - bHalf} L${toPt.x - bHalf + arm} ${toPt.y - bHalf}`} />
                            <path d={`M${toPt.x + bHalf} ${toPt.y - bHalf + arm} L${toPt.x + bHalf} ${toPt.y - bHalf} L${toPt.x + bHalf - arm} ${toPt.y - bHalf}`} />
                            <path d={`M${toPt.x - bHalf} ${toPt.y + bHalf - arm} L${toPt.x - bHalf} ${toPt.y + bHalf} L${toPt.x - bHalf + arm} ${toPt.y + bHalf}`} />
                            <path d={`M${toPt.x + bHalf} ${toPt.y + bHalf - arm} L${toPt.x + bHalf} ${toPt.y + bHalf} L${toPt.x + bHalf - arm} ${toPt.y + bHalf}`} />
                          </g>

                          {isStoneGame && (
                            <g>
                              <circle
                                cx={toPt.x}
                                cy={toPt.y}
                                r={Math.max(4.4, pieceRadius * 0.44)}
                                fill="none"
                                stroke="#38BDF8"
                                strokeWidth="1.9"
                              />
                              <circle
                                cx={toPt.x}
                                cy={toPt.y}
                                r={Math.max(2.1, pieceRadius * 0.2)}
                                fill="#DC2626"
                                stroke="#FFF4DA"
                                strokeWidth="0.8"
                              />
                            </g>
                          )}

                          {(trail.kind === 'flip' || trail.kind === 'drop') && (
                            <circle
                              cx={toPt.x}
                              cy={toPt.y}
                              r={pieceRadius + 1.5}
                              fill="none"
                              stroke="#38BDF8"
                              strokeWidth="2.1"
                              strokeDasharray="5 3"
                              opacity="0.92"
                            />
                          )}
                        </g>
                      );
                    })()}

                  {/* Layer 4: Synchronized Impact VFX */}
                  {impactVfx && (
                    <g key={`rp-ivfx-${impactVfx.id}`} pointerEvents="none">
                      {impactVfx.kind === 'capture' && (
                        <CaptureBurstSvg
                          x={impactVfx.x}
                          y={impactVfx.y}
                          prefix="rp"
                          radius={Math.max(18, pieceRadius * 1.25)}
                          variant={impactVfx.variant}
                        />
                      )}
                      {impactVfx.kind === 'subtle' && (
                        <SubtleCaptureRippleSvg
                          x={impactVfx.x}
                          y={impactVfx.y}
                          prefix="rp"
                          radius={Math.max(15, pieceRadius * 1.05)}
                        />
                      )}
                      {(impactVfx.kind === 'ripple' || impactVfx.kind === 'multi') && (
                        <RippleBurstSvg
                          x={impactVfx.x}
                          y={impactVfx.y}
                          prefix="rp"
                          radius={Math.max(14, pieceRadius * 1.15)}
                        />
                      )}
                      {impactVfx.extraCoords?.map((pt, idx) => (
                        <SubtleCaptureRippleSvg
                          key={`rp-ex-${idx}`}
                          x={pt.x}
                          y={pt.y}
                          prefix="rp"
                          radius={Math.max(12, pieceRadius * 0.95)}
                        />
                      ))}
                    </g>
                  )}

                  {/* Layer 5: Check / Atari Threat Halos */}
                  {displayedFrame.checkRings.map((ring, i) => {
                    const targetPt = getCoord(ring.r, ring.c);
                    return (
                      <g key={`rp-cr-${i}`} pointerEvents="none">
                        {ring.attackers.map((atk, aIdx) => {
                          const atkPt = getCoord(atk.r, atk.c);
                          return (
                            <ThreatBeamSvg
                              key={`rp-tb-${i}-${aIdx}`}
                              fromX={atkPt.x}
                              fromY={atkPt.y}
                              toX={targetPt.x}
                              toY={targetPt.y}
                            />
                          );
                        })}
                        {ring.groupStones && ring.groupStones.length > 0 ? (
                          <GoAtariGroupHaloSvg
                            stones={ring.groupStones.map((s) => {
                              const p = getCoord(s.r, s.c);
                              return { r: s.r, c: s.c, x: p.x, y: p.y };
                            })}
                            prefix="rp"
                            radius={pieceRadius + 2.5}
                            label={ring.label}
                            boardWidth={spec.svgW}
                            boardHeight={spec.svgH}
                          />
                        ) : (
                          <CheckThreatHaloSvg
                            x={targetPt.x}
                            y={targetPt.y}
                            prefix="rp"
                            radius={pieceRadius + 2.5}
                            label={ring.label}
                            boardWidth={spec.svgW}
                            boardHeight={spec.svgH}
                          />
                        )}
                      </g>
                    );
                  })}

                  {/* Gomoku 5-in-a-row Golden Line */}
                  {displayedFrame.winLine && displayedFrame.winLine.length >= 2 && (
                    <g pointerEvents="none">
                      <line
                        x1={getCoord(displayedFrame.winLine[0].r, displayedFrame.winLine[0].c).x}
                        y1={getCoord(displayedFrame.winLine[0].r, displayedFrame.winLine[0].c).y}
                        x2={getCoord(displayedFrame.winLine[1].r, displayedFrame.winLine[1].c).x}
                        y2={getCoord(displayedFrame.winLine[1].r, displayedFrame.winLine[1].c).y}
                        stroke="#F6CA63"
                        strokeWidth="7"
                        strokeLinecap="round"
                        opacity="0.72"
                      />
                      <line
                        x1={getCoord(displayedFrame.winLine[0].r, displayedFrame.winLine[0].c).x}
                        y1={getCoord(displayedFrame.winLine[0].r, displayedFrame.winLine[0].c).y}
                        x2={getCoord(displayedFrame.winLine[1].r, displayedFrame.winLine[1].c).x}
                        y2={getCoord(displayedFrame.winLine[1].r, displayedFrame.winLine[1].c).y}
                        stroke="#FFF9E6"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                    </g>
                  )}
                </svg>
              </OrnateBoardFrame>
            </div>
          </div>

          {/* Bottom Player Bar */}
          <div
            className={`rounded-xl border-2 px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
              !displayedFrame.finished && displayedFrame.turn === 'first'
                ? 'border-primary bg-primary-soft/45'
                : 'border-line bg-surface-2/40'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ResilientImage
                src={timeline.bottomPlayer.avatar}
                alt={timeline.bottomPlayer.name}
                className="w-9 h-9 rounded-full object-cover border border-line shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-title text-title-md text-ink truncate">
                    {timeline.bottomPlayer.name}
                  </span>
                  <span className="font-label text-caption text-gold-deep shrink-0">
                    {getLocalizedRankTitle(
                      t,
                      timeline.bottomPlayer.rankTitle,
                      timeline.bottomPlayer.elo
                    )}
                  </span>
                </div>
                <span className="font-label text-caption text-ink-2 tabular-nums">
                  {timeline.bottomPlayer.sideLabel}
                  {!displayedFrame.finished && displayedFrame.turn === 'first'
                    ? ` · ${t('spectate.thinking')}`
                    : ''}
                </span>
                {activeGameType === 'shogi' &&
                  displayedFrame.shogiHands &&
                  renderShogiHandStrip(displayedFrame.shogiHands.sente)}
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg font-mono text-label-md tabular-nums shrink-0 ${
                !displayedFrame.finished && displayedFrame.turn === 'first'
                  ? 'btn-imperial-walnut'
                  : 'bg-surface border border-line text-ink-2'
              }`}
            >
              {formatClock(displayedFrame.bottomClockSec)}
            </span>
          </div>
        </div>

        {/* Right: Replay Status, Playback Controls & Clickable Move List */}
        <aside className="lg:col-span-5">
          <div className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
            {/* Situation Header */}
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line">
              <span className="font-title text-title-md text-ink truncate">
                {displayedFrame.advantageLabel}
              </span>
              <span className="font-label text-caption text-ink-2 tabular-nums shrink-0">
                {displayedFrame.scoreSummary ? `${displayedFrame.scoreSummary} · ` : ''}
                {t('spectate.totalPlies', { count: maxPly })}
              </span>
            </div>

            {/* Replay Status Banner */}
            <div
              role="status"
              className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 font-body text-body-sm ${
                displayedFrame.finished
                  ? 'bg-[#FBF3E0] border-[#D7B26A] text-[#5B3607]'
                  : 'bg-primary-soft/45 border-line text-ink'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="material-symbols-outlined text-[16px] shrink-0 text-gold-deep">
                  {displayedFrame.finished
                    ? 'flag'
                    : isPlaying
                    ? 'play_circle'
                    : 'pause_circle'}
                </span>
                <span className="leading-snug truncate">{displayedFrame.statusText}</span>
              </div>
              <span className="font-label text-caption opacity-85 shrink-0 tabular-nums">
                {t('replay.stepProgress', {
                  current: currentPly,
                  total: maxPly,
                  defaultValue: `第 ${currentPly} / ${maxPly} 手`,
                })}
              </span>
            </div>

            {/* Playback Controls: Play/Pause + Speed Selector */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className={`flex-1 min-h-[42px] px-3.5 py-2 rounded-xl font-label text-label-md font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isPlaying ? 'btn-imperial-walnut' : 'btn-imperial-gold'
                }`}
              >
                <span className="material-symbols-outlined material-symbols-filled text-[19px]">
                  {isPlaying ? 'pause' : currentPly >= maxPly ? 'replay' : 'play_arrow'}
                </span>
                <span>
                  {isPlaying
                    ? t('replay.pause', { defaultValue: '暫停重播' })
                    : currentPly >= maxPly
                    ? t('replay.replayAgain', { defaultValue: '重新播放' })
                    : t('replay.play', { defaultValue: '自動重播' })}
                </span>
              </button>

              <div
                role="group"
                aria-label={t('replay.speedLabel', { defaultValue: '播放速度' })}
                className="inline-flex items-center rounded-xl bg-surface-2 border border-line p-0.5 shrink-0"
              >
                {SPEED_OPTIONS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`min-h-[36px] px-2.5 rounded-lg font-mono text-[12px] font-semibold transition-colors cursor-pointer ${
                      speed === sp
                        ? 'btn-imperial-walnut'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            </div>

            {/* Clickable Move Notation List */}
            <div
              ref={logContainerRef}
              className="h-[260px] overflow-y-auto overscroll-contain rounded-xl bg-background/80 border border-line px-2.5 pt-2.5 pb-6 flex flex-col gap-1.5"
            >
              {timeline.logs.length === 0 ? (
                <div className="h-full flex items-center justify-center font-body text-body-md text-ink-2">
                  {t('replay.startPosition', { defaultValue: '開局初始盤面' })}
                </div>
              ) : (
                timeline.logs.map((entry) => {
                  const isSelected = currentPly === entry.ply;
                  return (
                    <button
                      key={entry.ply}
                      data-replay-ply={entry.ply}
                      type="button"
                      onClick={() => handleJumpToPly(entry.ply)}
                      className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border font-body text-body-md transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#FBF2DC] border-[#C89B4C] shadow-xs'
                          : 'bg-surface border-line/70 hover:bg-primary-soft/45 hover:border-[#C89B4C]/60'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-label text-caption text-ink-2 tabular-nums w-6 shrink-0">
                          {entry.ply}.
                        </span>
                        <span
                          className={`font-label text-caption shrink-0 ${
                            entry.side === 'first' ? 'text-[#9E2B25]' : 'text-ink'
                          }`}
                        >
                          {entry.sideLabel}
                        </span>
                        <span className="text-ink truncate">{entry.notation}</span>
                      </div>
                      {entry.note && (
                        <span className="px-2 py-0.5 rounded-md bg-[#FBF3E0] border border-[#E2C894] text-[#7B4B0A] font-label text-label-sm shrink-0">
                          {entry.note}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* 4-Button Scrub Bar */}
            <div className="grid grid-cols-4 gap-1.5 pt-0.5">
              <button
                type="button"
                disabled={currentPly <= 0}
                onClick={() => handleJumpToPly(0)}
                aria-label={t('spectate.scrubStart')}
                title={t('spectate.scrubStart')}
                className="min-h-[38px] px-2 py-1.5 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 disabled:opacity-40 font-label text-caption inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[17px]">first_page</span>
                <span className="hidden sm:inline truncate">{t('spectate.scrubStart')}</span>
              </button>
              <button
                type="button"
                disabled={currentPly <= 0}
                onClick={() => handleJumpToPly(currentPly - 1)}
                aria-label={t('spectate.scrubPrev')}
                title={t('spectate.scrubPrev')}
                className="min-h-[38px] px-2 py-1.5 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 disabled:opacity-40 font-label text-caption inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[17px]">chevron_left</span>
                <span className="hidden sm:inline truncate">{t('spectate.scrubPrev')}</span>
              </button>
              <button
                type="button"
                disabled={currentPly >= maxPly}
                onClick={() => handleJumpToPly(currentPly + 1)}
                aria-label={t('spectate.scrubNext')}
                title={t('spectate.scrubNext')}
                className="min-h-[38px] px-2 py-1.5 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 disabled:opacity-40 font-label text-caption inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="hidden sm:inline truncate">{t('spectate.scrubNext')}</span>
                <span className="material-symbols-outlined text-[17px]">chevron_right</span>
              </button>
              <button
                type="button"
                disabled={currentPly >= maxPly}
                onClick={() => handleJumpToPly(maxPly)}
                aria-label={t('replay.scrubEnd', { defaultValue: '終局' })}
                title={t('replay.scrubEnd', { defaultValue: '終局' })}
                className="min-h-[38px] px-2 py-1.5 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 disabled:opacity-40 font-label text-caption inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="hidden sm:inline truncate">
                  {t('replay.scrubEnd', { defaultValue: '終局' })}
                </span>
                <span className="material-symbols-outlined text-[17px]">last_page</span>
              </button>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
