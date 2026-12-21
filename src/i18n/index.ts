import i18n, { type TOptions } from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { AppLanguage } from '../types';

import zhTW from '../locales/zh-TW.json';
import zhCN from '../locales/zh-CN.json';
import en from '../locales/en.json';
import es from '../locales/es.json';
import ru from '../locales/ru.json';
import de from '../locales/de.json';
import fr from '../locales/fr.json';
import ja from '../locales/ja.json';
import ko from '../locales/ko.json';
import vi from '../locales/vi.json';

export const LANGUAGE_STORAGE_KEY = 'yijing_language_v1';
export const DEFAULT_LANGUAGE: AppLanguage = 'zh-TW';

export interface LanguageOption {
  code: AppLanguage;
  nativeName: string;
  englishName: string;
  shortTag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'zh-TW', nativeName: '繁體中文', englishName: 'Traditional Chinese', shortTag: '繁中' },
  { code: 'zh-CN', nativeName: '简体中文', englishName: 'Simplified Chinese', shortTag: '简中' },
  { code: 'en', nativeName: 'English', englishName: 'English', shortTag: 'EN' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', shortTag: 'ES' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', shortTag: 'RU' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', shortTag: 'DE' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', shortTag: 'FR' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', shortTag: '日本語' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', shortTag: '한국어' },
  { code: 'vi', nativeName: 'Tiếng Việt', englishName: 'Vietnamese', shortTag: 'VI' },
];

export const LOCALE_RESOURCES: Record<AppLanguage, Record<string, unknown>> = {
  'zh-TW': zhTW,
  'zh-CN': zhCN,
  en,
  es,
  ru,
  de,
  fr,
  ja,
  ko,
  vi,
};

const SUPPORTED_CODE_SET = new Set<string>(SUPPORTED_LANGUAGES.map((l) => l.code));

export function isSupportedLanguage(code: unknown): code is AppLanguage {
  return typeof code === 'string' && SUPPORTED_CODE_SET.has(code);
}

const NATIONALITY_DEFAULT_LANGUAGE_MAP: Record<string, AppLanguage> = {
  TW: 'zh-TW',
  HK: 'zh-TW',
  MO: 'zh-TW',
  CN: 'zh-CN',
  JP: 'ja',
  KR: 'ko',
  VN: 'vi',
  FR: 'fr',
  BE: 'fr',
  DE: 'de',
  AT: 'de',
  CH: 'de',
  ES: 'es',
  MX: 'es',
  AR: 'es',
  CO: 'es',
  CL: 'es',
  PE: 'es',
  RU: 'ru',
  BY: 'ru',
  KZ: 'ru',
  US: 'en',
  CA: 'en',
  GB: 'en',
  AU: 'en',
  NZ: 'en',
  SG: 'en',
};

/**
 * Resolves the default app language based on the nationality selected at registration.
 * Falls back to English ('en') whenever the country's language is not supported.
 */
export function resolveDefaultLanguageByNationality(nationality?: string | null): AppLanguage {
  if (!nationality) return 'en';
  const code = nationality.trim().toUpperCase();
  return NATIONALITY_DEFAULT_LANGUAGE_MAP[code] ?? 'en';
}

/**
 * Safely reads a nested string value from a locale dictionary by dot-delimited semantic key.
 */
function lookupNestedString(dict: Record<string, unknown>, key: string): string | null {
  if (!key) return null;
  const parts = key.split('.');
  let current: unknown = dict;
  for (const part of parts) {
    if (!current || typeof current !== 'object' || !(part in (current as Record<string, unknown>))) {
      return null;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' && current.trim().length > 0 ? current : null;
}

/**
 * Applies lightweight {{variable}} interpolation when falling back to master dictionaries.
 */
function interpolateTemplate(template: string, params?: Record<string, unknown>): string {
  if (!params) return template;
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, token: string) => {
    const val = params[token];
    return val === undefined || val === null ? '' : String(val);
  });
}

/**
 * Resolves a fallback string from zh-TW (Master Source) and en when a key is temporarily
 * missing or empty in the active language so the UI never displays blank text or raw key codes.
 */
export function resolveFallbackCopy(
  key: string,
  activeLang?: string,
  defaultValue?: string,
  params?: Record<string, unknown>
): string {
  const order: AppLanguage[] =
    activeLang === 'zh-TW' || activeLang === 'zh-CN' ? ['zh-TW', 'en'] : ['en', 'zh-TW'];

  for (const lang of order) {
    const found = lookupNestedString(LOCALE_RESOURCES[lang], key);
    if (found) {
      return interpolateTemplate(found, params);
    }
  }

  if (typeof defaultValue === 'string' && defaultValue.trim().length > 0 && defaultValue !== key) {
    return interpolateTemplate(defaultValue, params);
  }

  // Last-resort safeguard: never return an empty string or raw dotted path
  const tail = key.split('.').filter(Boolean).pop() ?? '';
  if (!tail) return '—';
  return tail
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
}

export function getInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
  try {
    const direct = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isSupportedLanguage(direct)) return direct;

    const rawState = window.localStorage.getItem('qiyuan_app_state_v2');
    if (rawState) {
      const parsed = JSON.parse(rawState) as { settings?: { language?: unknown } };
      if (isSupportedLanguage(parsed?.settings?.language)) {
        return parsed.settings.language;
      }
    }
  } catch {
    // Ignore storage read issues
  }
  return DEFAULT_LANGUAGE;
}

const initialLng = getInitialLanguage();

void i18n.use(initReactI18next).init({
  resources: {
    'zh-TW': { translation: zhTW },
    'zh-CN': { translation: zhCN },
    en: { translation: en },
    es: { translation: es },
    ru: { translation: ru },
    de: { translation: de },
    fr: { translation: fr },
    ja: { translation: ja },
    ko: { translation: ko },
    vi: { translation: vi },
  },
  lng: initialLng,
  fallbackLng: {
    'zh-CN': ['zh-TW', 'en'],
    'zh-TW': ['en'],
    default: ['en', 'zh-TW'],
  },
  returnEmptyString: false,
  returnNull: false,
  interpolation: {
    escapeValue: false,
  },
  parseMissingKeyHandler: (key: string, defaultValue?: string) =>
    resolveFallbackCopy(key, i18n.language, defaultValue),
});

/**
 * Guarded translation helper for non-React utilities and direct calls.
 * Guarantees automatic fallback to en.json / zh-TW.json and never returns empty text or raw keys.
 */
export function t(key: string, options?: TOptions): string {
  const raw = options ? i18n.t(key, options) : i18n.t(key);
  if (typeof raw === 'string' && raw.trim().length > 0 && raw !== key) {
    return raw;
  }
  const defaultVal =
    options && typeof options === 'object' && 'defaultValue' in options
      ? String(options.defaultValue ?? '')
      : undefined;
  return resolveFallbackCopy(
    key,
    i18n.language,
    defaultVal,
    options as Record<string, unknown> | undefined
  );
}

if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLng;
}

export function applyAppLanguage(lang: AppLanguage) {
  const safeLang = isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;
  if (i18n.language !== safeLang) {
    void i18n.changeLanguage(safeLang);
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = safeLang;
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, safeLang);
    } catch {
      // Ignore storage write issues
    }
  }
}

export default i18n;
