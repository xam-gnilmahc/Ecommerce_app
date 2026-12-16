import { apiClient } from './apiClient';

export type NotificationRow = {
  id: number;
  message: string;
  order_id: number;
  type: number;
  created_at: string;
  read?: boolean;
};

export const notificationsApi = {
  list: (userId: string, from = 0, to = 59) => {
    if (!userId) return Promise.resolve<NotificationRow[]>([]);
    return apiClient.get<NotificationRow[]>('/rest/v1/notifications', {
      query: {
        select: '*',
        user_id: `eq.${userId}`,
        order: 'id.desc',
        limit: to - from + 1,
        offset: from,
      },
    });
  },

  // rows the user has not opened yet; null read counts as unread so older
  // rows without the flag still show up in the badge
  unreadCount: async (userId: string): Promise<number> => {
    if (!userId) return 0;
    const { count } = await apiClient.getWithCount<{ id: number }>(
      '/rest/v1/notifications',
      {
        query: {
          select: 'id',
          user_id: `eq.${userId}`,
          or: '(read.eq.false,read.is.null)',
        },
      },
    );
    return count;
  },

  // one call clears everything the user has not read yet
  markAllRead: async (userId: string): Promise<void> => {
    if (!userId) return;
    await apiClient.patch(
      '/rest/v1/notifications',
      { read: true },
      {
        query: {
          user_id: `eq.${userId}`,
          or: '(read.eq.false,read.is.null)',
        },
      },
    );
  },
};
