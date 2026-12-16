import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  getActiveSession,
  signInAdmin,
  signOutAdmin,
  subscribeToAuthChanges,
  verifyAdminMembership,
} from '../services/authService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { getFriendlyErrorMessage } from '../utils/format';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  isAuthorizedAdmin: boolean;
  isPasswordRecovery: boolean;
  authError: string | null;
  isConfigured: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
  clearPasswordRecovery: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const validateSessionAdmin = useCallback(async (nextSession: Session | null) => {
    if (!nextSession?.user) {
      setSession(null);
      setIsAuthorizedAdmin(false);
      setIsLoading(false);
      return;
    }

    try {
      const check = await verifyAdminMembership(nextSession.user);
      if (check.isAdmin) {
        setSession(nextSession);
        setIsAuthorizedAdmin(true);
        setAuthError(null);
      } else {
        setAuthError(
          check.error ?? 'Access denied. This account is not an authorized MineMart administrator.'
        );
        await signOutAdmin();
        setSession(null);
        setIsAuthorizedAdmin(false);
      }
    } catch (err) {
      setAuthError(getFriendlyErrorMessage(err));
      setSession(null);
      setIsAuthorizedAdmin(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    let mounted = true;

    getActiveSession()
      .then((activeSession) => {
        if (!mounted) return;
        return validateSessionAdmin(activeSession);
      })
      .catch((err) => {
        if (!mounted) return;
        setAuthError(getFriendlyErrorMessage(err));
        setIsLoading(false);
      });

    const unsubscribe = subscribeToAuthChanges((event, nextSession) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT') {
        setSession(null);
        setIsAuthorizedAdmin(false);
        setIsPasswordRecovery(false);
        setIsLoading(false);
        return;
      }
      if (event === 'PASSWORD_RECOVERY') {
        setSession(nextSession);
        setIsPasswordRecovery(true);
        setIsLoading(false);
        return;
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void validateSessionAdmin(nextSession);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [validateSessionAdmin]);

  const login = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    const nextSession = await signInAdmin(email, password);
    setSession(nextSession);
    setIsAuthorizedAdmin(true);
  }, []);

  const logout = useCallback(async () => {
    await signOutAdmin();
    setSession(null);
    setIsAuthorizedAdmin(false);
    setIsPasswordRecovery(false);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const clearPasswordRecovery = useCallback(() => setIsPasswordRecovery(false), []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        isLoading,
        isAuthorizedAdmin,
        isPasswordRecovery,
        authError,
        isConfigured: isSupabaseConfigured,
        login,
        logout,
        clearAuthError,
        clearPasswordRecovery,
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
