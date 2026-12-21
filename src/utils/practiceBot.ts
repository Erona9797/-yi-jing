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
 * Default mechanical robot avatar used uniformly by all Practice AI bots
 * so Practice Mode is immediately distinct from Ranked/Match human-substitute opponents.
 */
export const DEFAULT_PRACTICE_BOT_AVATAR = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="rb-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="55%" stop-color="#0F172A"/>
      <stop offset="100%" stop-color="#090E1A"/>
    </linearGradient>
    <linearGradient id="rb-metal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E2E8F0"/>
      <stop offset="50%" stop-color="#94A3B8"/>
      <stop offset="100%" stop-color="#475569"/>
    </linearGradient>
    <linearGradient id="rb-visor" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#0B192C"/>
      <stop offset="50%" stop-color="#162E4D"/>
      <stop offset="100%" stop-color="#0B192C"/>
    </linearGradient>
    <radialGradient id="rb-eye" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#E0F2FE"/>
      <stop offset="45%" stop-color="#38BDF8"/>
      <stop offset="100%" stop-color="#0284C7"/>
    </radialGradient>
  </defs>
  <rect width="128" height="128" fill="url(#rb-bg)"/>
  <!-- Subtle circuit grid lines -->
  <g stroke="#38BDF8" stroke-opacity="0.16" stroke-width="1.2" fill="none">
    <path d="M10 24 H28 L34 30"/>
    <path d="M118 24 H100 L94 30"/>
    <path d="M10 104 H26 L32 98"/>
    <path d="M118 104 H102 L96 98"/>
    <circle cx="10" cy="24" r="2" fill="#38BDF8"/>
    <circle cx="118" cy="24" r="2" fill="#38BDF8"/>
  </g>
  <!-- Antenna -->
  <line x1="64" y1="18" x2="64" y2="34" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>
  <circle cx="64" cy="15" r="5.5" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.5"/>
  <!-- Neck & shoulders -->
  <rect x="52" y="92" width="24" height="12" rx="3" fill="#475569" stroke="#CBD5E1" stroke-width="1.5"/>
  <path d="M24 128 C26 108 40 101 64 101 C88 101 102 108 104 128 Z" fill="#334155" stroke="#94A3B8" stroke-width="2"/>
  <rect x="50" y="109" width="28" height="10" rx="3" fill="#0F172A" stroke="#38BDF8" stroke-width="1.2"/>
  <circle cx="57" cy="114" r="2.2" fill="#38BDF8"/>
  <circle cx="64" cy="114" r="2.2" fill="#FACC15"/>
  <circle cx="71" cy="114" r="2.2" fill="#38BDF8"/>
  <!-- Ear bolts -->
  <rect x="20" y="54" width="10" height="24" rx="4" fill="#64748B" stroke="#CBD5E1" stroke-width="1.5"/>
  <rect x="98" y="54" width="10" height="24" rx="4" fill="#64748B" stroke="#CBD5E1" stroke-width="1.5"/>
  <!-- Robot Head Chassis -->
  <rect x="28" y="34" width="72" height="60" rx="16" fill="url(#rb-metal)" stroke="#F8FAFC" stroke-width="2"/>
  <rect x="33" y="39" width="62" height="50" rx="12" fill="#1E293B"/>
  <!-- Visor Screen -->
  <rect x="38" y="47" width="52" height="22" rx="7" fill="url(#rb-visor)" stroke="#38BDF8" stroke-width="1.6"/>
  <!-- Glowing Optic Eyes -->
  <circle cx="52" cy="58" r="6" fill="url(#rb-eye)"/>
  <circle cx="76" cy="58" r="6" fill="url(#rb-eye)"/>
  <circle cx="50.5" cy="56.5" r="1.8" fill="#FFFFFF"/>
  <circle cx="74.5" cy="56.5" r="1.8" fill="#FFFFFF"/>
  <!-- Digital Speaker Grille Mouth -->
  <rect x="46" y="75" width="36" height="8" rx="3" fill="#0F172A" stroke="#64748B" stroke-width="1.2"/>
  <g stroke="#38BDF8" stroke-width="1.8" stroke-linecap="round">
    <line x1="53" y1="77" x2="53" y2="81"/>
    <line x1="58.5" y1="77" x2="58.5" y2="81"/>
    <line x1="64" y1="77" x2="64" y2="81"/>
    <line x1="69.5" y1="77" x2="69.5" y2="81"/>
    <line x1="75" y1="77" x2="75" y2="81"/>
  </g>
</svg>
`);

export const PRACTICE_BOT_DEFAULT_NAMES: Record<GameType, string> = {
  xiangqi: '練習機器人 BOT-01',
  'dark-chess': '練習機器人 BOT-02',
  go: '練習機器人 BOT-03',
  chess: '練習機器人 BOT-04',
  shogi: '練習機器人 BOT-05',
  checkers: '練習機器人 BOT-06',
  othello: '練習機器人 BOT-07',
  gomoku: '練習機器人 BOT-08',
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
    rankLabel: t('practiceBot.rankLabel', { defaultValue: '系統練習 AI' }),
    subLineBase: t('practiceBot.subLine', { defaultValue: '預設對練機器人 · CPU' }),
    sparringElo,
    skillProfile: resolvePracticeBotSkillProfile(playerElo),
  };
}

const PRACTICE_BOT_NAME_PATTERNS = [
  /^practice-bot-/i,
  /BOT-0[1-8]/i,
  /練習機器人/,
  /练习机器人/,
  /Practice Bot/i,
  /練習ロボット/,
  /연습 로봇/,
  /Bot Luyện Tập/i,
  /Учебный бот/i,
  /Bot de Práctica/i,
  /Bot d’Entraînement/i,
  /Übungs-Bot/i,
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
    trimmed.includes('練習 AI') ||
    trimmed.includes('练习 AI') ||
    /Practice\s*CPU/i.test(trimmed) ||
    /練習CPU/i.test(trimmed) ||
    /연습\s*CPU/i.test(trimmed) ||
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

