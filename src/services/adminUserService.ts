import { firebaseApp } from '../firebase';
import { purgeAllUserCloudData } from './accountPurgeService';

export interface AdminPurgeResult {
  uid: string;
  deletedRecords: number;
  authConsoleUrl: string;
}

export function getFirebaseAuthUsersConsoleUrl(): string {
  const projectId = firebaseApp.options.projectId || 'xiangqi-cca1f';
  return `https://console.firebase.google.com/project/${encodeURIComponent(projectId)}/authentication/users`;
}

/**
 * Completely erases EVERY Firestore cloud document belonging to a target user UID:
 * - /users/{uid}/records/*
 * - /users/{uid}/botMemory/state
 * - /users/{uid}
 * - /leaderboard/{uid}
 * - /publicProfiles/{uid}
 * - /usernames/{nameKey}
 * - /friendRequests/*, /friendships/*, /chats/* (+ messages), /feedback/*, /liveMatches/*, /matchmakingQueue/{uid}
 *
 * Requires the caller to be signed in as the verified site administrator
 * and the updated firestore.rules to be published in Firebase Console.
 */
export async function adminPurgeUserCloudData(rawUid: string): Promise<AdminPurgeResult> {
  const uid = rawUid.trim();
  if (!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
    throw new Error('UID 格式不正確，請確認只包含英數字、底線或連字號。');
  }

  const { deletedRecords } = await purgeAllUserCloudData(uid);

  return {
    uid,
    deletedRecords,
    authConsoleUrl: getFirebaseAuthUsersConsoleUrl(),
  };
}
