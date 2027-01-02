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
import tkZhugeLiangImg from '../assets/images/tk_zhuge_liang_1798861664887.jpg';
import tkZhaoYunImg from '../assets/images/tk_zhao_yun_1798861666125.jpg';
import tkGuanYuImg from '../assets/images/tk_guan_yu_1798861666796.jpg';
import tkZhouYuImg from '../assets/images/tk_zhou_yu_1798862605265.jpg';
import tkCaoCaoImg from '../assets/images/tk_cao_cao_1798862605934.jpg';
import tkDiaoChanImg from '../assets/images/tk_diao_chan_1798861667078.jpg';
import tkXiaoQiaoImg from '../assets/images/tk_xiao_qiao_1798861668253.jpg';
import tkDaQiaoImg from '../assets/images/tk_da_qiao_1798862606011.jpg';
import tkZhenJiImg from '../assets/images/tk_zhen_ji_1798862607205.jpg';
import tkHuangYueyingImg from '../assets/images/tk_huang_yueying_1798862608142.jpg';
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

export const THREE_KINGDOMS_AVATARS = {
  zhugeLiang: tkZhugeLiangImg,
  zhaoYun: tkZhaoYunImg,
  guanYu: tkGuanYuImg,
  zhouYu: tkZhouYuImg,
  caoCao: tkCaoCaoImg,
  diaoChan: tkDiaoChanImg,
  xiaoQiao: tkXiaoQiaoImg,
  daQiao: tkDaQiaoImg,
  zhenJi: tkZhenJiImg,
  huangYueying: tkHuangYueyingImg,
} as const;

const THREE_KINGDOMS_PRESET_URLS: readonly string[] = [
  THREE_KINGDOMS_AVATARS.zhugeLiang,
  THREE_KINGDOMS_AVATARS.zhaoYun,
  THREE_KINGDOMS_AVATARS.guanYu,
  THREE_KINGDOMS_AVATARS.zhouYu,
  THREE_KINGDOMS_AVATARS.caoCao,
  THREE_KINGDOMS_AVATARS.diaoChan,
  THREE_KINGDOMS_AVATARS.xiaoQiao,
  THREE_KINGDOMS_AVATARS.daQiao,
  THREE_KINGDOMS_AVATARS.zhenJi,
  THREE_KINGDOMS_AVATARS.huangYueying,
];

const HIGH_RES_AVATAR_SET = new Set<string>([
  ...UNIQUE_HIGH_RES_AVATARS,
  ...THREE_KINGDOMS_PRESET_URLS,
]);

/** Returns true if the avatar is one of the high-resolution photographic / painterly JPGs. */
export function isPhotorealisticAvatarUrl(url: string): boolean {
  return HIGH_RES_AVATAR_SET.has(url) || url.startsWith('/assets/avatars/');
}

export interface PresetAvatarItem {
  id: string;
  url: string;
  category: 'male' | 'female';
  labelKey: string;
  defaultLabel: string;
  subtitleKey: string;
  defaultSubtitle: string;
  taglineKey: string;
  defaultTagline: string;
}

/**
 * Default player preset avatar gallery featuring 10 iconic Three Kingdoms figures (5 male & 5 female).
 * Bot custom avatars in BOT_AVATAR_POOL remain completely separate and intact.
 */
