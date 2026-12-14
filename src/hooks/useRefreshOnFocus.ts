import { useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';

// Refetch when the screen is focused again. The first focus is skipped
// because the query already loaded its data on mount.
export const useRefreshOnFocus = (refetch: () => unknown) => {
  const firstFocus = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      refetch();
    }, [refetch]),
  );
};
