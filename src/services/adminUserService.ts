import { collection, deleteDoc, doc, getDoc, getDocs, writeBatch } from 'firebase/firestore';
import { db, firebaseApp } from '../firebase';
import { releaseNicknameByName } from './usernameService';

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
 * Deletes all Firestore cloud data belonging to a target user UID:
 * - /users/{uid}/records/*
 * - /users/{uid}/botMemory/state
 * - /users/{uid}
 * - /leaderboard/{uid}
 * - /publicProfiles/{uid}
 * - /usernames/{nameKey}
 *
 * Requires the caller to be signed in as the verified site administrator
 * and the updated firestore.rules to be published in Firebase Console.
 */
export async function adminPurgeUserCloudData(rawUid: string): Promise<AdminPurgeResult> {
  const uid = rawUid.trim();
  if (!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
    throw new Error('UID 格式不正確，請確認只包含英數字、底線或連字號。');
  }

  let deletedRecords = 0;

  // 0. Capture current nickname before deleting publicProfiles so /usernames reservation can be freed
  let targetNickname: string | undefined;
  try {
    const pubSnap = await getDoc(doc(db, 'publicProfiles', uid));
    if (pubSnap.exists()) {
      targetNickname = String((pubSnap.data() as { name?: string })?.name || '').trim() || undefined;
    }
  } catch {
    // Ignore if publicProfiles doc doesn't exist
  }

  // 1. Delete all match records under /users/{uid}/records
  const recordsSnap = await getDocs(collection(db, 'users', uid, 'records'));
  if (!recordsSnap.empty) {
    let batch = writeBatch(db);
    let batchCount = 0;
    for (const recDoc of recordsSnap.docs) {
      batch.delete(recDoc.ref);
      batchCount++;
      deletedRecords++;
      if (batchCount >= 400) {
        await batch.commit();
        batch = writeBatch(db);
        batchCount = 0;
      }
    }
    if (batchCount > 0) {
      await batch.commit();
    }
  }

  // 2. Delete bot learning memory, user profile, leaderboard, public profile, and username reservation docs
  await Promise.all([
    deleteDoc(doc(db, 'users', uid, 'botMemory', 'state')).catch(() => {}),
    deleteDoc(doc(db, 'users', uid)),
    deleteDoc(doc(db, 'leaderboard', uid)),
    deleteDoc(doc(db, 'publicProfiles', uid)),
    releaseNicknameByName(targetNickname),
  ]);

  return {
    uid,
    deletedRecords,
    authConsoleUrl: getFirebaseAuthUsersConsoleUrl(),
  };
}
