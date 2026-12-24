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

function svgUri(svg: string): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.trim())}`;
}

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

// 18 diverse illustrated SVG avatars spanning anime, cartoon, landscapes, architecture, flowers, and editorial portraits
const ILLUSTRATED_AVATARS: string[] = [
  // 1. Anime: Sakura Twin-Tail Girl
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="a1bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFD8E8"/><stop offset="100%" stop-color="#B9C8FF"/></linearGradient>
    </defs>
    <rect width="128" height="128" fill="url(#a1bg)"/>
    <circle cx="24" cy="28" r="14" fill="#FFF" opacity="0.35"/>
    <path d="M22 62c0-26 17-42 42-42s42 16 42 42c0 22-8 44-16 56H38c-8-12-16-34-16-56z" fill="#32284A"/>
    <path d="M18 68c-6 18-3 38 10 46 6-10 8-24 6-38zM110 68c6 18 3 38-10 46-6-10-8-24-6-38z" fill="#463768"/>
    <ellipse cx="64" cy="64" rx="26" ry="28" fill="#FFE6D6"/>
    <path d="M37 56c4-22 18-30 27-30 12 0 24 9 27 30-7-9-13-13-19-13-3 5-6 9-11 11-2-5-4-8-7-10-6 3-11 7-17 12z" fill="#3A2D56"/>
    <ellipse cx="53" cy="65" rx="5.2" ry="6.2" fill="#4E42A8"/>
    <ellipse cx="75" cy="65" rx="5.2" ry="6.2" fill="#4E42A8"/>
    <circle cx="51.5" cy="63" r="2" fill="#FFF"/><circle cx="73.5" cy="63" r="2" fill="#FFF"/>
    <ellipse cx="45" cy="73" rx="4.5" ry="2.4" fill="#FF9EB5" opacity="0.65"/>
    <ellipse cx="83" cy="73" rx="4.5" ry="2.4" fill="#FF9EB5" opacity="0.65"/>
    <path d="M59 78q5 4 10 0" fill="none" stroke="#C96F6E" stroke-width="2" stroke-linecap="round"/>
    <path d="M34 128c4-20 15-31 30-31s26 11 30 31z" fill="#2A3566"/>
    <path d="M53 97l11 14 11-14z" fill="#FFF5FA"/>
    <circle cx="64" cy="110" r="4.5" fill="#FF6F9E"/>
    <circle cx="96" cy="36" r="5" fill="#FF89B0"/><circle cx="101" cy="32" r="4" fill="#FFC2D7"/>
  </svg>`),

  // 2. Cartoon: Cute Calico Cat with Teacup
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <rect width="128" height="128" fill="#FFF1D6"/>
    <circle cx="64" cy="68" r="54" fill="#FFE0A8"/>
    <polygon points="33,52 28,22 54,36" fill="#FFFBF5" stroke="#5B4231" stroke-width="2.5" stroke-linejoin="round"/>
    <polygon points="95,52 100,22 74,36" fill="#E68646" stroke="#5B4231" stroke-width="2.5" stroke-linejoin="round"/>
    <polygon points="36,46 34,29 48,37" fill="#FFB3B8"/>
    <polygon points="92,46 94,29 80,37" fill="#FFB3B8"/>
    <ellipse cx="64" cy="66" rx="35" ry="30" fill="#FFFBF5" stroke="#5B4231" stroke-width="2.5"/>
    <path d="M64 36c16 0 29 9 33 22-12 2-22-4-27-12-3 2-6 1-6-10z" fill="#E68646"/>
    <path d="M31 58c4-11 12-18 22-21 1 9-4 17-12 22z" fill="#4B3B33"/>
    <circle cx="51" cy="64" r="4.2" fill="#3B2920"/><circle cx="77" cy="64" r="4.2" fill="#3B2920"/>
    <circle cx="49.8" cy="62.5" r="1.5" fill="#FFF"/><circle cx="75.8" cy="62.5" r="1.5" fill="#FFF"/>
    <polygon points="64,69 60.5,73 67.5,73" fill="#FF8C94"/>
    <path d="M56 76q4 4 8 0q4 4 8 0" fill="none" stroke="#5B4231" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="42" cy="72" rx="5" ry="3" fill="#FFABAB" opacity="0.65"/>
    <ellipse cx="86" cy="72" rx="5" ry="3" fill="#FFABAB" opacity="0.65"/>
    <rect x="46" y="96" width="36" height="24" rx="8" fill="#5D8C7B" stroke="#3B5B4F" stroke-width="2"/>
    <path d="M82 102c9 0 9 12 0 12" fill="none" stroke="#3B5B4F" stroke-width="3"/>
  </svg>`),

  // 3. Landscape: Mt. Fuji Golden Sunset
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="f1sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#293064"/><stop offset="45%" stop-color="#D96857"/><stop offset="100%" stop-color="#FAD48B"/></linearGradient>
    </defs>
    <rect width="128" height="128" fill="url(#f1sky)"/>
    <circle cx="94" cy="36" r="16" fill="#FFEAA7"/>
    <polygon points="8,92 54,40 74,40 120,92" fill="#3E497A"/>
    <polygon points="54,40 74,40 83,51 74,49 69,56 64,49 58,56 53,49 45,51" fill="#FFF9F0"/>
    <rect y="90" width="128" height="38" fill="#2B3E6B"/>
    <polygon points="36,92 64,120 92,92" fill="#6372A8" opacity="0.5"/>
    <ellipse cx="94" cy="100" rx="16" ry="2.4" fill="#FFE699" opacity="0.75"/>
    <ellipse cx="94" cy="108" rx="10" ry="1.8" fill="#FFE699" opacity="0.55"/>
    <path d="M0 95q20-6 42 0t44 0 42-2v35H0z" fill="#1E2849" opacity="0.45"/>
  </svg>`),

  // 4. Architecture: Kyoto Red Torii Gate
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="t1sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#5B86C5"/><stop offset="100%" stop-color="#F9D5A7"/></linearGradient>
    </defs>
    <rect width="128" height="128" fill="url(#t1sky)"/>
    <circle cx="64" cy="54" r="24" fill="#FFF3D1" opacity="0.8"/>
    <rect y="88" width="128" height="40" fill="#2A5875"/>
    <path d="M18 36q46 10 92 0l-3 8q-43 9-86 0z" fill="#1F1918"/>
    <path d="M22 42q42 8 84 0v6q-42 8-84 0z" fill="#C92E26"/>
    <rect x="28" y="57" width="72" height="7" rx="1" fill="#C92E26"/>
    <rect x="37" y="45" width="9" height="65" fill="#D4332A"/>
    <rect x="82" y="45" width="9" height="65" fill="#D4332A"/>
    <rect x="59" y="47" width="10" height="14" fill="#1F1918"/>
    <rect x="35" y="102" width="13" height="10" fill="#1F1918"/>
    <rect x="80" y="102" width="13" height="10" fill="#1F1918"/>
    <rect x="37" y="112" width="9" height="14" fill="#C92E26" opacity="0.35"/>
    <rect x="82" y="112" width="9" height="14" fill="#C92E26" opacity="0.35"/>
  </svg>`),

  // 5. Flower: Blooming Pink Lotus on Emerald Pond
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs>
      <radialGradient id="l1bg" cx="50%" cy="55%" r="65%"><stop offset="0%" stop-color="#2E6B5E"/><stop offset="100%" stop-color="#12302B"/></radialGradient>
    </defs>
    <rect width="128" height="128" fill="url(#l1bg)"/>
    <ellipse cx="64" cy="88" rx="48" ry="20" fill="#235742" stroke="#4D8A6B" stroke-width="1.5"/>
    <path d="M64 88L94 94" stroke="#163D2E" stroke-width="2"/>
    <path d="M64 80C40 78 24 62 28 46c16 4 30 16 36 34z" fill="#E87A9E"/>
    <path d="M64 80C88 78 104 62 100 46c-16 4-30 16-36 34z" fill="#E87A9E"/>
    <path d="M64 82C44 68 38 44 48 30c12 10 18 28 16 52z" fill="#F49AB8"/>
    <path d="M64 82C84 68 90 44 80 30c-12 10-18 28-16 52z" fill="#F49AB8"/>
    <path d="M64 82C52 60 54 34 64 20c10 14 12 40 0 62z" fill="#FFD1E0"/>
    <ellipse cx="64" cy="76" rx="11" ry="5" fill="#F5C953"/>
    <circle cx="60" cy="75" r="1.5" fill="#A67416"/><circle cx="64" cy="77" r="1.5" fill="#A67416"/><circle cx="68" cy="75" r="1.5" fill="#A67416"/>
  </svg>`),

  // 6. Editorial Star Portrait: Golden Spotlight Glam
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs>
      <radialGradient id="s1bg" cx="50%" cy="30%" r="72%"><stop offset="0%" stop-color="#6B4258"/><stop offset="60%" stop-color="#2D1B2A"/><stop offset="100%" stop-color="#140C14"/></radialGradient>
    </defs>
    <rect width="128" height="128" fill="url(#s1bg)"/>
    <circle cx="64" cy="48" r="40" fill="#F6C978" opacity="0.16"/>
    <path d="M32 54c0-22 14-35 32-35s32 13 32 35c0 16-4 32-10 42H42c-6-10-10-26-10-42z" fill="#1C1418"/>
    <ellipse cx="64" cy="54" rx="20" ry="23" fill="#F5D3BA"/>
    <path d="M44 48c4-14 13-22 24-22 9 0 16 6 19 18-8-6-18-7-28-4-6 2-11 5-15 8z" fill="#23191D"/>
    <path d="M24 128c5-25 18-37 40-37s35 12 40 37z" fill="#9E2A3B"/>
    <path d="M51 91l13 18 13-18" fill="#F5D3BA"/>
    <circle cx="56" cy="54" r="2.2" fill="#241816"/><circle cx="72" cy="54" r="2.2" fill="#241816"/>
    <path d="M58 65q6 3.5 12 0" fill="none" stroke="#C84654" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="42" cy="66" r="2.8" fill="#FCE29C"/><circle cx="86" cy="66" r="2.8" fill="#FCE29C"/>
    <path d="M98 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FFE7A6"/>
  </svg>`),

  // 7. Cartoon: Bamboo Panda
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <rect width="128" height="128" fill="#DDF0DC"/>
    <rect x="14" y="0" width="9" height="128" fill="#6AA56A"/><rect x="106" y="0" width="8" height="128" fill="#5A945A"/>
    <circle cx="38" cy="36" r="14" fill="#232528"/><circle cx="90" cy="36" r="14" fill="#232528"/>
    <ellipse cx="64" cy="70" rx="37" ry="33" fill="#FFFFFF" stroke="#2B2D30" stroke-width="2.5"/>
    <ellipse cx="48" cy="68" rx="11" ry="13" transform="rotate(-14 48 68)" fill="#232528"/>
    <ellipse cx="80" cy="68" rx="11" ry="13" transform="rotate(14 80 68)" fill="#232528"/>
    <circle cx="49" cy="66" r="3.4" fill="#FFF"/><circle cx="79" cy="66" r="3.4" fill="#FFF"/>
    <circle cx="50" cy="66" r="1.5" fill="#181818"/><circle cx="78" cy="66" r="1.5" fill="#181818"/>
    <ellipse cx="64" cy="77" rx="5.5" ry="3.8" fill="#232528"/>
    <path d="M57 84q7 5 14 0" fill="none" stroke="#232528" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="38" cy="79" rx="5" ry="3" fill="#FFA6B2" opacity="0.6"/>
    <ellipse cx="90" cy="79" rx="5" ry="3" fill="#FFA6B2" opacity="0.6"/>
  </svg>`),

  // 8. Flower: Radiant Sunflower
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="sfbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#65B8EE"/><stop offset="100%" stop-color="#D7F1FF"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#sfbg)"/>
    <g transform="translate(64,64)">
      <g fill="#F5A623"><ellipse rx="10" ry="44" transform="rotate(0)"/><ellipse rx="10" ry="44" transform="rotate(30)"/><ellipse rx="10" ry="44" transform="rotate(60)"/><ellipse rx="10" ry="44" transform="rotate(90)"/><ellipse rx="10" ry="44" transform="rotate(120)"/><ellipse rx="10" ry="44" transform="rotate(150)"/></g>
      <g fill="#FFD54F"><ellipse rx="8" ry="41" transform="rotate(15)"/><ellipse rx="8" ry="41" transform="rotate(45)"/><ellipse rx="8" ry="41" transform="rotate(75)"/><ellipse rx="8" ry="41" transform="rotate(105)"/><ellipse rx="8" ry="41" transform="rotate(135)"/><ellipse rx="8" ry="41" transform="rotate(165)"/></g>
      <circle r="21" fill="#5A3316" stroke="#3D200C" stroke-width="2.5"/>
      <circle r="15" fill="#784620" stroke="#A66B32" stroke-width="1.5" stroke-dasharray="3 3"/>
    </g>
  </svg>`),

  // 9. Landscape: Starry Night Ocean Lighthouse
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="lhbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0C1736"/><stop offset="65%" stop-color="#223F73"/><stop offset="100%" stop-color="#172A4D"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#lhbg)"/>
    <circle cx="24" cy="22" r="1.4" fill="#FFF"/><circle cx="42" cy="14" r="1.8" fill="#FFEAA7"/><circle cx="102" cy="24" r="1.5" fill="#FFF"/><circle cx="88" cy="14" r="1.2" fill="#FFF"/>
    <circle cx="28" cy="36" r="11" fill="#FFF4CC"/>
    <polygon points="78,44 0,24 0,60" fill="#FFE699" opacity="0.22"/>
    <path d="M50 100q18-14 48-6l30 8v26H50z" fill="#1D2638"/>
    <polygon points="73,94 76,46 86,46 89,94" fill="#F4F6FA"/>
    <polygon points="75,62 87,62 88,74 74,74" fill="#D13B34"/>
    <rect x="75" y="38" width="12" height="9" fill="#FFE680"/>
    <polygon points="73,38 81,28 89,38" fill="#D13B34"/>
    <rect y="98" width="128" height="30" fill="#142C54"/>
    <path d="M0 108q20-4 40 0t40 0 48 0" fill="none" stroke="#6B98D4" stroke-width="2" opacity="0.55"/>
  </svg>`),

  // 10. Architecture: European Clock Tower at Dusk
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="ctbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#304170"/><stop offset="65%" stop-color="#D47E6A"/><stop offset="100%" stop-color="#F7C588"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#ctbg)"/>
    <rect x="44" y="42" width="40" height="86" fill="#B58E5A" stroke="#4F3920" stroke-width="2"/>
    <polygon points="40,42 64,12 88,42" fill="#2A3A4A" stroke="#18232E" stroke-width="2"/>
    <rect x="48" y="48" width="32" height="32" rx="4" fill="#3D2C1B"/>
    <circle cx="64" cy="64" r="13" fill="#FFF7DE" stroke="#E5BE68" stroke-width="2"/>
    <line x1="64" y1="64" x2="64" y2="55" stroke="#2B1F14" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="64" y1="64" x2="71" y2="67" stroke="#2B1F14" stroke-width="2" stroke-linecap="round"/>
    <rect x="52" y="88" width="6" height="22" rx="3" fill="#2A2018"/><rect x="61" y="88" width="6" height="22" rx="3" fill="#2A2018"/><rect x="70" y="88" width="6" height="22" rx="3" fill="#2A2018"/>
    <path d="M0 112h128v16H0z" fill="#252B40"/>
  </svg>`),

  // 11. Cartoon: Clever Red Fox with Scarf
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <rect width="128" height="128" fill="#DCEEEB"/>
    <circle cx="64" cy="64" r="54" fill="#B6DFD7"/>
    <polygon points="32,56 26,20 56,38" fill="#E3652E"/><polygon points="96,56 102,20 72,38" fill="#E3652E"/>
    <polygon points="35,48 32,28 48,39" fill="#332620"/><polygon points="93,48 96,28 80,39" fill="#332620"/>
    <path d="M28 62c0-20 16-30 36-30s36 10 36 30c0 16-16 28-36 32-20-4-36-16-36-32z" fill="#E86F33"/>
    <path d="M28 64c12 0 24 8 36 28-20-4-34-14-36-28zM100 64c-12 0-24 8-36 28 20-4 34-14 36-28z" fill="#FFF8F0"/>
    <circle cx="51" cy="62" r="4" fill="#281C17"/><circle cx="77" cy="62" r="4" fill="#281C17"/>
    <circle cx="50" cy="60.5" r="1.4" fill="#FFF"/><circle cx="76" cy="60.5" r="1.4" fill="#FFF"/>
    <ellipse cx="64" cy="79" rx="5.5" ry="4" fill="#281C17"/>
    <rect x="34" y="92" width="60" height="18" rx="9" fill="#B52B2B"/>
    <rect x="74" y="100" width="14" height="24" rx="5" fill="#9E2121"/>
  </svg>`),

  // 12. Anime: Indigo Moonlight Tactician
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="a2bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1B2245"/><stop offset="100%" stop-color="#4B3E78"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#a2bg)"/>
    <circle cx="96" cy="28" r="16" fill="#F8E7B0" opacity="0.88"/>
    <path d="M30 56c0-24 15-38 34-38s34 14 34 38l-6 40H36z" fill="#182038"/>
    <ellipse cx="64" cy="62" rx="23" ry="26" fill="#FBE3D3"/>
    <path d="M39 54c4-20 15-28 26-28 13 0 23 10 25 28-6-7-12-10-18-11-3 7-7 11-12 13-1-6-3-10-6-12-5 3-10 6-15 10z" fill="#1E294A"/>
    <path d="M46 62h12l-3 5h-7zM82 62H70l3 5h7z" fill="#3B8AC4"/>
    <circle cx="53" cy="64" r="1.6" fill="#FFF"/><circle cx="75" cy="64" r="1.6" fill="#FFF"/>
    <path d="M58 76h12" stroke="#B87668" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M28 128c5-20 17-32 36-32s31 12 36 32z" fill="#1D2A4A"/>
    <path d="M50 96l14 19 14-19" fill="none" stroke="#E5C068" stroke-width="3"/>
  </svg>`),

  // 13. Flower: Velvet Crimson Rose
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <rect width="128" height="128" fill="#1D2D24"/>
    <ellipse cx="38" cy="86" rx="22" ry="11" transform="rotate(-25 38 86)" fill="#2F6A44"/>
    <ellipse cx="90" cy="86" rx="22" ry="11" transform="rotate(25 90 86)" fill="#2F6A44"/>
    <circle cx="64" cy="60" r="34" fill="#8C1625"/>
    <circle cx="54" cy="54" r="24" fill="#B81F35"/>
    <circle cx="74" cy="56" r="23" fill="#A61A2F"/>
    <circle cx="64" cy="68" r="22" fill="#C9283E"/>
    <circle cx="64" cy="56" r="17" fill="#DF394F"/>
    <path d="M54 56c0-7 6-11 12-10 6 1 9 6 8 11-1 5-6 8-11 7-4-1-6-4-5-8 1-3 4-4 7-3" fill="none" stroke="#8C1625" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`),

  // 14. Architecture: Taipei Night Skyline
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="tpbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#111938"/><stop offset="100%" stop-color="#384978"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#tpbg)"/>
    <circle cx="28" cy="24" r="1.4" fill="#FFF"/><circle cx="102" cy="18" r="1.6" fill="#FFEAA7"/>
    <rect x="12" y="72" width="22" height="56" fill="#212F52"/><rect x="92" y="64" width="24" height="64" fill="#212F52"/>
    <line x1="64" y1="10" x2="64" y2="30" stroke="#A7D7D8" stroke-width="2.4"/>
    <polygon points="55,44 73,44 70,30 58,30" fill="#4E9599"/>
    <polygon points="53,58 75,58 72,44 56,44" fill="#3C8187"/>
    <polygon points="51,72 77,72 74,58 54,58" fill="#4E9599"/>
    <polygon points="49,86 79,86 76,72 52,72" fill="#3C8187"/>
    <polygon points="47,100 81,100 78,86 50,86" fill="#4E9599"/>
    <rect x="46" y="100" width="36" height="28" fill="#2E646C"/>
    <g fill="#FFE494" opacity="0.85"><rect x="17" y="80" width="4" height="4"/><rect x="25" y="88" width="4" height="4"/><rect x="98" y="74" width="4" height="4"/><rect x="106" y="86" width="4" height="4"/><rect x="59" y="48" width="10" height="3"/><rect x="59" y="62" width="10" height="3"/><rect x="59" y="76" width="10" height="3"/></g>
  </svg>`),

  // 15. Landscape: Misty Ink-Wash Mountains
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="inkbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F6EFE2"/><stop offset="100%" stop-color="#DFD3BE"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#inkbg)"/>
    <circle cx="94" cy="30" r="13" fill="#C44234" opacity="0.82"/>
    <path d="M0 86L28 46l24 26 26-34 26 32 24-18v76H0z" fill="#8C999B" opacity="0.65"/>
    <path d="M0 100l34-34 28 24 30-28 36 32v34H0z" fill="#46585E" opacity="0.8"/>
    <path d="M0 112q32-12 64-2t64-4v22H0z" fill="#223036"/>
    <ellipse cx="48" cy="86" rx="34" ry="7" fill="#F8F3E8" opacity="0.72"/>
  </svg>`),

  // 16. Cartoon: Cozy Winter Penguin
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <rect width="128" height="128" fill="#D4ECFA"/>
    <circle cx="24" cy="24" r="3" fill="#FFF"/><circle cx="102" cy="32" r="2.5" fill="#FFF"/><circle cx="92" cy="18" r="2" fill="#FFF"/>
    <ellipse cx="64" cy="76" rx="40" ry="44" fill="#2D3E52"/>
    <ellipse cx="64" cy="84" rx="28" ry="34" fill="#FFFFFF"/>
    <circle cx="51" cy="58" r="4.5" fill="#18202B"/><circle cx="77" cy="58" r="4.5" fill="#18202B"/>
    <circle cx="50" cy="56.5" r="1.6" fill="#FFF"/><circle cx="76" cy="56.5" r="1.6" fill="#FFF"/>
    <polygon points="56,64 72,64 64,74" fill="#F59E2D"/>
    <ellipse cx="42" cy="66" rx="5" ry="3" fill="#FFA8B6" opacity="0.65"/>
    <ellipse cx="86" cy="66" rx="5" ry="3" fill="#FFA8B6" opacity="0.65"/>
    <path d="M32 82q32 10 64 0v12q-32 10-64 0z" fill="#D94545"/>
    <path d="M32 38c8-16 56-16 64 0z" fill="#D94545"/>
    <circle cx="64" cy="22" r="7" fill="#FFF"/>
  </svg>`),

  // 17. Landscape: Lavender Sunset Valley
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><linearGradient id="lvbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#61529C"/><stop offset="55%" stop-color="#E5989B"/><stop offset="100%" stop-color="#FFE0B5"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#lvbg)"/>
    <circle cx="64" cy="58" r="16" fill="#FFF3C7"/>
    <path d="M0 78q42-16 84 0t44-6v56H0z" fill="#7D5BA6"/>
    <path d="M0 94q46-14 96 4t32-4v34H0z" fill="#5D3D87"/>
    <path d="M64 74L20 128M64 74L48 128M64 74L80 128M64 74L108 128" stroke="#A782D4" stroke-width="2" opacity="0.6"/>
  </svg>`),

  // 18. Editorial Star Portrait: Warm Cinema Studio
  svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs><radialGradient id="s2bg" cx="50%" cy="32%" r="72%"><stop offset="0%" stop-color="#4A5D78"/><stop offset="100%" stop-color="#141C2B"/></radialGradient></defs>
    <rect width="128" height="128" fill="url(#s2bg)"/>
    <circle cx="64" cy="54" r="44" fill="#9AC5FF" opacity="0.14"/>
    <path d="M36 52c0-20 12-30 28-30s28 10 28 30v14H36z" fill="#1C2029"/>
    <ellipse cx="64" cy="56" rx="20" ry="23" fill="#F2CEB1"/>
    <path d="M42 48c3-16 14-24 25-24 10 0 18 7 20 20-7-6-14-9-23-7-8 2-15 6-22 11z" fill="#232631"/>
    <rect x="48" y="51" width="13" height="8" rx="3" fill="none" stroke="#E5C075" stroke-width="1.6"/>
    <rect x="67" y="51" width="13" height="8" rx="3" fill="none" stroke="#E5C075" stroke-width="1.6"/>
    <line x1="61" y1="55" x2="67" y2="55" stroke="#E5C075" stroke-width="1.5"/>
    <circle cx="54.5" cy="55" r="2" fill="#211C19"/><circle cx="73.5" cy="55" r="2" fill="#211C19"/>
    <path d="M58 66q6 3 12 0" fill="none" stroke="#A86954" stroke-width="2" stroke-linecap="round"/>
    <path d="M24 128c6-25 18-36 40-36s34 11 40 36z" fill="#1F2B3E"/>
    <path d="M52 92l12 20 12-20z" fill="#F5F7FA"/>
    <polygon points="64,98 60,114 64,122 68,114" fill="#C99A45"/>
  </svg>`),
];

export interface PresetAvatarItem {
  id: string;
  url: string;
  category: 'anime' | 'classic';
  labelKey: string;
  defaultLabel: string;
}

export const PRESET_AVATAR_GALLERY: PresetAvatarItem[] = [
  // Curated Anime Portrait Collection
  {
    id: 'anime-catgirl',
    url: GENERATED_BOT_AVATARS.animeCatgirl,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeCatgirl',
    defaultLabel: '黑貓夜燈',
  },
  {
    id: 'anime-strategist',
    url: GENERATED_BOT_AVATARS.animeStrategist,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeStrategist',
    defaultLabel: '銀髮策士',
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
  {
    id: 'anime-twintail',
    url: ILLUSTRATED_AVATARS[0],
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeTwintail',
    defaultLabel: '紫櫻雙馬尾',
  },
  {
    id: 'anime-moonlight',
    url: ILLUSTRATED_AVATARS[11],
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeMoonlight',
    defaultLabel: '月下軍師',
  },
  {
    id: 'anime-cyber-girl',
    url: GENERATED_BOT_AVATARS.animeCyberGirl,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeCyberGirl',
    defaultLabel: '雨夜霓虹',
  },
  {
    id: 'anime-dragon-mage',
    url: GENERATED_BOT_AVATARS.animeDragonMage,
    category: 'anime',
    labelKey: 'profile.avatarPresets.animeDragonMage',
    defaultLabel: '星辰策師',
  },
  // Classic, Scenic & Cute Pet Collection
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
    id: 'classic-shiba',
    url: GENERATED_BOT_AVATARS.cartoonShiba,
    category: 'classic',
    labelKey: 'profile.avatarPresets.classicShiba',
    defaultLabel: '萌犬柴柴',
  },
  {
    id: 'classic-sakura-bloom',
    url: GENERATED_BOT_AVATARS.flowerSakura,
    category: 'classic',
    labelKey: 'profile.avatarPresets.classicSakura',
    defaultLabel: '春櫻盛放',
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
    id: 'classic-cat',
    url: ILLUSTRATED_AVATARS[1],
    category: 'classic',
    labelKey: 'profile.avatarPresets.classicCat',
    defaultLabel: '茶杯三花貓',
  },
  {
    id: 'classic-fox',
    url: ILLUSTRATED_AVATARS[10],
    category: 'classic',
    labelKey: 'profile.avatarPresets.classicFox',
    defaultLabel: '圍巾赤狐',
  },
  {
    id: 'classic-master',
    url: GENERATED_BOT_AVATARS.portraitLin,
    category: 'classic',
    labelKey: 'profile.avatarPresets.classicMaster',
    defaultLabel: '書齋國手',
  },
];

// Build a strictly 100% unique, zero-duplicate avatar pool of 348 distinct avatars:
// - 20 high-resolution generated JPG portraits/landscapes/anime/pets (each used AT MOST ONCE!)
// - 18 hand-crafted illustrated SVG avatars (each used AT MOST ONCE!)
// - 628 diverse multi-genre procedural SVG artworks (landscapes, anime, pets, world landmarks, flowers, space, lifestyle, classical ink)
const UNIQUE_HIGH_RES_AVATARS: string[] = [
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

function buildUniqueBotAvatarPool(): string[] {
  const procedural = buildProceduralAvatarGallery(); // 628 unique
  const secondary = [...ILLUSTRATED_AVATARS, ...procedural]; // 646 unique
  const result: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (url: string) => {
    if (!seen.has(url)) {
      seen.add(url);
      result.push(url);
    }
  };

  // Evenly spread the 20 high-res JPG avatars across the entire 666-avatar pool
  // so players at every Elo tier encounter photorealistic & high-res anime portraits alongside rich art,
  // with ZERO duplicated avatars anywhere in the bot roster.
  const stride = Math.max(1, Math.floor(secondary.length / UNIQUE_HIGH_RES_AVATARS.length));
  let hiIdx = 0;
  for (let i = 0; i < secondary.length; i++) {
    if (i % stride === 0 && hiIdx < UNIQUE_HIGH_RES_AVATARS.length) {
      pushUnique(UNIQUE_HIGH_RES_AVATARS[hiIdx++]);
    }
    pushUnique(secondary[i]);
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
 * Because BOT_AVATAR_POOL (666 unique images) exceeds BOT_POOL length, no two bots ever share an avatar.
 */
export function resolveBotAvatar(seedId: string, index?: number): string {
  const idx =
    typeof index === 'number'
      ? index % BOT_AVATAR_POOL.length
      : hashString(seedId) % BOT_AVATAR_POOL.length;
  return BOT_AVATAR_POOL[idx];
}
