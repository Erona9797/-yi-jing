import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { BOT_POOL, getBotGameElo, type BotPoolProfile } from '../data/botPool';
import { GAME_META, IMAGES } from '../data/initialData';
import { db } from '../firebase';
import type { GameType } from '../types';
import {
  addIdentityToOccupiedSet,
  createEmptyOccupiedSet,
  fetchRemoteLiveOccupiedIdentities,
  getOccupiedIdentitySnapshot,
  isIdentityInOccupiedSet,
  setOccupancyForScope,
  type OccupiedIdentity,
  type OccupiedIdentitySet,
} from '../utils/activeMatchOccupancy';
import { resolveRankByElo } from '../utils/eloRanking';

export interface SpectateSeatPlayer {
  id: string;
  name: string;
  flag: string;
  countryCode: string;
  rankTitle: string;
  elo: number;
  avatar: string;
  sideLabel: string;
}

export interface SpectateLobbyRoom {
  id: string;
  source: 'live' | 'exhibition';
  gameType: GameType;
  tableName: string;
  tag: string;
  viewers: number;
  /** Number of half-moves (plies) already played when spectator enters (10-25 for mid-game exhibition). */
  initialPlies: number;
  /** Round number shown in lobby card (1 round = 2 plies). */
  currentRound: number;
  topPlayer: SpectateSeatPlayer; // Second mover / Top side
  bottomPlayer: SpectateSeatPlayer; // First mover / Bottom side
}

/** Default 6-table lineup shown in the Spectator Lobby. */
export const DEFAULT_SPECTATE_LINEUP: GameType[] = [
  'xiangqi',
  'go',
  'chess',
  'gomoku',
  'othello',
  'dark-chess',
];

const SIDE_LABELS: Record<GameType, { first: string; second: string }> = {
  xiangqi: { first: '紅方先手', second: '黑方後手' },
  'dark-chess': { first: '先手方', second: '後手方' },
  go: { first: '黑棋先手', second: '白棋貼目' },
  chess: { first: '白方先手', second: '黑方後手' },
  shogi: { first: '先手（下方）', second: '後手（上方）' },
  checkers: { first: '白棋先手', second: '黑棋後手' },
  othello: { first: '黑棋先手', second: '白棋後手' },
  gomoku: { first: '黑棋先手', second: '白棋後手' },
};

const VALID_GAME_TYPES = new Set<GameType>([
  'xiangqi',
  'dark-chess',
  'go',
  'chess',
  'shogi',
  'checkers',
  'othello',
  'gomoku',
]);

const EXHIBITION_TABLE_TITLES: Record<GameType, string[]> = {
  xiangqi: ['楚漢天元台', '赤壁焦點戰', '臥龍主戰桌'],
  go: ['爛柯手談席', '天元名手戰', '紋枰清談桌'],
  chess: ['皇冠主擂台', '大師快棋席', '王翼焦點戰'],
  gomoku: ['連珠問道台', '星位攻防席', '五子論劍桌'],
  othello: ['星月翻轉台', '邊角攻防席', '黑白奪勢桌'],
  'dark-chess': ['迷霧翻棋台', '盲陣奇襲席', '暗潮博弈桌'],
  shogi: ['龍王名人席', '飛車強襲台', '駒台決勝桌'],
  checkers: ['連跳突襲台', '王冠加冕席', '斜線對決桌'],
};

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffled<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function countryCodeToFlag(code?: string): string {
  if (!code) return '🌐';
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return '🌐';
  return String.fromCodePoint(
    0x1f1e6 + upper.charCodeAt(0) - 65,
    0x1f1e6 + upper.charCodeAt(1) - 65
  );
}

function botToSeatPlayer(
  bot: BotPoolProfile,
  gameType: GameType,
  sideLabel: string
): SpectateSeatPlayer {
  const effectiveElo = getBotGameElo(bot, gameType);
  return {
    id: bot.id,
    name: bot.nickname,
    flag: bot.flag,
    countryCode: bot.countryCode,
    rankTitle: resolveRankByElo(effectiveElo).title,
    elo: effectiveElo,
    avatar: bot.avatarUrl,
    sideLabel,
  };
}

