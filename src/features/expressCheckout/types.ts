import type { ExpressWallet } from '../../api/payments.api';

/** One product line, shown above the wallet button and sent with the order. */
export type ExpressLineItem = {
  name: string;
  /** Line total in dollars: unit price times quantity. */
  amount: number;
};

/** Address the wallet or the card form returns with the payment. Never empty. */
export type ExpressAddress = {
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

/** Everything the checkout screen needs after Stripe confirms the payment. */
export type ExpressAuthorization = {
  paymentIntentId: string;
  /** Known only when the customer tapped a named wallet button. */
  wallet?: ExpressWallet;
  items?: ExpressLineItem[];
  /** Buyer email. Never empty: the signed-in email is used when Stripe has none. */
  email: string;
  /** Buyer name. Never empty: the signed-in name is used when Stripe has none. */
  name: string;
  /** Shipping address, filled with the fallback address when Stripe has none. */
  address: ExpressAddress;
};

/** Error with a message we can show to the customer as it is. */
export class ExpressPaymentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExpressPaymentError';
  }
}
