import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../api/orders.api';
import { queryKeys } from './queryKeys';
import { useAuth } from '../context/AuthContext';
import { OrderData, StripeData } from '../types/order';
import type { CartItem } from '../types/cart';

export const useOrders = () => {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: queryKeys.orders.list(userId),
    enabled: !!userId,
    staleTime: 30_000,
    queryFn: () => ordersApi.list(userId),
  });
};

export const useOrderDetail = (id: number | string) => {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: queryKeys.orders.detail(userId, id),
    enabled: !!userId && id !== undefined && id !== null,
    staleTime: 30_000,
    queryFn: () => ordersApi.detail(id),
  });
};

export const usePlaceOrder = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    // The cart that was priced is sent along, so the saved items always match
    // the amount that was charged even if the server cart changed meanwhile.
    mutationFn: (input: {
      orderData: OrderData;
      stripeData: StripeData;
      cart?: CartItem[];
    }) => {
      if (!user) throw new Error('User not logged in');
      return ordersApi.place(
        user,
        input.orderData,
        input.stripeData,
        input.cart,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cart.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
};