function seatToOccupiedIdentity(seat: SpectateSeatPlayer): OccupiedIdentity {
  return {
    id: seat.id,
    nickname: seat.name,
    avatarUrl: seat.avatar,
  };
}

function registerSpectateLobbyOccupancy(rooms: SpectateLobbyRoom[]): void {
  setOccupancyForScope(
    'spectate-lobby',
    rooms.map((room) => ({
      matchKey: room.id,
      gameType: room.gameType,
      players: [
        seatToOccupiedIdentity(room.bottomPlayer),
        seatToOccupiedIdentity(room.topPlayer),
      ],
    }))
  );
}

/**
 * Picks two strictly distinct, unoccupied bots from BOT_POOL for an exhibition match.
 * Enforces 3-way exclusivity (id + normalized nickname + avatarUrl) against `occupied`
 * so the exact same person never appears in two concurrent matches across any game types.
 */
function pickMatchedBotPair(
  gameType: GameType,
  occupied: OccupiedIdentitySet,
  minElo = 1100
): [BotPoolProfile, BotPoolProfile] | null {
  const available = BOT_POOL.filter((b) => !isIdentityInOccupiedSet(occupied, b));
  if (available.length < 2) return null;

  const tierPool = available.filter((b) => getBotGameElo(b, gameType) >= minElo);
  const workingPool = tierPool.length >= 2 ? tierPool : available;

  const specialists = shuffled(
    workingPool.filter((b) => b.preferredGames.includes(gameType))
  );
  const others = shuffled(
    workingPool.filter((b) => !b.preferredGames.includes(gameType))
  );

  const ordered = [...specialists, ...others];
  const first = ordered[0];
  if (!first) return null;

  // Reserve `first` immediately before choosing `second` so both seats are guaranteed distinct
  // on id, normalized nickname, AND avatarUrl.
  addIdentityToOccupiedSet(occupied, first);

  const firstElo = getBotGameElo(first, gameType);
  const remainingFromWorking = ordered
    .slice(1)
    .filter((b) => !isIdentityInOccupiedSet(occupied, b));
  const remainingPool =
    remainingFromWorking.length > 0
      ? remainingFromWorking
      : available.filter((b) => !isIdentityInOccupiedSet(occupied, b));

  if (remainingPool.length === 0) return null;

  const secondCandidates = [...remainingPool].sort((a, b) => {
    const diffA = Math.abs(getBotGameElo(a, gameType) - firstElo);
    const diffB = Math.abs(getBotGameElo(b, gameType) - firstElo);
    return diffA - diffB;
  });
  const closePool = secondCandidates.slice(0, Math.min(5, secondCandidates.length));
  const second = closePool[Math.floor(Math.random() * closePool.length)] ?? secondCandidates[0];
  if (!second) return null;

  addIdentityToOccupiedSet(occupied, second);
  return [first, second];
}

export function createExhibitionRoomForGame(
  gameType: GameType,
  occupied: OccupiedIdentitySet = createEmptyOccupiedSet(),
  tableIndex = 1,
  minElo = 1200
): SpectateLobbyRoom | null {
  const pair = pickMatchedBotPair(gameType, occupied, minElo);
  if (!pair) return null;
  const [bottomBot, topBot] = pair;
  const bottomElo = getBotGameElo(bottomBot, gameType);
  const topElo = getBotGameElo(topBot, gameType);
  const labels = SIDE_LABELS[gameType];
  const initialPlies = randomInt(10, 25);
  const viewers = randomInt(8, 92);
  const titles = EXHIBITION_TABLE_TITLES[gameType];
  const titleBase = titles[(tableIndex - 1) % titles.length] ?? `${GAME_META[gameType].name}焦點戰`;

  return {
    id: `exh-${gameType}-${Date.now()}-${tableIndex}-${Math.random().toString(36).slice(2, 6)}`,
    source: 'exhibition',
    gameType,
    tableName: `${tableIndex} 號桌・${titleBase}`,
    tag: bottomElo >= 1800 || topElo >= 1800 ? '高段焦點局' : '段位對弈',
    viewers,
    initialPlies,
    currentRound: Math.max(1, Math.ceil(initialPlies / 2)),
    bottomPlayer: botToSeatPlayer(bottomBot, gameType, labels.first),
    topPlayer: botToSeatPlayer(topBot, gameType, labels.second),
  };
}

