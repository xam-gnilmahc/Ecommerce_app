export type Address = {
  addressLine1: string;
  addressLine2?: string;
  country: string;
  state: string;
  zipCode: string;
};

export type OrderData = {
  email: string;
  name?: string;
  address: Address;
  amount: number;
  payment_status: string;
  shipping_method?: any;
  // Set for wallet payments: the confirmed Stripe PaymentIntent.
  token?: string;
  token_type?: 'payment_intent';
  wallet?: 'google_pay' | 'link';
};

export type StripeData = {
  transactionId: string;
  chargeId: string;
  message: string;
  [key: string]: any;
};
