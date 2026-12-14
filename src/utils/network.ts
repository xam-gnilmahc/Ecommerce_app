import NetInfo from '@react-native-community/netinfo';

// Drop-in replacement for fetch that rejects immediately while offline.
// Supabase Auth uses it, so a sign in fails fast without a network wait.
export const offlineAwareFetch: typeof fetch = async (input, init) => {
  const state = await NetInfo.fetch();
  if (!state.isConnected || state.isInternetReachable === false) {
    const err: any = new Error('No internet connection');
    err.isOffline = true;
    throw err;
  }
  return fetch(input, init);
};