interface RawLiveMatchDoc {
  gameType?: unknown;
  status?: unknown;
  isPublic?: unknown;
  tableName?: unknown;
  viewers?: unknown;
  ply?: unknown;
  bottomPlayer?: {
    uid?: unknown;
    name?: unknown;
    flag?: unknown;
    countryCode?: unknown;
    rankTitle?: unknown;
    elo?: unknown;
    avatarUrl?: unknown;
  };
  topPlayer?: {
    uid?: unknown;
    name?: unknown;
    flag?: unknown;
    countryCode?: unknown;
    rankTitle?: unknown;
    elo?: unknown;
    avatarUrl?: unknown;
  };
}

function parseLiveMatchDoc(docId: string, raw: RawLiveMatchDoc, idx: number): SpectateLobbyRoom | null {
  if (typeof raw.gameType !== 'string' || !VALID_GAME_TYPES.has(raw.gameType as GameType)) {
    return null;
  }
  const gameType = raw.gameType as GameType;
  const labels = SIDE_LABELS[gameType];
  const bp = raw.bottomPlayer;
  const tp = raw.topPlayer;
  if (!bp || !tp || typeof bp.name !== 'string' || typeof tp.name !== 'string') {
    return null;
  }

  const bottomElo = typeof bp.elo === 'number' && Number.isFinite(bp.elo) ? Math.round(bp.elo) : 1200;
  const topElo = typeof tp.elo === 'number' && Number.isFinite(tp.elo) ? Math.round(tp.elo) : 1200;
  const rawPly = typeof raw.ply === 'number' && Number.isFinite(raw.ply) ? Math.round(raw.ply) : 12;
  const clampedPly = Math.max(10, Math.min(25, rawPly));
  const rawViewers =
    typeof raw.viewers === 'number' && Number.isFinite(raw.viewers)
      ? Math.max(12, Math.min(999, Math.round(raw.viewers)))
      : randomInt(16, 72);

  const bottomCountry = typeof bp.countryCode === 'string' ? bp.countryCode : 'TW';
  const topCountry = typeof tp.countryCode === 'string' ? tp.countryCode : 'TW';

  return {
    id: `live-${docId}`,
    source: 'live',
    gameType,
    tableName:
      typeof raw.tableName === 'string' && raw.tableName.trim().length > 0
        ? raw.tableName.trim().slice(0, 40)
        : `${idx + 1} 號桌・公開對戰`,
    tag: '線上公開對戰',
    viewers: rawViewers,
    initialPlies: clampedPly,
    currentRound: Math.max(1, Math.ceil(rawPly / 2)),
    bottomPlayer: {
      id: typeof bp.uid === 'string' ? bp.uid : `live-b-${docId}`,
      name: bp.name.trim().slice(0, 32),
      flag: typeof bp.flag === 'string' && bp.flag.length > 0 ? bp.flag : countryCodeToFlag(bottomCountry),
      countryCode: bottomCountry,
      rankTitle:
        typeof bp.rankTitle === 'string' && bp.rankTitle.trim().length > 0
          ? bp.rankTitle.trim()
          : resolveRankByElo(bottomElo).title,
      elo: bottomElo,
      avatar:
        typeof bp.avatarUrl === 'string' && bp.avatarUrl.length > 0 ? bp.avatarUrl : IMAGES.avatar_lin,
      sideLabel: labels.first,
    },
    topPlayer: {
      id: typeof tp.uid === 'string' ? tp.uid : `live-t-${docId}`,
      name: tp.name.trim().slice(0, 32),
      flag: typeof tp.flag === 'string' && tp.flag.length > 0 ? tp.flag : countryCodeToFlag(topCountry),
      countryCode: topCountry,
      rankTitle:
        typeof tp.rankTitle === 'string' && tp.rankTitle.trim().length > 0
          ? tp.rankTitle.trim()
          : resolveRankByElo(topElo).title,
      elo: topElo,
      avatar:
        typeof tp.avatarUrl === 'string' && tp.avatarUrl.length > 0 ? tp.avatarUrl : IMAGES.avatar_wang,
      sideLabel: labels.second,
    },
  };
}

