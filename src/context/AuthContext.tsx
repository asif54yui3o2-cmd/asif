import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, isFirebaseConfigured, OperationType } from '../lib/firebase';
import { DEMO_USERS } from '../data/seedData';
import { UserAccount, UserRole } from '../types/hotel';

export type AuthMode = 'firebase' | 'demo';

interface DemoCredentialRecord {
  user: UserAccount;
  passwordHash: string; // Simple demo-only local string for browser demonstration
}

interface AuthContextValue {
  user: UserAccount | null;
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  authMode: AuthMode;
  isStaff: boolean;
  hasPermission: (allowedRoles: UserRole[]) => boolean;
  signInWithGoogle: () => Promise<UserAccount>;
  signInWithEmail: (email: string, password: string) => Promise<UserAccount>;
  registerGuest: (params: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<UserAccount>;
  sendPasswordReset: (email: string) => Promise<string>;
  signInDemoPreset: (role: UserRole) => UserAccount;
  updateCurrentProfile: (updates: { displayName: string; phone?: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_SESSION_KEY = 'grandhaven_demo_session_v1';
const DEMO_ACCOUNTS_KEY = 'grandhaven_demo_accounts_v1';

function loadDemoAccounts(): Record<string, DemoCredentialRecord> {
  try {
    const raw = localStorage.getItem(DEMO_ACCOUNTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore parse error
  }
  return {};
}

function saveDemoAccounts(records: Record<string, DemoCredentialRecord>) {
  try {
    localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(records));
  } catch {
    // Ignore write error
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<AuthMode>('demo');

  useEffect(() => {
    // Check persisted demo session first
    const restoreDemo = () => {
      try {
        const raw = localStorage.getItem(DEMO_SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as UserAccount;
          setUser(parsed);
          setAuthMode('demo');
        }
      } catch {
        // Ignore
      }
    };

    if (!isFirebaseConfigured || !auth) {
      restoreDemo();
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser && db) {
        const userDocRef = doc(db, 'users', fbUser.uid);
        try {
          const snap = await getDoc(userDocRef);
          const nowIso = new Date().toISOString();
          if (snap.exists()) {
            const data = snap.data();
            const account: UserAccount = {
              id: fbUser.uid,
              email: String(data.email || fbUser.email || ''),
              displayName: String(data.displayName || fbUser.displayName || 'Guest'),
              role: (data.role as UserRole) || 'guest',
              status: (data.status as 'active' | 'suspended') || 'active',
              phone: data.phone ? String(data.phone) : undefined,
              createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : nowIso,
              updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : nowIso,
            };
            setUser(account);
            setAuthMode('firebase');
            localStorage.removeItem(DEMO_SESSION_KEY);
          } else {
            const isBootAdmin = fbUser.email?.toLowerCase() === 'asif54yui3o2@gmail.com' && fbUser.emailVerified;
            const role: UserRole = isBootAdmin ? 'super_admin' : 'guest';
            const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Grandhaven Guest';
            await setDoc(userDocRef, {
              id: fbUser.uid,
              email: fbUser.email || '',
              displayName,
              role,
              status: 'active',
              phone: fbUser.phoneNumber || '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            const newAccount: UserAccount = {
              id: fbUser.uid,
              email: fbUser.email || '',
              displayName,
              role,
              status: 'active',
              phone: fbUser.phoneNumber || '',
              createdAt: nowIso,
              updatedAt: nowIso,
            };
            setUser(newAccount);
            setAuthMode('firebase');
            localStorage.removeItem(DEMO_SESSION_KEY);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
        }
      } else {
        restoreDemo();
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async (): Promise<UserAccount> => {
    if (!auth || !db) {
      throw new Error('Firebase Authentication is not configured in this environment. Use Local Demo Mode below.');
    }
    const result = await signInWithPopup(auth, googleProvider);
    const fbUser = result.user;
    const userDocRef = doc(db, 'users', fbUser.uid);
    const nowIso = new Date().toISOString();
    try {
      const snap = await getDoc(userDocRef);
      if (snap.exists()) {
        const data = snap.data();
        const account: UserAccount = {
          id: fbUser.uid,
          email: String(data.email || fbUser.email || ''),
          displayName: String(data.displayName || fbUser.displayName || 'Guest'),
          role: (data.role as UserRole) || 'guest',
          status: (data.status as 'active' | 'suspended') || 'active',
          phone: data.phone ? String(data.phone) : undefined,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : nowIso,
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : nowIso,
        };
        setUser(account);
        setAuthMode('firebase');
        localStorage.removeItem(DEMO_SESSION_KEY);
        return account;
      }
      const isBootAdmin = fbUser.email?.toLowerCase() === 'asif54yui3o2@gmail.com' && fbUser.emailVerified;
      const role: UserRole = isBootAdmin ? 'super_admin' : 'guest';
      const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Grandhaven Guest';
      await setDoc(userDocRef, {
        id: fbUser.uid,
        email: fbUser.email || '',
        displayName,
        role,
        status: 'active',
        phone: fbUser.phoneNumber || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const created: UserAccount = {
        id: fbUser.uid,
        email: fbUser.email || '',
        displayName,
        role,
        status: 'active',
        phone: fbUser.phoneNumber || '',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setUser(created);
      setAuthMode('firebase');
      localStorage.removeItem(DEMO_SESSION_KEY);
      return created;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${fbUser.uid}`);
    }
  };

  const signInWithEmail = async (email: string, password: string): Promise<UserAccount> => {
    const cleanEmail = email.trim().toLowerCase();
    // Check local demo accounts first if registered locally in demo mode
    const demoAccounts = loadDemoAccounts();
    if (demoAccounts[cleanEmail]) {
      if (demoAccounts[cleanEmail].passwordHash !== password) {
        throw new Error('Incorrect password for this demonstration account.');
      }
      const demoUser = demoAccounts[cleanEmail].user;
      setUser(demoUser);
      setAuthMode('demo');
      localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoUser));
      return demoUser;
    }

    if (auth && db) {
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const snap = await getDoc(doc(db, 'users', cred.user.uid));
        const nowIso = new Date().toISOString();
        const data = snap.exists() ? snap.data() : {};
        const account: UserAccount = {
          id: cred.user.uid,
          email: cred.user.email || cleanEmail,
          displayName: String(data.displayName || cred.user.displayName || cleanEmail.split('@')[0]),
          role: (data.role as UserRole) || 'guest',
          status: (data.status as 'active' | 'suspended') || 'active',
          phone: data.phone ? String(data.phone) : undefined,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        setUser(account);
        setAuthMode('firebase');
        localStorage.removeItem(DEMO_SESSION_KEY);
        return account;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('operation-not-allowed')) {
          throw new Error(
            'Email/Password sign-in is not enabled in Firebase Console. Please use Google Sign-In or select a Demo Role Preset.'
          );
        }
        throw new Error(msg);
      }
    }

    throw new Error('No matching account found. Try registering as a new guest or choosing a Demo Role Preset.');
  };

  const registerGuest = async (params: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<UserAccount> => {
    const cleanEmail = params.email.trim().toLowerCase();
    const displayName = `${params.firstName.trim()} ${params.lastName.trim()}`;
    const nowIso = new Date().toISOString();

    if (auth && db) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
        await updateProfile(cred.user, { displayName });
        const userDocRef = doc(db, 'users', cred.user.uid);
        await setDoc(userDocRef, {
          id: cred.user.uid,
          email: cleanEmail,
          displayName,
          role: 'guest',
          status: 'active',
          phone: params.phone,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const account: UserAccount = {
          id: cred.user.uid,
          email: cleanEmail,
          displayName,
          role: 'guest',
          status: 'active',
          phone: params.phone,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        setUser(account);
        setAuthMode('firebase');
        localStorage.removeItem(DEMO_SESSION_KEY);
        return account;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.includes('operation-not-allowed')) {
          throw new Error(msg);
        }
        // Fallback smoothly into local demonstration guest account if Email/Password provider isn't enabled in Firebase Console
      }
    }

    const demoAccounts = loadDemoAccounts();
    if (demoAccounts[cleanEmail]) {
      throw new Error('A demonstration guest account with this email already exists.');
    }
    const demoAccount: UserAccount = {
      id: `demo-guest-${Date.now()}`,
      email: cleanEmail,
      displayName,
      role: 'guest',
      status: 'active',
      phone: params.phone,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    demoAccounts[cleanEmail] = { user: demoAccount, passwordHash: params.password };
    saveDemoAccounts(demoAccounts);
    setUser(demoAccount);
    setAuthMode('demo');
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoAccount));
    return demoAccount;
  };

  const sendPasswordReset = async (email: string): Promise<string> => {
    const cleanEmail = email.trim().toLowerCase();
    if (auth) {
      try {
        await sendPasswordResetEmail(auth, cleanEmail);
        return `Password reset instructions dispatched to ${cleanEmail}.`;
      } catch {
        // Fallback notice in demo mode
      }
    }
    return `Demo Mode: Password reset instructions simulated for ${cleanEmail}.`;
  };

  const signInDemoPreset = (role: UserRole): UserAccount => {
    const preset = DEMO_USERS[role] || DEMO_USERS.guest;
    setUser(preset);
    setAuthMode('demo');
    try {
      localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(preset));
    } catch {
      // Ignore
    }
    return preset;
  };

  const updateCurrentProfile = async (updates: { displayName: string; phone?: string }) => {
    if (!user) return;
    const updated: UserAccount = {
      ...user,
      displayName: updates.displayName,
      phone: updates.phone,
      updatedAt: new Date().toISOString(),
    };
    if (authMode === 'firebase' && db && firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          displayName: updates.displayName,
          phone: updates.phone || '',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    } else {
      localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(updated));
    }
    setUser(updated);
  };

  const logout = async () => {
    if (auth && firebaseUser) {
      await firebaseSignOut(auth);
    }
    localStorage.removeItem(DEMO_SESSION_KEY);
    setUser(null);
    setFirebaseUser(null);
    setAuthMode('demo');
  };

  const isStaff = Boolean(user && ['super_admin', 'hotel_manager', 'receptionist', 'accountant'].includes(user.role));
  const hasPermission = (allowedRoles: UserRole[]) => Boolean(user && allowedRoles.includes(user.role));

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        authReady,
        authMode,
        isStaff,
        hasPermission,
        signInWithGoogle,
        signInWithEmail,
        registerGuest,
        sendPasswordReset,
        signInDemoPreset,
        updateCurrentProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
