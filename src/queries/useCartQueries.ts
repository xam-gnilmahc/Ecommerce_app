import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cartApi } from '../api/cart.api';
import { queryKeys } from './queryKeys';
import { CartItem } from '../types/cart';
import { useAuth } from '../context/AuthContext';

export const useCart = () => {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: queryKeys.cart.list(userId),
    enabled: !!userId,
    staleTime: 15_000,
    queryFn: () => cartApi.getCart(userId),
  });
};

const useOptimisticCartMutation = <TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  apply: (items: CartItem[], variables: TVariables) => CartItem[],
) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const key = queryKeys.cart.list(user?.id ?? '');

  return useMutation({
    mutationFn,
    onMutate: async (variables: TVariables) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<CartItem[]>(key);
      if (previous) {
        queryClient.setQueryData<CartItem[]>(key, apply(previous, variables));
      }
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cart.all });
    },
  });
};

export const useUpdateCartQuantity = () => {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useOptimisticCartMutation(
    (variables: { cartItemId: number; productId: number; change: number }) =>
      cartApi.changeQuantity(userId, variables.productId, variables.change),
    (items, variables) =>
      items.map(item =>
        item.id === variables.cartItemId
          ? { ...item, quantity: Math.max(1, item.quantity + variables.change) }
          : item,
      ),
  );
};

export const useRemoveCartItem = () => {
  return useOptimisticCartMutation(
    (variables: { cartItemId: number }) =>
      cartApi.removeItem(variables.cartItemId),
    // Optimistic remove: the row disappears at once and comes back if the
    // request fails (onError restores the snapshot).
    (items, variables) =>
      items.filter(item => item.id !== variables.cartItemId),
  );
};

export const useAddToCart = () => {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      productId,
      quantity,
    }: {
      productId: number;
      quantity: number;
    }) => cartApi.addItem(userId, productId, quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cart.all });
    },
  });
};