/**
 * Fetches public live player rooms for a specific gameType from Firestore (`liveMatches`),
 * then fills remaining slots up to `targetCount` (default 10) using diverse-tier Bot Pool
 * matchups. Zero board simulations run while browsing the lobby list.
 */
export async function fetchHybridSpectateRoomsForGame(
  gameType: GameType,
  targetCount = 10
): Promise<SpectateLobbyRoom[]> {
  const liveRooms: SpectateLobbyRoom[] = [];
  const [remoteIdentities] = await Promise.all([
    fetchRemoteLiveOccupiedIdentities(),
    (async () => {
      try {
        const q = query(
          collection(db, 'liveMatches'),
          where('isPublic', '==', true),
          where('status', '==', 'playing'),
          where('gameType', '==', gameType),
          limit(targetCount)
        );
        const snap = await getDocs(q);
        snap.docs.forEach((docSnap, idx) => {
          const parsed = parseLiveMatchDoc(docSnap.id, docSnap.data() as RawLiveMatchDoc, idx);
          if (parsed) liveRooms.push(parsed);
        });
      } catch {
        // Gracefully fall back if liveMatches is empty or composite index is unavailable
      }
    })(),
  ]);

  // First validate fetched liveRooms against local active matches (player-match, spectate-watch)
  // and against each other so no person appears twice.
  const occupied = getOccupiedIdentitySnapshot({
    excludeScopes: ['spectate-lobby', 'remote-live'],
  });
  const rooms: SpectateLobbyRoom[] = [];

  for (const liveRoom of liveRooms) {
    if (rooms.length >= targetCount) break;
    const bottomIdentity = seatToOccupiedIdentity(liveRoom.bottomPlayer);
    const topIdentity = seatToOccupiedIdentity(liveRoom.topPlayer);
    if (isIdentityInOccupiedSet(occupied, bottomIdentity)) continue;
    const tempWithBottom = createEmptyOccupiedSet();
    addIdentityToOccupiedSet(tempWithBottom, bottomIdentity);
    if (isIdentityInOccupiedSet(tempWithBottom, topIdentity)) continue;
    if (isIdentityInOccupiedSet(occupied, topIdentity)) continue;

    addIdentityToOccupiedSet(occupied, bottomIdentity);
    addIdentityToOccupiedSet(occupied, topIdentity);
    rooms.push(liveRoom);
  }

  // Merge all cross-game remote live seats before picking exhibition bot pairs so nobody
  // playing a live match in ANY of the 8 games is seated in an exhibition table.
  for (const remoteId of remoteIdentities) {
    addIdentityToOccupiedSet(occupied, remoteId);
  }

  // Mix top-tier grandmaster tables at the top with varied mid-high tier tables below
  const minEloSchedule = [1950, 1850, 1750, 1650, 1550, 1450, 1350, 1250, 1150, 1050];

  while (rooms.length < targetCount) {
    const idx = rooms.length;
    const minElo = minEloSchedule[idx % minEloSchedule.length] ?? 1200;
    const created = createExhibitionRoomForGame(gameType, occupied, idx + 1, minElo);
    if (!created) break;
    rooms.push(created);
  }

  const sortedRooms = rooms.sort((a, b) => {
    if (a.source !== b.source) return a.source === 'live' ? -1 : 1;
    const avgA = (a.bottomPlayer.elo + a.topPlayer.elo) / 2;
    const avgB = (b.bottomPlayer.elo + b.topPlayer.elo) / 2;
    return avgB - avgA;
  });

  registerSpectateLobbyOccupancy(sortedRooms);
  return sortedRooms;
}

