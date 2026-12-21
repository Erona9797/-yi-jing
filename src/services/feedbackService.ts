import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import type { FeedbackCategory, FeedbackItem, FeedbackStatus, PublicPlayerProfile } from '../types';
import { isPermissionDeniedError, listDiscoverablePlayers } from './socialService';

/**
 * Forwards newly saved feedback to the server-side email route (`/api/feedback-email`).
 * Authenticates via the current signed-in user's Firebase ID token and never blocks Firestore persistence.
 */
async function sendFeedbackEmailNotification(item: FeedbackItem): Promise<void> {
  if (typeof fetch !== 'function') return;

  const currentUser = auth.currentUser;
  if (!currentUser) return;

  let idToken = '';
  try {
    idToken = await currentUser.getIdToken();
  } catch (err) {
    console.warn('Feedback email skipped: failed to obtain auth token', err);
    return;
  }
  if (!idToken) return;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch('/api/feedback-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        feedbackId: item.id,
        category: item.category,
        userName: item.userName,
        title: item.title ?? '',
        content: item.content,
        createdAt: item.createdAt,
      }),
      signal: controller.signal,
    });
    if (!res.ok && res.status !== 202) {
      console.warn('Backend feedback email returned status:', res.status);
    }
  } catch (err) {
    // Non-blocking: Firestore record is already persisted and visible in AdminScreen
    console.warn('Feedback email forwarding skipped:', err);
  } finally {
    window.clearTimeout(timer);
  }
}

function normalizeFeedback(id: string, raw: Record<string, unknown>): FeedbackItem {
  const cat = raw.category;
  const category: FeedbackCategory =
    cat === 'bug' || cat === 'ui' || cat === 'other' ? cat : 'feature';
  const st = raw.status;
  const status: FeedbackStatus =
    st === 'in_progress' || st === 'resolved' ? st : 'open';

  return {
    id: String(raw.id || id),
    uid: String(raw.uid || ''),
    userName: String(raw.userName || '棋手'),
    userEmail: typeof raw.userEmail === 'string' && raw.userEmail ? raw.userEmail : undefined,
    category,
    title: typeof raw.title === 'string' && raw.title ? raw.title : undefined,
    content: String(raw.content || ''),
    status,
    adminReply: typeof raw.adminReply === 'string' && raw.adminReply ? raw.adminReply : undefined,
    repliedAt: typeof raw.repliedAt === 'string' && raw.repliedAt ? raw.repliedAt : undefined,
    createdAt: String(raw.createdAt || ''),
    updatedAt: String(raw.updatedAt || ''),
  };
}

export async function submitUserFeedback(params: {
  uid: string;
  userName: string;
  userEmail?: string | null;
  category: FeedbackCategory;
  title?: string;
  content: string;
}): Promise<{ ok: true; item: FeedbackItem } | { ok: false; code: 'invalid' | 'permission_denied' | 'error' }> {
  const cleanedContent = params.content.trim().slice(0, 1000);
  if (!params.uid || !cleanedContent) {
    return { ok: false, code: 'invalid' };
  }
  const cleanedName = params.userName.trim().slice(0, 40) || '棋手';
  const cleanedTitle = (params.title ?? '').trim().slice(0, 80);
  const cleanedEmail = (params.userEmail ?? '').trim().slice(0, 120);
  const now = new Date().toISOString();
  const id = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const payload: Record<string, unknown> = {
    id,
    uid: params.uid,
    userName: cleanedName,
    category: params.category,
    content: cleanedContent,
    status: 'open',
    createdAt: now,
    updatedAt: now,
  };
  if (cleanedEmail) payload.userEmail = cleanedEmail;
  if (cleanedTitle) payload.title = cleanedTitle;

  try {
    await setDoc(doc(db, 'feedback', id), payload);
    const savedItem = normalizeFeedback(id, payload);
    // Forward to admin email inbox asynchronously without blocking UI or failing Firestore save
    void sendFeedbackEmailNotification(savedItem);
    return {
      ok: true,
      item: savedItem,
    };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      return { ok: false, code: 'permission_denied' };
    }
    console.warn('submitUserFeedback failed:', err);
    return { ok: false, code: 'error' };
  }
}

export function subscribeMyFeedback(
  uid: string,
  onData: (items: FeedbackItem[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'feedback'),
    where('uid', '==', uid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => normalizeFeedback(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      onData(items);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export function subscribeAllFeedback(
  onData: (items: FeedbackItem[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'feedback'), limit(120));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => normalizeFeedback(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      onData(items);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function updateFeedbackByAdmin(params: {
  feedbackId: string;
  status: FeedbackStatus;
  adminReply?: string;
}): Promise<{ ok: true } | { ok: false; code: 'permission_denied' | 'error' }> {
  const now = new Date().toISOString();
  const replyText = (params.adminReply ?? '').trim().slice(0, 1000);
  const patch: Record<string, unknown> = {
    status: params.status,
    updatedAt: now,
  };
  if (replyText) {
    patch.adminReply = replyText;
    patch.repliedAt = now;
  }

  try {
    await updateDoc(doc(db, 'feedback', params.feedbackId), patch);
    return { ok: true };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      return { ok: false, code: 'permission_denied' };
    }
    console.warn('updateFeedbackByAdmin failed:', err);
    return { ok: false, code: 'error' };
  }
}

export async function deleteFeedbackByAdmin(
  feedbackId: string
): Promise<{ ok: true } | { ok: false; code: 'permission_denied' | 'error' }> {
  try {
    await deleteDoc(doc(db, 'feedback', feedbackId));
    return { ok: true };
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      return { ok: false, code: 'permission_denied' };
    }
    console.warn('deleteFeedbackByAdmin failed:', err);
    return { ok: false, code: 'error' };
  }
}

export async function fetchAllPlayersForAdmin(): Promise<PublicPlayerProfile[]> {
  // Re-uses the PII-free publicProfiles + leaderboard directory without excluding self
  const res = await listDiscoverablePlayers('', 100);
  if (res.players.length > 0) return res.players;

  try {
    const snap = await getDocs(query(collection(db, 'leaderboard'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const name = String(data.name || '棋手');
      return {
        uid: d.id,
        name,
        nameLower: name.toLowerCase(),
        avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : '',
        rankTitle: String(data.rankTitle || '布網一段'),
        elo: typeof data.elo === 'number' ? data.elo : 600,
        winRate: typeof data.winRate === 'number' ? data.winRate : 0,
        totalGames: typeof data.totalGames === 'number' ? data.totalGames : 0,
        wins: 0,
        unlockedBadges: 0,
        goldBadges: 0,
        silverBadges: 0,
        bronzeBadges: 0,
        allowFriendRequests: true,
        allowMessagesFrom: 'friends',
        showOnlineStatus: true,
        updatedAt: String(data.updatedAt || ''),
      };
    });
  } catch {
    return [];
  }
}
