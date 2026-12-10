import { supabase } from './supabaseClient';

// Supabase Auth owns session persistence, token refresh and the auth lock.
// These thin wrappers keep every auth call in one place, so no screen talks to
// the auth service directly.
export const authApi = {
  getSession: async () => {
    const { data, error } = await supabase.auth.getSession();
    return { session: data?.session ?? null, error: error?.message ?? null };
  },

  signIn: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { session: data?.session ?? null, error: error?.message ?? null };
  },

  signUp: async (name: string, email: string, password: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });
    return { error: error?.message ?? null };
  },

  signInWithIdToken: async (idToken: string) => {
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    });
    return { session: data?.session ?? null, error: error?.message ?? null };
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    return { error: error?.message ?? null };
  },

  refreshSession: async () => {
    const { data, error } = await supabase.auth.refreshSession();
    return { session: data?.session ?? null, error: error?.message ?? null };
  },

  resetPassword: async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    return { error: error?.message ?? null };
  },

  onAuthStateChange: (
    callback: (event: string, token: string | null) => void,
  ) => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session?.access_token ?? null);
    });
    return () => data.subscription.unsubscribe();
  },

  startAutoRefresh: () => supabase.auth.startAutoRefresh(),
  stopAutoRefresh: () => supabase.auth.stopAutoRefresh(),
};
