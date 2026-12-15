import { apiClient } from './apiClient';
import { CartItem } from '../types/cart';

const CART_PATH = '/rest/v1/cart';
const CART_ITEMS_PATH = '/rest/v1/cart_items';

const CART_SELECT =
  'id,cart_items(id,cart_id,product_id,amount,quantity,products:product_id(id,name,banner_url,amount,description,rating))';

type CartRow = { id: number; cart_items?: CartItem[] };

const findCartRow = async (userId: string): Promise<CartRow | null> => {
  const rows = await apiClient.get<CartRow[]>(CART_PATH, {
    query: { select: CART_SELECT, user_id: `eq.${userId}`, limit: 1 },
  });
  return rows[0] ?? null;
};

const ensureCartId = async (userId: string): Promise<number | null> => {
  const existing = await findCartRow(userId);
  if (existing) return existing.id;

  try {
    const created = await apiClient.post<CartRow[]>(
      CART_PATH,
      { user_id: userId },
      { query: { select: 'id' }, headers: { Prefer: 'return=representation' } },
    );
    return created?.[0]?.id ?? null;
  } catch (error: any) {
    // Another request may have created the cart just before this one.
    if (error?.code === '23505' || error?.status === 409) {
      const again = await findCartRow(userId);
      return again?.id ?? null;
    }
    throw error;
  }
};

const findCartItem = async (cartId: number, productId: number) => {
  const rows = await apiClient.get<{ id: number; quantity: number }[]>(
    CART_ITEMS_PATH,
    {
      query: {
        select: 'id,quantity',
        cart_id: `eq.${cartId}`,
        product_id: `eq.${productId}`,
        limit: 1,
      },
    },
  );
  return rows[0] ?? null;
};

export const cartApi = {
  getCart: async (userId: string): Promise<CartItem[]> => {
    if (!userId) return [];
    const row = await findCartRow(userId);
    const items = (row?.cart_items ?? []) as CartItem[];
    return [...items].sort((a, b) => a.id - b.id);
  },

  addItem: async (
    userId: string,
    productId: number,
    quantity: number = 1,
  ) => {
    const cartId = await ensureCartId(userId);
    if (!cartId) return { success: false, message: 'Could not open the cart' };

    const existing = await findCartItem(cartId, productId);

    if (!existing) {
      const rows = await apiClient.get<{ amount: number | null }[]>(
        '/rest/v1/products',
        { query: { select: 'amount', id: `eq.${productId}`, limit: 1 } },
      );
      await apiClient.post(CART_ITEMS_PATH, {
        cart_id: cartId,
        product_id: productId,
        amount: Number(rows[0]?.amount ?? 0),
        quantity,
      });
      return { success: true, message: 'Added to bag' };
    }

    await apiClient.patch(
      CART_ITEMS_PATH,
      { quantity: existing.quantity + quantity },
      { query: { id: `eq.${existing.id}` } },
    );
    return { success: true, message: 'Quantity updated' };
  },

  changeQuantity: async (
    userId: string,
    productId: number,
    quantityChange: number,
  ) => {
    const cartId = await ensureCartId(userId);
    if (!cartId) return { success: false, message: 'Item not found in cart' };

    const existing = await findCartItem(cartId, productId);
    if (!existing) return { success: false, message: 'Item not found in cart' };

    const newQuantity = existing.quantity + quantityChange;
    if (newQuantity < 1)
      return { success: false, message: 'Quantity cannot be less than 1' };

    await apiClient.patch(
      CART_ITEMS_PATH,
      { quantity: newQuantity },
      { query: { id: `eq.${existing.id}` } },
    );
    return { success: true, message: 'Bag updated' };
  },

  removeItem: async (cartItemId: number) => {
    await apiClient.delete(CART_ITEMS_PATH, {
      query: { id: `eq.${cartItemId}` },
    });
    return { success: true, message: 'Item removed from bag' };
  },

  clear: async (userId: string) => {
    const cartId = await ensureCartId(userId);
    if (!cartId) return;
    await apiClient.delete(CART_ITEMS_PATH, {
      query: { cart_id: `eq.${cartId}` },
    });
  },
};