/**
 * Fetches public live player rooms across all games from Firestore (`liveMatches`),
 * then fills remaining slots up to `targetCount` (default 10) covering flagship games.
 */
export async function fetchHybridSpectateRooms(targetCount = 10): Promise<SpectateLobbyRoom[]> {
  const liveRooms: SpectateLobbyRoom[] = [];
  const [remoteIdentities] = await Promise.all([
    fetchRemoteLiveOccupiedIdentities(),
    (async () => {
      try {
        const q = query(
          collection(db, 'liveMatches'),
          where('isPublic', '==', true),
          where('status', '==', 'playing'),
          limit(targetCount)
        );
        const snap = await getDocs(q);
        snap.docs.forEach((docSnap, idx) => {
          const parsed = parseLiveMatchDoc(docSnap.id, docSnap.data() as RawLiveMatchDoc, idx);
          if (parsed) liveRooms.push(parsed);
        });
      } catch {
        // Gracefully fall back to exhibition tables
      }
    })(),
  ]);

  const occupied = getOccupiedIdentitySnapshot({
    excludeScopes: ['spectate-lobby', 'remote-live'],
  });
  const rooms: SpectateLobbyRoom[] = [];

  for (const liveRoom of liveRooms) {
    if (rooms.length >= targetCount) break;
    const bottomIdentity = seatToOccupiedIdentity(liveRoom.bottomPlayer);
    const topIdentity = seatToOccupiedIdentity(liveRoom.topPlayer);
    if (isIdentityInOccupiedSet(occupied, bottomIdentity)) continue;
    const tempWithBottom = createEmptyOccupiedSet();
    addIdentityToOccupiedSet(tempWithBottom, bottomIdentity);
    if (isIdentityInOccupiedSet(tempWithBottom, topIdentity)) continue;
    if (isIdentityInOccupiedSet(occupied, topIdentity)) continue;

    addIdentityToOccupiedSet(occupied, bottomIdentity);
    addIdentityToOccupiedSet(occupied, topIdentity);
    rooms.push(liveRoom);
  }

  if (rooms.length >= targetCount) {
    registerSpectateLobbyOccupancy(rooms);
    return rooms;
  }

  for (const remoteId of remoteIdentities) {
    addIdentityToOccupiedSet(occupied, remoteId);
  }

  const representedGames = new Set<GameType>(rooms.map((r) => r.gameType));
  const missingFlagships = DEFAULT_SPECTATE_LINEUP.filter((g) => !representedGames.has(g));
  const fillQueue: GameType[] = [...missingFlagships, ...DEFAULT_SPECTATE_LINEUP, 'shogi', 'checkers'];

  let queueIdx = 0;
  while (rooms.length < targetCount) {
    const nextGame = fillQueue[queueIdx % fillQueue.length];
    queueIdx++;
    const minElo = queueIdx <= 4 ? 1750 : 1350;
    const created = createExhibitionRoomForGame(nextGame, occupied, rooms.length + 1, minElo);
    if (!created) break;
    rooms.push(created);
  }

  registerSpectateLobbyOccupancy(rooms);
  return rooms;
}

/** Pick a random spectator handle from BOT_POOL for ambient audience cheers, excluding all active match players. */
export function pickRandomSpectatorHandle(excludeIds: string[] = []): { name: string; flag: string } {
  const occupied = getOccupiedIdentitySnapshot({
    extraIdentities: excludeIds.map((id) => ({ id })),
  });
  const candidates = BOT_POOL.filter((b) => !isIdentityInOccupiedSet(occupied, b));
  const pool = candidates.length > 0 ? candidates : BOT_POOL;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  return { name: picked.nickname, flag: picked.flag };
}

