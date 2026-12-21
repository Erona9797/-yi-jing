import type { TFunction } from 'i18next';
import { GAME_META, GAME_ORDER } from '../data/initialData';
import { DEFAULT_SITE_CONFIG } from '../services/siteConfigService';
import type {
  BadgeCategory,
  BadgeTier,
  GameType,
  NotificationItem,
  RankBadge,
  SiteConfig,
} from '../types';
import { getBaseBadgeId, getBadgeDecayRule, type BadgeDecayRule } from '../utils/badgeSystem';
import { RANK_MAJOR_GROUPS, resolveRankByElo } from '../utils/eloRanking';
import { isPracticeBotRankTitle } from '../utils/practiceBot';

const CHINESE_GROUP_TO_ID: Record<string, string> = {
  初窺: 'chukui',
  初窥: 'chukui',
  布網: 'buwang',
  布网: 'buwang',
  鎖局: 'suoju',
  锁局: 'suoju',
  破陣: 'pozhen',
  破阵: 'pozhen',
  奪帥: 'duoshuai',
  夺帅: 'duoshuai',
  鬼才: 'guicai',
  塚虎: 'zhonghu',
  冢虎: 'zhonghu',
  執棋者: 'zhiqizhe',
  执棋者: 'zhiqizhe',
};

const CHINESE_LEVEL_TO_NUM: Record<string, 1 | 2 | 3> = {
  一段: 1,
  二段: 2,
  三段: 3,
};

export function getRankGroupIdFromName(groupName: string): string {
  return CHINESE_GROUP_TO_ID[groupName] ?? 'chukui';
}

export function getLocalizedRankGroupName(t: TFunction, groupId: string, fallback?: string): string {
  return t(`ranks.groups.${groupId}.name`, { defaultValue: fallback ?? groupId });
}

export function getLocalizedRankGroupMotto(t: TFunction, groupId: string): string {
  return t(`ranks.groups.${groupId}.motto`, { defaultValue: '' });
}

export function getLocalizedRankCrest(t: TFunction, groupId: string, fallbackCrest: string): string {
  return t(`ranks.groups.${groupId}.crest`, { defaultValue: fallbackCrest });
}

export function formatLocalizedRank(t: TFunction, groupId: string, level: 1 | 2 | 3): string {
  const group = getLocalizedRankGroupName(t, groupId);
  const levelText = t(`ranks.levels.${level}`, { defaultValue: `${level}` });
  return t('ranks.format', { group, level: levelText });
}

export function getLocalizedRankByElo(t: TFunction, elo: number): string {
  const tier = resolveRankByElo(elo);
  const groupId = getRankGroupIdFromName(tier.groupName);
  return formatLocalizedRank(t, groupId, tier.level);
}

/**
 * Translates either a stored Chinese rank title (e.g. "奪帥一段", "破陣三段")
 * or falls back cleanly to Elo if provided.
 */
export function getLocalizedRankTitle(
  t: TFunction,
  storedRankTitle?: string,
  fallbackElo?: number
): string {
  if (isPracticeBotRankTitle(storedRankTitle)) {
    return t('practiceBot.rankLabel', { defaultValue: '系統練習 AI' });
  }
  if (typeof fallbackElo === 'number' && Number.isFinite(fallbackElo)) {
    return getLocalizedRankByElo(t, fallbackElo);
  }
  if (!storedRankTitle) {
    return formatLocalizedRank(t, 'buwang', 1);
  }
  const trimmed = storedRankTitle.trim();
  for (const [cnGroup, groupId] of Object.entries(CHINESE_GROUP_TO_ID)) {
    if (trimmed.startsWith(cnGroup)) {
      const rest = trimmed.slice(cnGroup.length).trim();
      const level = CHINESE_LEVEL_TO_NUM[rest];
      if (level) {
        return formatLocalizedRank(t, groupId, level);
      }
      return getLocalizedRankGroupName(t, groupId, cnGroup);
    }
  }
  return trimmed;
}

export function getLocalizedBadgeCategory(t: TFunction, category: BadgeCategory): string {
  return t(`badges.categories.${category}`);
}

export function getLocalizedBadgeTierLabel(
  t: TFunction,
  tier: BadgeTier | 'lost'
): string {
  return t(`badges.tiers.${tier}`);
}

export function getLocalizedBadgeDecayLabel(t: TFunction, rule: BadgeDecayRule): string {
  return t(`badges.decay.${rule.kind}`, { count: rule.threshold });
}

export interface LocalizedBadgeView {
  title: string;
  description: string;
  categoryLabel: string;
  tierLabel: string;
  bronzeReq: string;
  silverReq: string;
  goldReq: string;
  progressText: string;
  limitedTag?: string;
  gameScopeLabel?: string;
  decayLabel: string;
}

