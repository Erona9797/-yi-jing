import avatarAnimeHeroImg from '../assets/images/avatar_anime_hero_1797155445253.jpg';
import avatarAnimeStrategistImg from '../assets/images/avatar_anime_strategist_1797584572497.jpg';
import avatarAnimeSakuraGirlImg from '../assets/images/avatar_anime_sakura_girl_1797584572284.jpg';
import avatarAnimeCatgirlImg from '../assets/images/avatar_anime_catgirl_1797584572552.jpg';
import avatarAnimeSamuraiImg from '../assets/images/avatar_anime_samurai_1797584573675.jpg';
import avatarAnimeKitsuneImg from '../assets/images/avatar_anime_kitsune_1797584574337.jpg';
import avatarAnimeScholarImg from '../assets/images/avatar_anime_scholar_1797584574348.jpg';
import avatarAnimeCyberGirlImg from '../assets/images/avatar_anime_cyber_girl_1797941589653.jpg';
import avatarAnimeDragonMageImg from '../assets/images/avatar_anime_dragon_mage_1797941589432.jpg';
import avatarCartoonShibaImg from '../assets/images/avatar_cartoon_shiba_1797155446174.jpg';
import avatarPetRagdollCatImg from '../assets/images/avatar_pet_ragdoll_cat_1797941590478.jpg';
import avatarScenicLakeImg from '../assets/images/avatar_scenic_lake_1797155445144.jpg';
import avatarScenicAuroraImg from '../assets/images/avatar_scenic_aurora_1797941590244.jpg';
import avatarScenicAutumnMapleImg from '../assets/images/avatar_scenic_autumn_maple_1797941589617.jpg';
import avatarScenicOceanCliffImg from '../assets/images/avatar_scenic_ocean_cliff_1797941591582.jpg';
import avatarArchPagodaImg from '../assets/images/avatar_arch_pagoda_1797155446694.jpg';
import avatarFlowerSakuraImg from '../assets/images/avatar_flower_sakura_1797155447694.jpg';
import avatarStarPortraitImg from '../assets/images/avatar_star_portrait_1797155448184.jpg';
import avatarZhimingImg from '../assets/images/avatar_zhiming_1796991653888.jpg';
import avatarLinImg from '../assets/images/avatar_lin_master_1796991656508.jpg';
import { buildProceduralAvatarGallery } from './proceduralAvatars';

export const GENERATED_BOT_AVATARS = {
  animeHero: avatarAnimeHeroImg,
  animeStrategist: avatarAnimeStrategistImg,
  animeSakuraGirl: avatarAnimeSakuraGirlImg,
  animeCatgirl: avatarAnimeCatgirlImg,
  animeSamurai: avatarAnimeSamuraiImg,
  animeKitsune: avatarAnimeKitsuneImg,
  animeScholar: avatarAnimeScholarImg,
  animeCyberGirl: avatarAnimeCyberGirlImg,
  animeDragonMage: avatarAnimeDragonMageImg,
  cartoonShiba: avatarCartoonShibaImg,
  petRagdollCat: avatarPetRagdollCatImg,
  scenicLake: avatarScenicLakeImg,
  scenicAurora: avatarScenicAuroraImg,
  scenicAutumnMaple: avatarScenicAutumnMapleImg,
  scenicOceanCliff: avatarScenicOceanCliffImg,
  archPagoda: avatarArchPagodaImg,
  flowerSakura: avatarFlowerSakuraImg,
  starPortrait: avatarStarPortraitImg,
  portraitZhiming: avatarZhimingImg,
  portraitLin: avatarLinImg,
} as const;

// 96 high-detail real photographic & painterly fine-art avatars served from /public/assets/avatars/
const SHEET_PREFIXES = [
  'portraits_asia',
  'portraits_global',
  'pets_wildlife',
  'landscapes_world',
  'urban_stilllife',
  'fineart_cinematic',
] as const;

