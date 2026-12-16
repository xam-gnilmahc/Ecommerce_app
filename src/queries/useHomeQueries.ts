import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { productsApi, PRODUCTS_PAGE_SIZE } from '../api/products.api';
import { queryKeys } from './queryKeys';
import { getRecentlyViewedIds } from '../utils/recentlyViewed';

const PRODUCT_STALE_TIME = 5 * 60_000;

export const useFilterOptions = () =>
  useQuery({
    queryKey: queryKeys.products.filterOptions,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const rows = await productsApi.listFilterOptions();
      const categories = new Set<string>();
      const brands = new Set<string>();
      const categoryBrands: Record<string, Set<string>> = {};

      rows.forEach(row => {
        if (row.category) categories.add(row.category);
        if (row.brand) brands.add(row.brand);
        if (row.category && row.brand) {
          if (!categoryBrands[row.category])
            categoryBrands[row.category] = new Set();
          categoryBrands[row.category].add(row.brand);
        }
      });

      const cb: Record<string, string[]> = {};
      Object.keys(categoryBrands).forEach(category => {
        cb[category] = Array.from(categoryBrands[category]).sort();
      });

      return {
        categories: Array.from(categories).sort(),
        brands: Array.from(brands).sort(),
        categoryBrands: cb,
      };
    },
  });

export const useBrandProducts = (brand: string, enabled = true) =>
  useInfiniteQuery({
    queryKey: queryKeys.products.brand(brand),
    enabled,
    staleTime: PRODUCT_STALE_TIME,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      productsApi.listBrand(
        brand,
        pageParam * PRODUCTS_PAGE_SIZE,
        PRODUCTS_PAGE_SIZE,
      ),
    getNextPageParam: (lastPage, pages) =>
      lastPage.length < PRODUCTS_PAGE_SIZE ? undefined : pages.length,
  });

// home fallback list: one brand limited to one category
export const useBrandCategoryProducts = (
  brand: string,
  category: string,
  enabled = true,
) =>
  useInfiniteQuery({
    queryKey: queryKeys.products.brandCategory(brand, category),
    enabled,
    staleTime: PRODUCT_STALE_TIME,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      productsApi.listBrandCategory(
        brand,
        category,
        pageParam * PRODUCTS_PAGE_SIZE,
        PRODUCTS_PAGE_SIZE,
      ),
    getNextPageParam: (lastPage, pages) =>
      lastPage.length < PRODUCTS_PAGE_SIZE ? undefined : pages.length,
  });

export const useProductsByIds = (ids: number[], enabled = true) =>
  useQuery({
    queryKey: queryKeys.products.byIds(ids),
    enabled: enabled && ids.length > 0,
    staleTime: PRODUCT_STALE_TIME,
    queryFn: () => productsApi.listByIds(ids),
  });

export const useFilteredProducts = (
  filters: { categories: string[]; brands: string[] },
  enabled = true,
) =>
  useQuery({
    queryKey: queryKeys.products.filtered(filters),
    enabled,
    staleTime: PRODUCT_STALE_TIME,
    queryFn: () => productsApi.listFiltered(filters),
  });

export const useRecentlyViewedIds = () =>
  useQuery({
    queryKey: queryKeys.recentlyViewed,
    staleTime: 0,
    queryFn: getRecentlyViewedIds,
  });
