import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  writeBatch,
  type DocumentReference,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  normalizeNickname,
  normalizeNicknameLower,
  releaseAllNicknamesForUser,
} from './usernameService';

export interface PurgeCloudResult {
  deletedRecords: number;
  deletedDocs: number;
}

async function deleteDocRefsInBatches(refs: readonly DocumentReference[]): Promise<number> {
  if (refs.length === 0) return 0;
  let deleted = 0;
  let batch = writeBatch(db);
  let batchCount = 0;

  for (const ref of refs) {
    batch.delete(ref);
    batchCount++;
    if (batchCount >= 400) {
      await batch.commit();
      deleted += batchCount;
      batch = writeBatch(db);
      batchCount = 0;
    }
  }

  if (batchCount > 0) {
    await batch.commit();
    deleted += batchCount;
  }

  return deleted;
}

/**
 * Completely erases EVERY Firestore document and subcollection associated with `uid`
 * so deleted accounts leave zero residual data or storage footprint:
 * - /users/{uid}/records/*
 * - /users/{uid}/botMemory/state
 * - /users/{uid}
 * - /leaderboard/{uid}
 * - /publicProfiles/{uid}
 * - /usernames/{hash(name)} (for every known nickname associated with the account)
 * - /friendRequests/* where participants array-contains uid
 * - /friendships/* where participants array-contains uid
 * - /chats/* where participants array-contains uid + /chats/{chatId}/messages/*
 * - /feedback/* where uid == uid
 * - /liveMatches/* where participants array-contains uid
 * - /matchmakingQueue/{uid}
 */
export async function purgeAllUserCloudData(
  uid: string,
  knownNames: readonly (string | null | undefined)[] = []
): Promise<PurgeCloudResult> {
  const cleanUid = uid.trim();
  if (!cleanUid) {
    return { deletedRecords: 0, deletedDocs: 0 };
  }

  let deletedRecords = 0;
  let deletedDocs = 0;

  // 0. Collect every candidate nickname before deleting profile docs so all /usernames keys are released
  const candidateNames = new Map<string, string>();
  const addCandidateName = (raw?: unknown) => {
    if (typeof raw !== 'string') return;
    const normalized = normalizeNickname(raw);
    const lower = normalizeNicknameLower(normalized);
    if (normalized && lower && !candidateNames.has(lower)) {
      candidateNames.set(lower, normalized);
    }
  };
  for (const name of knownNames) {
    addCandidateName(name);
  }

  await Promise.allSettled([
    getDoc(doc(db, 'publicProfiles', cleanUid)).then((snap) => {
      if (snap.exists()) {
        addCandidateName((snap.data() as { name?: string })?.name);
      }
    }),
    getDoc(doc(db, 'users', cleanUid)).then((snap) => {
      if (snap.exists()) {
        const prof = (snap.data() as { profile?: { name?: string } })?.profile;
        addCandidateName(prof?.name);
      }
    }),
    getDoc(doc(db, 'leaderboard', cleanUid)).then((snap) => {
      if (snap.exists()) {
        addCandidateName((snap.data() as { name?: string })?.name);
      }
    }),
  ]);

  // 1. Delete all match records under /users/{uid}/records
  try {
    const recordsSnap = await getDocs(collection(db, 'users', cleanUid, 'records'));
    if (!recordsSnap.empty) {
      deletedRecords = await deleteDocRefsInBatches(recordsSnap.docs.map((d) => d.ref));
      deletedDocs += deletedRecords;
    }
  } catch {
    // Subcollection empty or inaccessible
  }

  // 2. Delete all friendRequests involving this user
  try {
    const reqSnap = await getDocs(
      query(collection(db, 'friendRequests'), where('participants', 'array-contains', cleanUid))
    );
    if (!reqSnap.empty) {
      deletedDocs += await deleteDocRefsInBatches(reqSnap.docs.map((d) => d.ref));
    }
  } catch {
    // Ignore if none or rules not yet updated
  }

  // 3. Delete all friendships involving this user
  try {
    const friendSnap = await getDocs(
      query(collection(db, 'friendships'), where('participants', 'array-contains', cleanUid))
    );
    if (!friendSnap.empty) {
      deletedDocs += await deleteDocRefsInBatches(friendSnap.docs.map((d) => d.ref));
    }
  } catch {
    // Ignore if none or rules not yet updated
  }

  // 4. Delete all 1-on-1 chat threads AND their nested messages subcollections
  try {
    const chatSnap = await getDocs(
      query(collection(db, 'chats'), where('participants', 'array-contains', cleanUid))
    );
    for (const chatDoc of chatSnap.docs) {
      try {
        const msgsSnap = await getDocs(collection(db, 'chats', chatDoc.id, 'messages'));
        if (!msgsSnap.empty) {
          deletedDocs += await deleteDocRefsInBatches(msgsSnap.docs.map((m) => m.ref));
        }
      } catch {
        // Ignore if messages cannot be deleted under un-updated rules
      }
      try {
        await deleteDoc(chatDoc.ref);
        deletedDocs += 1;
      } catch {
        // Ignore if chat delete rule not yet published
      }
    }
  } catch {
    // Ignore if no chats or rules not yet updated
  }

  // 5. Delete all user feedback documents
  try {
    const feedbackSnap = await getDocs(
      query(collection(db, 'feedback'), where('uid', '==', cleanUid))
    );
    if (!feedbackSnap.empty) {
      deletedDocs += await deleteDocRefsInBatches(feedbackSnap.docs.map((d) => d.ref));
    }
  } catch {
    // Ignore if no feedback or rules not yet updated
  }

  // 6. Delete all live match rooms referencing this user
  try {
    const liveSnap = await getDocs(
      query(collection(db, 'liveMatches'), where('participants', 'array-contains', cleanUid))
    );
    if (!liveSnap.empty) {
      deletedDocs += await deleteDocRefsInBatches(liveSnap.docs.map((d) => d.ref));
    }
  } catch {
    // Ignore if none
  }

  // 7. Delete direct user-keyed docs & release every nickname reservation
  const directRefs = [
    doc(db, 'matchmakingQueue', cleanUid),
    doc(db, 'users', cleanUid, 'botMemory', 'state'),
    doc(db, 'users', cleanUid),
    doc(db, 'leaderboard', cleanUid),
    doc(db, 'publicProfiles', cleanUid),
  ];

  const directResults = await Promise.allSettled([
    ...directRefs.map((ref) => deleteDoc(ref)),
    releaseAllNicknamesForUser(cleanUid, Array.from(candidateNames.values())),
  ]);

  for (const res of directResults) {
    if (res.status === 'fulfilled') {
      deletedDocs += typeof res.value === 'number' ? res.value : 1;
    }
  }

  return { deletedRecords, deletedDocs };
}
