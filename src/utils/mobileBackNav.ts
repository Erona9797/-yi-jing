import { useEffect, useRef } from 'react';

export type HistoryGuardKind = 'root' | 'guard' | 'legal';

interface YijingHistoryState {
  __yijingNav?: HistoryGuardKind;
  legalSlug?: string;
}

interface BackHandlerEntry {
  id: number;
  onBack: () => void;
}

const backHandlerStack: BackHandlerEntry[] = [];
let nextHandlerId = 1;
let activationListenerBound = false;

function getCurrentNavKind(): HistoryGuardKind | undefined {
  if (typeof window === 'undefined') return undefined;
  const st = window.history.state as YijingHistoryState | null;
  return st?.__yijingNav;
}

/**
 * Ensures there is an active browser history guard entry ahead of the root entry
 * so mobile hardware/gesture Back fires `popstate` inside the SPA instead of exiting.
 */
export function ensureHistoryGuard(): void {
  if (typeof window === 'undefined') return;
  const kind = getCurrentNavKind();
  if (kind === 'guard' || kind === 'legal') return;

  const url = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (kind !== 'root') {
    window.history.replaceState({ __yijingNav: 'root' } satisfies YijingHistoryState, '', url);
  }
  window.history.pushState({ __yijingNav: 'guard' } satisfies YijingHistoryState, '', url);
}

/**
 * Arms the browser history guard immediately and also re-checks on the first
 * real user interaction (satisfying Chrome's History Manipulation Intervention).
 */
export function initHistoryGuard(): void {
  if (typeof window === 'undefined') return;
  ensureHistoryGuard();
  if (activationListenerBound) return;
  activationListenerBound = true;

  const armOnFirstGesture = () => {
    ensureHistoryGuard();
    window.removeEventListener('pointerdown', armOnFirstGesture, true);
    window.removeEventListener('keydown', armOnFirstGesture, true);
  };
  window.addEventListener('pointerdown', armOnFirstGesture, { capture: true, passive: true });
  window.addEventListener('keydown', armOnFirstGesture, { capture: true, passive: true });
}

/**
 * Registers a LIFO back-button handler (for modals, drawers, chat rooms, spectate rooms).
 * Returns an unregister cleanup function.
 */
export function registerBackHandler(onBack: () => void): () => void {
  const id = nextHandlerId++;
  backHandlerStack.push({ id, onBack });
  ensureHistoryGuard();
  return () => {
    const idx = backHandlerStack.findIndex((entry) => entry.id === id);
    if (idx !== -1) {
      backHandlerStack.splice(idx, 1);
    }
  };
}

/**
 * Invokes and removes the topmost registered overlay/sub-view back handler, if any.
 */
export function popTopBackHandler(): boolean {
  const top = backHandlerStack.pop();
  if (!top) return false;
  top.onBack();
  return true;
}

export function hasActiveBackHandler(): boolean {
  return backHandlerStack.length > 0;
}

/**
 * React hook: while `active` is true, pressing the mobile/browser Back button
 * invokes `onBack` instead of navigating away or leaving the site.
 */
export function useBackHandler(active: boolean, onBack?: () => void): void {
  const callbackRef = useRef(onBack);
  callbackRef.current = onBack;

  useEffect(() => {
    if (!active || !callbackRef.current) return;
    return registerBackHandler(() => {
      callbackRef.current?.();
    });
  }, [active]);
}
