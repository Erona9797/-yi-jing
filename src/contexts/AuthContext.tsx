import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getAdditionalUserInfo,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseProfile,
  type User,
} from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, writeBatch } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { t } from '../i18n';
import { isAdminEmail } from '../services/siteConfigService';
import {
  checkNicknameAvailability,
  claimUniqueNickname,
  normalizeNickname,
  releaseNicknameByName,
} from '../services/usernameService';
import type { RegistrationProfileInput } from '../types';

export interface DeleteAccountResult {
  ok: boolean;
  requiresRecentLogin?: boolean;
  error?: string;
}

interface AuthContextValue {
  user: User | null;
  isAdmin: boolean;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  signUpWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (
    profileData: RegistrationProfileInput,
    email: string,
    password: string
  ) => Promise<boolean>;
  consumePendingRegistration: () => RegistrationProfileInput | null;
  consumePendingNewAccount: (uid: string) => boolean;
  rejectUnregisteredSession: (uid: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  sendVerificationEmail: () => Promise<boolean>;
  deleteAccount: (passwordForReauth?: string) => Promise<DeleteAccountResult>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function translateFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code)
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return '已取消登入視窗。';
    case 'auth/popup-blocked':
      return '瀏覽器封鎖了登入視窗，請允許彈出視窗後再試。';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      return host
        ? `目前網域（${host}）尚未加入 Firebase「已授權網域」，請到 Firebase Console → Authentication → Settings（設定）→ 已授權網域，新增此網域即可。`
        : '目前網域尚未加入 Firebase「已授權網域」，請先在 Firebase Console → Authentication → Settings 新增此網域。';
    }
    case 'auth/operation-not-allowed':
      return '此登入方式尚未在 Firebase Console 的 Authentication 中啟用。';
    case 'auth/invalid-email':
      return '電子郵件格式不正確。';
    case 'auth/user-not-found':
      return t('auth.errAccountNotRegistered');
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return t('auth.errInvalidCredential');
    case 'auth/email-already-in-use':
      return '這個電子郵件已經註冊過，請改用登入。';
    case 'auth/weak-password':
      return '密碼強度不足，請至少輸入 6 個字元。';
    case 'auth/too-many-requests':
      return '嘗試次數過多，請稍後再試。';
    case 'auth/network-request-failed':
      return '網路連線異常，請檢查網路後重試。';
    case 'auth/requires-recent-login':
      return '基於帳號安全，刪除帳號前請重新驗證身分後再試一次。';
    default:
      return err instanceof Error ? err.message : '操作失敗，請稍後再試。';
  }
}

async function purgeUserCloudData(uid: string): Promise<void> {
  // 0. Capture current nickname before deleting profile docs so /usernames reservation can be freed
  let currentName: string | undefined;
  try {
    const pubSnap = await getDoc(doc(db, 'publicProfiles', uid));
    if (pubSnap.exists()) {
      currentName = String((pubSnap.data() as { name?: string })?.name || '').trim() || undefined;
    }
    if (!currentName) {
      const userSnap = await getDoc(doc(db, 'users', uid));
      if (userSnap.exists()) {
        const prof = (userSnap.data() as { profile?: { name?: string } })?.profile;
        currentName = String(prof?.name || '').trim() || undefined;
      }
    }
  } catch {
    // Ignore if profile docs don't exist yet
  }

  // 1. Delete user's match records subcollection in safe batches
  try {
    const recordsSnap = await getDocs(collection(db, 'users', uid, 'records'));
    if (!recordsSnap.empty) {
      let batch = writeBatch(db);
      let count = 0;
      for (const recDoc of recordsSnap.docs) {
        batch.delete(recDoc.ref);
        count++;
        if (count >= 400) {
          await batch.commit();
          batch = writeBatch(db);
          count = 0;
        }
      }
      if (count > 0) {
        await batch.commit();
      }
    }
  } catch {
    // Ignore if records subcollection is empty or not initialized
  }

  // 2. Delete bot memory, user profile, leaderboard, public profile, and username reservation docs
  const docRefs = [
    doc(db, 'users', uid, 'botMemory', 'state'),
    doc(db, 'users', uid),
    doc(db, 'leaderboard', uid),
    doc(db, 'publicProfiles', uid),
  ];
  await Promise.allSettled([
    ...docRefs.map((ref) => deleteDoc(ref)),
    releaseNicknameByName(currentName),
  ]);
}

