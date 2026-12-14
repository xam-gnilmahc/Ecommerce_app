// This file keeps track of who is signed in.
// Products, the cart and orders do not live here. Those live in TanStack Query.
//
// A sign in can start in three places:
//   1. Email and password  -> authApi.signIn
//   2. Google              -> authApi.signInWithIdToken
//   3. Opening the app     -> authApi.getSession reads the saved session
// Making a new account does not sign the user in. They sign in after.
//
// There is no token refresh. The access token has a long life, set in
// Supabase. When it ends, the user signs in again.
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

// The only part of a Supabase session this file needs.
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

// Any screen can ask "who is signed in?" with this.
export const useAuth = () => useContext(AuthContext);

// Read the details inside a login token. If the token is broken, return
// nothing instead of crashing.
const decode = (token: string): DecodedToken | null => {
  try {
    return jwt_decode<DecodedToken>(token);
  } catch {
    return null;
  }
};

// Build the simple user object we show on screen, from the token.
const userFromToken = (decoded: DecodedToken): User => ({
  id: decoded.sub,
  email: decoded.email,
  name: decoded.user_metadata?.full_name || '',
  profile: decoded.user_metadata?.avatar_url || '',
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  // The signed-in user. Empty means "not signed in".
  const [user, setUser] = useState<User | null>(null);
  // True while the app checks for a saved session. The splash stays up then.
  const [loading, setLoading] = useState(true);
  // The id of the current user. We compare it to catch a real user change.
  const userIdRef = useRef<string | null>(null);
  // Wipe everything a user could see, so the next person starts clean.
  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    userIdRef.current = null;
    queryClient.clear();
  }, []);

  // The API client runs outside React, so it cannot sign anyone out itself.
  // When the server answers 401 (token no longer valid), it calls back here
  // and the session is cleared — RootNavigator then shows the login screen.
  useEffect(() => {
    setOnUnauthorized(() => clearSession());
    return () => setOnUnauthorized(null);
  }, [clearSession]);

  // Read the user's profile row in the background. If it is missing, make one.
  // If this fails (no internet, or the database says no), keep the simple
  // user we built from the token. The app still works.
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
      // Keep the user we already have.
    }
  }, []);

  // Turn a token into the current session: keep the token, show the user,
  // and then load the full profile.
  const applySession = useCallback(
    (token: string | null) => {
      const decoded = token ? decode(token) : null;
      if (!token || !decoded) {
        clearSession();
        return;
      }

      setAccessToken(token);

      // If a different person signs in, do not show the last person's data.
      if (userIdRef.current && userIdRef.current !== decoded.sub) {
        queryClient.clear();
      }
      userIdRef.current = decoded.sub;

      setUser(userFromToken(decoded));
      syncProfile(decoded);
    },
    [clearSession, syncProfile],
  );

  // Read the session saved on the phone, and make it the current session.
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

  // First thing the app does: look for a saved session.
  // This is why a signed-in user stays signed in after they close the app.
  // It runs one time only, not on every screen change.
  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  // One shared path for email login and Google login.
  // Both get a session the same way, so we write the steps once.
  const runAuthCall = useCallback(
    async (call: () => Promise<SessionResult>, fallback: string) => {
      try {
        const { session, error } = await call();
        if (error) return { error };
        if (session?.access_token) applySession(session.access_token);
        return { error: null };
      } catch (error: any) {
        // No internet is a real message for the user, so keep it.
        if (error?.isOffline) return { error: error.message };
        return { error: fallback };
      }
    },
    [applySession],
  );

  // Sign in with email and password.
  const login = useCallback(
    (email: string, password: string) =>
      runAuthCall(
        () => authApi.signIn(email, password),
        'Something went wrong during login',
      ),
    [runAuthCall],
  );

  // Sign in with Google. The app gets an id token, and we give it to the
  // login service to start the session.
  const loginWithGoogleIdToken = useCallback(
    (idToken: string) =>
      runAuthCall(
        () => authApi.signInWithIdToken(idToken),
        'Something went wrong',
      ),
    [runAuthCall],
  );

  // Make a new account. This does not sign the user in. They sign in after.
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

  // Send a reset link, but only when the email belongs to an account.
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

  // Sign out in the login service. Whatever happens, clean the phone too.
  const logout = useCallback(async () => {
    try {
      await authApi.signOut();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  // Everything a screen can use through useAuth().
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