export function getLocalizedBadge(t: TFunction, badge: RankBadge): LocalizedBadgeView {
  const baseId = getBaseBadgeId(badge.id);
  const keyBase = `badges.items.${baseId}`;
  const title = t(`${keyBase}.title`, { defaultValue: badge.title });
  const description = t(`${keyBase}.desc`, { defaultValue: badge.description });
  const bronzeReq = t(`${keyBase}.bronze`, { defaultValue: badge.bronzeReq });
  const silverReq = t(`${keyBase}.silver`, { defaultValue: badge.silverReq });
  const goldReq = t(`${keyBase}.gold`, { defaultValue: badge.goldReq });
  const unit = t(`${keyBase}.unit`, { defaultValue: badge.progressUnit });
  const isLost = !badge.unlocked && Boolean(badge.everUnlocked);
  const decayRule = getBadgeDecayRule(badge.id);

  let progressText: string;
  if (baseId === 'badge-all-rounder') {
    if (badge.tier === 'gold') {
      progressText = t('badges.progress.allRounderGold', { total: GAME_ORDER.length });
    } else if (badge.tier === 'silver') {
      progressText = t('badges.progress.allRounderSilver', {
        current: badge.progressValue,
        total: GAME_ORDER.length,
      });
    } else if (badge.tier === 'bronze') {
      progressText = t('badges.progress.allRounderBronze', {
        current: badge.progressValue,
        target: 4,
      });
    } else {
      progressText = t('badges.progress.allRounderLocked', {
        current: badge.progressValue,
        target: 2,
      });
    }
  } else if (badge.tier === 'gold') {
    progressText = t('badges.progress.goldReached', { value: badge.progressValue, unit });
  } else {
    const nextTarget =
      badge.tier === 'locked'
        ? badge.bronzeTarget
        : badge.tier === 'bronze'
        ? badge.silverTarget
        : badge.goldTarget;
    progressText = t('badges.progress.ratio', {
      value: badge.progressValue,
      target: nextTarget,
      unit,
    });
  }

  const gameScopeLabel =
    badge.gameType === 'all'
      ? t('badges.crossGameScope')
      : t(`games.${badge.gameType}.shortName`, {
          defaultValue: GAME_META[badge.gameType]?.shortName ?? badge.gameType,
        });

  return {
    title,
    description,
    categoryLabel: getLocalizedBadgeCategory(t, badge.category),
    tierLabel: getLocalizedBadgeTierLabel(t, isLost ? 'lost' : badge.tier),
    bronzeReq,
    silverReq,
    goldReq,
    progressText,
    limitedTag:
      baseId === 'badge-dark-chess-god' ? t('badges.darkChessExclusive') : undefined,
    gameScopeLabel,
    decayLabel: getLocalizedBadgeDecayLabel(t, decayRule),
  };
}

/**
 * Localizes default site branding strings when they haven't been manually overwritten
 * by the admin in Firestore.
 */
export function getLocalizedSiteBrand(t: TFunction, siteConfig: SiteConfig) {
  const isDefaultName = siteConfig.siteName.trim() === DEFAULT_SITE_CONFIG.siteName;
  const isDefaultSub = siteConfig.siteSubtitle.trim() === DEFAULT_SITE_CONFIG.siteSubtitle;
  const isDefaultTagline = siteConfig.sidebarTagline.trim() === DEFAULT_SITE_CONFIG.sidebarTagline;
  const isDefaultRules =
    siteConfig.seasonRules.length === DEFAULT_SITE_CONFIG.seasonRules.length &&
    siteConfig.seasonRules.every((r, i) => r === DEFAULT_SITE_CONFIG.seasonRules[i]);

  const localizedRules = t('brand.seasonRules', { returnObjects: true });

  return {
    siteName: isDefaultName ? t('common.brandDefault') : siteConfig.siteName,
    siteSubtitle: isDefaultSub ? t('brand.siteSubtitle') : siteConfig.siteSubtitle,
    sidebarTagline: isDefaultTagline ? t('brand.sidebarTagline') : siteConfig.sidebarTagline,
    seasonRules:
      isDefaultRules && Array.isArray(localizedRules)
        ? (localizedRules as string[])
        : siteConfig.seasonRules,
  };
}

const DEFAULT_GAME_NAME_MAP: Record<string, GameType> = Object.fromEntries(
  GAME_ORDER.flatMap((g) => [
    [GAME_META[g].name, g],
    [GAME_META[g].shortName, g],
  ])
);

export function getLocalizedPreferredGame(t: TFunction, storedPreferred: string): string {
  const matched = DEFAULT_GAME_NAME_MAP[storedPreferred.trim()];
  if (matched) {
    return t(`games.${matched}.name`, { defaultValue: storedPreferred });
  }
  return storedPreferred;
}

export function getLocalizedSupportedGamesList(t: TFunction): string {
  const sep = t('common.listSeparator', { defaultValue: ', ' });
  return GAME_ORDER.map((g) => t(`games.${g}.shortName`, { defaultValue: GAME_META[g].shortName })).join(sep);
}

export function getLocalizedProfileHonorTitle(t: TFunction, storedTitle: string): string {
  if (storedTitle.trim() === '八藝名家') {
    return t('brand.defaultPlayerTitle');
  }
  return getLocalizedRankTitle(t, storedTitle);
}

export function getLocalizedNotification(
  t: TFunction,
  notif: NotificationItem
): { title: string; body: string; time: string } {
  if (notif.id === 'notif-1' || notif.id === 'notif-2' || notif.id === 'notif-3') {
    return {
      title: t(`notifications.${notif.id}.title`, { defaultValue: notif.title }),
      body: t(`notifications.${notif.id}.body`, { defaultValue: notif.body }),
      time: t(`notifications.${notif.id}.time`, { defaultValue: notif.time }),
    };
  }
  return { title: notif.title, body: notif.body, time: notif.time };
}

export function getLocalizedRankGroupList(t: TFunction) {
  return RANK_MAJOR_GROUPS.map((group) => ({
    ...group,
    localizedName: getLocalizedRankGroupName(t, group.id, group.name),
    localizedMotto: getLocalizedRankGroupMotto(t, group.id),
    localizedCrest: getLocalizedRankCrest(t, group.id, group.crest),
    localizedLevels: group.levels.map((lvl) => ({
      ...lvl,
      localizedTitle: formatLocalizedRank(t, group.id, lvl.level),
    })),
  }));
}
