import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CaptureBurstSvg,
  CheckThreatHaloSvg,
  getBoardFitClass,
  getSlideDurationMs,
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
import { useBackHandler } from '../utils/mobileBackNav';
import type { DemoPiece } from '../data/academyFullTypes';
import { GAME_META } from '../data/initialData';
import type { ShogiHand, ShogiPieceType } from '../games/shogiEngine';
import {
  createSpectateMatchWithHistory,
  evaluateSpectateAdvantage,
  getSpectateCheckRings,
  getSpectatePieces,
  getSpectateScoreSummary,
  stepSpectateMatch,
  type SpectateMatchState,
} from '../games/spectateEngine';
import { getLocalizedRankTitle } from '../i18n/gameTerms';
import {
  computeSpectateThinkDelayMs,
  fetchHybridSpectateRooms,
  fetchHybridSpectateRoomsForGame,
  pickRandomSpectatorHandle,
  type SpectateLobbyRoom,
} from '../services/spectateService';
import type { GameType, UserSettings } from '../types';
import {
  clearOccupancyForScope,
  setOccupancyForScope,
} from '../utils/activeMatchOccupancy';
import { soundEngine } from '../utils/sound';

interface SpectateHeaderProps {
  gameType: GameType;
  soundEnabled: boolean;
  onBack: () => void;
  onToggleSound: () => void;
}

