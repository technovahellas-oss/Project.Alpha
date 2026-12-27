import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from '../lib/firebase.ts';
import { ADMIN_EMAIL } from '../lib/validation.ts';
import { checkAdminDocExists, ensureCustomerProfile } from '../services/storeService.ts';
import type { UserProfile } from '../types/ecommerce.ts';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  const hydrateUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUser(null);
      setProfile(null);
      setIsAdmin(false);
      setAuthReady(true);
      return;
    }

    setUser(firebaseUser);
    try {
      const [userProfile, hasAdminDoc] = await Promise.all([
        ensureCustomerProfile(
          firebaseUser.uid,
          firebaseUser.email ?? '',
          firebaseUser.displayName ?? '',
        ),
        checkAdminDocExists(firebaseUser.uid),
      ]);
      setProfile(userProfile);
      const isVerifiedRuntimeAdmin =
        firebaseUser.emailVerified && firebaseUser.email === ADMIN_EMAIL;
      setIsAdmin(Boolean(isVerifiedRuntimeAdmin || hasAdminDoc));
      setAuthError('');
    } catch (error) {
      console.error('Failed to hydrate user profile:', error);
      setAuthError('Could not load your account profile. Please try again.');
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      void hydrateUser(firebaseUser);
    });
    return unsubscribe;
  }, [hydrateUser]);

  const loginWithGoogle = useCallback(async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Sign-in failed. Please try again.';
      setAuthError(message.includes('popup-closed') ? 'Sign-in popup was closed.' : message);
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await hydrateUser(auth.currentUser);
    }
  }, [hydrateUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        authError,
        loginWithGoogle,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
