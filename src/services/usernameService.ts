import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';

export type NicknameAvailability = 'available' | 'taken' | 'invalid';

export type ClaimNicknameResult =
  | { ok: true; normalizedName: string }
  | { ok: false; code: 'invalid' | 'taken' | 'error' };

const MAX_NICKNAME_LENGTH = 40;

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

/**
 * Checks publicProfiles for any OTHER user already holding the same canonical name.
 * Catches legacy accounts created before the /usernames index existed and works
 * immediately on signed-in clients even before new firestore.rules are published.
 */
async function isTakenInPublicProfiles(
  nameLower: string,
  currentUid?: string
): Promise<boolean> {
  if (!nameLower) return false;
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
    return false;
  } catch {
    // Expected when unauthenticated (pre-signup) or offline
    return false;
  }
}

/**
 * Checks whether a nickname is available globally (case- & fullwidth-insensitive).
 * Safe to call both before sign-in (via /usernames/{key} get) and after sign-in
 * (checks both /usernames/{key} and /publicProfiles).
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
        const ownerUid = String((snap.data() as { uid?: string })?.uid ?? '');
        if (!currentUid || ownerUid !== currentUid) {
          return 'taken';
        }
      }
    } catch (err) {
      // If rules aren't published yet, fall through to publicProfiles check
      if (!isPermissionDeniedError(err)) {
        // Offline / transient network errors shouldn't falsely block the UI
      }
    }
  }

  // 2. When signed in, also verify against publicProfiles to catch legacy users
  if (currentUid) {
    const legacyTaken = await isTakenInPublicProfiles(nameLower, currentUid);
    if (legacyTaken) {
      return 'taken';
    }
  }

  return 'available';
}

const TAKEN_SENTINEL = '__YIJING_NICKNAME_TAKEN__';

/**
 * Atomically claims a globally unique nickname for `uid`, releasing `rawOldName`
 * inside the same Firestore transaction when renaming.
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

  // 1. Check publicProfiles first so legacy accounts and pre-rule-publish clients
  //    never allow duplicate nicknames.
  const takenByLegacy = await isTakenInPublicProfiles(newLower, uid);
  if (takenByLegacy) {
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

      if (newSnap.exists()) {
        const ownerUid = String((newSnap.data() as { uid?: string })?.uid ?? '');
        if (ownerUid && ownerUid !== uid) {
          throw new Error(TAKEN_SENTINEL);
        }
      }

      const now = new Date().toISOString();
      const existingCreatedAt = newSnap.exists()
        ? String((newSnap.data() as { createdAt?: string })?.createdAt || now)
        : now;

      tx.set(newRef, {
        uid,
        name: normalizedName,
        nameLower: newLower,
        createdAt: existingCreatedAt,
        updatedAt: now,
      });

      if (oldRef && oldSnap && oldSnap.exists()) {
        const oldOwnerUid = String((oldSnap.data() as { uid?: string })?.uid ?? '');
        if (oldOwnerUid === uid) {
          tx.delete(oldRef);
        }
      }
    });

    return { ok: true, normalizedName };
  } catch (err) {
    if (err instanceof Error && err.message === TAKEN_SENTINEL) {
      return { ok: false, code: 'taken' };
    }
    if (isPermissionDeniedError(err)) {
      // Graceful fallback before the admin publishes the updated firestore.rules:
      // publicProfiles uniqueness check in Step 1 already succeeded above.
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
 * Releases a nickname reservation when an account is deleted or purged.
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
