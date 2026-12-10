import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { productsApi } from '../api/products.api';
import { queryKeys } from './queryKeys';

const PRODUCT_STALE_TIME = 5 * 60_000;

export const useProductDetail = (id: number) =>
  useQuery({
    queryKey: queryKeys.products.detail(id),
    staleTime: PRODUCT_STALE_TIME,
    queryFn: () => productsApi.detail(id),
  });

export const useProductStock = (id: number) =>
  useQuery({
    queryKey: queryKeys.products.stock(id),
    staleTime: 60_000,
    queryFn: () => productsApi.stock(id),
  });

export const useSearchProducts = (term: string) => {
  const query = term.trim();
  return useQuery({
    queryKey: queryKeys.products.search(query),
    enabled: query.length > 0,
    staleTime: 60_000,
    // Keep the old results on screen while the next search loads.
    placeholderData: keepPreviousData,
    queryFn: () => productsApi.search(query, 40),
  });
};
