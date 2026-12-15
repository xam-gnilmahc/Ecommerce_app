import type { ExpressWallet } from '../../api/payments.api';

/** one product line, shown above the wallet button and sent with the order */
export type ExpressLineItem = {
  name: string;
  /** line total in dollars: unit price times quantity */
  amount: number;
};

/** address from the wallet or card form; never empty */
export type ExpressAddress = {
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

/** everything the checkout screen needs after Stripe confirms the payment */
export type ExpressAuthorization = {
  paymentIntentId: string;
  /** known only when the customer tapped a named wallet button */
  wallet?: ExpressWallet;
  items?: ExpressLineItem[];
  /** buyer email; never empty, the signed-in email is used when Stripe has none */
  email: string;
  /** buyer name; never empty, the signed-in name is used when Stripe has none */
  name: string;
  /** shipping address; falls back to the given address when Stripe has none */
  address: ExpressAddress;
};

/** error with a message we can show the customer as it is */
export class ExpressPaymentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExpressPaymentError';
  }
}
