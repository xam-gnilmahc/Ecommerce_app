import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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

// drives the badge on the Home bell; one small count query, cached like the
// list so an order placed a moment ago shows up after its invalidation
export const useUnreadCount = () => {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: queryKeys.notifications.unread(userId),
    enabled: !!userId,
    staleTime: 30_000,
    queryFn: () => notificationsApi.unreadCount(userId),
  });
};

// clears every unread row in one PATCH; the badge and list both refresh
export const useMarkAllRead = () => {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationsApi.markAllRead(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.unread(userId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.list(userId),
      });
    },
  });
};