function hashPlayerTempo(playerId: string): number {
  let h = 2166136261;
  for (let i = 0; i < playerId.length; i++) {
    h ^= playerId.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  // Distinct individual thinking speed: 0.72x (sharp/fast) to 1.42x (deep/methodical)
  return 0.72 + ((h % 71) / 100);
}

/**
 * Computes realistic, non-uniform human thinking delay for a live spectator broadcast move.
 * Avoids mechanical fixed intervals by combining:
 * - Individual player tempo personality
 * - Position tension (captures, checks, endgame depth, large eval swings)
 * - Log-normal-like multi-bucket human pacing (quick recaptures vs deep 10-18s tanks)
 * - Anti-monotony separation so consecutive moves never land on the same cadence
 */
export function computeSpectateThinkDelayMs(opts: {
  activePlayerId: string;
  ply: number;
  lastSfx: 'move' | 'capture' | 'check' | 'royalFlip' | 'win';
  evalSwing?: number;
  remainingClockSec?: number;
  prevDelayMs?: number;
  speedMultiplier?: number; // 1 = realistic live pace, 2 = 2x brisk pace
}): number {
  const tempo = hashPlayerTempo(opts.activePlayerId);
  const speed = opts.speedMultiplier ?? 1;
  const isTactical =
    opts.lastSfx === 'check' ||
    opts.lastSfx === 'capture' ||
    (opts.evalSwing !== undefined && Math.abs(opts.evalSwing) >= 8);
  const isTimeScramble = opts.remainingClockSec !== undefined && opts.remainingClockSec < 45;

  const sampleOnce = (): number => {
    const roll = Math.random();

    // Low clock time scramble: frantic fast replies with occasional 3-4s pause
    if (isTimeScramble) {
      if (roll < 0.65) return 1100 + Math.random() * 1400; // 1.1s - 2.5s
      return 2600 + Math.random() * 2100; // 2.6s - 4.7s
    }

    // Immediate tactical tension (check, capture exchange, or big momentum shift)
    if (isTactical) {
      if (roll < 0.22) return 1850 + Math.random() * 1650; // 1.85s - 3.5s intuitive recapture
      if (roll < 0.56) return 4200 + Math.random() * 3800; // 4.2s - 8.0s calculation
      if (roll < 0.86) return 8200 + Math.random() * 5400; // 8.2s - 13.6s deep think
      return 13800 + Math.random() * 5200; // 13.8s - 19.0s critical tank
    }

    // Normal midgame / endgame flow: rich natural variance
    if (roll < 0.20) return 1900 + Math.random() * 1700; // 1.9s - 3.6s natural continuation
    if (roll < 0.62) return 3800 + Math.random() * 3800; // 3.8s - 7.6s deliberate midgame
    if (roll < 0.88) return 7800 + Math.random() * 4400; // 7.8s - 12.2s deeper evaluation
    return 12400 + Math.random() * 5400; // 12.4s - 17.8s occasional long pause
  };

  let raw = Math.round(sampleOnce() * tempo);
  raw = Math.max(1500, Math.min(19500, raw));

  // Enforce strong anti-monotony contrast (>= 1.6s shift from previous move's base delay)
  if (opts.prevDelayMs && Math.abs(raw - opts.prevDelayMs) < 1600) {
    const alt = Math.max(1500, Math.min(19500, Math.round(sampleOnce() * tempo)));
    if (Math.abs(alt - opts.prevDelayMs) > Math.abs(raw - opts.prevDelayMs)) {
      raw = alt;
    } else {
      raw = raw + (raw >= opts.prevDelayMs ? 2200 : -1900);
      raw = Math.max(1500, Math.min(19500, raw));
    }
  }

  return Math.max(750, Math.round(raw / speed));
}

