import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase';

export type NicknameAvailability = 'available' | 'taken' | 'invalid';

export type ClaimNicknameResult =
  | { ok: true; normalizedName: string }
  | { ok: false; code: 'invalid' | 'taken' | 'error' };

const MAX_NICKNAME_LENGTH = 40;
/**
 * Grace window protecting brand-new signups whose /usernames reservation was just
 * written moments before /users/{uid} and /publicProfiles/{uid} finish writing.
 */
const STALE_ORPHAN_GRACE_MS = 2 * 60 * 1000;

interface UsernameReservationDoc {
  uid?: string;
  name?: string;
  nameLower?: string;
  createdAt?: string;
  updatedAt?: string;
  claimedAt?: Timestamp | null;
}

/**
 * Collapses repeated whitespace, trims ends, and caps length to 40 chars.
 */
export function normalizeNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, MAX_NICKNAME_LENGTH);
}

/**
 * Canonical case- and width-insensitive form (NFKC + lowercase) used for
 * global uniqueness comparisons and publicProfiles.nameLower.
 */
export function normalizeNicknameLower(raw: string): string {
  return normalizeNickname(raw).normalize('NFKC').toLowerCase().slice(0, MAX_NICKNAME_LENGTH);
}

/**
 * Deterministic fallback hash if SubtleCrypto is unavailable in a non-secure context.
 * Produces an alphanumeric+underscore ID matching Firestore's isValidId pattern.
 */
function fallbackHashHex(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x6c62272e;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `fb_${part1}${part2}_${input.length}`;
}

/**
 * Hashes the canonical lowercase nickname into a 64-char SHA-256 hex doc ID
 * so CJK, Unicode, and spaced names always pass Firestore ID validation.
 */
export async function hashNicknameKey(raw: string): Promise<string> {
  const canonical = normalizeNicknameLower(raw);
  if (!canonical) return '';
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const bytes = new TextEncoder().encode(canonical);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const view = new Uint8Array(digest);
      let hex = '';
      for (let i = 0; i < view.length; i++) {
        hex += view[i].toString(16).padStart(2, '0');
      }
      return hex;
    }
  } catch {
    // Fall back below if subtle crypto fails
  }
  return fallbackHashHex(canonical);
}

function isPermissionDeniedError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const code = 'code' in err ? String((err as { code?: string }).code) : '';
  return code === 'permission-denied' || code.includes('permission-denied');
}