export function SpectateHeader({
  gameType,
  soundEnabled,
  onBack,
  onToggleSound,
}: SpectateHeaderProps) {
  const { t } = useTranslation();
  const gameName = t(`games.${gameType}.name`, { defaultValue: GAME_META[gameType].name });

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
          aria-label={t('spectate.backToHall')}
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
            {t('spectate.headerTitle', { name: gameName })}
          </h1>
          <span className="font-label text-[11.5px] sm:text-label-md text-[#855C22] tracking-[0.03em] truncate mt-0.5">
            {t('spectate.headerSub')}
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

interface SpectateScreenProps {
  gameType: GameType;
  settings: UserSettings;
  onStartMatch: () => void;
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

interface CheerBubble {
  id: number;
  label: string;
  emoji: string;
  sender: string;
  leftPct: number;
}

const CHEER_ACTIONS = [
  { id: 'clap', labelKey: 'spectate.cheers.clap', emoji: '👏' },
  { id: 'tea', labelKey: 'spectate.cheers.tea', emoji: '🍵' },
  { id: 'wow', labelKey: 'spectate.cheers.wow', emoji: '😮' },
  { id: 'brilliant', labelKey: 'spectate.cheers.brilliant', emoji: '🔥' },
] as const;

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

type LobbyScope = 'current' | 'all';

interface LiveSpectateSession {
  match: SpectateMatchState;
  history: SpectateMatchState[];
}

export function SpectateScreen({
  gameType,
  settings,
  onStartMatch,
}: SpectateScreenProps) {
  const { t } = useTranslation();
  const currentGameName = t(`games.${gameType}.name`, { defaultValue: GAME_META[gameType].name });
  const wood = getBoardWoodColors(settings.boardTheme);

  // Lobby state: always starts in 10-table selection lobby until user clicks a room
  const [lobbyScope, setLobbyScope] = useState<LobbyScope>('current');
  const [rooms, setRooms] = useState<SpectateLobbyRoom[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState<SpectateLobbyRoom | null>(null);

  useBackHandler(selectedRoom !== null, () => setSelectedRoom(null));

  // Active live broadcast state (runs continuously on its own; spectators cannot pause or alter it)
  const [liveSession, setLiveSession] = useState<LiveSpectateSession | null>(null);
  // Local-only read-only history cursor: null = synced to live, number = locally inspecting an earlier ply
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [seal, setSeal] = useState<BattleSeal | null>(null);
  const [liveViewers, setLiveViewers] = useState(24);
  const [bottomClockSec, setBottomClockSec] = useState(520);
  const [topClockSec, setTopClockSec] = useState(505);
  const [cheers, setCheers] = useState<CheerBubble[]>([]);
  const [impactVfx, setImpactVfx] = useState<{
    id: number;
    kind: 'ripple' | 'capture' | 'subtle' | 'multi';
    x: number;
    y: number;
    variant: 'gold' | 'crimson';
    extraCoords?: { x: number; y: number }[];
  } | null>(null);

  const match = liveSession?.match ?? null;
  const history = liveSession?.history ?? [];

  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const liveSessionRef = useRef<LiveSpectateSession | null>(null);
  const viewPlyRef = useRef<number | null>(null);
  const prevDelayRef = useRef<number>(0);
  const prevFirstPctRef = useRef<number>(50);
  const cheerSeqRef = useRef(0);
  const impactTimerRef = useRef<number | null>(null);
  const impactClearTimerRef = useRef<number | null>(null);
  const clockRef = useRef({ bottom: 520, top: 505 });

  liveSessionRef.current = liveSession;
  viewPlyRef.current = viewPly;

  const isViewingLive = viewPly === null || !match || viewPly >= match.ply;

  const loadLobbyRooms = useCallback(async (scope: LobbyScope, targetGame: GameType) => {
    setRoomsLoading(true);
    const list =
      scope === 'current'
        ? await fetchHybridSpectateRoomsForGame(targetGame, 10)
        : await fetchHybridSpectateRooms(10);
    setRooms(list);
    setRoomsLoading(false);
  }, []);

  // Reload lobby whenever the gameType or scope changes, returning cleanly to the lobby
  useEffect(() => {
    setSelectedRoom(null);
    setLiveSession(null);
    setViewPly(null);
    setSeal(null);
    setCheers([]);
    void loadLobbyRooms(lobbyScope, gameType);
  }, [gameType, lobbyScope, loadLobbyRooms]);

  const clearImpactTimers = useCallback(() => {
    if (impactTimerRef.current) {
      window.clearTimeout(impactTimerRef.current);
      impactTimerRef.current = null;
    }
    if (impactClearTimerRef.current) {
      window.clearTimeout(impactClearTimerRef.current);
      impactClearTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearImpactTimers(), [clearImpactTimers]);

  // Register the currently watched live match's two seats in global occupancy so neither player
  // can be matched into a second simultaneous game while this live board is still playing.
  useEffect(() => {
    if (selectedRoom && match && !match.finished) {
      setOccupancyForScope('spectate-watch', [
        {
          matchKey: selectedRoom.id,
          gameType: selectedRoom.gameType,
          players: [
            {
              id: selectedRoom.bottomPlayer.id,
              nickname: selectedRoom.bottomPlayer.name,
              avatarUrl: selectedRoom.bottomPlayer.avatar,
            },
            {
              id: selectedRoom.topPlayer.id,
              nickname: selectedRoom.topPlayer.name,
              avatarUrl: selectedRoom.topPlayer.avatar,
            },
          ],
        },
      ]);
    } else {
      clearOccupancyForScope('spectate-watch');
    }
  }, [selectedRoom, match?.finished]);

  // Release spectator occupancy cleanly when leaving the Spectate screen
  useEffect(
    () => () => {
      clearOccupancyForScope('spectate-lobby');
      clearOccupancyForScope('spectate-watch');
    },
    []
  );

  const handleEnterRoom = (room: SpectateLobbyRoom) => {
    clearImpactTimers();
    const initial = createSpectateMatchWithHistory(room.gameType, room.initialPlies);
    const baseClock = Math.max(240, 600 - room.initialPlies * 5);
    const bClock = baseClock + Math.floor(Math.random() * 45) - 20;
    const tClock = baseClock + Math.floor(Math.random() * 45) - 20;
    clockRef.current = { bottom: bClock, top: tClock };

    setSelectedRoom(room);
    setLiveSession(initial);
    setViewPly(null);
    setSeal(null);
    setImpactVfx(null);
    setLiveViewers(room.viewers);
    setBottomClockSec(bClock);
    setTopClockSec(tClock);
    setCheers([]);
    prevDelayRef.current = 0;
    prevFirstPctRef.current = evaluateSpectateAdvantage(initial.match).firstWinPct;
    soundEngine.play('matchStart', {
      enabled: settings.soundEnabled,
      volume: Math.min(settings.volume, 55),
      style: settings.soundStyle,
      gameType: room.gameType,
      boardTheme: settings.boardTheme,
    });
  };

  const handleLeaveRoom = () => {
    clearImpactTimers();
    setSelectedRoom(null);
    setLiveSession(null);
    setViewPly(null);
    setSeal(null);
    setImpactVfx(null);
    setCheers([]);
  };

  // Clear battle seal after 1.6s
  useEffect(() => {
    if (!seal) return;
    const timer = window.setTimeout(() => setSeal(null), 1600);
    return () => window.clearTimeout(timer);
  }, [seal]);

  // Keep move log auto-scrolled ONLY while synced to live so rewinding doesn't yank the scroll bar
  useEffect(() => {
    if (!isViewingLive) return;
    const el = logContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [isViewingLive, match?.logs.length]);

  const spawnCheer = useCallback((emoji: string, label: string, sender: string) => {
    const id = ++cheerSeqRef.current;
    const leftPct = 14 + Math.floor(Math.random() * 72);
    setCheers((prev) => [...prev.slice(-10), { id, emoji, label, sender, leftPct }]);
    window.setTimeout(() => {
      setCheers((prev) => prev.filter((c) => c.id !== id));
    }, 2400);
  }, []);

  const triggerLiveMoveVfx = useCallback(
    (next: SpectateMatchState) => {
      clearImpactTimers();
      const trail = next.lastTrail;
      if (!trail) return;
      const roomSpec = getSpecForGame(next.gameType);
      const cw = roomSpec.isIntersection
        ? (roomSpec.svgW - roomSpec.padX * 2) / (roomSpec.cols - 1)
        : (roomSpec.svgW - roomSpec.padX * 2) / roomSpec.cols;
      const ch = roomSpec.isIntersection
        ? (roomSpec.svgH - roomSpec.padY * 2) / (roomSpec.rows - 1)
        : (roomSpec.svgH - roomSpec.padY * 2) / roomSpec.rows;
      const toPt = (r: number, c: number) =>
        roomSpec.isIntersection
          ? { x: roomSpec.padX + c * cw, y: roomSpec.padY + r * ch }
          : { x: roomSpec.padX + c * cw + cw / 2, y: roomSpec.padY + r * ch + ch / 2 };

      const fromPt = toPt(trail.fromR, trail.fromC);
      const destPt = toPt(trail.toR, trail.toC);
      const isSlideMove =
        (trail.kind === 'move' || trail.kind === 'capture') &&
        (trail.fromR !== trail.toR || trail.fromC !== trail.toC);

      const fireVfx = () => {
        const id = Date.now() + next.ply;
        if (trail.kind === 'place' || trail.kind === 'flip' || trail.kind === 'drop') {
          const extras = trail.affectedCoords?.map((pt) => toPt(pt.r, pt.c));
          const isBig =
            (next.gameType === 'othello' && Boolean(trail.isCapture)) ||
            (next.gameType === 'go' && (trail.affectedCoords?.length ?? 0) >= 3) ||
            (next.gameType === 'gomoku' && next.finished);
          setImpactVfx({
            id,
            kind: isBig ? 'capture' : extras && extras.length > 0 ? 'multi' : 'ripple',
            x: destPt.x,
            y: destPt.y,
            variant: 'gold',
            extraCoords: extras,
          });
        } else if (trail.isCapture) {
          const capPt = trail.capturedPos ? toPt(trail.capturedPos.r, trail.capturedPos.c) : destPt;
          const isHeavy = Boolean(next.lastSeal) || next.lastSfx === 'check' || next.finished;
          setImpactVfx({
            id,
            kind: isHeavy ? 'capture' : 'subtle',
            x: capPt.x,
            y: capPt.y,
            variant: 'crimson',
          });
        } else {
          return;
        }
        impactClearTimerRef.current = window.setTimeout(() => {
          setImpactVfx(null);
        }, 780);
      };

      if (isSlideMove && trail.isCapture) {
        const slideMs = getSlideDurationMs(fromPt.x, fromPt.y, destPt.x, destPt.y);
        impactTimerRef.current = window.setTimeout(fireVfx, Math.round(slideMs * 0.68));
      } else if (!isSlideMove) {
        fireVfx();
      }
    },
    [clearImpactTimers]
  );

  const advanceLiveMatch = useCallback(() => {
    if (!selectedRoom) return;
    const current = liveSessionRef.current;
    if (!current || current.match.finished) return;

    const prevTurn = current.match.turn;
    const next = stepSpectateMatch(current.match);

    // Small Fischer increment (+3s) for the side that just moved
    if (prevTurn === 'first') {
      clockRef.current.bottom = Math.min(900, clockRef.current.bottom + 3);
      setBottomClockSec(clockRef.current.bottom);
    } else {
      clockRef.current.top = Math.min(900, clockRef.current.top + 3);
      setTopClockSec(clockRef.current.top);
    }

    const currentlyViewingLive =
      viewPlyRef.current === null || viewPlyRef.current >= current.match.ply;

    if (currentlyViewingLive) {
      const endSfx = next.finished ? (next.winner === 'draw' ? 'draw' : 'win') : next.lastSfx;
      soundEngine.play(endSfx, {
        enabled: settings.soundEnabled,
        volume: Math.min(settings.volume, 60),
        style: settings.soundStyle,
        gameType: selectedRoom.gameType,
        boardTheme: settings.boardTheme,
      });
      triggerLiveMoveVfx(next);
    }

    if (currentlyViewingLive) {
      if (next.finished) {
        setSeal({
          id: Date.now(),
          title:
            next.lastSeal?.title ??
            (next.winner === 'draw' ? t('spectate.sealDraw') : t('spectate.sealEnd')),
          tone: 'royal',
        });
      } else if (next.lastSeal) {
        setSeal({
          id: Date.now(),
          title: next.lastSeal.title,
          tone: next.lastSeal.tone,
        });
      }
    }

    setLiveSession({
      match: next,
      history: [...current.history, next],
    });
  }, [
    selectedRoom,
    settings.boardTheme,
    settings.soundEnabled,
    settings.soundStyle,
    settings.volume,
    t,
    triggerLiveMoveVfx,
  ]);

  // Live 1-second continuous clock ticking (does not reset interval on each move)
  const isMatchActive = Boolean(selectedRoom && match && !match.finished);
  useEffect(() => {
    if (!isMatchActive) return;
    const id = window.setInterval(() => {
      const liveMatch = liveSessionRef.current?.match;
      if (!liveMatch || liveMatch.finished) return;
      if (liveMatch.turn === 'first') {
        clockRef.current.bottom = Math.max(10, clockRef.current.bottom - 1);
        setBottomClockSec(clockRef.current.bottom);
      } else {
        clockRef.current.top = Math.max(10, clockRef.current.top - 1);
        setTopClockSec(clockRef.current.top);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [isMatchActive]);

  // Live human-cadence match progression (continuous 1x; unaffected by local history inspection)
  useEffect(() => {
    if (!selectedRoom || !match || match.finished) return;

    const adv = evaluateSpectateAdvantage(match);
    const evalSwing = adv.firstWinPct - prevFirstPctRef.current;
    prevFirstPctRef.current = adv.firstWinPct;

    const activePlayer =
      match.turn === 'first' ? selectedRoom.bottomPlayer : selectedRoom.topPlayer;
    const remainingClockSec =
      match.turn === 'first' ? clockRef.current.bottom : clockRef.current.top;

    const delayMs = computeSpectateThinkDelayMs({
      activePlayerId: activePlayer.id,
      ply: match.ply,
      lastSfx: match.lastSfx,
      evalSwing,
      remainingClockSec,
      prevDelayMs: prevDelayRef.current,
      speedMultiplier: 1,
    });
    prevDelayRef.current = delayMs;

    const timer = window.setTimeout(() => {
      advanceLiveMatch();
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [advanceLiveMatch, match, selectedRoom]);

  // Ambient live viewer fluctuation & occasional spectator cheer bubbles while watching
  useEffect(() => {
    if (!selectedRoom || !match || match.finished) return;
    const viewerTimer = window.setInterval(() => {
      setLiveViewers((v) => Math.max(6, v + Math.floor(Math.random() * 5) - 2));
    }, 6500);

    let cheerTimer: number | null = null;
    const scheduleAmbientCheer = () => {
      const wait = 5500 + Math.floor(Math.random() * 9000);
      cheerTimer = window.setTimeout(() => {
        if (Math.random() < 0.72) {
          const act = CHEER_ACTIONS[Math.floor(Math.random() * CHEER_ACTIONS.length)];
          const fan = pickRandomSpectatorHandle([
            selectedRoom.bottomPlayer.id,
            selectedRoom.topPlayer.id,
          ]);
          spawnCheer(act.emoji, t(act.labelKey), `${fan.flag} ${fan.name}`);
        }
        scheduleAmbientCheer();
      }, wait);
    };
    scheduleAmbientCheer();

    return () => {
      window.clearInterval(viewerTimer);
      if (cheerTimer) window.clearTimeout(cheerTimer);
    };
  }, [match, selectedRoom, spawnCheer, t]);

  // ==================== VIEW 1: 10-TABLE SPECTATOR SELECTION LOBBY ====================
  if (!selectedRoom || !match) {
    return (
      <div className="flex flex-col gap-4">
        {/* Clean Lobby Controls Bar */}
        <section className="imperial-card rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5 min-w-0">
            <h2 className="font-headline text-title-lg text-ink leading-tight">
              {lobbyScope === 'current'
                ? t('spectate.lobbyGameTitle', { name: currentGameName })
                : t('spectate.lobbyAllTitle')}
            </h2>
            <span className="font-body text-body-sm text-ink-2">
              {t('spectate.lobbyHint')}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex p-1 rounded-xl bg-surface-2 border border-line gap-1">
              <button
                type="button"
                onClick={() => setLobbyScope('current')}
                className={`min-h-[36px] px-3 py-1 rounded-lg font-label text-label-sm transition-all cursor-pointer ${
                  lobbyScope === 'current'
                    ? 'btn-imperial-walnut shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                {currentGameName}
              </button>
              <button
                type="button"
                onClick={() => setLobbyScope('all')}
                className={`min-h-[36px] px-3 py-1 rounded-lg font-label text-label-sm transition-all cursor-pointer ${
                  lobbyScope === 'all'
                    ? 'btn-imperial-walnut shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                {t('spectate.scopeAll')}
              </button>
            </div>

            <button
              type="button"
              disabled={roomsLoading}
              onClick={() => void loadLobbyRooms(lobbyScope, gameType)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-surface border border-line text-ink hover:bg-primary-soft/60 font-label text-label-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              <span>{t('spectate.refreshBatch')}</span>
            </button>
          </div>
        </section>

        {/* 10 Clean VS Matchup Cards: strictly "Player A / Rank VS Player B / Rank" */}
        {roomsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Array.from({ length: 10 }, (_, idx) => (
              <div
                key={`sk-${idx}`}
                className="imperial-card rounded-2xl h-[92px] animate-pulse bg-surface-2/60"
              />
            ))}
          </div>
        ) : (
          <section
            aria-label={t('spectate.tablesAria')}
            className="grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            {rooms.map((room, idx) => {
              const roomGameName = t(`games.${room.gameType}.shortName`, {
                defaultValue: GAME_META[room.gameType].shortName,
              });
              const bottomRank = getLocalizedRankTitle(
                t,
                room.bottomPlayer.rankTitle,
                room.bottomPlayer.elo
              );
              const topRank = getLocalizedRankTitle(
                t,
                room.topPlayer.rankTitle,
                room.topPlayer.elo
              );

              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => handleEnterRoom(room)}
                  className="w-full text-left imperial-card rounded-2xl px-4 py-3.5 hover:border-[#B98635] hover:shadow-md active:scale-[0.99] transition-all cursor-pointer group flex flex-col gap-2.5"
                >
                  {/* Primary Matchup Row: Player A / Rank  VS  Player B / Rank */}
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-ink group-hover:text-primary transition-colors truncate">
                        {room.bottomPlayer.flag} {room.bottomPlayer.name}
                      </span>
                      <span className="font-label text-caption text-gold-deep truncate">
                        {bottomRank}
                      </span>
                    </div>

                    <span className="font-serif text-[15px] font-bold tracking-widest text-[#9C6B1E] px-2">
                      VS
                    </span>

                    <div className="flex flex-col items-end text-right min-w-0">
                      <span className="font-title text-title-md text-ink group-hover:text-primary transition-colors truncate max-w-full">
                        {room.topPlayer.name} {room.topPlayer.flag}
                      </span>
                      <span className="font-label text-caption text-gold-deep truncate max-w-full">
                        {topRank}
                      </span>
                    </div>
                  </div>

                  {/* Quiet Unboxed Footer Line */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/65 font-label text-[11px] text-ink-2 tabular-nums">
                    <span className="truncate">
                      {t('spectate.tableNumber', { num: idx + 1 })}
                      {lobbyScope === 'all' ? ` · ${roomGameName}` : ''} ·{' '}
                      {t('spectate.roundNumber', { round: room.currentRound })}
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0 text-ink-2 group-hover:text-primary transition-colors">
                      <span>{t('spectate.viewersCount', { count: room.viewers })}</span>
                      <span className="material-symbols-outlined text-[15px]">chevron_right</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </section>
        )}
      </div>
    );
  }

  // ==================== VIEW 2: LIVE BROADCAST ROOM ====================
  const activeGameType = selectedRoom.gameType;
  const activeGameName = t(`games.${activeGameType}.name`, {
    defaultValue: GAME_META[activeGameType].name,
  });
  const spec = getSpecForGame(activeGameType);
  const cellW = spec.isIntersection
    ? (spec.svgW - spec.padX * 2) / (spec.cols - 1)
    : (spec.svgW - spec.padX * 2) / spec.cols;
  const cellH = spec.isIntersection
    ? (spec.svgH - spec.padY * 2) / (spec.rows - 1)
    : (spec.svgH - spec.padY * 2) / spec.rows;
  const pieceRadius = Math.min(cellW, cellH) * 0.43;

  const getCoord = (r: number, c: number) => {
    if (spec.isIntersection) {
      return { x: spec.padX + c * cellW, y: spec.padY + r * cellH };
    }
    return {
      x: spec.padX + c * cellW + cellW / 2,
      y: spec.padY + r * cellH + cellH / 2,
    };
  };

  const effectiveViewPly = isViewingLive
    ? match.ply
    : Math.max(0, Math.min(viewPly ?? match.ply, history.length - 1));
  const displayedMatch = isViewingLive ? match : (history[effectiveViewPly] ?? match);

  const handleSelectHistoryPly = (targetPly: number) => {
    const clamped = Math.max(0, Math.min(targetPly, match.ply));
    if (clamped >= match.ply) {
      setViewPly(null);
    } else {
      setViewPly(clamped);
    }
  };

  const pieces = getSpectatePieces(displayedMatch);
  const checkRings = getSpectateCheckRings(displayedMatch);
  const scoreSummary = getSpectateScoreSummary(displayedMatch);
  const advantage = evaluateSpectateAdvantage(displayedMatch);

  const activeWinLine =
    activeGameType === 'gomoku' &&
    displayedMatch.gomokuWinLine &&
    displayedMatch.gomokuWinLine.length >= 2
      ? [
          displayedMatch.gomokuWinLine[0],
          displayedMatch.gomokuWinLine[displayedMatch.gomokuWinLine.length - 1],
        ]
      : undefined;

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
    const trail = displayedMatch.lastTrail;
    const isTargetSquare = Boolean(trail && trail.toR === p.r && trail.toC === p.c && !p.hidden);
    const isSlideTrail = Boolean(
      trail &&
        (trail.kind === 'move' || trail.kind === 'capture') &&
        (trail.fromR !== trail.toR || trail.fromC !== trail.toC)
    );
    const isMovedTarget = Boolean(isViewingLive && isTargetSquare && isSlideTrail);
    const isSpotTarget = Boolean(isTargetSquare && trail && !isSlideTrail);
    const wrapMotion = (content: ReactNode) => {
      if (isMovedTarget && trail) {
        const fromCoord = getCoord(trail.fromR, trail.fromC);
        return (
          <SlidingPieceSvg
            key={`sp-slide-${displayedMatch.ply}`}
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
      if (isViewingLive && isSpotTarget) {
        return (
          <g key={`sp-land-${displayedMatch.ply}`} className="animate-piece-land">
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
                fill={p.side === 'black' ? 'url(#sp-stone-black)' : 'url(#sp-stone-white)'}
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
              prefix="spcp"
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
                fill={p.side === 'white' ? 'url(#sp-ivory)' : 'url(#sp-ebony)'}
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
                fill="url(#sp-wood-disc)"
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

    // Dark Chess anti-cheat: unflipped pieces strictly stay face-down
    if (p.hidden) {
      return (
        <g key={p.id || idx} transform={`translate(${x}, ${y})`}>
          <ellipse cx="1.6" cy="3.2" rx={r} ry={r * 0.92} fill="#1A0E04" opacity="0.42" />
          <ellipse cx="0" cy="0" rx={r} ry={r * 0.92} fill="url(#sp-back-disc)" />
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
            <ellipse cx="0" cy="0" rx={r} ry={r * 0.92} fill="url(#sp-wood-disc)" />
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
      {/* Return to 10-table lobby bar */}
      <div className="imperial-card rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleLeaveRoom}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 font-label text-label-md transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>{t('spectate.backToLobby')}</span>
        </button>

        <div className="flex items-center gap-2.5 font-label text-caption text-ink-2 tabular-nums min-w-0">
          <span className="truncate text-ink font-semibold">{activeGameName}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0 text-gold-deep">
            {t('spectate.viewersCount', { count: liveViewers })}
          </span>
        </div>
      </div>

      {/* Main Broadcast Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left: Live Read-Only Board + Win-Rate Advantage Bar + Cheer Bubbles */}
        <div className="lg:col-span-7 imperial-card rounded-2xl p-3.5 sm:p-5 flex flex-col gap-3 relative overflow-hidden">
          {/* Floating Golden Cheer Bubbles Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-16 top-16 z-30 overflow-hidden"
          >
            {cheers.map((c) => (
              <div
                key={c.id}
                className="spectate-cheer-bubble absolute bottom-2 px-3 py-1 rounded-full bg-gradient-to-r from-[#2D1D0D]/92 via-[#492F14]/92 to-[#2D1D0D]/92 border border-[#E9C479]/85 text-[#FCE6B0] shadow-lg font-label text-[12px] whitespace-nowrap flex items-center gap-1.5"
                style={{ left: `${c.leftPct}%` }}
              >
                <span>{c.emoji}</span>
                <span className="font-semibold">{c.label}</span>
                <span className="text-[#E5C98E]/80 text-[11px]">{c.sender}</span>
              </div>
            ))}
          </div>

          {/* Top Player Bar */}
          <div
            className={`rounded-xl border-2 px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
              !match.finished && match.turn === 'second'
                ? 'border-primary bg-primary-soft/45'
                : 'border-line bg-surface-2/40'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ResilientImage
                src={selectedRoom.topPlayer.avatar}
                alt={selectedRoom.topPlayer.name}
                className="w-9 h-9 rounded-full object-cover border border-line shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-title text-title-md text-ink truncate">
                    {selectedRoom.topPlayer.flag} {selectedRoom.topPlayer.name}
                  </span>
                  <span className="font-label text-caption text-gold-deep shrink-0">
                    {getLocalizedRankTitle(
                      t,
                      selectedRoom.topPlayer.rankTitle,
                      selectedRoom.topPlayer.elo
                    )}
                  </span>
                </div>
                <span className="font-label text-caption text-ink-2 tabular-nums">
                  {selectedRoom.topPlayer.sideLabel}
                  {!match.finished && match.turn === 'second' ? ` · ${t('spectate.thinking')}` : ''}
                </span>
                {activeGameType === 'shogi' && renderShogiHandStrip(displayedMatch.shogiHands.gote)}
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg font-mono text-label-md tabular-nums shrink-0 ${
                !match.finished && match.turn === 'second'
                  ? 'btn-imperial-walnut'
                  : 'bg-surface border border-line text-ink-2'
              }`}
            >
              {formatClock(topClockSec)}
            </span>
          </div>

          {/* Local History Rewind Banner (only visible when inspecting an earlier move while live play continues) */}
          {!isViewingLive && (
            <div className="rounded-xl border border-[#D49D43] bg-[#FDF3DC] px-3 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0 font-label text-caption text-[#7A4908]">
                <span className="material-symbols-outlined text-[16px] shrink-0">history</span>
                <span className="truncate font-semibold">
                  {t('spectate.reviewingPly', {
                    viewPly: effectiveViewPly,
                    livePly: match.ply,
                  })}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewPly(null)}
                className="min-h-[32px] px-2.5 py-1 rounded-lg btn-imperial-walnut font-label text-[11px] shrink-0 inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-[14px]">fast_forward</span>
                <span>{t('spectate.backToLive')}</span>
              </button>
            </div>
          )}

          {/* Live Advantage Bar (Mobile Horizontal) */}
          <div className="sm:hidden flex flex-col gap-1 px-1">
            <div className="flex items-center justify-between font-label text-[11px] text-ink-2 tabular-nums">
              <span>{t('spectate.firstSidePct', { pct: advantage.firstWinPct })}</span>
              <span className="text-gold-deep font-semibold">{advantage.label}</span>
              <span>{t('spectate.secondSidePct', { pct: advantage.secondWinPct })}</span>
            </div>
            <div className="h-2.5 w-full rounded-full overflow-hidden bg-[#2C241D] border border-line/80 flex">
              <div
                className="h-full bg-gradient-to-r from-[#B8372F] to-[#E5B85B] transition-all duration-500"
                style={{ width: `${advantage.firstWinPct}%` }}
              />
            </div>
          </div>

          {/* Board + Vertical Side Win-Rate Advantage Bar (Desktop/Tablet) */}
          <div className="flex items-stretch justify-center gap-3">
            {/* Vertical Advantage Bar */}
            <div
              aria-label={t('spectate.advantageAria', { label: advantage.label })}
              className="hidden sm:flex flex-col items-center justify-between w-9 shrink-0 py-1"
            >
              <span className="font-mono text-[11px] font-semibold text-ink-2 tabular-nums">
                {advantage.secondWinPct}%
              </span>
              <div className="relative flex-1 w-3.5 my-1.5 rounded-full overflow-hidden bg-[#2A2018] border border-[#C89B4C]/65 flex flex-col justify-end shadow-inner">
                <div
                  className="w-full bg-gradient-to-t from-[#A92D26] via-[#D88B38] to-[#F3CE79] transition-all duration-500"
                  style={{ height: `${advantage.firstWinPct}%` }}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-1/2 h-[1.5px] bg-white/75"
                />
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#9E2B25] tabular-nums">
                {advantage.firstWinPct}%
              </span>
            </div>

            {/* Read-Only Full Board (viewport-fit for desktop & mobile) */}
            <div className={`${getBoardFitClass(selectedRoom.gameType, 'spectate')} select-none pointer-events-none`}>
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
                    <SharedVfxDefs prefix="sp" />
                    <ChessPieceDefs prefix="spcp" />
                    <radialGradient id="sp-wood-disc" cx="32%" cy="28%" r="72%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="38%" stopColor="#FAF0DF" />
                      <stop offset="80%" stopColor="#DEC6A2" />
                      <stop offset="100%" stopColor="#B8976B" />
                    </radialGradient>
                    <radialGradient id="sp-back-disc" cx="32%" cy="28%" r="72%">
                      <stop offset="0%" stopColor="#C49357" />
                      <stop offset="45%" stopColor="#8A5E30" />
                      <stop offset="100%" stopColor="#3D260E" />
                    </radialGradient>
                    <radialGradient id="sp-stone-black" cx="32%" cy="28%" r="68%">
                      <stop offset="0%" stopColor="#776552" />
                      <stop offset="32%" stopColor="#32271B" />
                      <stop offset="100%" stopColor="#0C0804" />
                    </radialGradient>
                    <radialGradient id="sp-stone-white" cx="32%" cy="28%" r="68%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="56%" stopColor="#F5EFE5" />
                      <stop offset="100%" stopColor="#B9A78E" />
                    </radialGradient>
                    <radialGradient id="sp-ivory" cx="32%" cy="28%" r="72%">
                      <stop offset="0%" stopColor="#FFFDF8" />
                      <stop offset="65%" stopColor="#EDE0C9" />
                      <stop offset="100%" stopColor="#BDA682" />
                    </radialGradient>
                    <radialGradient id="sp-ebony" cx="32%" cy="28%" r="72%">
                      <stop offset="0%" stopColor="#5D6472" />
                      <stop offset="55%" stopColor="#272C36" />
                      <stop offset="100%" stopColor="#12141A" />
                    </radialGradient>
                  </defs>

                  {renderBoardSurface()}

                  {/* Layer 1: Under-piece Blue / Crimson Square Highlights & Directional Move Trail */}
                  {displayedMatch.lastTrail &&
                    (() => {
                      const trail = displayedMatch.lastTrail;
                      const fromPt = getCoord(trail.fromR, trail.fromC);
                      const toPt = getCoord(trail.toR, trail.toC);
                      const isSlideMove =
                        (trail.kind === 'move' || trail.kind === 'capture') &&
                        (trail.fromR !== trail.toR || trail.fromC !== trail.toC);
                      const isCaptureTrail = Boolean(trail.isCapture && isSlideMove);
                      const cellTintColor = isCaptureTrail ? '#EF4444' : '#38BDF8';

                      return (
                        <g pointerEvents="none">
                          {/* Square-grid board cell highlights (Chess, Checkers, Shogi, Dark Chess, Othello) */}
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

                          {/* Othello flipped-disc blue trajectory rays from placed stone to every flipped disc */}
                          {activeGameType === 'othello' &&
                            trail.affectedCoords &&
                            trail.affectedCoords.length > 0 && (
                              <g>
                                {trail.affectedCoords.map((pt, fIdx) => {
                                  const fp = getCoord(pt.r, pt.c);
                                  return (
                                    <g key={`sp-ot-ray-${displayedMatch.ply}-${fIdx}`}>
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

                          {/* Signature sweeping blue (or crimson capture) trajectory beam */}
                          {isSlideMove && (
                            <MoveArcTrailSvg
                              key={`sp-trail-${displayedMatch.ply}`}
                              fromX={fromPt.x}
                              fromY={fromPt.y}
                              toX={toPt.x}
                              toY={toPt.y}
                              prefix="sp"
                              isCapture={Boolean(trail.isCapture)}
                            />
                          )}
                        </g>
                      );
                    })()}

                  {/* Layer 2: Board Pieces (moved/placed piece rendered last so it sits cleanly on top) */}
                  {[...pieces]
                    .sort((a, b) => {
                      const aMoved =
                        displayedMatch.lastTrail &&
                        displayedMatch.lastTrail.toR === a.r &&
                        displayedMatch.lastTrail.toC === a.c
                          ? 1
                          : 0;
                      const bMoved =
                        displayedMatch.lastTrail &&
                        displayedMatch.lastTrail.toR === b.r &&
                        displayedMatch.lastTrail.toC === b.c
                          ? 1
                          : 0;
                      return aMoved - bMoved;
                    })
                    .map((p, i) => renderPiece(p, i))}

                  {/* Layer 3: Above-Piece Blue Move Trace Brackets & Stone/Flip/Drop Markers (never obscured by pieces) */}
                  {displayedMatch.lastTrail &&
                    (() => {
                      const trail = displayedMatch.lastTrail;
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
                        <g key={`sp-top-trace-${displayedMatch.ply}`} pointerEvents="none">
                          {/* Crisp double-layered blue/crimson corner brackets around landed/placed/flipped piece */}
                          <g
                            stroke={casingCol}
                            strokeWidth="3.8"
                            strokeLinecap="round"
                            fill="none"
                            opacity="0.65"
                          >
                            <path
                              d={`M${toPt.x - bHalf} ${toPt.y - bHalf + arm} L${toPt.x - bHalf} ${toPt.y - bHalf} L${toPt.x - bHalf + arm} ${toPt.y - bHalf}`}
                            />
                            <path
                              d={`M${toPt.x + bHalf} ${toPt.y - bHalf + arm} L${toPt.x + bHalf} ${toPt.y - bHalf} L${toPt.x + bHalf - arm} ${toPt.y - bHalf}`}
                            />
                            <path
                              d={`M${toPt.x - bHalf} ${toPt.y + bHalf - arm} L${toPt.x - bHalf} ${toPt.y + bHalf} L${toPt.x - bHalf + arm} ${toPt.y + bHalf}`}
                            />
                            <path
                              d={`M${toPt.x + bHalf} ${toPt.y + bHalf - arm} L${toPt.x + bHalf} ${toPt.y + bHalf} L${toPt.x + bHalf - arm} ${toPt.y + bHalf}`}
                            />
                          </g>
                          <g
                            stroke={strokeCol}
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            fill="none"
                            opacity="0.98"
                          >
                            <path
                              d={`M${toPt.x - bHalf} ${toPt.y - bHalf + arm} L${toPt.x - bHalf} ${toPt.y - bHalf} L${toPt.x - bHalf + arm} ${toPt.y - bHalf}`}
                            />
                            <path
                              d={`M${toPt.x + bHalf} ${toPt.y - bHalf + arm} L${toPt.x + bHalf} ${toPt.y - bHalf} L${toPt.x + bHalf - arm} ${toPt.y - bHalf}`}
                            />
                            <path
                              d={`M${toPt.x - bHalf} ${toPt.y + bHalf - arm} L${toPt.x - bHalf} ${toPt.y + bHalf} L${toPt.x - bHalf + arm} ${toPt.y + bHalf}`}
                            />
                            <path
                              d={`M${toPt.x + bHalf} ${toPt.y + bHalf - arm} L${toPt.x + bHalf} ${toPt.y + bHalf} L${toPt.x + bHalf - arm} ${toPt.y + bHalf}`}
                            />
                          </g>

                          {/* Go / Gomoku / Othello iconic sky-blue ring + crimson dot on latest stone */}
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

                          {/* Dark Chess Flip / Shogi Drop crisp sky-blue beacon halo */}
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

                  {/* Layer 4: Synchronized Live Ripple / Capture Burst VFX */}
                  {isViewingLive && impactVfx && (
                    <g key={`sp-ivfx-${impactVfx.id}`} pointerEvents="none">
                      {impactVfx.kind === 'capture' && (
                        <CaptureBurstSvg
                          x={impactVfx.x}
                          y={impactVfx.y}
                          prefix="sp"
                          radius={Math.max(18, pieceRadius * 1.25)}
                          variant={impactVfx.variant}
                        />
                      )}
                      {impactVfx.kind === 'subtle' && (
                        <SubtleCaptureRippleSvg
                          x={impactVfx.x}
                          y={impactVfx.y}
                          prefix="sp"
                          radius={Math.max(15, pieceRadius * 1.05)}
                        />
                      )}
                      {(impactVfx.kind === 'ripple' || impactVfx.kind === 'multi') && (
                        <RippleBurstSvg
                          x={impactVfx.x}
                          y={impactVfx.y}
                          prefix="sp"
                          radius={Math.max(14, pieceRadius * 1.15)}
                        />
                      )}
                      {impactVfx.extraCoords?.map((pt, idx) => (
                        <SubtleCaptureRippleSvg
                          key={`sp-ex-${idx}`}
                          x={pt.x}
                          y={pt.y}
                          prefix="sp"
                          radius={Math.max(12, pieceRadius * 0.95)}
                        />
                      ))}
                    </g>
                  )}

                  {/* Layer 5: Check Attacker Threat Beams + Check / Atari / Lethal Halos */}
                  {checkRings.map((ring, i) => {
                    const targetPt = getCoord(ring.r, ring.c);
                    return (
                      <g key={`sp-cr-${i}`} pointerEvents="none">
                        {ring.attackers.map((atk, aIdx) => {
                          const atkPt = getCoord(atk.r, atk.c);
                          return (
                            <ThreatBeamSvg
                              key={`sp-tb-${i}-${aIdx}`}
                              fromX={atkPt.x}
                              fromY={atkPt.y}
                              toX={targetPt.x}
                              toY={targetPt.y}
                            />
                          );
                        })}
                        <CheckThreatHaloSvg
                          x={targetPt.x}
                          y={targetPt.y}
                          prefix="sp"
                          radius={pieceRadius + 2.5}
                          label={ring.label}
                          boardWidth={spec.svgW}
                          boardHeight={spec.svgH}
                        />
                      </g>
                    );
                  })}

                  {activeWinLine && activeWinLine.length >= 2 && (
                    <g pointerEvents="none">
                      <line
                        x1={getCoord(activeWinLine[0].r, activeWinLine[0].c).x}
                        y1={getCoord(activeWinLine[0].r, activeWinLine[0].c).y}
                        x2={getCoord(activeWinLine[1].r, activeWinLine[1].c).x}
                        y2={getCoord(activeWinLine[1].r, activeWinLine[1].c).y}
                        stroke="#F6CA63"
                        strokeWidth="7"
                        strokeLinecap="round"
                        opacity="0.72"
                      />
                      <line
                        x1={getCoord(activeWinLine[0].r, activeWinLine[0].c).x}
                        y1={getCoord(activeWinLine[0].r, activeWinLine[0].c).y}
                        x2={getCoord(activeWinLine[1].r, activeWinLine[1].c).x}
                        y2={getCoord(activeWinLine[1].r, activeWinLine[1].c).y}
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
              !match.finished && match.turn === 'first'
                ? 'border-primary bg-primary-soft/45'
                : 'border-line bg-surface-2/40'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ResilientImage
                src={selectedRoom.bottomPlayer.avatar}
                alt={selectedRoom.bottomPlayer.name}
                className="w-9 h-9 rounded-full object-cover border border-line shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-title text-title-md text-ink truncate">
                    {selectedRoom.bottomPlayer.flag} {selectedRoom.bottomPlayer.name}
                  </span>
                  <span className="font-label text-caption text-gold-deep shrink-0">
                    {getLocalizedRankTitle(
                      t,
                      selectedRoom.bottomPlayer.rankTitle,
                      selectedRoom.bottomPlayer.elo
                    )}
                  </span>
                </div>
                <span className="font-label text-caption text-ink-2 tabular-nums">
                  {selectedRoom.bottomPlayer.sideLabel}
                  {!match.finished && match.turn === 'first' ? ` · ${t('spectate.thinking')}` : ''}
                </span>
                {activeGameType === 'shogi' && renderShogiHandStrip(displayedMatch.shogiHands.sente)}
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg font-mono text-label-md tabular-nums shrink-0 ${
                !match.finished && match.turn === 'first'
                  ? 'btn-imperial-walnut'
                  : 'bg-surface border border-line text-ink-2'
              }`}
            >
              {formatClock(bottomClockSec)}
            </span>
          </div>

          {/* Audience Quick Cheer Buttons */}
          <div className="grid grid-cols-4 gap-2 pt-1">
            {CHEER_ACTIONS.map((act) => {
              const cheerLabel = t(act.labelKey);
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => spawnCheer(act.emoji, cheerLabel, t('spectate.cheerSenderSelf'))}
                  className="min-h-[42px] px-2 py-2 rounded-xl bg-surface-2/85 hover:bg-primary-soft border border-line/90 hover:border-[#C89B4C] text-ink font-label text-label-sm inline-flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer"
                >
                  <span aria-hidden="true">{act.emoji}</span>
                  <span>{cheerLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Live Status & Read-Only Move History Inspection */}
        <aside className="lg:col-span-5 flex flex-col gap-4">
          {/* Live Match Status Card (strictly read-only: no pause, speed, or restart controls) */}
          <div className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line">
              <span className="font-title text-title-md text-ink truncate">
                {advantage.label}
              </span>
              <span className="font-label text-caption text-ink-2 tabular-nums shrink-0">
                {scoreSummary}
              </span>
            </div>

            {!isViewingLive ? (
              <div
                role="status"
                className="rounded-xl border border-[#D49D43] bg-[#FDF3DC] px-3.5 py-2.5 flex items-center justify-between gap-2.5"
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-label text-label-md font-semibold text-[#7A4908] leading-snug">
                    {t('spectate.reviewingPly', {
                      viewPly: effectiveViewPly,
                      livePly: match.ply,
                    })}
                  </span>
                  <span className="font-body text-caption text-[#8C5E1A] truncate">
                    {displayedMatch.statusText}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setViewPly(null)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg btn-imperial-walnut font-label text-caption shrink-0 inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
                >
                  <span className="material-symbols-outlined text-[15px]">fast_forward</span>
                  <span>{t('spectate.backToLive')}</span>
                </button>
              </div>
            ) : (
              <div
                role="status"
                className={`min-h-[48px] rounded-xl border px-3.5 py-2 flex items-center justify-between gap-2 font-body text-body-sm ${
                  match.finished
                    ? 'bg-[#FBF3E0] border-[#D7B26A] text-[#5B3607]'
                    : 'bg-primary-soft/45 border-line text-ink'
                }`}
              >
                <span className="leading-snug">{match.statusText}</span>
                <span className="font-label text-caption text-ink-2 shrink-0 tabular-nums">
                  {t('spectate.plyCount', { ply: match.ply })}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-line">
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 font-label text-label-md inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">swap_horiz</span>
                <span className="truncate">{t('spectate.switchTable')}</span>
              </button>
              <button
                type="button"
                onClick={onStartMatch}
                className="min-h-[44px] py-2.5 px-3 rounded-xl btn-imperial-gold font-label text-label-md inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined material-symbols-filled text-[18px]">
                  play_arrow
                </span>
                <span className="truncate">{t('spectate.playMyOwn')}</span>
              </button>
            </div>
          </div>

          {/* Clickable Live Move Notation Card + Local History Scrub Bar */}
          <div className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col min-w-0">
                <h3 className="font-headline text-title-md text-ink">{t('spectate.liveLog')}</h3>
                <span className="font-body text-[11px] text-ink-2 truncate">
                  {t('spectate.clickLogHint')}
                </span>
              </div>
              <span className="font-label text-caption text-gold-deep tabular-nums shrink-0">
                {t('spectate.totalPlies', { count: match.logs.length })}
              </span>
            </div>

            <div
              ref={logContainerRef}
              className="h-[240px] overflow-y-auto overscroll-contain rounded-xl bg-background/80 border border-line px-2.5 pt-2.5 pb-6 flex flex-col gap-1.5"
            >
              {match.logs.length === 0 ? (
                <div className="h-full flex items-center justify-center font-body text-body-md text-ink-2">
                  {t('spectate.waitingForMove')}
                </div>
              ) : (
                match.logs.map((entry) => {
                  const isSelected = effectiveViewPly === entry.ply;
                  const isLatestLive = entry.ply === match.ply;
                  return (
                    <button
                      key={entry.ply}
                      type="button"
                      onClick={() => handleSelectHistoryPly(entry.ply)}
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
                      <div className="flex items-center gap-1.5 shrink-0">
                        {entry.note && (
                          <span className="px-2 py-0.5 rounded-md bg-[#FBF3E0] border border-[#E2C894] text-[#7B4B0A] font-label text-label-sm">
                            {entry.note}
                          </span>
                        )}
                        {!isViewingLive && isLatestLive && (
                          <span className="font-label text-[11px] font-semibold text-[#A32E24]">
                            {t('spectate.liveSync')}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Local-Only History Scrub Controls (only rewinds your view; live players keep playing) */}
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              <button
                type="button"
                disabled={effectiveViewPly <= 0}
                onClick={() => handleSelectHistoryPly(0)}
                aria-label={t('spectate.scrubStart')}
                title={t('spectate.scrubStart')}
                className="min-h-[38px] px-2 py-1.5 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 disabled:opacity-40 font-label text-caption inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[17px]">first_page</span>
                <span className="hidden sm:inline truncate">{t('spectate.scrubStart')}</span>
              </button>
              <button
                type="button"
                disabled={effectiveViewPly <= 0}
                onClick={() => handleSelectHistoryPly(effectiveViewPly - 1)}
                aria-label={t('spectate.scrubPrev')}
                title={t('spectate.scrubPrev')}
                className="min-h-[38px] px-2 py-1.5 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 disabled:opacity-40 font-label text-caption inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[17px]">chevron_left</span>
                <span className="hidden sm:inline truncate">{t('spectate.scrubPrev')}</span>
              </button>
              <button
                type="button"
                disabled={isViewingLive}
                onClick={() => handleSelectHistoryPly(effectiveViewPly + 1)}
                aria-label={t('spectate.scrubNext')}
                title={t('spectate.scrubNext')}
                className="min-h-[38px] px-2 py-1.5 rounded-xl bg-surface-2 border border-line text-ink hover:bg-primary-soft/60 disabled:opacity-40 font-label text-caption inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="hidden sm:inline truncate">{t('spectate.scrubNext')}</span>
                <span className="material-symbols-outlined text-[17px]">chevron_right</span>
              </button>
              <button
                type="button"
                disabled={isViewingLive}
                onClick={() => setViewPly(null)}
                aria-label={t('spectate.backToLive')}
                title={t('spectate.backToLive')}
                className={`min-h-[38px] px-2 py-1.5 rounded-xl font-label text-caption inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  isViewingLive
                    ? 'bg-surface-2 border border-line text-ink opacity-40'
                    : 'btn-imperial-walnut shadow-xs'
                }`}
              >
                <span className="truncate">{t('spectate.backToLive')}</span>
                <span className="material-symbols-outlined text-[17px]">last_page</span>
              </button>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
