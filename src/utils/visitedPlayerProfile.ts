import { BOT_POOL, findBotProfileByIdOrName } from '../data/botPool';
import { GAME_META, GAME_ORDER, IMAGES, NOVICE_STARTING_ELO } from '../data/initialData';
import { pickDeterministicTagsForPlayer, sanitizeProfileTags } from '../data/profileTags';
import type {
  ActivityItem,
  BadgeTier,
  GameProfileStats,
  GameType,
  MatchRecord,
  PublicPlayerProfile,
  RankBadge,
  UserProfile,
} from '../types';
import {
  BADGE_TIER_ORDER,
  buildBadgeFromTemplate,
  createInitialBadges,
  getBadgeTemplate,
  getBaseBadgeId,
} from './badgeSystem';
import { resolveRankByElo } from './eloRanking';

function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seedStr: string): () => number {
  let state = hashString(seedStr) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DEFAULT_FIRST_SIDE_LABEL: Record<GameType, { first: string; second: string }> = {
  xiangqi: { first: '紅方', second: '黑方' },
  'dark-chess': { first: '紅方', second: '黑方' },
  go: { first: '黑棋', second: '白棋' },
  chess: { first: '白方', second: '黑方' },
  shogi: { first: '先手', second: '後手' },
  checkers: { first: '白棋', second: '黑棋' },
  othello: { first: '黑棋', second: '白棋' },
  gomoku: { first: '黑棋', second: '白棋' },
};

function invertSideLabel(gameType: GameType, label: string): string {
  const pair = DEFAULT_FIRST_SIDE_LABEL[gameType];
  const lower = (label || '').toLowerCase();
  if (
    label.includes('黑') ||
    label.includes('後手') ||
    lower.includes('black') ||
    lower.includes('gote') ||
    lower.includes('second')
  ) {
    if (gameType === 'go' || gameType === 'othello' || gameType === 'gomoku') {
      return pair.second;
    }
    return pair.first;
  }
  if (
    label.includes('紅') ||
    label.includes('白') ||
    label.includes('先手') ||
    lower.includes('red') ||
    lower.includes('white') ||
    lower.includes('sente') ||
    lower.includes('first')
  ) {
    if (gameType === 'go' || gameType === 'othello' || gameType === 'gomoku') {
      return pair.first;
    }
    return pair.second;
  }
  return pair.second;
}

function flipSharedMatchRecord(
  record: MatchRecord,
  visitedPlayer: PublicPlayerProfile,
  viewerProfile: UserProfile,
  viewerUid?: string
): MatchRecord {
  const invertedResult: 'win' | 'loss' | 'draw' =
    record.result === 'win' ? 'loss' : record.result === 'loss' ? 'win' : 'draw';
  const invertedDelta =
    typeof record.opponentEloDelta === 'number' ? record.opponentEloDelta : -record.eloDelta;
  const gameName = GAME_META[record.gameType].shortName;

  return {
    ...record,
    id: `visited-shared-${visitedPlayer.uid}-${record.id}`,
    title: `${gameName} · ${visitedPlayer.name} vs ${viewerProfile.name}`,
    matchTitle: `${gameName} · ${visitedPlayer.name} vs ${viewerProfile.name}`,
    opponentUid: viewerUid,
    opponentName: viewerProfile.name,
    opponentRank: viewerProfile.rankTitle,
    opponentAvatar: viewerProfile.avatarUrl,
    result: invertedResult,
    eloDelta: invertedDelta,
    opponentEloDelta: record.eloDelta,
    playerSideLabel: invertSideLabel(record.gameType, record.playerSideLabel),
    bookmarked: false,
    moves: record.moves.map((m) => ({
      ...m,
      actor: m.actor === 'player' ? 'opponent' : 'player',
    })),
  };
}

export interface VisitedPlayerProfileBundle {
  profile: UserProfile;
  gameStats: Record<GameType, GameProfileStats>;
  badges: RankBadge[];
  records: MatchRecord[];
  activities: ActivityItem[];
}

export function buildVisitedPlayerProfileData(
  player: PublicPlayerProfile,
  viewerProfile: UserProfile,
  viewerRecords: MatchRecord[],
  viewerUid?: string
): VisitedPlayerProfileBundle {
  const rng = createSeededRng(`visited-profile::${player.uid}`);
  const botMatch = findBotProfileByIdOrName(player.uid, player.name);
  const baseElo = Number.isFinite(player.elo) ? player.elo : NOVICE_STARTING_ELO;

  // 1. Build 8-game GameProfileStats from player.gameRanks (with coherent fallback)
  const gameStats = {} as Record<GameType, GameProfileStats>;
  for (const gType of GAME_ORDER) {
    const meta = GAME_META[gType];
    const summary = player.gameRanks?.[gType];
    const elo = summary?.elo ?? baseElo;
    const rankTitle = summary?.rankTitle || resolveRankByElo(elo).title;
    const totalGames = summary?.totalGames ?? 0;
    const winRate = summary?.winRate ?? (totalGames > 0 ? player.winRate : 0);
    const wins = totalGames > 0 ? Math.min(totalGames, Math.round((totalGames * winRate) / 100)) : 0;
    const draws = totalGames >= 8 ? Math.min(totalGames - wins, Math.floor(totalGames * 0.05)) : 0;
    const losses = Math.max(0, totalGames - wins - draws);
    const bestStreak =
      wins === 0
        ? 0
        : Math.max(1, Math.min(wins, Math.round(2 + (winRate / 25) + rng() * 3)));
    const currentStreak = wins > 0 && rng() < winRate / 100 ? Math.min(bestStreak, 1 + Math.floor(rng() * 3)) : 0;

    gameStats[gType] = {
      gameType: gType,
      name: meta.name,
      shortName: meta.shortName,
      subtitle: meta.subtitle,
      imageUrl: meta.imageUrl,
      rankTitle,
      elo,
      peakElo: Math.max(elo, elo + (totalGames > 0 ? Math.floor(rng() * 45) : 0)),
      totalGames,
      wins,
      losses,
      draws,
      winRate,
      weeklyEloDelta: 0,
      weeklyGamesDelta: 0,
      currentStreak,
      bestStreak,
    };
  }

  // 2. Build UserProfile
  const mostPlayedGame = GAME_ORDER.reduce<GameType>(
    (best, g) => (gameStats[g].totalGames > gameStats[best].totalGames ? g : best),
    'xiangqi'
  );
  const visitedProfile: UserProfile = {
    name: player.name,
    rankTitle: player.rankTitle || resolveRankByElo(baseElo).title,
    elo: baseElo,
    winRate: player.winRate ?? 0,
    totalGames: player.totalGames ?? 0,
    wins: player.wins ?? Math.round(((player.totalGames ?? 0) * (player.winRate ?? 0)) / 100),
    weeklyEloDelta: 0,
    weeklyGamesDelta: 0,
    monthlyWinRateDelta: 0,
    preferredGame: player.preferredGame || GAME_META[mostPlayedGame].name,
    supportedGames: GAME_ORDER.map((g) => GAME_META[g].shortName).join(' · '),
    registeredDate: (player.updatedAt || new Date().toISOString()).slice(0, 10),
    avatarUrl: player.avatarUrl || IMAGES.avatar_lin,
    nationality: player.nationality,
    bio: player.bio,
    tags:
      player.tags && player.tags.length > 0
        ? sanitizeProfileTags(player.tags)
        : botMatch
        ? pickDeterministicTagsForPlayer(player.uid || player.name, botMatch.preferredGames)
        : [],
  };

  // 3. Hydrate Honors / Badges
  const today = new Date().toISOString().slice(0, 10);
  let badges: RankBadge[] = createInitialBadges(gameStats);

  // Apply explicit bot badges if available, distributed across their preferred games
  if (botMatch && botMatch.badges.length > 0) {
    const preferred = botMatch.preferredGames.length > 0 ? botMatch.preferredGames : [mostPlayedGame];
    const targetByKey = new Map<string, BadgeTier>();
    botMatch.badges.forEach((b, idx) => {
      const baseId = getBaseBadgeId(b.badgeId);
      if (baseId === 'badge-all-rounder') {
        targetByKey.set('badge-all-rounder', b.tier);
      } else if (baseId === 'badge-dark-chess-god') {
        targetByKey.set('badge-dark-chess-god', b.tier);
      } else {
        const gTarget = preferred[idx % preferred.length];
        targetByKey.set(`${baseId}::${gTarget}`, b.tier);
      }
    });

    badges = badges.map((badge) => {
      const desiredTier = targetByKey.get(badge.id);
      if (!desiredTier || BADGE_TIER_ORDER[desiredTier] <= BADGE_TIER_ORDER[badge.tier]) {
        return badge;
      }
      const tpl = getBadgeTemplate(badge.id);
      if (!tpl) return badge;
      const val =
        desiredTier === 'gold'
          ? tpl.goldTarget
          : desiredTier === 'silver'
          ? tpl.silverTarget
          : tpl.bronzeTarget;
      return buildBadgeFromTemplate(tpl, val, desiredTier, today, undefined, badge.id, badge.gameType);
    });
  } else if ((player.unlockedBadges ?? 0) > 0) {
    // Real user public profile: calibrate unlocked badge counts if public summary reports more
    const desiredTiers: BadgeTier[] = [
      ...Array(Math.max(0, player.goldBadges ?? 0)).fill('gold'),
      ...Array(Math.max(0, player.silverBadges ?? 0)).fill('silver'),
      ...Array(Math.max(0, player.bronzeBadges ?? 0)).fill('bronze'),
    ];
    const currentUnlocked = badges.filter((b) => b.unlocked).length;
    if (desiredTiers.length > currentUnlocked) {
      const activeGames = GAME_ORDER.filter((g) => gameStats[g].totalGames > 0);
      const scopeGames = activeGames.length > 0 ? activeGames : [mostPlayedGame];
      let tierIdx = currentUnlocked;
      badges = badges.map((badge) => {
        if (badge.unlocked || tierIdx >= desiredTiers.length) return badge;
        if (badge.gameType !== 'all' && !scopeGames.includes(badge.gameType)) return badge;
        const desiredTier = desiredTiers[tierIdx++];
        const tpl = getBadgeTemplate(badge.id);
        if (!tpl) return badge;
        const val =
          desiredTier === 'gold'
            ? tpl.goldTarget
            : desiredTier === 'silver'
            ? tpl.silverTarget
            : tpl.bronzeTarget;
        return buildBadgeFromTemplate(tpl, val, desiredTier, today, undefined, badge.id, badge.gameType);
      });
    }
  }

  // 4. Build Match History: real shared matches first, then deterministic recent matches
  const normalizedTargetName = player.name.trim().toLowerCase();
  const sharedMatches = viewerRecords
    .filter(
      (rec) =>
        (rec.opponentUid && rec.opponentUid === player.uid) ||
        rec.opponentName.trim().toLowerCase() === normalizedTargetName
    )
    .map((rec) => flipSharedMatchRecord(rec, player, viewerProfile, viewerUid));

  const records: MatchRecord[] = [...sharedMatches];
  const targetRecordCount = Math.min(player.totalGames ?? 0, 14);

  if (records.length < targetRecordCount) {
    const needed = targetRecordCount - records.length;
    const weightedGames: GameType[] = [];
    for (const g of GAME_ORDER) {
      const count = gameStats[g].totalGames;
      if (count > 0) {
        const weight = Math.max(1, Math.min(5, Math.ceil(count / 12)));
        for (let w = 0; w < weight; w++) weightedGames.push(g);
      }
    }
    if (weightedGames.length === 0) {
      weightedGames.push(...(botMatch?.preferredGames ?? [mostPlayedGame]));
    }

    // Candidate opponents from pool near this player's ELO (excluding self)
    const opponentCandidates = BOT_POOL.filter(
      (b) => b.id !== player.uid && b.nickname.trim().toLowerCase() !== normalizedTargetName
    ).sort((a, b) => Math.abs(a.elo - baseElo) - Math.abs(b.elo - baseElo));
    const nearbyPool = opponentCandidates.slice(0, Math.min(28, opponentCandidates.length));

    const nowMs = Date.now();
    let elapsedHours = sharedMatches.length > 0 ? 5 : 1;

    for (let i = 0; i < needed; i++) {
      const gameType = weightedGames[Math.floor(rng() * weightedGames.length)] ?? 'xiangqi';
      const opp = nearbyPool[Math.floor(rng() * nearbyPool.length)] ?? opponentCandidates[0];
      if (!opp) break;

      elapsedHours += 2 + Math.floor(rng() * 19);
      const createdAtMs = nowMs - elapsedHours * 3600_000 - Math.floor(rng() * 3500_000);
      const createdDate = new Date(createdAtMs);
      const dateStr = `${createdDate.getFullYear()}-${String(createdDate.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(createdDate.getDate()).padStart(2, '0')}`;

      const roll = rng() * 100;
      const gWinRate = gameStats[gameType].winRate || player.winRate || 50;
      const result: 'win' | 'loss' | 'draw' =
        roll < gWinRate ? 'win' : roll < gWinRate + 5 ? 'draw' : 'loss';
      const deltaMag = 10 + Math.floor(rng() * 13);
      const eloDelta = result === 'win' ? deltaMag : result === 'loss' ? -deltaMag : 0;

      const mins = 3 + Math.floor(rng() * 14);
      const secs = Math.floor(rng() * 60);
      const duration = `${mins}:${String(secs).padStart(2, '0')}`;
      const totalMoves = 26 + Math.floor(rng() * 36);
      const goesFirst = rng() < 0.5;
      const sidePair = DEFAULT_FIRST_SIDE_LABEL[gameType];
      const gameShort = GAME_META[gameType].shortName;

      records.push({
        id: `visited-rec-${player.uid}-${i}-${gameType}`,
        gameType,
        title: `${gameShort} · ${player.name} vs ${opp.nickname}`,
        matchTitle: `${gameShort} · ${player.name} vs ${opp.nickname}`,
        opponentUid: opp.id,
        opponentName: opp.nickname,
        opponentRank: resolveRankByElo(opp.elo).title,
        opponentAvatar: opp.avatarUrl,
        date: dateStr,
        duration,
        result,
        eloDelta,
        totalMoves,
        playerSideLabel: goesFirst ? sidePair.first : sidePair.second,
        bookmarked: false,
        moves: [],
        createdAt: createdDate.toISOString(),
      });
    }
  }

  records.sort((a, b) => {
    const ta = a.createdAt ? Date.parse(a.createdAt) : Date.parse(a.date);
    const tb = b.createdAt ? Date.parse(b.createdAt) : Date.parse(b.date);
    return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
  });

  // 5. Build Activity Timeline from recent matches
  const activities: ActivityItem[] = records.slice(0, 5).map((rec, idx) => {
    const gameName = GAME_META[rec.gameType].shortName;
    const outcomeWord =
      rec.result === 'win' ? '擊敗' : rec.result === 'loss' ? '不敵' : '弈和';
    return {
      id: `visited-act-${player.uid}-${idx}`,
      gameType: rec.gameType,
      text: `${gameName}${outcomeWord} ${rec.opponentName}（${
        rec.eloDelta > 0 ? `+${rec.eloDelta}` : rec.eloDelta
      } Elo）`,
      timeAgo: rec.date,
      createdAt: rec.createdAt,
    };
  });

  return {
    profile: visitedProfile,
    gameStats,
    badges,
    records,
    activities,
  };
}