function getReservationTimestampMs(data: UsernameReservationDoc): number {
  if (data.claimedAt && typeof data.claimedAt.toMillis === 'function') {
    return data.claimedAt.toMillis();
  }
  const parsed = Date.parse(String(data.updatedAt || data.createdAt || ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Determines whether an existing /usernames reservation held by `ownerUid` is stale
 * (the previous holder already renamed to a different name, or their account was deleted/purged).
 */
async function isReservationStale(
  reservation: UsernameReservationDoc,
  targetLower: string
): Promise<boolean> {
  const ownerUid = String(reservation.uid ?? '').trim();
  if (!ownerUid) return true;

  try {
    const profileSnap = await getDoc(doc(db, 'publicProfiles', ownerUid));
    if (profileSnap.exists()) {
      const activeLower = normalizeNicknameLower(
        String((profileSnap.data() as { nameLower?: string; name?: string })?.nameLower ||
          (profileSnap.data() as { name?: string })?.name ||
          '')
      );
      // Owner already renamed to a different name -> old name is immediately free
      return Boolean(activeLower && activeLower !== targetLower);
    }

    // No publicProfile: also check legacy leaderboard before treating as deleted
    const lbSnap = await getDoc(doc(db, 'leaderboard', ownerUid));
    if (lbSnap.exists()) {
      const lbLower = normalizeNicknameLower(
        String((lbSnap.data() as { name?: string })?.name || '')
      );
      return Boolean(lbLower && lbLower !== targetLower);
    }

    // Neither publicProfiles nor leaderboard exists: only treat as deleted after signup grace window
    const tsMs = getReservationTimestampMs(reservation);
    return tsMs > 0 && Date.now() - tsMs > STALE_ORPHAN_GRACE_MS;
  } catch {
    // Cannot verify while unauthenticated or offline; err on the side of preventing duplicates
    return false;
  }
}

/**
 * Checks publicProfiles (and legacy leaderboard entries) for any OTHER active user
 * already holding the same canonical name.
 */
async function isTakenByActiveAccount(
  normalizedName: string,
  nameLower: string,
  currentUid?: string
): Promise<boolean> {
  if (!nameLower) return false;

  // 1. Primary indexed check on /publicProfiles.nameLower
  try {
    const q = query(
      collection(db, 'publicProfiles'),
      where('nameLower', '==', nameLower),
      limit(5)
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      if (!currentUid || d.id !== currentUid) {
        return true;
      }
    }
  } catch {
    // Expected when unauthenticated (pre-signup) or offline
    return false;
  }

  // 2. Exact-match check on legacy /leaderboard for older accounts that haven't logged in recently
  try {
    const lbQuery = query(
      collection(db, 'leaderboard'),
      where('name', '==', normalizedName),
      limit(5)
    );
    const lbSnap = await getDocs(lbQuery);
    for (const d of lbSnap.docs) {
      if (!currentUid || d.id !== currentUid) {
        const entryLower = normalizeNicknameLower(
          String((d.data() as { name?: string })?.name || '')
        );
        if (entryLower === nameLower) {
          return true;
        }
      }
    }
  } catch {
    // Ignore if leaderboard is inaccessible
  }

  return false;
}

/**
 * Checks whether a nickname is available globally (case- & fullwidth-insensitive).
 * Safe to call both before sign-in (via /usernames/{key} get) and after sign-in
 * (checks /usernames/{key}, /publicProfiles, and legacy /leaderboard, while ignoring
 * stale reservations whose prior owner already renamed or deleted their account).
 */
export async function checkNicknameAvailability(
  rawName: string,
  currentUid?: string
): Promise<NicknameAvailability> {
  const normalized = normalizeNickname(rawName);
  if (!normalized) return 'invalid';

  const nameLower = normalizeNicknameLower(normalized);
  const key = await hashNicknameKey(normalized);

  // 1. Fast O(1) lookup in /usernames/{key} (works pre-signup and post-signup)
  if (key) {
    try {
      const snap = await getDoc(doc(db, 'usernames', key));
      if (snap.exists()) {
        const data = snap.data() as UsernameReservationDoc;
        const ownerUid = String(data?.uid ?? '');
        if (!currentUid || ownerUid !== currentUid) {
          // If signed in, verify the owner still actively uses this name on the platform
          if (currentUid) {
            const stale = await isReservationStale(data, nameLower);
            if (!stale) {
              return 'taken';
            }
          } else {
            return 'taken';
          }
        }
      }
    } catch (err) {
      // If rules aren't published yet, fall through to active accounts check
      if (!isPermissionDeniedError(err)) {
        // Offline / transient network errors shouldn't falsely block the UI
      }
    }
  }

  // 2. When signed in, also verify against publicProfiles & legacy leaderboard
  if (currentUid) {
    const activeTaken = await isTakenByActiveAccount(normalized, nameLower, currentUid);
    if (activeTaken) {
      return 'taken';
    }
  }

  return 'available';
}

const TAKEN_SENTINEL = '__YIJING_NICKNAME_TAKEN__';

/**
 * Cleans up any leftover /usernames reservations owned by `uid` other than `keepKey`
 * so renamed accounts never leave orphaned locked names behind.
 */
async function sweepOtherReservationsForUser(uid: string, keepKey: string): Promise<void> {
  if (!uid) return;
  try {
    const q = query(collection(db, 'usernames'), where('uid', '==', uid), limit(25));
    const snap = await getDocs(q);
    const staleRefs = snap.docs.filter((d) => d.id !== keepKey).map((d) => d.ref);
    if (staleRefs.length === 0) return;
    const batch = writeBatch(db);
    for (const ref of staleRefs) {
      batch.delete(ref);
    }
    await batch.commit();
  } catch {
    // Graceful no-op if /usernames list rules aren't yet published
  }
}

/**
 * Atomically claims a globally unique nickname for `uid`, releasing `rawOldName`
 * inside the same Firestore transaction when renaming (and reclaiming any stale
 * reservation whose former owner already renamed or deleted their account).
 */
export async function claimUniqueNickname(
  uid: string,
  rawNewName: string,
  rawOldName?: string
): Promise<ClaimNicknameResult> {
  const normalizedName = normalizeNickname(rawNewName);
  if (!uid || !normalizedName) {
    return { ok: false, code: 'invalid' };
  }

  const newLower = normalizeNicknameLower(normalizedName);
  const oldLower = rawOldName ? normalizeNicknameLower(rawOldName) : '';

  // 1. Check active accounts first (publicProfiles + legacy leaderboard) so duplicates
  //    are always rejected even for legacy users or before updated rules are published.
  const takenByActive = await isTakenByActiveAccount(normalizedName, newLower, uid);
  if (takenByActive) {
    return { ok: false, code: 'taken' };
  }

  const newKey = await hashNicknameKey(normalizedName);
  const oldKey = oldLower && oldLower !== newLower ? await hashNicknameKey(rawOldName!) : '';
  if (!newKey) {
    return { ok: false, code: 'invalid' };
  }

  // 2. Atomic Firestore transaction on /usernames/{newKey} (and optional /usernames/{oldKey})
  try {
    await runTransaction(db, async (tx) => {
      const newRef = doc(db, 'usernames', newKey);
      const oldRef = oldKey ? doc(db, 'usernames', oldKey) : null;

      // Firestore transactions require all reads before any writes
      const newSnap = await tx.get(newRef);
      const oldSnap = oldRef ? await tx.get(oldRef) : null;

      let reclaimingStale = false;
      if (newSnap.exists()) {
        const existingData = newSnap.data() as UsernameReservationDoc;
        const ownerUid = String(existingData?.uid ?? '');
        if (ownerUid && ownerUid !== uid) {
          // Verify inside transaction whether the previous owner actually renamed or deleted
          const prevProfileSnap = await tx.get(doc(db, 'publicProfiles', ownerUid));
          if (prevProfileSnap.exists()) {
            const prevActiveLower = normalizeNicknameLower(
              String(
                (prevProfileSnap.data() as { nameLower?: string; name?: string })?.nameLower ||
                  (prevProfileSnap.data() as { name?: string })?.name ||
                  ''
              )
            );
            if (!prevActiveLower || prevActiveLower === newLower) {
              throw new Error(TAKEN_SENTINEL);
            }
            reclaimingStale = true;
          } else {
            const tsMs = getReservationTimestampMs(existingData);
            if (tsMs === 0 || Date.now() - tsMs <= STALE_ORPHAN_GRACE_MS) {
              throw new Error(TAKEN_SENTINEL);
            }
            reclaimingStale = true;
          }
        }
      }

      const now = new Date().toISOString();
      const existingCreatedAt =
        newSnap.exists() && !reclaimingStale
          ? String((newSnap.data() as UsernameReservationDoc)?.createdAt || now)
          : now;

      tx.set(newRef, {
        uid,
        name: normalizedName,
        nameLower: newLower,
        createdAt: existingCreatedAt,
        updatedAt: now,
        claimedAt: serverTimestamp(),
      });

      if (oldRef && oldSnap && oldSnap.exists()) {
        const oldOwnerUid = String((oldSnap.data() as UsernameReservationDoc)?.uid ?? '');
        if (oldOwnerUid === uid) {
          tx.delete(oldRef);
        }
      }
    });

    // Sweep any additional historical /usernames reservations still pointing to this uid
    void sweepOtherReservationsForUser(uid, newKey);

    return { ok: true, normalizedName };
  } catch (err) {
    if (err instanceof Error && err.message === TAKEN_SENTINEL) {
      return { ok: false, code: 'taken' };
    }
    if (isPermissionDeniedError(err)) {
      // Double-check whether /usernames/{newKey} actually exists and belongs to someone else
      try {
        const verifySnap = await getDoc(doc(db, 'usernames', newKey));
        if (verifySnap.exists()) {
          const ownerUid = String((verifySnap.data() as UsernameReservationDoc)?.uid ?? '');
          if (ownerUid && ownerUid !== uid) {
            return { ok: false, code: 'taken' };
          }
        }
      } catch {
        // /usernames collection rules are not published yet; Step 1 active-account check succeeded
      }
      return { ok: true, normalizedName };
    }
    console.warn('[Yijing] Failed to claim unique nickname:', err);
    return { ok: false, code: 'error' };
  }
}

/**
 * Ensures a brand-new account (e.g., first Google sign-in) always receives a
 * globally unique nickname by cleanly appending a short suffix if needed.
 */
export async function ensureUniqueNicknameForUser(
  uid: string,
  preferredName: string
): Promise<string> {
  const base = normalizeNickname(preferredName) || `棋手_${uid.slice(0, 4)}`;

  const firstTry = await claimUniqueNickname(uid, base);
  if (firstTry.ok) {
    return firstTry.normalizedName;
  }

  const uidTag = uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toLowerCase() || '1001';
  const candidates: string[] = [
    `${base.slice(0, MAX_NICKNAME_LENGTH - uidTag.length - 1)}_${uidTag}`,
  ];
  for (let i = 2; i <= 9; i++) {
    const suffix = `_${i}`;
    candidates.push(`${base.slice(0, MAX_NICKNAME_LENGTH - suffix.length)}${suffix}`);
  }
  const randomSuffix = `_${Math.random().toString(36).slice(2, 6)}`;
  candidates.push(`${base.slice(0, MAX_NICKNAME_LENGTH - randomSuffix.length)}${randomSuffix}`);

  for (const candidate of candidates) {
    const res = await claimUniqueNickname(uid, candidate);
    if (res.ok) {
      return res.normalizedName;
    }
  }

  return `${base.slice(0, MAX_NICKNAME_LENGTH - uidTag.length - 1)}_${uidTag}`;
}

/**
 * Releases a single nickname reservation by name when an account is deleted or purged.
 * Silently ignores missing documents or unmigrated rules.
 */
export async function releaseNicknameByName(rawName?: string | null): Promise<void> {
  if (!rawName || !normalizeNickname(rawName)) return;
  try {
    const key = await hashNicknameKey(rawName);
    if (!key) return;
    await deleteDoc(doc(db, 'usernames', key));
  } catch {
    // Ignore if document doesn't exist or rules aren't published yet
  }
}

/**
 * Releases EVERY nickname reservation associated with `uid` (both via indexed uid query
 * and via explicit fallback hashes of all known names) so account deletion or purge
 * immediately frees the name(s) for anyone else on the platform.
 */
export async function releaseAllNicknamesForUser(
  uid: string,
  knownNames: readonly (string | null | undefined)[] = []
): Promise<number> {
  let released = 0;
  const deletedKeys = new Set<string>();

  // 1. Indexed query sweep of all /usernames docs owned by uid
  if (uid) {
    try {
      const q = query(collection(db, 'usernames'), where('uid', '==', uid), limit(50));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const batch = writeBatch(db);
        for (const d of snap.docs) {
          batch.delete(d.ref);
          deletedKeys.add(d.id);
        }
        await batch.commit();
        released += snap.docs.length;
      }
    } catch {
      // Fall back to per-name deletion below if list rule isn't published yet
    }
  }

  // 2. Direct key deletion for every known name not already removed in Step 1
  for (const raw of knownNames) {
    if (!raw || !normalizeNickname(raw)) continue;
    const key = await hashNicknameKey(raw);
    if (!key || deletedKeys.has(key)) continue;
    deletedKeys.add(key);
    try {
      await deleteDoc(doc(db, 'usernames', key));
      released += 1;
    } catch {
      // Ignore if document doesn't exist
    }
  }

  return released;
}