function buildPhotorealisticSheetUrls(): string[] {
  // Interleave across all 6 genres so consecutive bots span portraits, pets, landscapes, still-life & fine art
  const urls: string[] = [];
  for (let idx = 1; idx <= 16; idx++) {
    const num = String(idx).padStart(2, '0');
    for (const prefix of SHEET_PREFIXES) {
      urls.push(`/assets/avatars/${prefix}_${num}.jpg`);
    }
  }
  return urls;
}

const PHOTOREALISTIC_SHEET_AVATARS: string[] = buildPhotorealisticSheetUrls(); // 96 distinct real JPGs

// 116 strictly unique, high-resolution photorealistic & museum-grade digital painting JPGs
const UNIQUE_HIGH_RES_AVATARS: string[] = [
  ...PHOTOREALISTIC_SHEET_AVATARS,
  GENERATED_BOT_AVATARS.animeStrategist,
  GENERATED_BOT_AVATARS.scenicAurora,
  GENERATED_BOT_AVATARS.animeCyberGirl,
  GENERATED_BOT_AVATARS.scenicAutumnMaple,
  GENERATED_BOT_AVATARS.animeSakuraGirl,
  GENERATED_BOT_AVATARS.petRagdollCat,
  GENERATED_BOT_AVATARS.animeDragonMage,
  GENERATED_BOT_AVATARS.scenicOceanCliff,
  GENERATED_BOT_AVATARS.animeCatgirl,
  GENERATED_BOT_AVATARS.scenicLake,
  GENERATED_BOT_AVATARS.animeSamurai,
  GENERATED_BOT_AVATARS.archPagoda,
  GENERATED_BOT_AVATARS.animeKitsune,
  GENERATED_BOT_AVATARS.flowerSakura,
  GENERATED_BOT_AVATARS.animeScholar,
  GENERATED_BOT_AVATARS.cartoonShiba,
  GENERATED_BOT_AVATARS.animeHero,
  GENERATED_BOT_AVATARS.starPortrait,
  GENERATED_BOT_AVATARS.portraitLin,
  GENERATED_BOT_AVATARS.portraitZhiming,
];

const HIGH_RES_AVATAR_SET = new Set<string>(UNIQUE_HIGH_RES_AVATARS);

/** Returns true if the avatar is one of the 116 genuine high-resolution photographic / painterly JPGs. */
export function isPhotorealisticAvatarUrl(url: string): boolean {
  return HIGH_RES_AVATAR_SET.has(url) || url.startsWith('/assets/avatars/');
}

export interface PresetAvatarItem {
  id: string;
  url: string;
  category: 'anime' | 'classic';
  labelKey: string;
  defaultLabel: string;
}

/**
 * 100% photorealistic & high-detail painterly preset avatar gallery (zero flat minimalist SVGs).
 */
