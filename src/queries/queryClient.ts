import { QueryClient } from '@tanstack/react-query';
import { focusManager, onlineManager } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { isOfflineError } from '../api/apiClient';

// TanStack Query must know the real network state, so queries pause offline
// and resume when the device reconnects.
onlineManager.setEventListener(setOnline =>
  NetInfo.addEventListener(state => {
    setOnline(
      Boolean(state.isConnected) && state.isInternetReachable !== false,
    );
  }),
);

// Freshness when the user comes back to the app.
focusManager.setEventListener(handleFocus => {
  const subscription = AppState.addEventListener('change', status => {
    handleFocus(status === 'active');
  });
  return () => subscription.remove();
});

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 10 * 60_000,
      // An offline request fails at once. Retrying it only wastes time.
      retry: (failureCount, error) =>
        !isOfflineError(error) && failureCount < 2,
      retryDelay: attempt => Math.min(1000 * 2 ** attempt, 8000),
      refetchOnReconnect: true,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: 0,
    },
  },
});
