import {
  SUPABASE_URL,
  SUPABASE_KEY,
  WEB_CLIENT_ID,
  STRIPE_PUBLISHABLE_KEY,
  PAYMENT_INTENT_URL,
  PUSHER_APP_KEY,
  PUSHER_CLUSTER,
} from '@env';

const setting = {
  SUPABASE_URL,
  SUPABASE_KEY,
  WEB_CLIENT_ID,
  // Same Stripe account and PaymentIntent endpoint as the web store.
  STRIPE_PUBLISHABLE_KEY,
  PAYMENT_INTENT_URL,
};

export default setting;
