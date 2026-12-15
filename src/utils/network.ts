import NetInfo from '@react-native-community/netinfo';

// Fetch replacement that rejects immediately while offline; Supabase Auth uses
// it so sign-in fails fast.
export const offlineAwareFetch: typeof fetch = async (input, init) => {
  const state = await NetInfo.fetch();
  if (!state.isConnected || state.isInternetReachable === false) {
    const err: any = new Error('No internet connection');
    err.isOffline = true;
    throw err;
  }
  return fetch(input, init);
};
