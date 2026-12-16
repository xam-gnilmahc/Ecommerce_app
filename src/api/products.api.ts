import { apiClient } from './apiClient';
import { Product } from '../types/product';

export type ProductDetail = Product & {
  product_images?: { id: number; image_url: string; product_id: number }[];
  product_items?: {
    id: number;
    size?: string;
    color?: string;
    sku_number?: string;
  }[];
};

export type ProductFilters = {
  categories?: string[];
  brands?: string[];
  from?: number;
  to?: number;
};

const PRODUCT_PATH = '/rest/v1/products';
export const PRODUCTS_PAGE_SIZE = 100;
export const FILTERED_PAGE_SIZE = 40;

const inList = (values?: string[]) =>
  values && values.length
    ? `in.(${values.map(v => `"${v}"`).join(',')})`
    : undefined;

export const productsApi = {
  listBrand: (brand: string, from = 0, limit = PRODUCTS_PAGE_SIZE) =>
    apiClient.get<Product[]>(PRODUCT_PATH, {
      query: {
        select: '*',
        is_active: 'eq.true',
        brand: inList([brand]),
        order: 'id.asc',
        limit,
        offset: from,
      },
    }),

  // home fallback: one brand narrowed to one category (Google earbuds)
  listBrandCategory: (
    brand: string,
    category: string,
    from = 0,
    limit = PRODUCTS_PAGE_SIZE,
  ) =>
    apiClient.get<Product[]>(PRODUCT_PATH, {
      query: {
        select: '*',
        is_active: 'eq.true',
        brand: inList([brand]),
        category: inList([category]),
        order: 'id.asc',
        limit,
        offset: from,
      },
    }),

  listByIds: async (ids: number[]) => {
    if (!ids.length) return [];
    const rows = await apiClient.get<Product[]>(PRODUCT_PATH, {
      query: {
        select: '*',
        id: `in.(${ids.join(',')})`,
      },
    });
    // Keep the order of the ids you passed (recently viewed list).
    const byId = new Map(rows.map(p => [p.id, p]));
    return ids.map(id => byId.get(id)).filter(Boolean) as Product[];
  },

  listFiltered: ({
    categories = [],
    brands = [],
    from = 0,
    to = FILTERED_PAGE_SIZE - 1,
  }: ProductFilters) =>
    apiClient.get<Product[]>(PRODUCT_PATH, {
      query: {
        select: '*',
        is_active: 'eq.true',
        category: inList(categories),
        brand: inList(brands),
        order: 'id.asc',
        limit: to - from + 1,
        offset: from,
      },
    }),

  listFilterOptions: () =>
    apiClient.get<{ category: string | null; brand: string | null }[]>(
      PRODUCT_PATH,
      {
        query: {
          select: 'category,brand',
          is_active: 'eq.true',
          limit: 2000,
        },
      },
    ),

  detail: async (id: number) => {
    const rows = await apiClient.get<ProductDetail[]>(PRODUCT_PATH, {
      query: {
        select:
          '*,product_images(id,image_url,product_id),product_items(id,size,color,sku_number)',
        id: `eq.${id}`,
        limit: 1,
      },
    });
    if (!rows.length) throw new Error('Product not found');
    return rows[0];
  },

  stock: async (productId: number) => {
    const rows = await apiClient.get<
      { stock_quantity: number | string | null }[]
    >('/rest/v1/inventory', {
      query: {
        select: 'stock_quantity',
        product_id: `eq.${productId}`,
        limit: 1,
      },
    });
    if (!rows.length) return 0;
    return Number(rows[0].stock_quantity ?? 0);
  },

  // one request for a whole list; a product with no inventory row counts
  // as 0, same rule as the single stock() above
  stocksByIds: async (ids: number[]): Promise<Record<number, number>> => {
    if (!ids.length) return {};
    const rows = await apiClient.get<
      { product_id: number; stock_quantity: number | string | null }[]
    >('/rest/v1/inventory', {
      query: {
        select: 'product_id,stock_quantity',
        product_id: `in.(${ids.join(',')})`,
      },
    });
    const map: Record<number, number> = {};
    rows.forEach(row => {
      map[row.product_id] = Number(row.stock_quantity ?? 0);
    });
    return map;
  },

  search: async (query: string, limit = 40) => {
    const raw = query.trim();
    if (!raw) return [];

    try {
      return await apiClient.post<Product[]>('/rest/v1/rpc/search_products', {
        query_text: raw,
        max_rows: limit,
      });
    } catch {
      // Fallback if the database function is not available.
      return apiClient.get<Product[]>(PRODUCT_PATH, {
        query: {
          select: '*',
          or: `(name.ilike.%${raw}%,brand.ilike.%${raw}%,type.ilike.%${raw}%,description.ilike.%${raw}%)`,
          is_active: 'eq.true',
          order: 'id.asc',
          limit,
        },
      });
    }
  },
};
