// src/context/AuthContext.tsx
// This context owns authentication and the user session only. Server data
// (products, cart, orders) lives in TanStack Query, never here.
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from 'react';
import { AppState } from 'react-native';
import jwt_decode from 'jwt-decode';
import { authApi } from '../api/auth.api';
import { usersApi } from '../api/users.api';
import { setAccessToken } from '../api/tokenStore';
import { setSessionRefresher } from '../api/apiClient';
import { queryClient } from '../queries/queryClient';
import { User, DecodedToken } from '../types/auth';

export type AuthResult = { error: string | null };

export type AuthContextType = {
  user: User | null;
  loading: boolean;
  isLoadingSession: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  signUp: (
    name: string,
    email: string,
    password: string,
  ) => Promise<AuthResult>;
  loginWithGoogleIdToken: (idToken: string) => Promise<AuthResult>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isLoadingSession: true,
  isAuthenticated: false,
  login: async () => ({ error: 'Not implemented' }),
  signUp: async () => ({ error: 'Not implemented' }),
  loginWithGoogleIdToken: async () => ({ error: 'Not implemented' }),
  requestPasswordReset: async () => ({ error: 'Not implemented' }),
  logout: async () => {},
  restoreSession: async () => {},
});

// Read auth state anywhere without pulling in the provider.
export const useAuth = () => useContext(AuthContext);

const decode = (token: string): DecodedToken | null => {
  try {
    return jwt_decode<DecodedToken>(token);
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const userIdRef = useRef<string | null>(null);
  const refreshInFlight = useRef<Promise<string | null> | null>(null);

  const resetSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    userIdRef.current = null;
    // The next user must never see the previous user's cached data.
    queryClient.clear();
  }, []);

  // Read the user row in the background, after the app is already usable.
  const syncProfile = useCallback(async (decoded: DecodedToken) => {
    try {
      const existing = await usersApi.findByEmail(decoded.email);
      if (existing) {
        setUser(existing);
        return;
      }
      const created = await usersApi.create({
        id: decoded.sub,
        email: decoded.email,
        name: decoded.user_metadata?.full_name || '',
        profile: decoded.user_metadata?.avatar_url || '',
      });
      if (created) setUser(created);
    } catch {
      // Keep the provisional user when offline or when RLS blocks the write.
    }
  }, []);

  const applyAccessToken = useCallback(
    (token: string | null) => {
      if (!token) {
        resetSession();
        return;
      }

      const decoded = decode(token);
      if (!decoded) {
        resetSession();
        return;
      }

      setAccessToken(token);

      if (userIdRef.current && userIdRef.current !== decoded.sub) {
        queryClient.clear();
      }
      userIdRef.current = decoded.sub;

      // Show the user at once, then refresh the profile row in the background.
      setUser({
        id: decoded.sub,
        email: decoded.email,
        name: decoded.user_metadata?.full_name || '',
        profile: decoded.user_metadata?.avatar_url || '',
      });
      syncProfile(decoded);
    },
    [resetSession, syncProfile],
  );

  const restoreSession = useCallback(async () => {
    setLoading(true);
    try {
      const { session } = await authApi.getSession();
      if (session?.access_token) {
        applyAccessToken(session.access_token);
      } else {
        resetSession();
      }
    } catch {
      resetSession();
    } finally {
      setLoading(false);
    }
  }, [applyAccessToken, resetSession]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  // Keep this module's token in sync with Supabase session changes.
  useEffect(() => {
    let syncing = false;
    const unsubscribe = authApi.onAuthStateChange((event, token) => {
      // Supabase holds its auth lock while this callback runs.
      setTimeout(() => {
        if (syncing) return;
        syncing = true;
        try {
          if (event === 'SIGNED_OUT' || !token) resetSession();
          else applyAccessToken(token);
        } finally {
          syncing = false;
        }
      }, 0);
    });

    const appStateSub = AppState.addEventListener('change', state => {
      if (state === 'active') authApi.startAutoRefresh();
      else authApi.stopAutoRefresh();
    });

    return () => {
      unsubscribe();
      appStateSub.remove();
    };
  }, [applyAccessToken, resetSession]);

  // The API client calls this on a 401, then retries the request once.
  useEffect(() => {
    const refresh = async (): Promise<string | null> => {
      if (refreshInFlight.current) return refreshInFlight.current;

      const promise = (async () => {
        try {
          const { session } = await authApi.refreshSession();
          const token = session?.access_token ?? null;
          if (!token) return null;
          setAccessToken(token);
          return token;
        } catch {
          return null;
        }
      })();

      refreshInFlight.current = promise;
      try {
        const token = await promise;
        if (!token) resetSession();
        return token;
      } finally {
        refreshInFlight.current = null;
      }
    };

    setSessionRefresher(refresh);
    return () => setSessionRefresher(null);
  }, [resetSession]);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      try {
        const { session, error } = await authApi.signIn(email, password);
        if (error) return { error };
        if (session?.access_token) applyAccessToken(session.access_token);
        return { error: null };
      } catch (error: any) {
        if (error?.isOffline) return { error: error.message };
        return { error: 'Something went wrong during login' };
      }
    },
    [applyAccessToken],
  );

  const signUp = useCallback(
    async (
      name: string,
      email: string,
      password: string,
    ): Promise<AuthResult> => {
      try {
        const { error } = await authApi.signUp(name, email, password);
        return { error };
      } catch (error: any) {
        if (error?.isOffline) return { error: error.message };
        return { error: 'Something went wrong. Try again.' };
      }
    },
    [],
  );

  const loginWithGoogleIdToken = useCallback(
    async (idToken: string): Promise<AuthResult> => {
      try {
        const { session, error } = await authApi.signInWithIdToken(idToken);
        if (error) return { error };
        if (session?.access_token) applyAccessToken(session.access_token);
        return { error: null };
      } catch {
        return { error: 'Something went wrong' };
      }
    },
    [applyAccessToken],
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthResult> => {
      try {
        const account = await usersApi.findByEmailId(email);
        if (!account) return { error: 'No account found with that email.' };

        const { error } = await authApi.resetPassword(email);
        return { error };
      } catch (error: any) {
        if (error?.isOffline) return { error: error.message };
        return { error: 'Could not send the reset email. Try again.' };
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.signOut();
    } finally {
      resetSession();
    }
  }, [resetSession]);

  const value = useMemo(
    () => ({
      user,
      loading,
      isLoadingSession: loading,
      isAuthenticated: !!user,
      login,
      signUp,
      loginWithGoogleIdToken,
      requestPasswordReset,
      logout,
      restoreSession,
    }),
    [
      user,
      loading,
      login,
      signUp,
      loginWithGoogleIdToken,
      requestPasswordReset,
      logout,
      restoreSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
