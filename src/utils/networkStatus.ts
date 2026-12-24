/**
 * Online/offline network detection helpers used to ensure online matchmaking
 * (including human-like opponents) NEVER succeeds while the player is offline.
 */

export function isBrowserOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

/**
 * Verifies real internet reachability beyond `navigator.onLine` (catches Wi-Fi
 * connected without internet and PWA Service Worker cached responses).
 * Returns `false` immediately if `navigator.onLine === false`, or if a
 * cache-busted cross-origin probe to Firestore fails with a network error.
 */
export async function verifyOnlineConnectivity(timeoutMs = 4000): Promise<boolean> {
  if (!isBrowserOnline()) return false;
  if (typeof fetch !== 'function') return true;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer =
    controller && typeof window !== 'undefined'
      ? window.setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    await fetch(`https://firestore.googleapis.com/?ping=${Date.now()}`, {
      method: 'GET',
      mode: 'no-cors',
      cache: 'no-store',
      signal: controller?.signal,
    });
    return isBrowserOnline();
  } catch (err) {
    // AbortError may simply indicate a slow mobile network; trust navigator.onLine in that case.
    if (err instanceof Error && err.name === 'AbortError') {
      return isBrowserOnline();
    }
    // Network TypeError ("Failed to fetch") means genuinely offline / unreachable.
    return false;
  } finally {
    if (timer !== null && typeof window !== 'undefined') {
      window.clearTimeout(timer);
    }
  }
}
