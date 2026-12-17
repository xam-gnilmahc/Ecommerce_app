import { apiClient } from './apiClient';
import { cartApi } from './cart.api';
import { sendOrderEmail } from '../services/emailService';
import { sendOrderEvent, sendOrderPush } from '../services/pushService';
import { CartItem } from '../types/cart';
import { OrderData, StripeData } from '../types/order';
import { User } from '../types/auth';

const ORDERS_PATH = '/rest/v1/orders';
const ORDER_ITEMS_PATH = '/rest/v1/order_items';
const PAYMENT_LOG_PATH = '/rest/v1/orderpayments_logs';

const ORDER_LIST_SELECT =
  'id,user_id,status,total_amount,created_at,order_date,tracking_number,shipping_method,order_items(id,product_id,quantity,price_each,products:product_id(id,name,banner_url,amount))';

const ORDER_DETAIL_SELECT =
  '*,order_items(id,product_id,quantity,price_each,products:product_id(id,name,banner_url,amount,description)),orderpayments_logs(*)';

export type Order = Record<string, any>;

const generateTrackingCode = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return `ORD-${Array.from(
    { length: 6 },
    () => chars[Math.floor(Math.random() * chars.length)],
  ).join('')}`;
};

const createUniqueTrackingCode = async (): Promise<string> => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = generateTrackingCode();
    const existing = await apiClient.get<{ id: number }[]>(ORDERS_PATH, {
      query: { select: 'id', tracking_number: `eq.${code}`, limit: 1 },
    });
    if (!existing.length) return code;
  }
  return generateTrackingCode();
};

/**
 * Existing order for this Stripe payment, so a retry after a dropped response
 * never saves a second one. Null if the lookup fails; saving must not depend on it.
 */
const findOrderIdByPayment = async (
  transactionId: string,
): Promise<number | null> => {
  try {
    const logs = await apiClient.get<{ order_id: number }[]>(
      PAYMENT_LOG_PATH,
      {
        query: {
          select: 'order_id',
          stripe_payment_id: `eq.${transactionId}`,
          limit: 1,
        },
      },
    );
    return logs?.[0]?.order_id ?? null;
  } catch {
    return null;
  }
};

const hasOrderItems = async (orderId: number): Promise<boolean> => {
  try {
    const rows = await apiClient.get<{ id: number }[]>(ORDER_ITEMS_PATH, {
      query: { select: 'id', order_id: `eq.${orderId}`, limit: 1 },
    });
    return rows.length > 0;
  } catch {
    // Unknown: assume the items are there rather than duplicating them.
    return true;
  }
};

const insertOrderItems = (orderId: number, items: CartItem[]) =>
  apiClient.post(
    ORDER_ITEMS_PATH,
    items.map(item => ({
      order_id: orderId,
      product_id: item.product_id,
      quantity: item.quantity,
      price_each: item.amount,
    })),
  );

export const ordersApi = {
  list: (userId: string) => {
    if (!userId) return Promise.resolve<Order[]>([]);
    return apiClient.get<Order[]>(ORDERS_PATH, {
      query: {
        select: ORDER_LIST_SELECT,
        user_id: `eq.${userId}`,
        order: 'created_at.desc',
      },
    });
  },

  detail: async (id: number | string) => {
    const rows = await apiClient.get<Order[]>(ORDERS_PATH, {
      query: { select: ORDER_DETAIL_SELECT, id: `eq.${id}`, limit: 1 },
    });
    return rows[0] ?? null;
  },

  place: async (
    user: User,
    orderData: OrderData,
    stripeData: StripeData,
    cart?: CartItem[],
  ): Promise<number> => {
    const items = cart ?? (await cartApi.getCart(user.id));
    const paymentId = String(stripeData.transactionId || '').trim();

    // Same payment already saved: hand back that order instead of a duplicate.
    if (paymentId) {
      const existingOrderId = await findOrderIdByPayment(paymentId);
      if (existingOrderId) {
        if (items.length && !(await hasOrderItems(existingOrderId))) {
          await insertOrderItems(existingOrderId, items).catch(() => {});
        }
        return existingOrderId;
      }
    }

    if (!items.length) throw new Error('Cart is empty');

    const getRandomDays = (min: number, max: number) =>
      Math.floor(Math.random() * (max - min + 1)) + min;
    const daysToAdd =
      orderData.shipping_method === 'free'
        ? getRandomDays(7, 23)
        : getRandomDays(1, 3);
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + daysToAdd);

    const trackingCode = await createUniqueTrackingCode();

    const created = await apiClient.post<{ id: number }[]>(
      ORDERS_PATH,
      {
        user_id: user.id,
        status:
          orderData.payment_status === 'success' ? 'Confirmed' : 'Pending',
        created_at: new Date().toISOString(),
        total_amount: orderData.amount,
        shipping_address: orderData.address,
        payment_status: orderData.payment_status,
        order_date: deliveryDate.toISOString(),
        tracking_number: trackingCode,
        shipping_method:
          orderData.shipping_method === 'free' ? 0 : 1,
        order_type: 'cart',
        items_count: items.reduce(
          (sum, item) => sum + (item.quantity || 0),
          0,
        ),
      },
      { query: { select: '*' }, headers: { Prefer: 'return=representation' } },
    );

    const newOrder = created?.[0];
    if (!newOrder) throw new Error('Could not create the order');

    // Payment log goes in first: it links this Stripe payment to the order,
    // so a retry after a partial failure finds this order again.
    await apiClient.post(PAYMENT_LOG_PATH, {
      order_id: newOrder.id,
      stripe_payment_id: stripeData.transactionId,
      charge_id: stripeData.chargeId,
      status: stripeData.message,
      amount: orderData.amount,
      currency: 'USD',
      response_data: stripeData,
    });

    await insertOrderItems(newOrder.id, items);

    // Email and notification are best effort: the order already exists.
    const addressText = `${orderData.address.addressLine1 || ''} ${orderData.address.addressLine2 || ''}, ${orderData.address.state || ''}, ${orderData.address.country || ''} - ${orderData.address.zipCode || ''}`.trim();
    sendOrderEmail(
      user.name,
      orderData.email,
      items,
      addressText,
      orderData.amount,
      newOrder.id,
      deliveryDate.toISOString(),
    ).catch(() => {});

    const title = 'Order Confirmation';
    const orderMessage = `Thank you for your order! We've received your order and it's being processed. You'll get a shipping confirmation when your items are on the way.`;

    await apiClient
      .post('/rest/v1/notifications', {
        user_id: user.id,
        order_id: newOrder.id,
        message: orderMessage,
        read: false,
        type: 0,
      })
      .catch(() => {});

    // push and channel event are best effort, like the email; never block the saved order
    sendOrderPush(user.id, newOrder.id, orderMessage, 0).catch(() => {});
    sendOrderEvent(user.id, newOrder.id, title, orderMessage, 0).catch(() => {});

    await cartApi.clear(user.id).catch(() => {});

    return newOrder.id;
  },
};
