/**
 * Truthful match duration and timestamp formatting helpers.
 * Supports zh-TW, zh-CN, en, ja, ko, vi, ru, es, fr, de.
 */

function normalizeLang(lang?: string): string {
  const raw = (lang || 'zh-TW').toLowerCase();
  if (raw.startsWith('zh-cn') || raw.startsWith('zh-hans')) return 'zh-CN';
  if (raw.startsWith('zh')) return 'zh-TW';
  if (raw.startsWith('ja')) return 'ja';
  if (raw.startsWith('ko')) return 'ko';
  if (raw.startsWith('vi')) return 'vi';
  if (raw.startsWith('ru')) return 'ru';
  if (raw.startsWith('es')) return 'es';
  if (raw.startsWith('fr')) return 'fr';
  if (raw.startsWith('de')) return 'de';
  return 'en';
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Formats an exact match duration in seconds without rounding up short matches to "1分鐘".
 * Examples (zh-TW): "42秒", "2分15秒", "2分", "1時05分"
 */
export function formatExactDuration(totalSeconds: number, lang?: string): string {
  const secs = Math.max(1, Math.round(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const l = normalizeLang(lang);
  const hours = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const rem = secs % 60;

  if (l === 'zh-TW' || l === 'zh-CN') {
    const hrUnit = l === 'zh-CN' ? '时' : '時';
    if (hours > 0) return `${hours}${hrUnit}${pad2(mins)}分`;
    if (mins > 0) return rem > 0 ? `${mins}分${pad2(rem)}秒` : `${mins}分`;
    return `${rem}秒`;
  }
  if (l === 'ja') {
    if (hours > 0) return `${hours}時間${pad2(mins)}分`;
    if (mins > 0) return rem > 0 ? `${mins}分${pad2(rem)}秒` : `${mins}分`;
    return `${rem}秒`;
  }
  if (l === 'ko') {
    if (hours > 0) return `${hours}시간 ${pad2(mins)}분`;
    if (mins > 0) return rem > 0 ? `${mins}분 ${pad2(rem)}초` : `${mins}분`;
    return `${rem}초`;
  }
  if (l === 'ru') {
    if (hours > 0) return `${hours}ч ${pad2(mins)}м`;
    if (mins > 0) return rem > 0 ? `${mins}м ${pad2(rem)}с` : `${mins}м`;
    return `${rem}с`;
  }
  if (hours > 0) return `${hours}h ${pad2(mins)}m`;
  if (mins > 0) return rem > 0 ? `${mins}m ${pad2(rem)}s` : `${mins}m`;
  return `${rem}s`;
}

/**
 * Formats an ISO match timestamp into a truthful human-readable date/time.
 * Today: "今天 14:23" / "Today 14:23"
 * Same year: "05/12 14:23"
 * Earlier year: "2025/05/12 14:23"
 * Falls back to legacy date string if createdAt is unavailable.
 */
export function formatMatchTimestamp(
  createdAt?: string,
  fallbackDate?: string,
  lang?: string
): string {
  if (!createdAt) return fallbackDate || '';
  const ts = Date.parse(createdAt);
  if (!Number.isFinite(ts)) return fallbackDate || '';

  const d = new Date(ts);
  const now = new Date();
  const l = normalizeLang(lang);
  const hhmm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  if (isSameDay) {
    const todayMap: Record<string, string> = {
      'zh-TW': '今天',
      'zh-CN': '今天',
      ja: '今日',
      ko: '오늘',
      vi: 'Hôm nay',
      ru: 'Сегодня',
      es: 'Hoy',
      fr: "Aujourd'hui",
      de: 'Heute',
      en: 'Today',
    };
    return `${todayMap[l] || 'Today'} ${hhmm}`;
  }

  const mmdd = `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}`;
  if (d.getFullYear() === now.getFullYear()) {
    return `${mmdd} ${hhmm}`;
  }
  return `${d.getFullYear()}/${mmdd} ${hhmm}`;
}

/**
 * Computes real elapsed relative time from an ISO timestamp.
 * Falls back to exact formatted timestamp after 7 days or fallbackText if createdAt is missing.
 */
export function formatRelativeTime(
  createdAt?: string,
  fallbackText?: string,
  lang?: string
): string {
  if (!createdAt) return fallbackText || '';
  const ts = Date.parse(createdAt);
  if (!Number.isFinite(ts)) return fallbackText || '';

  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  const l = normalizeLang(lang);

  if (diffSec < 60) {
    const justNowMap: Record<string, string> = {
      'zh-TW': '剛剛',
      'zh-CN': '刚刚',
      ja: 'たった今',
      ko: '방금 전',
      vi: 'Vừa xong',
      ru: 'Только что',
      es: 'Ahora mismo',
      fr: "À l'instant",
      de: 'Gerade eben',
      en: 'Just now',
    };
    return justNowMap[l] || 'Just now';
  }

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    if (l === 'zh-TW') return `${diffMin} 分鐘前`;
    if (l === 'zh-CN') return `${diffMin} 分钟前`;
    if (l === 'ja') return `${diffMin}分前`;
    if (l === 'ko') return `${diffMin}분 전`;
    if (l === 'vi') return `${diffMin} phút trước`;
    if (l === 'ru') return `${diffMin} мин назад`;
    if (l === 'es') return `hace ${diffMin} min`;
    if (l === 'fr') return `il y a ${diffMin} min`;
    if (l === 'de') return `vor ${diffMin} Min.`;
    return `${diffMin}m ago`;
  }

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    if (l === 'zh-TW') return `${diffHr} 小時前`;
    if (l === 'zh-CN') return `${diffHr} 小时前`;
    if (l === 'ja') return `${diffHr}時間前`;
    if (l === 'ko') return `${diffHr}시간 전`;
    if (l === 'vi') return `${diffHr} giờ trước`;
    if (l === 'ru') return `${diffHr} ч назад`;
    if (l === 'es') return `hace ${diffHr} h`;
    if (l === 'fr') return `il y a ${diffHr} h`;
    if (l === 'de') return `vor ${diffHr} Std.`;
    return `${diffHr}h ago`;
  }

  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) {
    if (l === 'zh-TW') return `${diffDay} 天前`;
    if (l === 'zh-CN') return `${diffDay} 天前`;
    if (l === 'ja') return `${diffDay}日前`;
    if (l === 'ko') return `${diffDay}일 전`;
    if (l === 'vi') return `${diffDay} ngày trước`;
    if (l === 'ru') return `${diffDay} дн назад`;
    if (l === 'es') return `hace ${diffDay} d`;
    if (l === 'fr') return `il y a ${diffDay} j`;
    if (l === 'de') return `vor ${diffDay} T.`;
    return `${diffDay}d ago`;
  }

  return formatMatchTimestamp(createdAt, fallbackText, lang);
}
