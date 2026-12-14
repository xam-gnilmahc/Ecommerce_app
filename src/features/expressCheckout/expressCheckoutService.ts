import { ExpressWallet, paymentsApi } from '../../api/payments.api';
import { EXPRESS_CURRENCY } from './expressCheckoutConfig';
import {
  ExpressAddress,
  ExpressAuthorization,
  ExpressPaymentError,
} from './types';

/** Shape of the PaymentIntent we read after Stripe confirms the payment. */
type ConfirmedIntent = {
  id: string;
  status: string;
  receiptEmail?: string | null;
  shipping?: {
    name?: string | null;
    address?: {
      line1?: string | null;
      line2?: string | null;
      city?: string | null;
      state?: string | null;
      postalCode?: string | null;
      country?: string | null;
    } | null;
  } | null;
};

/** How long the store may take to hand back a PaymentIntent before we give up. */
const PREPARE_TIMEOUT_MS = 20_000;

const withTimeout = <T>(
  promise: Promise<T>,
  ms: number,
  message: string,
): Promise<T> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new ExpressPaymentError(message)), ms);
    promise.then(
      value => {
        clearTimeout(timer);
        resolve(value);
      },
      error => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });

/**
 * Ask the store's edge function for a PaymentIntent client secret.
 * This is the same endpoint the web store calls, so both apps charge through
 * one Stripe account. No money moves until the wallet sheet is confirmed.
 * A hung request must not leave the pay button stuck on "preparing": the call
 * is bounded so the customer always gets an error and a retry.
 */
export const startExpressPayment = async (params: {
  amountCents: number;
  shippingMethod: string;
  /** Optional. The wallet is often unknown before the sheet opens. */
  wallet?: ExpressWallet;
}): Promise<string> => {
  const intent = await withTimeout(
    paymentsApi.createExpressIntent({
      amount: params.amountCents,
      currency: EXPRESS_CURRENCY,
      ...(params.wallet ? { wallet: params.wallet } : {}),
      shippingMethod: params.shippingMethod,
    }),
    PREPARE_TIMEOUT_MS,
    'Preparing the payment took too long. Please try again.',
  );

  if (!intent?.client_secret) {
    throw new ExpressPaymentError(
      intent?.error || 'Could not start the payment. Please try again.',
    );
  }

  return intent.client_secret;
};

/**
 * Turn a confirmed PaymentIntent into the details the order needs.
 * The customer details are always text, never null or undefined: a missing
 * value becomes an empty text, and a missing address becomes the fallback
 * address. The fallback is temporary, so a real form can replace it later.
 */
export const toExpressAuthorization = (
  paymentIntent: ConfirmedIntent,
  wallet?: ExpressWallet,
  fallbackAddress?: ExpressAddress,
): ExpressAuthorization => {
  const address = paymentIntent.shipping?.address;
  const fallback = fallbackAddress;

  return {
    paymentIntentId: paymentIntent.id,
    wallet,
    email: paymentIntent.receiptEmail?.trim() || '',
    name: paymentIntent.shipping?.name?.trim() || '',
    address: {
      line1: address?.line1?.trim() || fallback?.line1 || '',
      line2: address?.line2?.trim() || fallback?.line2 || '',
      city: address?.city?.trim() || fallback?.city || '',
      state: address?.state?.trim() || fallback?.state || '',
      postalCode:
        address?.postalCode?.trim() || fallback?.postalCode || '',
      country: address?.country?.trim() || fallback?.country || '',
    },
  };
};

/**
 * Check that the money was really captured.
 * A sheet can close without an error while the intent still needs an action,
 * so the status is checked before the order is written.
 * Stripe reports the status in lower case ("succeeded"), so the comparison
 * ignores case: an exact match on "Succeeded" rejected every paid order.
 */
export const assertPaid = (paymentIntent: ConfirmedIntent): void => {
  const status = (paymentIntent.status ?? '').trim().toLowerCase();
  if (status !== 'succeeded') {
    throw new ExpressPaymentError(
      `Payment was not completed (${paymentIntent.status || 'unknown status'}).`,
    );
  }
};