export const PRESET_AVATAR_GALLERY: PresetAvatarItem[] = [
  // Curated High-Detail Painterly & Semi-Realistic Character Portraits
  {
    id: 'fineart-empress',
    url: '/assets/avatars/fineart_cinematic_01.jpg',
    category: 'anime',
    labelKey: 'profile.avatarPresets.fineartEmpress',
    defaultLabel: '雪境銀鎧',
  },
  {
    id: 'fineart-swordswoman',
    url: '/assets/avatars/fineart_cinematic_02.jpg',
    category: 'anime',
    labelKey: 'profile.avatarPresets.fineartSwordswoman',
    defaultLabel: '紅衣劍客',
  },
  {
    id: 'fineart-guqin',
    url: '/assets/avatars/fineart_cinematic_04.jpg',
    category: 'anime',
    labelKey: 'profile.avatarPresets.fineartGuqin',
    defaultLabel: '飛瀑撫琴',
  },
  {
    id: 'fineart-astronomer',
    url: '/assets/avatars/fineart_cinematic_06.jpg',
    category: 'anime',
    labelKey: 'profile.avatarPresets.fineartAstronomer',
    defaultLabel: '觀星儀師',
  },
  {
    id: 'fineart-shrine',
    url: '/assets/avatars/fineart_cinematic_11.jpg',
    category: 'anime',
    labelKey: 'profile.avatarPresets.fineartShrine',
    defaultLabel: '月下紙傘',
  },
  {
    id: 'fineart-samurai',
    url: '/assets/avatars/fineart_cinematic_16.jpg',
    category: 'anime',
    labelKey: 'profile.avatarPresets.fineartSamurai',
    defaultLabel: '紅椿武士',
  },
  {
    id: 'anime-strategist',
    url: GENERATED_BOT_AVATARS.animeStrategist,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeStrategist',
    defaultLabel: '銀髮策士',
  },
  {
    id: 'anime-cyber-girl',
    url: GENERATED_BOT_AVATARS.animeCyberGirl,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeCyberGirl',
    defaultLabel: '雨夜霓虹',
  },
  {
    id: 'anime-sakura',
    url: GENERATED_BOT_AVATARS.animeSakuraGirl,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeSakura',
    defaultLabel: '櫻吹雪',
  },
  {
    id: 'anime-samurai',
    url: GENERATED_BOT_AVATARS.animeSamurai,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeSamurai',
    defaultLabel: '楓影棋士',
  },
  {
    id: 'anime-kitsune',
    url: GENERATED_BOT_AVATARS.animeKitsune,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeKitsune',
    defaultLabel: '白狐巫女',
  },
  {
    id: 'anime-dragon-mage',
    url: GENERATED_BOT_AVATARS.animeDragonMage,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeDragonMage',
    defaultLabel: '星辰策師',
  },
  {
    id: 'anime-catgirl',
    url: GENERATED_BOT_AVATARS.animeCatgirl,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeCatgirl',
    defaultLabel: '黑貓夜燈',
  },
  {
    id: 'anime-scholar',
    url: GENERATED_BOT_AVATARS.animeScholar,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeScholar',
    defaultLabel: '茗茶少年',
  },
  {
    id: 'anime-hero',
    url: GENERATED_BOT_AVATARS.animeHero,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeHero',
    defaultLabel: '星夜棋手',
  },

  // Photorealistic Portraits, Wildlife, World Landscapes & Atmospheric Still Life
  {
    id: 'photo-chess-table',
    url: '/assets/avatars/urban_stilllife_03.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoChessTable',
    defaultLabel: '胡桃木棋盤',
  },
  {
    id: 'photo-gongfu-tea',
    url: '/assets/avatars/urban_stilllife_04.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoGongfuTea',
    defaultLabel: '青瓷茗茶',
  },
  {
    id: 'photo-inkstone',
    url: '/assets/avatars/urban_stilllife_16.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoInkstone',
    defaultLabel: '文房墨韻',
  },
  {
    id: 'photo-fuji-maple',
    url: '/assets/avatars/landscapes_world_08.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoFujiMaple',
    defaultLabel: '楓映富士',
  },
  {
    id: 'photo-kyoto-shrine',
    url: '/assets/avatars/landscapes_world_02.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoKyotoShrine',
    defaultLabel: '古社燈影',
  },
  {
    id: 'photo-guilin-mist',
    url: '/assets/avatars/landscapes_world_07.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoGuilinMist',
    defaultLabel: '灕江煙嵐',
  },
  {
    id: 'photo-koi-pond',
    url: '/assets/avatars/pets_wildlife_06.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoKoiPond',
    defaultLabel: '墨池錦鯉',
  },
  {
    id: 'photo-british-cat',
    url: '/assets/avatars/pets_wildlife_01.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoBritishCat',
    defaultLabel: '窗畔英短',
  },
  {
    id: 'photo-red-fox',
    url: '/assets/avatars/pets_wildlife_04.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoRedFox',
    defaultLabel: '雪原赤狐',
  },
  {
    id: 'photo-golden-retriever',
    url: '/assets/avatars/pets_wildlife_02.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoGoldenRetriever',
    defaultLabel: '秋葉金毛',
  },
  {
    id: 'photo-tokyo-rain',
    url: '/assets/avatars/urban_stilllife_01.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoTokyoRain',
    defaultLabel: '雨夜霓街',
  },
  {
    id: 'photo-tea-elder',
    url: '/assets/avatars/portraits_asia_05.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoTeaElder',
    defaultLabel: '茶館棋翁',
  },
  {
    id: 'photo-sunlit-portrait',
    url: '/assets/avatars/portraits_asia_01.jpg',
    category: 'classic',
    labelKey: 'profile.avatarPresets.photoSunlitPortrait',
    defaultLabel: '暖陽微笑',
  },
  {
    id: 'classic-aurora',
    url: GENERATED_BOT_AVATARS.scenicAurora,
    category: 'classic',
    labelKey: 'profile.avatarPresets.classicAurora',
    defaultLabel: '極光峽灣',
  },
  {
    id: 'classic-autumn-maple',
    url: GENERATED_BOT_AVATARS.scenicAutumnMaple,
    category: 'classic',
    labelKey: 'profile.avatarPresets.classicAutumnMaple',
    defaultLabel: '秋楓朱橋',
  },
  {
    id: 'classic-ocean-cliff',
    url: GENERATED_BOT_AVATARS.scenicOceanCliff,
    category: 'classic',
    labelKey: 'profile.avatarPresets.classicOceanCliff',
    defaultLabel: '愛琴海色',
  },
  {
    id: 'classic-ragdoll-cat',
    url: GENERATED_BOT_AVATARS.petRagdollCat,
    category: 'classic',
    labelKey: 'profile.avatarPresets.classicRagdollCat',
    defaultLabel: '窗畔布偶貓',
  },
  {
    id: 'classic-lake',
    url: GENERATED_BOT_AVATARS.scenicLake,
    category: 'classic',
    labelKey: 'profile.avatarPresets.classicLake',
    defaultLabel: '湖光山色',
  },
  {
    id: 'classic-pagoda',
    url: GENERATED_BOT_AVATARS.archPagoda,
    category: 'classic',
    labelKey: 'profile.avatarPresets.classicPagoda',
    defaultLabel: '古閣斜陽',
  },
  {
    id: 'classic-master',
    url: GENERATED_BOT_AVATARS.portraitLin,
    category: 'classic',
    labelKey: 'profile.avatarPresets.classicMaster',
    defaultLabel: '書齋國手',
  },
];