function clearLocalUserCaches(uid: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem('qiyuan_app_state_v2');
    window.localStorage.removeItem(`qiyuan_app_state_v2_${uid}`);
    window.localStorage.removeItem(`yijing_recent_opponents_v1_${uid}`);
    window.localStorage.removeItem('yijing_recent_opponents_v1');
    window.localStorage.removeItem('yijing_bot_friend_requests_v1');
    window.localStorage.removeItem(`yijing_active_match_v1_${uid}`);
    window.localStorage.removeItem(`yijing_onboarding_seen_v1_${uid}`);
  } catch {
    // Ignore storage access errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const pendingRegistrationRef = useRef<RegistrationProfileInput | null>(null);
  const pendingNewAccountUidRef = useRef<string | null>(null);
  const verifyingAuthRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      if (verifyingAuthRef.current) return;
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const clearAuthError = () => setAuthError(null);

  const consumePendingRegistration = useCallback(() => {
    const data = pendingRegistrationRef.current;
    pendingRegistrationRef.current = null;
    return data;
  }, []);

  const consumePendingNewAccount = useCallback((uid: string) => {
    if (pendingNewAccountUidRef.current === uid) {
      pendingNewAccountUidRef.current = null;
      return true;
    }
    return false;
  }, []);

  const rejectUnregisteredSession = useCallback(async (uid: string) => {
    clearLocalUserCaches(uid);
    pendingRegistrationRef.current = null;
    pendingNewAccountUidRef.current = null;
    try {
      await signOut(auth);
    } catch {
      // Ignore sign-out cleanup errors
    }
    setUser(null);
    setAuthError(t('auth.errAccountNotRegistered'));
  }, []);

  const signInWithGoogle = async () => {
    setAuthBusy(true);
    setAuthError(null);
    verifyingAuthRef.current = true;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const isNewAuthUser = getAdditionalUserInfo(cred)?.isNewUser === true;

      // Firebase Auth auto-creates a user on first Google sign-in; block that on the Login screen
      if (isNewAuthUser) {
        await deleteUser(cred.user).catch(() => signOut(auth));
        setUser(null);
        setAuthError(t('auth.errAccountNotRegistered'));
        return false;
      }

      // Verify the player's cloud account actually exists (rejects purged/deleted accounts)
      const userSnap = await getDoc(doc(db, 'users', cred.user.uid));
      if (!userSnap.exists()) {
        clearLocalUserCaches(cred.user.uid);
        await signOut(auth).catch(() => {});
        setUser(null);
        setAuthError(t('auth.errAccountNotRegistered'));
        return false;
      }

      setUser(cred.user);
      setAuthReady(true);
      return true;
    } catch (err) {
      await signOut(auth).catch(() => {});
      setUser(null);
      setAuthError(translateFirebaseAuthError(err));
      return false;
    } finally {
      verifyingAuthRef.current = false;
      setAuthBusy(false);
    }
  };

  const signUpWithGoogle = async () => {
    setAuthBusy(true);
    setAuthError(null);
    verifyingAuthRef.current = true;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const userSnap = await getDoc(doc(db, 'users', cred.user.uid));
      if (!userSnap.exists()) {
        pendingNewAccountUidRef.current = cred.user.uid;
      }
      setUser(cred.user);
      setAuthReady(true);
      return true;
    } catch (err) {
      pendingNewAccountUidRef.current = null;
      setAuthError(translateFirebaseAuthError(err));
      return false;
    } finally {
      verifyingAuthRef.current = false;
      setAuthBusy(false);
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    verifyingAuthRef.current = true;
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const userSnap = await getDoc(doc(db, 'users', cred.user.uid));
      if (!userSnap.exists()) {
        clearLocalUserCaches(cred.user.uid);
        await signOut(auth).catch(() => {});
        setUser(null);
        setAuthError(t('auth.errAccountNotRegistered'));
        return false;
      }
      setUser(cred.user);
      setAuthReady(true);
      return true;
    } catch (err) {
      setUser(null);
      setAuthError(translateFirebaseAuthError(err));
      return false;
    } finally {
      verifyingAuthRef.current = false;
      setAuthBusy(false);
    }
  };

  const signUpWithEmail = async (
    profileData: RegistrationProfileInput,
    email: string,
    password: string
  ) => {
    setAuthBusy(true);
    setAuthError(null);
    const cleaned: RegistrationProfileInput = {
      name: normalizeNickname(profileData.name),
      birthday: profileData.birthday.trim().slice(0, 20),
      gender: profileData.gender,
      nationality: profileData.nationality.trim().slice(0, 40),
      bio: profileData.bio.trim().slice(0, 160),
    };
    verifyingAuthRef.current = true;
    try {
      // Pre-check nickname availability before creating a Firebase Auth account
      const availability = await checkNicknameAvailability(cleaned.name);
      if (availability === 'taken') {
        setAuthError(t('auth.errNameTaken'));
        return false;
      }

      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);

      // Atomically claim the nickname (also verifies legacy publicProfiles now that user is signed in)
      const claim = await claimUniqueNickname(cred.user.uid, cleaned.name);
      if (!claim.ok && claim.code === 'taken') {
        pendingRegistrationRef.current = null;
        pendingNewAccountUidRef.current = null;
        await deleteUser(cred.user).catch(() => signOut(auth));
        setUser(null);
        setAuthError(t('auth.errNameTaken'));
        return false;
      }

      const finalName = claim.ok ? claim.normalizedName : cleaned.name;
      pendingRegistrationRef.current = { ...cleaned, name: finalName };
      pendingNewAccountUidRef.current = cred.user.uid;
      if (finalName) {
        await updateFirebaseProfile(cred.user, { displayName: finalName });
      }
      setUser(cred.user);
      setAuthReady(true);
      return true;
    } catch (err) {
      pendingRegistrationRef.current = null;
      pendingNewAccountUidRef.current = null;
      setAuthError(translateFirebaseAuthError(err));
      return false;
    } finally {
      verifyingAuthRef.current = false;
      setAuthBusy(false);
    }
  };

  const signOutUser = async () => {
    setAuthBusy(true);
    setAuthError(null);
    pendingRegistrationRef.current = null;
    pendingNewAccountUidRef.current = null;
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(translateFirebaseAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const sendVerificationEmail = async () => {
    if (!auth.currentUser) return false;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
      return true;
    } catch (err) {
      setAuthError(translateFirebaseAuthError(err));
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const deleteAccount = async (passwordForReauth?: string): Promise<DeleteAccountResult> => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      return { ok: false, error: '目前尚未登入任何帳號。' };
    }

    setAuthBusy(true);
    setAuthError(null);
    const uid = currentUser.uid;
    const providerIds = currentUser.providerData.map((p) => p.providerId);
    const usesGoogle = providerIds.includes('google.com');
    const usesPassword = providerIds.includes('password');

    try {
      // Optional upfront reauthentication if user supplied password
      if (passwordForReauth && usesPassword && currentUser.email) {
        const cred = EmailAuthProvider.credential(currentUser.email, passwordForReauth);
        await reauthenticateWithCredential(currentUser, cred);
      }

      // First purge cloud Firestore documents while user is still authenticated
      await purgeUserCloudData(uid);

      // Delete Firebase Auth user record
      try {
        await deleteUser(currentUser);
      } catch (delErr) {
        const code =
          typeof delErr === 'object' && delErr !== null && 'code' in delErr
            ? String((delErr as { code?: string }).code)
            : '';
        if (code === 'auth/requires-recent-login' && usesGoogle) {
          await reauthenticateWithPopup(currentUser, googleProvider);
          await deleteUser(currentUser);
        } else {
          throw delErr;
        }
      }

      clearLocalUserCaches(uid);
      pendingRegistrationRef.current = null;
      return { ok: true };
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      const message = translateFirebaseAuthError(err);
      setAuthError(message);
      return {
        ok: false,
        requiresRecentLogin: code === 'auth/requires-recent-login',
        error: message,
      };
    } finally {
      setAuthBusy(false);
    }
  };

  const isAdmin = Boolean(user && isAdminEmail(user.email));

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        authReady,
        authBusy,
        authError,
        signInWithGoogle,
        signUpWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        consumePendingRegistration,
        consumePendingNewAccount,
        rejectUnregisteredSession,
        signOutUser,
        sendVerificationEmail,
        deleteAccount,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
