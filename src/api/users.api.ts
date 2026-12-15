import { apiClient } from './apiClient';
import { User } from '../types/auth';

export type UserRow = User & { created_at?: string };

export const usersApi = {
  findByEmail: async (email: string): Promise<UserRow | null> => {
    const rows = await apiClient.get<UserRow[]>('/rest/v1/users', {
      query: { select: '*', email: `eq.${email}`, limit: 1 },
    });
    return rows[0] ?? null;
  },

  findById: async (id: string): Promise<UserRow | null> => {
    const rows = await apiClient.get<UserRow[]>('/rest/v1/users', {
      query: { select: '*', id: `eq.${id}`, limit: 1 },
    });
    return rows[0] ?? null;
  },

  findByEmailId: async (email: string): Promise<{ id: string } | null> => {
    const rows = await apiClient.get<{ id: string }[]>('/rest/v1/users', {
      query: { select: 'id', email: `eq.${email}`, limit: 1 },
    });
    return rows[0] ?? null;
  },

  create: async (user: UserRow): Promise<UserRow | null> => {
    const rows = await apiClient.post<UserRow[]>('/rest/v1/users', user, {
      query: { select: '*' },
      headers: { Prefer: 'return=representation' },
    });
    return rows[0] ?? null;
  },

  // write a new profile picture URL; returns the updated user row
  updateProfile: async (
    column: 'id' | 'email',
    value: string,
    profileUrl: string,
  ): Promise<UserRow | null> => {
    const rows = await apiClient.patch<UserRow[]>(
      '/rest/v1/users',
      { profile: profileUrl },
      {
        query: { [column]: `eq.${value}`, select: '*' },
        headers: { Prefer: 'return=representation' },
      },
    );
    return rows[0] ?? null;
  },
};
