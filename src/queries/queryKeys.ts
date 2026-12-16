export type ProductFilterKey = {
  categories: string[];
  brands: string[];
};

export const queryKeys = {
  recentlyViewed: ['recentlyViewed'] as const,

  user: {
    all: ['user'] as const,
    current: (userId: string) => ['user', userId] as const,
  },

  products: {
    all: ['products'] as const,
    brand: (brand: string) => ['products', 'brand', brand] as const,
    brandCategory: (brand: string, category: string) =>
      ['products', 'brandCategory', brand, category] as const,
    filtered: (filters: ProductFilterKey) =>
      [
        'products',
        'filtered',
        [...filters.categories].sort(),
        [...filters.brands].sort(),
      ] as const,
    byIds: (ids: number[]) => ['products', 'byIds', ids] as const,
    detail: (id: number) => ['products', 'detail', id] as const,
    stock: (id: number) => ['products', 'stock', id] as const,
    stockMany: (ids: number[]) => ['products', 'stockMany', ids] as const,
    filterOptions: ['products', 'filterOptions'] as const,
    search: (term: string) => ['products', 'search', term] as const,
  },

  cart: {
    all: ['cart'] as const,
    list: (userId: string) => ['cart', userId] as const,
  },

  orders: {
    all: ['orders'] as const,
    list: (userId: string) => ['orders', userId] as const,
    detail: (userId: string, id: number | string) =>
      ['orders', userId, 'detail', String(id)] as const,
  },

  notifications: {
    all: ['notifications'] as const,
    list: (userId: string) => ['notifications', userId] as const,
    unread: (userId: string) => ['notifications', userId, 'unread'] as const,
  },
};
