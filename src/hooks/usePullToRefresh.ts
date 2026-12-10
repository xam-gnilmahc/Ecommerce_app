import { useState, useCallback } from 'react';

export const usePullToRefresh = (fetchFunction: () => Promise<any>) => {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchFunction();
    } catch {
      // Errors are handled by the screen or the global offline banner.
    } finally {
      setRefreshing(false);
    }
  }, [fetchFunction]);

  return { refreshing, onRefresh };
};
