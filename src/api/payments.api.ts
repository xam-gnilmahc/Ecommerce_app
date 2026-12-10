import { apiClient } from './apiClient';
import setting from '../config/setting';

export type ExpressWallet = 'google_pay' | 'link';

export type ExpressIntentPayload = {
  /** Total in cents: subtotal plus the selected shipping rate. */
  amount: number;
  currency: string;
  /** Optional hint for the store. Not needed to create the payment. */
  wallet?: ExpressWallet;
  shippingMethod: string;
};

export type ExpressIntent = {
  client_secret?: string;
  error?: string;
};

// The Stripe edge function uses the anon key on purpose, like the web store.
export const paymentsApi = {
  // Same endpoint the web store calls for its Express Checkout section.
  createExpressIntent: (payload: ExpressIntentPayload) =>
    apiClient.post<ExpressIntent>(
      String(setting.PAYMENT_INTENT_URL || ''),
      payload,
      { auth: false },
    ),
};
