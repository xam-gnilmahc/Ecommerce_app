import { useInfiniteQuery } from '@tanstack/react-query';
import { notificationsApi } from '../api/notifications.api';
import { queryKeys } from './queryKeys';
import { useAuth } from '../context/AuthContext';

const PAGE_SIZE = 60;

export const useNotifications = () => {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useInfiniteQuery({
    queryKey: queryKeys.notifications.list(userId),
    enabled: !!userId,
    staleTime: 30_000,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      notificationsApi.list(
        userId,
        pageParam * PAGE_SIZE,
        pageParam * PAGE_SIZE + PAGE_SIZE - 1,
      ),
    getNextPageParam: (lastPage, pages) =>
      lastPage.length < PAGE_SIZE ? undefined : pages.length,
  });
};