export const PRESET_AVATAR_GALLERY: PresetAvatarItem[] = [
  // 5 Male Figures
  {
    id: 'tk-zhuge-liang',
    url: THREE_KINGDOMS_AVATARS.zhugeLiang,
    category: 'male',
    labelKey: 'profile.avatarPresets.tkZhugeLiang',
    defaultLabel: '諸葛亮',
    subtitleKey: 'profile.avatarPresetMeta.tkZhugeLiang.subtitle',
    defaultSubtitle: '臥龍策士',
    taglineKey: 'profile.avatarPresetMeta.tkZhugeLiang.tagline',
    defaultTagline: '深謀遠慮・全局算無遺策',
  },
  {
    id: 'tk-zhao-yun',
    url: THREE_KINGDOMS_AVATARS.zhaoYun,
    category: 'male',
    labelKey: 'profile.avatarPresets.tkZhaoYun',
    defaultLabel: '趙雲',
    subtitleKey: 'profile.avatarPresetMeta.tkZhaoYun.subtitle',
    defaultSubtitle: '銀鎧先鋒',
    taglineKey: 'profile.avatarPresetMeta.tkZhaoYun.tagline',
    defaultTagline: '孤膽突圍・攻守兼備無懈',
  },
  {
    id: 'tk-guan-yu',
    url: THREE_KINGDOMS_AVATARS.guanYu,
    category: 'male',
    labelKey: 'profile.avatarPresets.tkGuanYu',
    defaultLabel: '關羽',
    subtitleKey: 'profile.avatarPresetMeta.tkGuanYu.subtitle',
    defaultSubtitle: '威震武聖',
    taglineKey: 'profile.avatarPresetMeta.tkGuanYu.tagline',
    defaultTagline: '勢如破竹・堂堂正正壓境',
  },
  {
    id: 'tk-zhou-yu',
    url: THREE_KINGDOMS_AVATARS.zhouYu,
    category: 'male',
    labelKey: 'profile.avatarPresets.tkZhouYu',
    defaultLabel: '周瑜',
    subtitleKey: 'profile.avatarPresetMeta.tkZhouYu.subtitle',
    defaultSubtitle: '赤壁都督',
    taglineKey: 'profile.avatarPresetMeta.tkZhouYu.tagline',
    defaultTagline: '優雅奇襲・烈焰攻勢破局',
  },
  {
    id: 'tk-cao-cao',
    url: THREE_KINGDOMS_AVATARS.caoCao,
    category: 'male',
    labelKey: 'profile.avatarPresets.tkCaoCao',
    defaultLabel: '曹操',
    subtitleKey: 'profile.avatarPresetMeta.tkCaoCao.subtitle',
    defaultSubtitle: '亂世梟雄',
    taglineKey: 'profile.avatarPresetMeta.tkCaoCao.tagline',
    defaultTagline: '霸氣主導・步步進逼奪先',
  },
  // 5 Female Figures
  {
    id: 'tk-diao-chan',
    url: THREE_KINGDOMS_AVATARS.diaoChan,
    category: 'female',
    labelKey: 'profile.avatarPresets.tkDiaoChan',
    defaultLabel: '貂蟬',
    subtitleKey: 'profile.avatarPresetMeta.tkDiaoChan.subtitle',
    defaultSubtitle: '閉月奇謀',
    taglineKey: 'profile.avatarPresetMeta.tkDiaoChan.tagline',
    defaultTagline: '柔中帶剛・巧設陷阱逆轉',
  },
  {
    id: 'tk-da-qiao',
    url: THREE_KINGDOMS_AVATARS.daQiao,
    category: 'female',
    labelKey: 'profile.avatarPresets.tkDaQiao',
    defaultLabel: '大喬',
    subtitleKey: 'profile.avatarPresetMeta.tkDaQiao.subtitle',
    defaultSubtitle: '江東靜姝',
    taglineKey: 'profile.avatarPresetMeta.tkDaQiao.tagline',
    defaultTagline: '沉靜從容・以柔克剛守勢',
  },
  {
    id: 'tk-xiao-qiao',
    url: THREE_KINGDOMS_AVATARS.xiaoQiao,
    category: 'female',
    labelKey: 'profile.avatarPresets.tkXiaoQiao',
    defaultLabel: '小喬',
    subtitleKey: 'profile.avatarPresetMeta.tkXiaoQiao.subtitle',
    defaultSubtitle: '靈動芳華',
    taglineKey: 'profile.avatarPresetMeta.tkXiaoQiao.tagline',
    defaultTagline: '輕快靈巧・妙手出奇制勝',
  },
  {
    id: 'tk-zhen-ji',
    url: THREE_KINGDOMS_AVATARS.zhenJi,
    category: 'female',
    labelKey: 'profile.avatarPresets.tkZhenJi',
    defaultLabel: '甄姬',
    subtitleKey: 'profile.avatarPresetMeta.tkZhenJi.subtitle',
    defaultSubtitle: '洛神冰韻',
    taglineKey: 'profile.avatarPresetMeta.tkZhenJi.tagline',
    defaultTagline: '冷峻精準・滴水不漏控場',
  },
  {
    id: 'tk-huang-yueying',
    url: THREE_KINGDOMS_AVATARS.huangYueying,
    category: 'female',
    labelKey: 'profile.avatarPresets.tkHuangYueying',
    defaultLabel: '黃月英',
    subtitleKey: 'profile.avatarPresetMeta.tkHuangYueying.subtitle',
    defaultSubtitle: '奇巧才女',
    taglineKey: 'profile.avatarPresetMeta.tkHuangYueying.tagline',
    defaultTagline: '機巧佈局・出其不意巧勝',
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
 * Deterministic avatar assignment for the 580+ global roster:
 * - ~6% of bots naturally wear one of the default Three Kingdoms preset avatars (just like real players who pick defaults).
 * - All other bots keep their unique custom high-res / fine-art avatars from BOT_AVATAR_POOL.
 */
export function resolveBotAvatar(seedId: string, index?: number): string {
  const presetRoll = hashString(`${seedId}::tk-default-preset`) % 13;
  if (presetRoll === 0) {
    const pickIdx = hashString(`${seedId}::tk-pick`) % THREE_KINGDOMS_PRESET_URLS.length;
    return THREE_KINGDOMS_PRESET_URLS[pickIdx];
  }
  const idx =
    typeof index === 'number'
      ? index % BOT_AVATAR_POOL.length
      : hashString(seedId) % BOT_AVATAR_POOL.length;
  return BOT_AVATAR_POOL[idx];
}
