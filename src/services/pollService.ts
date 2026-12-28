import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { PollStatus, PollVote, SitePoll } from '../types';
import { isPermissionDeniedError } from './socialService';

const VOTED_CACHE_PREFIX = 'yijing_voted_polls_v1_';

function loadLocalVotedPollIds(uid: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(`${VOTED_CACHE_PREFIX}${uid}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string'));
    }
  } catch {
    // Ignore storage read errors
  }
  return new Set();
}

export function markLocalPollVoted(uid: string, pollId: string): void {
  try {
    const set = loadLocalVotedPollIds(uid);
    set.add(pollId);
    const trimmed = Array.from(set).slice(-100);
    window.localStorage.setItem(`${VOTED_CACHE_PREFIX}${uid}`, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

export function isLocallyMarkedPollVoted(uid: string, pollId: string): boolean {
  return loadLocalVotedPollIds(uid).has(pollId);
}

function normalizePoll(id: string, raw: Record<string, unknown>): SitePoll | null {
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  const options = Array.isArray(raw.options)
    ? raw.options.filter((opt): opt is string => typeof opt === 'string' && opt.trim().length > 0)
    : [];
  if (!title || options.length < 2) return null;

  const status: PollStatus = raw.status === 'closed' ? 'closed' : 'active';
  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt;

  const imageUrls = Array.isArray(raw.imageUrls)
    ? raw.imageUrls
        .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        .slice(0, 3)
    : [];

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : id,
    title,
    description:
      typeof raw.description === 'string' && raw.description.trim()
        ? raw.description.trim()
        : undefined,
    imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
    options,
    allowMultiple: raw.allowMultiple === true,
    status,
    createdByUid: typeof raw.createdByUid === 'string' ? raw.createdByUid : '',
    createdAt,
    updatedAt,
    closedAt:
      typeof raw.closedAt === 'string' && raw.closedAt.trim() ? raw.closedAt.trim() : undefined,
  };
}

function normalizePollVote(voterUid: string, raw: Record<string, unknown>): PollVote | null {
  const indices = Array.isArray(raw.optionIndices)
    ? raw.optionIndices.filter(
        (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0
      )
    : [];
  if (indices.length === 0) return null;

  return {
    uid: typeof raw.uid === 'string' && raw.uid.trim() ? raw.uid.trim() : voterUid,
    pollId: typeof raw.pollId === 'string' ? raw.pollId : '',
    voterName:
      typeof raw.voterName === 'string' && raw.voterName.trim() ? raw.voterName.trim() : '棋友',
    optionIndices: Array.from(new Set(indices)).sort((a, b) => a - b),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  };
}

function sortPollsNewestFirst(polls: SitePoll[]): SitePoll[] {
  return [...polls].sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'active' ? -1 : 1;
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export async function createAndPublishPollByAdmin(params: {
  title: string;
  description?: string;
  imageUrls?: string[];
  options: string[];
  allowMultiple: boolean;
  createdByUid: string;
}): Promise<
  | { ok: true; poll: SitePoll }
  | { ok: false; code: 'permission_denied' | 'invalid' | 'error'; message?: string }
> {
  const cleanTitle = params.title.trim().slice(0, 80);
  const cleanDescription = (params.description ?? '').trim().slice(0, 300);
  const cleanImageUrls = (params.imageUrls ?? [])
    .filter((u): u is string => typeof u === 'string' && u.trim().length > 0 && u.length <= 280000)
    .slice(0, 3);
  const cleanOptions = params.options
    .map((o) => o.trim().slice(0, 60))
    .filter((o) => o.length > 0)
    .slice(0, 6);

  if (!cleanTitle || cleanOptions.length < 2) {
    return { ok: false, code: 'invalid' };
  }

  const now = new Date().toISOString();
  const pollId = `poll_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const payload: Record<string, unknown> = {
    id: pollId,
    title: cleanTitle,
    options: cleanOptions,
    allowMultiple: Boolean(params.allowMultiple),
    status: 'active' as PollStatus,
    createdByUid: params.createdByUid,
    createdAt: now,
    updatedAt: now,
  };
  if (cleanDescription) {
    payload.description = cleanDescription;
  }
  if (cleanImageUrls.length > 0) {
    payload.imageUrls = cleanImageUrls;
  }

  try {
    await setDoc(doc(db, 'polls', pollId), payload);
    const poll: SitePoll = {
      id: pollId,
      title: cleanTitle,
      description: cleanDescription || undefined,
      imageUrls: cleanImageUrls.length > 0 ? cleanImageUrls : undefined,
      options: cleanOptions,
      allowMultiple: Boolean(params.allowMultiple),
      status: 'active',
      createdByUid: params.createdByUid,
      createdAt: now,
      updatedAt: now,
    };
    return { ok: true, poll };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      return { ok: false, code: 'permission_denied' };
    }
    console.warn('[pollService] createAndPublishPollByAdmin failed:', err);
    return {
      ok: false,
      code: 'error',
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function setPollStatusByAdmin(
  pollId: string,
  status: PollStatus
): Promise<{ ok: boolean; code?: 'permission_denied' | 'error' }> {
  const now = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'polls', pollId), {
      status,
      updatedAt: now,
      closedAt: status === 'closed' ? now : deleteField(),
    });
    return { ok: true };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      return { ok: false, code: 'permission_denied' };
    }
    console.warn('[pollService] setPollStatusByAdmin failed:', err);
    return { ok: false, code: 'error' };
  }
}

