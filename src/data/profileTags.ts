import type { GameType } from '../types';

export type ProfileTagCategoryId =
  | 'playstyle'
  | 'games'
  | 'schedule'
  | 'social'
  | 'lifestyle'
  | 'personality';

export interface ProfileTagCategory {
  id: ProfileTagCategoryId;
  icon: string;
  label: string;
  labelEn: string;
  description: string;
}

export interface ProfileTagItem {
  id: string;
  category: ProfileTagCategoryId;
  label: string;
  labelEn: string;
}

export const MAX_PROFILE_TAGS = 6;

export const PROFILE_TAG_CATEGORIES: readonly ProfileTagCategory[] = [
  {
    id: 'playstyle',
    icon: 'swords',
    label: '棋風流派',
    labelEn: 'Playstyle',
    description: '攻守節奏、佈局習慣與實戰偏好',
  },
  {
    id: 'games',
    icon: 'chess',
    label: '棋類愛好',
    labelEn: 'Board Games',
    description: '擅長與熱愛的古今棋道',
  },
  {
    id: 'schedule',
    icon: 'schedule',
    label: '出沒時段',
    labelEn: 'Active Hours',
    description: '常上線對弈的時間與節奏',
  },
  {
    id: 'social',
    icon: 'groups',
    label: '社交氛圍',
    labelEn: 'Social Vibe',
    description: '交友方式、複盤切磋與互動風格',
  },
  {
    id: 'lifestyle',
    icon: 'local_cafe',
    label: '興趣生活',
    labelEn: 'Lifestyle',
    description: '棋盤之外的日常嗜好與雅興',
  },
  {
    id: 'personality',
    icon: 'auto_awesome',
    label: '性格特質',
    labelEn: 'Personality',
    description: '個人氣質與對局心態寫照',
  },
] as const;

