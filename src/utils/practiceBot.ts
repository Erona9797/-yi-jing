import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { BotPoolProfile } from '../data/botPool';
import type { GameType } from '../types';
import { resolveBotSkillProfile, type BotSkillProfile } from './botBehavior';

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.trim())}`;
}

/**
 * Classical academy sparring emblem used uniformly by Practice Mode opponents
 * so Practice Mode is distinct from Ranked opponents while matching the
 * ink-and-gold visual craft of 《弈境》.
 */
export const DEFAULT_PRACTICE_BOT_AVATAR = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="ac-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2C1D11"/>
      <stop offset="55%" stop-color="#1B120B"/>
      <stop offset="100%" stop-color="#110A05"/>
    </linearGradient>
    <linearGradient id="ac-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F7DFA4"/>
      <stop offset="50%" stop-color="#D4A44C"/>
      <stop offset="100%" stop-color="#9A6B22"/>
    </linearGradient>
    <radialGradient id="ac-glow" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#F5D78E" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#1B120B" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="128" height="128" fill="url(#ac-bg)"/>
  <rect width="128" height="128" fill="url(#ac-glow)"/>
  <circle cx="64" cy="64" r="50" fill="none" stroke="url(#ac-gold)" stroke-width="2.5" stroke-opacity="0.85"/>
  <circle cx="64" cy="64" r="43" fill="none" stroke="url(#ac-gold)" stroke-width="1" stroke-dasharray="3 3" stroke-opacity="0.5"/>
  <g stroke="url(#ac-gold)" stroke-opacity="0.28" stroke-width="1.2">
    <line x1="36" y1="46" x2="92" y2="46"/>
    <line x1="36" y1="82" x2="92" y2="82"/>
    <line x1="46" y1="36" x2="46" y2="92"/>
    <line x1="82" y1="36" x2="82" y2="92"/>
  </g>
  <rect x="40" y="40" width="48" height="48" rx="10" fill="#23160C" stroke="url(#ac-gold)" stroke-width="2.2"/>
  <text x="64" y="75" text-anchor="middle" font-family="Georgia, 'Noto Serif TC', serif" font-size="34" font-weight="700" fill="url(#ac-gold)">練</text>
</svg>
`);

export const PRACTICE_BOT_DEFAULT_NAMES: Record<GameType, string> = {
  xiangqi: '象棋陪練員',
  'dark-chess': '暗棋陪練員',
  go: '圍棋陪練員',
  chess: '西洋棋陪練員',
  shogi: '將棋陪練員',
  checkers: '跳棋陪練員',
  othello: '黑白棋陪練員',
  gomoku: '五子棋陪練員',
};

export const PRACTICE_BOT_CODE_BY_GAME: Record<GameType, string> = {
  xiangqi: 'BOT-01',
  'dark-chess': 'BOT-02',
  go: 'BOT-03',
  chess: 'BOT-04',
  shogi: 'BOT-05',
  checkers: 'BOT-06',
  othello: 'BOT-07',
  gomoku: 'BOT-08',
};

export interface PracticeBotIdentity {
  id: string;
  name: string;
  avatarUrl: string;
  rankLabel: string;
  subLineBase: string;
  sparringElo: number;
  skillProfile: BotSkillProfile;
}

/**
 * Distinct mechanical sparring skill profile for Practice Mode.
 * Unlike Ranked Match AI (which simulates human emotions, tilt, bluffing, and Elo-tier play),
 * Practice AI plays at a steady, approachable sparring calibration so learners can test tactics
 * cleanly and play games out to completion without premature resignations.
 */
export function resolvePracticeBotSkillProfile(playerElo: number): BotSkillProfile {
  const safeElo = Number.isFinite(playerElo) ? playerElo : 800;
  if (safeElo < 900) {
    return {
      tier: 'beginner',
      depthOffset: -1,
      blunderRate: 0.24,
      useOpeningBook: false,
      resignMinPly: 999,
    };
  }
  if (safeElo < 1450) {
    return {
      tier: 'beginner',
      depthOffset: -1,
      blunderRate: 0.16,
      useOpeningBook: false,
      resignMinPly: 999,
    };
  }
  return {
    tier: 'intermediate',
    depthOffset: 0,
    blunderRate: 0.09,
    useOpeningBook: false,
    resignMinPly: 999,
  };
}