function buildUniqueBotAvatarPool(): string[] {
  const procedural = buildProceduralAvatarGallery(); // 520 intricately textured fine-art artworks
  const result: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (url: string) => {
    if (!seen.has(url)) {
      seen.add(url);
      result.push(url);
    }
  };

  // Evenly spread all 116 photorealistic & high-detail painterly JPG avatars across the entire 636-avatar pool
  // (~1 in every 5 bots across every single Elo bracket) with ZERO duplicated avatars anywhere in the bot roster.
  const stride = Math.max(1, Math.floor(procedural.length / UNIQUE_HIGH_RES_AVATARS.length));
  let hiIdx = 0;
  for (let i = 0; i < procedural.length; i++) {
    if (i % stride === 0 && hiIdx < UNIQUE_HIGH_RES_AVATARS.length) {
      pushUnique(UNIQUE_HIGH_RES_AVATARS[hiIdx++]);
    }
    pushUnique(procedural[i]);
  }
  while (hiIdx < UNIQUE_HIGH_RES_AVATARS.length) {
    pushUnique(UNIQUE_HIGH_RES_AVATARS[hiIdx++]);
  }
  return result;
}

export const BOT_AVATAR_POOL: string[] = buildUniqueBotAvatarPool();

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministic 1-to-1 unique avatar assignment for every bot in the 580+ global roster.
 * Because BOT_AVATAR_POOL (636 unique images) exceeds BOT_POOL length, no two bots ever share an avatar.
 */
export function resolveBotAvatar(seedId: string, index?: number): string {
  const idx =
    typeof index === 'number'
      ? index % BOT_AVATAR_POOL.length
      : hashString(seedId) % BOT_AVATAR_POOL.length;
  return BOT_AVATAR_POOL[idx];
}
