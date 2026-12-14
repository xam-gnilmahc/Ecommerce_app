import { apiClient } from './apiClient';

export type ShippingAddress = {
  id: number;
  user_id: string;
  label: string;
  address_line1: string;
  address_line2: string;
  country: string;
  state: string;
  zip_code: string;
  is_default: boolean;
  created_at?: string;
  updated_at?: string;
};

const PATH = '/rest/v1/shipping_addresses';

export const addressesApi = {
  list: (userId: string) =>
    apiClient.get<ShippingAddress[]>(PATH, {
      query: {
        select: '*',
        user_id: `eq.${userId}`,
        order: 'is_default.desc,created_at.desc',
      },
    }),

  create: (userId: string, data: Omit<ShippingAddress, 'id' | 'user_id' | 'created_at' | 'updated_at'>) =>
    apiClient.post<ShippingAddress[]>(
      PATH,
      { user_id: userId, ...data },
      {
        query: { select: '*' },
        headers: { Prefer: 'return=representation' },
      },
    ),

  update: (id: number, data: Partial<Omit<ShippingAddress, 'id' | 'user_id' | 'created_at' | 'updated_at'>>) =>
    apiClient.patch<ShippingAddress[]>(
      PATH,
      data,
      { query: { id: `eq.${id}`, select: '*' }, headers: { Prefer: 'return=representation' } },
    ),

  remove: (id: number) =>
    apiClient.delete(PATH, { query: { id: `eq.${id}` } }),

  setDefault: async (userId: string, id: number): Promise<void> => {
    await apiClient.patch(PATH, { is_default: false }, { query: { user_id: `eq.${userId}` } });
    await apiClient.patch(PATH, { is_default: true, updated_at: new Date().toISOString() }, {
      query: { id: `eq.${id}` },
    });
  },
};