export function getPracticeBotIdentity(
  gameType: GameType,
  playerElo: number,
  t: TFunction
): PracticeBotIdentity {
  const defaultName = PRACTICE_BOT_DEFAULT_NAMES[gameType];
  const sparringElo = Math.max(520, Math.min(1400, Math.round((playerElo || 800) * 0.9)));
  return {
    id: `practice-bot-${gameType}`,
    name: t(`practiceBot.names.${gameType}`, { defaultValue: defaultName }),
    avatarUrl: DEFAULT_PRACTICE_BOT_AVATAR,
    rankLabel: t('practiceBot.rankLabel', { defaultValue: '學堂陪練' }),
    subLineBase: t('practiceBot.subLine', { defaultValue: '不計分實戰對練' }),
    sparringElo,
    skillProfile: resolvePracticeBotSkillProfile(playerElo),
  };
}

const PRACTICE_BOT_NAME_PATTERNS = [
  /^practice-bot-/i,
  /BOT-0[1-8]/i,
  /練習機器人/,
  /练习机器人/,
  /陪練員/,
  /陪练员/,
  /Practice Bot/i,
  /Sparring Partner/i,
  /練習ロボット/,
  /練習対局相手/,
  /연습 로봇/,
  /연습 대국 상대/,
  /Bot Luyện Tập/i,
  /Đối Thủ Luyện Tập/i,
  /Учебный бот/i,
  /Спарринг-партнёр/i,
  /Bot de Práctica/i,
  /Compañero de Práctica/i,
  /Bot d’Entraînement/i,
  /Partenaire d’Entraînement/i,
  /Übungs-Bot/i,
  /Übungspartner/i,
];

export function isPracticeBotIdentity(uid?: string | null, name?: string | null): boolean {
  if (uid && uid.startsWith('practice-bot-')) return true;
  if (!name) return false;
  return PRACTICE_BOT_NAME_PATTERNS.some((pattern) => pattern.test(name));
}

export function isPracticeBotRankTitle(rankTitle?: string | null): boolean {
  if (!rankTitle) return false;
  const trimmed = rankTitle.trim();
  return (
    trimmed.includes('學堂陪練') ||
    trimmed.includes('学堂陪练') ||
    trimmed.includes('練習 AI') ||
    trimmed.includes('练习 AI') ||
    /Academy\s*Sparring/i.test(trimmed) ||
    /Practice\s*CPU/i.test(trimmed) ||
    /練習CPU/i.test(trimmed) ||
    /道場練習/i.test(trimmed) ||
    /연습\s*CPU/i.test(trimmed) ||
    /아카데미\s*연습/i.test(trimmed) ||
    /Luyện tập/i.test(trimmed) ||
    /Учебный/i.test(trimmed) ||
    /Práctica/i.test(trimmed) ||
    /Entraînement/i.test(trimmed) ||
    /Training/i.test(trimmed) ||
    /CPU/i.test(trimmed)
  );
}

export interface MatchOpponentIdentity {
  oppId: string;
  oppName: string;
  oppDisplayName: string;
  oppFlag?: string;
  oppElo: number;
  oppRank: string;
  oppAvatar: string;
  oppBadges?: BotPoolProfile['badges'];
  oppSubLinePrefix: string;
  resultOpponentElo?: number;
  botSkill: BotSkillProfile;
}

export function useMatchOpponentIdentity(
  gameType: GameType,
  isPractice: boolean,
  matchedOpponent: BotPoolProfile | null | undefined,
  playerElo: number
): MatchOpponentIdentity {
  const { t } = useTranslation();

  return useMemo(() => {
    if (!isPractice && matchedOpponent) {
      return {
        oppId: matchedOpponent.id,
        oppName: matchedOpponent.nickname,
        oppDisplayName: matchedOpponent.flag
          ? `${matchedOpponent.flag} ${matchedOpponent.nickname}`
          : matchedOpponent.nickname,
        oppFlag: matchedOpponent.flag,
        oppElo: matchedOpponent.elo,
        oppRank: matchedOpponent.rankTitle,
        oppAvatar: matchedOpponent.avatarUrl,
        oppBadges: matchedOpponent.badges,
        oppSubLinePrefix: `${matchedOpponent.rankTitle} · ${matchedOpponent.elo}`,
        resultOpponentElo: matchedOpponent.elo,
        botSkill: resolveBotSkillProfile(matchedOpponent.elo),
      };
    }

    const practiceBot = getPracticeBotIdentity(gameType, playerElo, t);
    return {
      oppId: practiceBot.id,
      oppName: practiceBot.name,
      oppDisplayName: practiceBot.name,
      oppFlag: undefined,
      oppElo: practiceBot.sparringElo,
      oppRank: practiceBot.rankLabel,
      oppAvatar: practiceBot.avatarUrl,
      oppBadges: undefined,
      oppSubLinePrefix: practiceBot.subLineBase,
      resultOpponentElo: undefined,
      botSkill: practiceBot.skillProfile,
    };
  }, [gameType, isPractice, matchedOpponent, playerElo, t]);
}