export const PROFILE_TAGS: readonly ProfileTagItem[] = [
  // 1. 棋風流派 (12)
  { id: 'style-aggressive', category: 'playstyle', label: '凌厲快攻', labelEn: 'Aggressive' },
  { id: 'style-defensive', category: 'playstyle', label: '穩健鐵壁', labelEn: 'Solid Defense' },
  { id: 'style-tactical', category: 'playstyle', label: '算路精準', labelEn: 'Tactical' },
  { id: 'style-endgame', category: 'playstyle', label: '殘局大師', labelEn: 'Endgame Specialist' },
  { id: 'style-opening', category: 'playstyle', label: '開局研究控', labelEn: 'Opening Scholar' },
  { id: 'style-blitz', category: 'playstyle', label: '閃電快棋手', labelEn: 'Blitz Player' },
  { id: 'style-slow', category: 'playstyle', label: '長考沉思派', labelEn: 'Deep Thinker' },
  { id: 'style-trap', category: 'playstyle', label: '奇招陷阱流', labelEn: 'Tricky Traps' },
  { id: 'style-comeback', category: 'playstyle', label: '絕地逆轉王', labelEn: 'Comeback Fighter' },
  { id: 'style-sacrifice', category: 'playstyle', label: '棄子爭先', labelEn: 'Gambit Lover' },
  { id: 'style-positional', category: 'playstyle', label: '大局觀至上', labelEn: 'Positional' },
  { id: 'style-intuition', category: 'playstyle', label: '直覺靈感派', labelEn: 'Intuitive' },

  // 2. 棋類愛好 (12)
  { id: 'game-xiangqi', category: 'games', label: '象棋發燒友', labelEn: 'Xiangqi Fan' },
  { id: 'game-dark-chess', category: 'games', label: '暗棋翻翻樂', labelEn: 'Dark Chess Fan' },
  { id: 'game-go', category: 'games', label: '圍棋手談客', labelEn: 'Go Enthusiast' },
  { id: 'game-chess', category: 'games', label: '西洋棋騎士', labelEn: 'Chess Knight' },
  { id: 'game-shogi', category: 'games', label: '日本將棋迷', labelEn: 'Shogi Fan' },
  { id: 'game-checkers', category: 'games', label: '跳棋連跳王', labelEn: 'Checkers Pro' },
  { id: 'game-othello', category: 'games', label: '黑白翻轉控', labelEn: 'Othello Fan' },
  { id: 'game-gomoku', category: 'games', label: '五子連珠手', labelEn: 'Gomoku Player' },
  { id: 'game-allrounder', category: 'games', label: '八棋全能派', labelEn: 'All-Rounder' },
  { id: 'game-eastern', category: 'games', label: '東方棋道迷', labelEn: 'Eastern Classics' },
  { id: 'game-western', category: 'games', label: '歐美棋類控', labelEn: 'Western Classics' },
  { id: 'game-newbie', category: 'games', label: '棋壇新秀', labelEn: 'Rising Novice' },

  // 3. 出沒時段 (9)
  { id: 'time-morning', category: 'schedule', label: '晨間醒腦弈', labelEn: 'Morning Player' },
  { id: 'time-lunch', category: 'schedule', label: '午休殺一盤', labelEn: 'Lunch Break' },
  { id: 'time-commute', category: 'schedule', label: '通勤隨手下', labelEn: 'Commute Games' },
  { id: 'time-evening', category: 'schedule', label: '下班放鬆局', labelEn: 'After-Work' },
  { id: 'time-nightowl', category: 'schedule', label: '深夜夜貓子', labelEn: 'Night Owl' },
  { id: 'time-weekend', category: 'schedule', label: '週末專場', labelEn: 'Weekend Warrior' },
  { id: 'time-daily', category: 'schedule', label: '每日必下', labelEn: 'Daily Habit' },
  { id: 'time-casual', category: 'schedule', label: '隨緣上線', labelEn: 'Drop-in Casual' },
  { id: 'time-marathon', category: 'schedule', label: '連戰不休', labelEn: 'Marathon Sessions' },

  // 4. 社交氛圍 (11)
  { id: 'social-friendly', category: 'social', label: '以棋會友', labelEn: 'Friendly Match' },
  { id: 'social-review', category: 'social', label: '熱愛複盤討論', labelEn: 'Love Reviewing' },
  { id: 'social-rematch', category: 'social', label: '歡迎隨時再戰', labelEn: 'Always Rematch' },
  { id: 'social-mentor', category: 'social', label: '樂於指點交流', labelEn: 'Happy to Teach' },
  { id: 'social-learner', category: 'social', label: '虛心求教', labelEn: 'Eager to Learn' },
  { id: 'social-silent', category: 'social', label: '安靜純下棋', labelEn: 'Quiet Focus' },
  { id: 'social-chatty', category: 'social', label: '愛聊棋局故事', labelEn: 'Chatty' },
  { id: 'social-respect', category: 'social', label: '落子無悔派', labelEn: 'No Takebacks' },
  { id: 'social-humble', category: 'social', label: '勝不驕敗不餒', labelEn: 'Good Sportsmanship' },
  { id: 'social-ranked', category: 'social', label: '上分衝段中', labelEn: 'Climbing Ranks' },
  { id: 'social-spectator', category: 'social', label: '愛觀摩高手對決', labelEn: 'Spectator Fan' },

  // 5. 興趣生活 (12)
  { id: 'life-tea', category: 'lifestyle', label: '品茗對弈', labelEn: 'Tea Lover' },
  { id: 'life-coffee', category: 'lifestyle', label: '咖啡續命', labelEn: 'Coffee Addict' },
  { id: 'life-history', category: 'lifestyle', label: '三國歷史迷', labelEn: 'Three Kingdoms Fan' },
  { id: 'life-music', category: 'lifestyle', label: '古風音樂控', labelEn: 'Classical Music' },
  { id: 'life-reading', category: 'lifestyle', label: '愛讀書看小說', labelEn: 'Bookworm' },
  { id: 'life-anime', category: 'lifestyle', label: '動漫二次元', labelEn: 'Anime Fan' },
  { id: 'life-cat', category: 'lifestyle', label: '貓奴鏟屎官', labelEn: 'Cat Lover' },
  { id: 'life-dog', category: 'lifestyle', label: '汪星人派', labelEn: 'Dog Lover' },
  { id: 'life-travel', category: 'lifestyle', label: '旅行探店', labelEn: 'Travel & Explore' },
  { id: 'life-strategy', category: 'lifestyle', label: '桌遊策略控', labelEn: 'Strategy Gamer' },
  { id: 'life-math', category: 'lifestyle', label: '邏輯數理腦', labelEn: 'Logic & Math' },
  { id: 'life-calligraphy', category: 'lifestyle', label: '書畫文雅客', labelEn: 'Arts & Calligraphy' },

  // 6. 性格特質 (10)
  { id: 'pers-calm', category: 'personality', label: '冷靜沉著', labelEn: 'Calm & Composed' },
  { id: 'pers-chill', category: 'personality', label: '佛系隨緣', labelEn: 'Chill Vibes' },
  { id: 'pers-competitive', category: 'personality', label: '勝負欲滿滿', labelEn: 'Competitive' },
  { id: 'pers-humorous', category: 'personality', label: '幽默風趣', labelEn: 'Humorous' },
  { id: 'pers-patient', category: 'personality', label: '耐心十足', labelEn: 'Patient' },
  { id: 'pers-curious', category: 'personality', label: '好奇實驗派', labelEn: 'Experimental' },
  { id: 'pers-focused', category: 'personality', label: '專注如一', labelEn: 'Laser Focused' },
  { id: 'pers-gentle', category: 'personality', label: '溫潤謙和', labelEn: 'Gentle' },
  { id: 'pers-bold', category: 'personality', label: '敢打敢拚', labelEn: 'Bold & Fearless' },
  { id: 'pers-night', category: 'personality', label: '靜謐獨行俠', labelEn: 'Lone Strategist' },
] as const;

