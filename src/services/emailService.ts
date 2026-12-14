import { apiClient } from '../api/apiClient';

// Supabase Edge Functions send the emails and push messages.
const postToFunction = async (
  name: string,
  payload: unknown,
): Promise<void> => {
  try {
    await apiClient.post(`/functions/v1/${name}`, payload, { auth: false });
  } catch (error) {
    console.error(`Function ${name} failed:`, error);
  }
};

export async function sendOrderEmail(
  userName: any,
  userEmail: any,
  cartList: any,
  address: any,
  cartTotal: any,
  orderId: any,
  orderDate: any,
): Promise<void> {
  await postToFunction('clever-function', {
    userName,
    userEmail,
    cartList,
    address,
    cartTotal,
    orderId,
    orderDate,
  });
}
