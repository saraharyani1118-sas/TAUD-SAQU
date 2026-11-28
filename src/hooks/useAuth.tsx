import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import { AppUser, MULTI_ROLE_ADMIN_EMAILS, UserRole } from '../types';

export type LoginPortal = 'admin' | 'teacher' | 'parent';

const PORTAL_STORAGE_KEY = 'taud_selected_portal';

function readStoredPortal(): LoginPortal | null {
  try {
    const val = window.sessionStorage.getItem(PORTAL_STORAGE_KEY);
    if (val === 'admin' || val === 'teacher' || val === 'parent') {
      return val;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function writeStoredPortal(portal: LoginPortal | null) {
  try {
    if (portal) {
      window.sessionStorage.setItem(PORTAL_STORAGE_KEY, portal);
    } else {
      window.sessionStorage.removeItem(PORTAL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  appUser: AppUser | null;
  actualRole: UserRole;
  activeRole: UserRole;
  selectedPortal: LoginPortal;
  setSelectedPortal: (portal: LoginPortal) => void;
  portalMismatch: boolean;
  switchToRegisteredPortal: () => void;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: (portal?: LoginPortal) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [actualRole, setActualRole] = useState<UserRole>('guest');
  const [selectedPortal, setSelectedPortalState] = useState<LoginPortal>(
    () => readStoredPortal() ?? 'parent'
  );
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const setSelectedPortal = useCallback((portal: LoginPortal) => {
    setSelectedPortalState(portal);
    writeStoredPortal(portal);
    setAuthError(null);
  }, []);

  const resolveUserProfile = useCallback(async (user: FirebaseUser) => {
    const email = (user.email || '').toLowerCase();
    const isBootstrappedAdmin =
      user.emailVerified &&
      MULTI_ROLE_ADMIN_EMAILS.some((allowed) => allowed.toLowerCase() === email);

    let resolvedRole: UserRole = isBootstrappedAdmin ? 'admin' : 'guest';
    let linkedProfileId = '';

    try {
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (!isBootstrappedAdmin) {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid)).catch(() => null);
        if (adminSnap?.exists()) {
          resolvedRole = 'admin';
        }
      }

      if (resolvedRole !== 'admin' && email) {
        const teacherQ = query(collection(db, 'teachers'), where('email', '==', email));
        const teacherDocs = await getDocs(teacherQ).catch(() => null);
        if (teacherDocs && !teacherDocs.empty) {
          resolvedRole = 'teacher';
          const tDoc = teacherDocs.docs[0];
          linkedProfileId = tDoc.id;
          if (!tDoc.data().uid) {
            await updateDoc(doc(db, 'teachers', tDoc.id), {
              uid: user.uid,
              updatedAt: serverTimestamp(),
            }).catch(() => undefined);
          }
        } else {
          const parentQ = query(collection(db, 'parents'), where('email', '==', email));
          const parentDocs = await getDocs(parentQ).catch(() => null);
          if (parentDocs && !parentDocs.empty) {
            resolvedRole = 'parent';
            const pDoc = parentDocs.docs[0];
            linkedProfileId = pDoc.id;
            if (!pDoc.data().uid) {
              await updateDoc(doc(db, 'parents', pDoc.id), {
                uid: user.uid,
                updatedAt: serverTimestamp(),
              }).catch(() => undefined);
            }
          }
        }
      }

      if (userSnap.exists()) {
        const existingData = userSnap.data() as AppUser;
        if (existingData.role && existingData.role !== 'guest' && resolvedRole === 'guest') {
          resolvedRole = existingData.role;
        }
        if (isBootstrappedAdmin && existingData.role !== 'admin') {
          await updateDoc(userRef, {
            role: 'admin',
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        }
        setAppUser({ ...existingData, role: resolvedRole });
      } else {
        const initialRoleForDoc: UserRole = isBootstrappedAdmin ? 'admin' : 'guest';
        const newProfile: AppUser = {
          uid: user.uid,
          email,
          displayName: user.displayName || email.split('@')[0] || 'Pengguna',
          role: initialRoleForDoc,
          photoUrl: user.photoURL || '',
          phone: '',
          linkedProfileId,
          isActive: true,
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setAppUser({ ...newProfile, role: resolvedRole });
      }

      if (isBootstrappedAdmin) {
        const adminRef = doc(db, 'admins', user.uid);
        const adminCheck = await getDoc(adminRef);
        if (!adminCheck.exists()) {
          await setDoc(adminRef, {
            uid: user.uid,
            email,
            name: user.displayName || 'Administrator TAUD',
            createdAt: serverTimestamp(),
          });
        }
      }

      setActualRole(resolvedRole);

      // If no portal was explicitly chosen in this tab session (e.g. fresh tab with active session),
      // route directly into the user's own registered role.
      const storedPortal = readStoredPortal();
      if (!storedPortal && resolvedRole !== 'guest') {
        setSelectedPortalState(resolvedRole);
        writeStoredPortal(resolvedRole);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setLoading(true);
      setAuthError(null);
      setFirebaseUser(user);
      if (user) {
        try {
          await resolveUserProfile(user);
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Gagal memuat profil pengguna.');
        }
      } else {
        setAppUser(null);
        setActualRole('guest');
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [resolveUserProfile]);

  const signInWithGoogle = useCallback(
    async (portal?: LoginPortal) => {
      const targetPortal = portal ?? selectedPortal;
      setSelectedPortalState(targetPortal);
      writeStoredPortal(targetPortal);
      setAuthError(null);
      try {
        await signInWithPopup(auth, googleProvider);
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';

        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          setAuthError(
            'Jendela masuk Google ditutup sebelum selesai. Silakan klik tombol masuk kembali.'
          );
          return;
        }
        if (code === 'auth/popup-blocked') {
          setAuthError(
            'Popup login diblokir oleh browser. Mohon izinkan popup lalu coba masuk kembali.'
          );
          return;
        }
        if (code === 'auth/network-request-failed') {
          setAuthError('Koneksi internet terputus. Periksa jaringan Anda lalu coba kembali.');
          return;
        }
        if (code === 'auth/unauthorized-domain') {
          const host = typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
          setAuthError(
            `Domain (${host}) belum diizinkan di Firebase Authentication. Tambahkan domain ini di Firebase Console → Authentication → Settings → Authorized domains.`
          );
          return;
        }

        const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
        setAuthError(msg);
      }
    },
    [selectedPortal]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    writeStoredPortal(null);
    setAppUser(null);
    setActualRole('guest');
  }, []);

  // Strict role isolation:
  // - Parent can ONLY ever enter 'parent' portal
  // - Teacher can ONLY ever enter 'teacher' portal
  // - Admin enters the specific portal selected at login (locked for the session)
  const portalMismatch =
    Boolean(firebaseUser) &&
    actualRole !== 'guest' &&
    actualRole !== 'admin' &&
    actualRole !== selectedPortal;

  const switchToRegisteredPortal = useCallback(() => {
    if (actualRole === 'admin' || actualRole === 'teacher' || actualRole === 'parent') {
      setSelectedPortal(actualRole);
    }
  }, [actualRole, setSelectedPortal]);

  const activeRole: UserRole =
    actualRole === 'admin' ? selectedPortal : actualRole;

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        appUser,
        actualRole,
        activeRole,
        selectedPortal,
        setSelectedPortal,
        portalMismatch,
        switchToRegisteredPortal,
        loading,
        authError,
        signInWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
