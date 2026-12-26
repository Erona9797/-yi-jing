/**
 * Lightweight browser image preloader & decoded-cache tracker.
 *
 * Pre-fetches and decodes frequently seen assets (game board thumbnails,
 * brand logo, player avatar, matched opponent avatar) so UI transitions
 * render images instantaneously without visible pop-in.
 */

const LOADED_IMAGE_URLS = new Set<string>();
const IN_FLIGHT_PRELOADS = new Map<string, Promise<void>>();

export function markImageLoaded(src?: string | null): void {
  if (src) {
    LOADED_IMAGE_URLS.add(src);
  }
}

export function isImagePreloaded(src?: string | null): boolean {
  return Boolean(src && LOADED_IMAGE_URLS.has(src));
}

/**
 * Fetches and decodes an image into browser cache, resolving within `timeoutMs`
 * so callers (such as matchmaking reveal) never stall on slow networks.
 */
export function preloadImage(src?: string | null, timeoutMs = 450): Promise<void> {
  if (!src || typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve();
  }
  if (LOADED_IMAGE_URLS.has(src)) {
    return Promise.resolve();
  }

  let task = IN_FLIGHT_PRELOADS.get(src);
  if (!task) {
    task = new Promise<void>((resolve) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.decoding = 'async';

      const finish = (ok: boolean) => {
        if (ok) LOADED_IMAGE_URLS.add(src);
        IN_FLIGHT_PRELOADS.delete(src);
        resolve();
      };

      img.onload = () => {
        if (typeof img.decode === 'function') {
          img
            .decode()
            .then(() => finish(true))
            .catch(() => finish(true));
        } else {
          finish(true);
        }
      };
      img.onerror = () => finish(false);
      img.src = src;

      if (img.complete && img.naturalWidth > 0) {
        finish(true);
      }
    });
    IN_FLIGHT_PRELOADS.set(src, task);
  }

  if (timeoutMs <= 0) {
    return task;
  }

  return new Promise<void>((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve();
      }
    }, timeoutMs);

    void task.then(() => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve();
      }
    });
  });
}

/**
 * Schedules idle-priority background preloading for a list of image URLs
 * without contending with first paint or interactive frames.
 */
export function preloadImages(srcs: Array<string | null | undefined>): () => void {
  if (typeof window === 'undefined') return () => {};
  const unique = Array.from(
    new Set(srcs.filter((s): s is string => Boolean(s && !LOADED_IMAGE_URLS.has(s))))
  );
  if (unique.length === 0) return () => {};

  let cancelled = false;
  let idleId: number | null = null;
  let timerId: number | null = null;

  const start = () => {
    if (cancelled) return;
    for (const url of unique) {
      void preloadImage(url, 0);
    }
  };

  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };

  if (typeof win.requestIdleCallback === 'function') {
    idleId = win.requestIdleCallback(start, { timeout: 600 });
  } else {
    timerId = window.setTimeout(start, 80);
  }

  return () => {
    cancelled = true;
    if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
      win.cancelIdleCallback(idleId);
    }
    if (timerId !== null) {
      window.clearTimeout(timerId);
    }
  };
}
