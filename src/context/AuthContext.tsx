// Tracks who is signed in. Products, cart and orders live in TanStack Query,
// not here. Sign-in starts via email/password, Google id token, or getSession
// on app open. Creating an account does not sign the user in. No token
// refresh: when the long-lived Supabase access token ends, sign in again.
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
import jwt_decode from 'jwt-decode';
import { authApi } from '../api/auth.api';
import { usersApi } from '../api/users.api';
import { setAccessToken, setOnUnauthorized } from '../api/tokenStore';
import { queryClient } from '../queries/queryClient';
import { User, DecodedToken } from '../types/auth';

export type AuthResult = { error: string | null };

// the only part of a Supabase session this file needs
type SessionResult = {
  session: { access_token?: string } | null;
  error: string | null;
};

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
  refreshUser: () => Promise<User | null>;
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
  refreshUser: async () => null,
});

// any screen can ask "who is signed in?" with this
export const useAuth = () => useContext(AuthContext);

// read the login token; a broken token returns null instead of crashing
const decode = (token: string): DecodedToken | null => {
  try {
    return jwt_decode<DecodedToken>(token);
  } catch {
    return null;
  }
};

// build the simple user object we show on screen, from the token; no
// profile pic comes from the login anymore
const userFromToken = (decoded: DecodedToken): User => ({
  id: decoded.sub,
  email: decoded.email,
  name: decoded.user_metadata?.full_name || '',
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  // signed-in user; null means not signed in
  const [user, setUser] = useState<User | null>(null);
  // true while checking for a saved session, so the splash stays up
  const [loading, setLoading] = useState(true);
  // id of the current user; compared to catch a real user change
  const userIdRef = useRef<string | null>(null);
  // wipe everything the next person on this phone could see
  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    userIdRef.current = null;
    queryClient.clear();
  }, []);

  // the api client runs outside React and can't sign anyone out itself, so
  // on a 401 it calls back here and we clear the session; RootNavigator then
  // shows the login screen
  useEffect(() => {
    setOnUnauthorized(() => clearSession());
    return () => setOnUnauthorized(null);
  }, [clearSession]);

  // load the profile row in the background, creating one if missing. If it
  // fails (offline, or the database says no), keep the token-built user;
  // the app still works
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
      });
      if (created) setUser(created);
    } catch {
      // Keep the user we already have.
    }
  }, []);

  // turn a token into the current session: keep the token, show the user,
  // then load the full profile
  const applySession = useCallback(
    (token: string | null) => {
      const decoded = token ? decode(token) : null;
      if (!token || !decoded) {
        clearSession();
        return;
      }

      setAccessToken(token);

      // don't show the last person's data if a different user signs in
      if (userIdRef.current && userIdRef.current !== decoded.sub) {
        queryClient.clear();
      }
      userIdRef.current = decoded.sub;

      setUser(userFromToken(decoded));
      syncProfile(decoded);
    },
    [clearSession, syncProfile],
  );

  // read the session saved on the phone and make it the current session
  const restoreSession = useCallback(async () => {
    setLoading(true);
    try {
      const { session } = await authApi.getSession();
      applySession(session?.access_token ?? null);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [applySession, clearSession]);

  // first thing the app does: look for a saved session, so a signed-in user
  // stays signed in after closing the app. Runs once, not on every screen change
  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  // one shared path for email login and Google login; both get a session
  // the same way, so the steps are written once
  const runAuthCall = useCallback(
    async (call: () => Promise<SessionResult>, fallback: string) => {
      try {
        const { session, error } = await call();
        if (error) return { error };
        if (session?.access_token) applySession(session.access_token);
        return { error: null };
      } catch (error: any) {
        // no internet is a real message for the user, so keep it
        if (error?.isOffline) return { error: error.message };
        return { error: fallback };
      }
    },
    [applySession],
  );

  // sign in with email and password
  const login = useCallback(
    (email: string, password: string) =>
      runAuthCall(
        () => authApi.signIn(email, password),
        'Something went wrong during login',
      ),
    [runAuthCall],
  );

  // sign in with Google: the app has an id token, we hand it to the login
  // service to start the session
  const loginWithGoogleIdToken = useCallback(
    (idToken: string) =>
      runAuthCall(
        () => authApi.signInWithIdToken(idToken),
        'Something went wrong',
      ),
    [runAuthCall],
  );

  // make a new account; this does not sign the user in, they sign in after
  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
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

  // send a reset link, but only when the email belongs to an account
  const requestPasswordReset = useCallback(async (email: string) => {
    try {
      const account = await usersApi.findByEmailId(email);
      if (!account) return { error: 'No account found with that email.' };
      const { error } = await authApi.resetPassword(email);
      return { error };
    } catch (error: any) {
      if (error?.isOffline) return { error: error.message };
      return { error: 'Could not send the reset email. Try again.' };
    }
  }, []);

  // Re-read the current user row. Used after a profile update so every screen
  // that reads useAuth().user (Home avatar, Profile) shows the new data.
  const refreshUser = useCallback(async (): Promise<User | null> => {
    if (!user) return null;
    try {
      let row = user.id ? await usersApi.findById(user.id) : null;
      if (!row && user.email) row = await usersApi.findByEmail(user.email);
      if (row) {
        setUser(row);
        return row;
      }
    } catch {
      // Keep the user we already have.
    }
    return null;
  }, [user]);

  // sign out in the login service; clean up the phone either way
  const logout = useCallback(async () => {
    try {
      await authApi.signOut();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  // everything a screen can use through useAuth()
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
      refreshUser,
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
      refreshUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