export async function deletePollByAdmin(
  pollId: string
): Promise<{ ok: boolean; code?: 'permission_denied' | 'error' }> {
  try {
    // Clean up ballot subcollection in bounded batches before deleting the poll doc
    const votesSnap = await getDocs(query(collection(db, 'polls', pollId, 'votes'), limit(400)));
    if (!votesSnap.empty) {
      const batch = writeBatch(db);
      votesSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, 'polls', pollId));
    return { ok: true };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      return { ok: false, code: 'permission_denied' };
    }
    console.warn('[pollService] deletePollByAdmin failed:', err);
    return { ok: false, code: 'error' };
  }
}

export function subscribeAllPollsForAdmin(
  onData: (polls: SitePoll[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'polls'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => normalizePoll(d.id, d.data() as Record<string, unknown>))
        .filter((p): p is SitePoll => p !== null);
      onData(sortPollsNewestFirst(list));
    },
    (err) => {
      onError?.(err);
    }
  );
}

export function subscribePollVotesForAdmin(
  pollId: string,
  onData: (votes: PollVote[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'polls', pollId, 'votes'), limit(2000));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => normalizePollVote(d.id, d.data() as Record<string, unknown>))
        .filter((v): v is PollVote => v !== null)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export function subscribeActivePolls(
  onData: (polls: SitePoll[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'polls'), where('status', '==', 'active'), limit(10));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => normalizePoll(d.id, d.data() as Record<string, unknown>))
        .filter((p): p is SitePoll => p !== null)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function hasUserVotedOnPoll(pollId: string, uid: string): Promise<boolean> {
  if (!pollId || !uid) return false;
  if (isLocallyMarkedPollVoted(uid, pollId)) return true;
  try {
    const snap = await getDoc(doc(db, 'polls', pollId, 'votes', uid));
    if (snap.exists()) {
      markLocalPollVoted(uid, pollId);
      return true;
    }
    return false;
  } catch (err) {
    // If rules are not yet deployed or offline, treat gracefully without breaking Lobby
    console.warn('[pollService] hasUserVotedOnPoll check skipped:', err);
    return false;
  }
}

export async function submitPollVote(params: {
  pollId: string;
  uid: string;
  voterName: string;
  optionIndices: number[];
  maxOptionIndex: number;
  allowMultiple: boolean;
}): Promise<{ ok: boolean; code?: 'permission_denied' | 'invalid' | 'error' }> {
  const uniqueIndices = Array.from(
    new Set(
      params.optionIndices.filter(
        (idx) => Number.isInteger(idx) && idx >= 0 && idx <= params.maxOptionIndex
      )
    )
  ).sort((a, b) => a - b);

  if (uniqueIndices.length === 0) {
    return { ok: false, code: 'invalid' };
  }

  const finalIndices = params.allowMultiple ? uniqueIndices : [uniqueIndices[0]];
  const now = new Date().toISOString();

  const payload = {
    uid: params.uid,
    pollId: params.pollId,
    voterName: (params.voterName || '棋友').trim().slice(0, 40) || '棋友',
    optionIndices: finalIndices,
    createdAt: now,
  };

  try {
    await setDoc(doc(db, 'polls', params.pollId, 'votes', params.uid), payload);
    markLocalPollVoted(params.uid, params.pollId);
    return { ok: true };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      return { ok: false, code: 'permission_denied' };
    }
    console.warn('[pollService] submitPollVote failed:', err);
    return { ok: false, code: 'error' };
  }
}

export async function fetchTotalRegisteredUsersCount(): Promise<number | null> {
  try {
    const snap = await getCountFromServer(collection(db, 'publicProfiles'));
    return snap.data().count;
  } catch {
    try {
      const listSnap = await getDocs(query(collection(db, 'publicProfiles'), limit(1000)));
      return listSnap.size;
    } catch {
      return null;
    }
  }
}