const PROFILE_TAG_MAP = new Map<string, ProfileTagItem>(
  PROFILE_TAGS.map((tag) => [tag.id, tag])
);

export function getProfileTagById(id: string): ProfileTagItem | undefined {
  return PROFILE_TAG_MAP.get(id);
}

export function getLocalizedProfileTagLabel(tagId: string, lang: string): string {
  const found = PROFILE_TAG_MAP.get(tagId);
  if (!found) return tagId;
  if (lang.startsWith('zh')) return found.label;
  return found.labelEn;
}

export function getLocalizedTagCategoryLabel(
  cat: ProfileTagCategory,
  lang: string
): string {
  return lang.startsWith('zh') ? cat.label : cat.labelEn;
}

export function sanitizeProfileTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || !PROFILE_TAG_MAP.has(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= MAX_PROFILE_TAGS) break;
  }
  return result;
}

const GAME_TO_TAG_ID: Record<GameType, string> = {
  xiangqi: 'game-xiangqi',
  'dark-chess': 'game-dark-chess',
  go: 'game-go',
  chess: 'game-chess',
  shogi: 'game-shogi',
  checkers: 'game-checkers',
  othello: 'game-othello',
  gomoku: 'game-gomoku',
};

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Generates a realistic, deterministic 2–4 tag selection for visited profiles that
 * have not explicitly configured tags yet, anchored by their preferred game.
 */
export function pickDeterministicTagsForPlayer(
  seed: string,
  preferredGames: readonly GameType[] = []
): string[] {
  let state = hashSeed(`profile-tags::${seed}`) || 1;
  const nextRand = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const count = 2 + Math.floor(nextRand() * 3); // 2, 3, or 4 tags
  const picked: string[] = [];
  const usedCategories = new Set<ProfileTagCategoryId>();

  if (preferredGames.length > 0 && nextRand() < 0.72) {
    const primaryGame = preferredGames[0];
    const gTag = GAME_TO_TAG_ID[primaryGame];
    if (gTag) {
      picked.push(gTag);
      usedCategories.add('games');
    }
  }

  const candidateCats: ProfileTagCategoryId[] = [
    'playstyle',
    'social',
    'schedule',
    'lifestyle',
    'personality',
    'games',
  ];

  let guard = 0;
  while (picked.length < count && guard < 30) {
    guard++;
    const availableCats = candidateCats.filter((c) => !usedCategories.has(c));
    const catPool = availableCats.length > 0 ? availableCats : candidateCats;
    const cat = catPool[Math.floor(nextRand() * catPool.length)];
    const items = PROFILE_TAGS.filter((t) => t.category === cat && !picked.includes(t.id));
    if (items.length === 0) continue;
    const chosen = items[Math.floor(nextRand() * items.length)];
    picked.push(chosen.id);
    usedCategories.add(cat);
  }

  return picked;
}
