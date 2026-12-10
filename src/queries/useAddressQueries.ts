import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addressesApi, type ShippingAddress } from '../api/addresses.api';
export type { ShippingAddress };
import { useAuth } from '../context/AuthContext';

export const useAddresses = () => {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: ['addresses', userId],
    enabled: !!userId,
    staleTime: 30_000,
    queryFn: () => addressesApi.list(userId),
  });
};

export const useCreateAddress = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';

  return useMutation({
    mutationFn: (data: Omit<ShippingAddress, 'id' | 'user_id' | 'created_at' | 'updated_at'>) =>
      addressesApi.create(userId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses', userId] });
    },
  });
};

export const useUpdateAddress = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Omit<ShippingAddress, 'id' | 'user_id' | 'created_at' | 'updated_at'>> }) =>
      addressesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses', userId] });
    },
  });
};

export const useDeleteAddress = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';

  return useMutation({
    mutationFn: (id: number) => addressesApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses', userId] });
    },
  });
};

export const useSetDefaultAddress = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';

  return useMutation({
    mutationFn: (id: number) => addressesApi.setDefault(userId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses', userId] });
    },
  });
};