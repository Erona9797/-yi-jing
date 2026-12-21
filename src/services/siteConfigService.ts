import { doc, getDoc, setDoc } from 'firebase/firestore';
import { GAME_ORDER } from '../data/initialData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { BoardTheme, GameType, SiteConfig } from '../types';

export const ADMIN_EMAIL = 'azi814126@gmail.com';
const SITE_CONFIG_STORAGE_KEY = 'yijing_site_config_v1';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  siteName: '弈境',
  siteSubtitle: '單手執棋，寸土角逐 · 八大古今棋道對弈與複盤',
  sidebarTagline: '八藝對弈 · 執子論道',
  logoUrl: undefined,
  announcementEnabled: false,
  announcementText: '',
  seasonRules: [
    '八大棋種統一採用標準 ELO 積分公式，依雙方實力差動態加減分，各棋種積分與段位完全分開計算、互不混算。',
    '段位由低到高分為八階：初窺、布網、鎖局、破陣、奪帥、鬼才、塚虎、執棋者，每階細分一段、二段、三段（每 100 Elo 晉升一級）。',
    '對局棋譜會依棋類分類歸檔，可在各棋館專頁或個人檔案中隨時篩選複盤。',
  ],
  enabledGames: [...GAME_ORDER],
  defaultBoardTheme: 'rosewood',
};

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}

function normalizeSiteConfig(raw?: Partial<SiteConfig> | null): SiteConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_SITE_CONFIG;

  const validGames = Array.isArray(raw.enabledGames)
    ? raw.enabledGames.filter((g): g is GameType => GAME_ORDER.includes(g as GameType))
    : [];
  const enabledGames = validGames.length > 0 ? Array.from(new Set(validGames)) : [...GAME_ORDER];

  const rawRules = Array.isArray(raw.seasonRules)
    ? raw.seasonRules
        .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
        .map((r) => r.trim().slice(0, 180))
        .slice(0, 10)
    : [];
  const hasLegacyFixedEloRule = rawRules.some((r) => r.includes('+16 Elo'));
  const validRules = hasLegacyFixedEloRule ? DEFAULT_SITE_CONFIG.seasonRules : rawRules;

  const validTheme: BoardTheme =
    raw.defaultBoardTheme === 'kaya' || raw.defaultBoardTheme === 'walnut'
      ? raw.defaultBoardTheme
      : 'rosewood';

  return {
    siteName:
      typeof raw.siteName === 'string' && raw.siteName.trim().length > 0
        ? raw.siteName.trim().slice(0, 32)
        : DEFAULT_SITE_CONFIG.siteName,
    siteSubtitle:
      typeof raw.siteSubtitle === 'string' && raw.siteSubtitle.trim().length > 0
        ? raw.siteSubtitle
            .trim()
            .replace(/雙手落子/g, '單手執棋')
            .replace(/双手落子/g, '单手执棋')
            .slice(0, 120)
        : DEFAULT_SITE_CONFIG.siteSubtitle,
    sidebarTagline:
      typeof raw.sidebarTagline === 'string' && raw.sidebarTagline.trim().length > 0
        ? raw.sidebarTagline.trim().slice(0, 60)
        : DEFAULT_SITE_CONFIG.sidebarTagline,
    logoUrl:
      typeof raw.logoUrl === 'string' && raw.logoUrl.length > 0 && raw.logoUrl.length <= 350_000
        ? raw.logoUrl
        : undefined,
    announcementEnabled: Boolean(raw.announcementEnabled),
    announcementText:
      typeof raw.announcementText === 'string' ? raw.announcementText.trim().slice(0, 200) : '',
    seasonRules: validRules.length > 0 ? validRules : DEFAULT_SITE_CONFIG.seasonRules,
    enabledGames,
    defaultBoardTheme: validTheme,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
  };
}

export function loadLocalSiteConfig(): SiteConfig {
  if (typeof window === 'undefined') return DEFAULT_SITE_CONFIG;
  try {
    const raw = window.localStorage.getItem(SITE_CONFIG_STORAGE_KEY);
    if (raw) {
      return normalizeSiteConfig(JSON.parse(raw) as Partial<SiteConfig>);
    }
    // Migrate previously saved customLogoUrl from user settings if present
    const legacyRaw = window.localStorage.getItem('qiyuan_app_state_v2');
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as { settings?: { customLogoUrl?: string } };
      if (legacy.settings?.customLogoUrl) {
        return normalizeSiteConfig({ logoUrl: legacy.settings.customLogoUrl });
      }
    }
  } catch {
    // Ignore storage read error
  }
  return DEFAULT_SITE_CONFIG;
}

export function saveLocalSiteConfig(config: SiteConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SITE_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore quota error
  }
}

export async function fetchGlobalSiteConfig(): Promise<SiteConfig | null> {
  const path = 'siteConfig/global';
  try {
    const snap = await getDoc(doc(db, 'siteConfig', 'global'));
    if (!snap.exists()) return null;
    const normalized = normalizeSiteConfig(snap.data() as Partial<SiteConfig>);
    saveLocalSiteConfig(normalized);
    return normalized;
  } catch (error) {
    // Do not crash anonymous visitors if rules haven't been published yet; log structured info
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      return null;
    }
  }
}

export async function saveGlobalSiteConfig(config: SiteConfig): Promise<SiteConfig> {
  const normalized = normalizeSiteConfig(config);
  const now = new Date().toISOString();
  const payload: Record<string, unknown> = {
    siteName: normalized.siteName,
    siteSubtitle: normalized.siteSubtitle,
    sidebarTagline: normalized.sidebarTagline,
    logoUrl: normalized.logoUrl ?? '',
    announcementEnabled: normalized.announcementEnabled,
    announcementText: normalized.announcementText,
    seasonRules: normalized.seasonRules,
    enabledGames: normalized.enabledGames,
    defaultBoardTheme: normalized.defaultBoardTheme,
    updatedAt: now,
  };

  const finalConfig: SiteConfig = { ...normalized, updatedAt: now };
  saveLocalSiteConfig(finalConfig);

  const path = 'siteConfig/global';
  try {
    await setDoc(doc(db, 'siteConfig', 'global'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return finalConfig;
}
