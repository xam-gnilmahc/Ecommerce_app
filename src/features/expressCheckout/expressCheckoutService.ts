import { ExpressWallet, paymentsApi } from '../../api/payments.api';
import { EXPRESS_CURRENCY } from './expressCheckoutConfig';
import {
  ExpressAddress,
  ExpressAuthorization,
  ExpressPaymentError,
} from './types';

/** PaymentIntent shape we read after Stripe confirms the payment */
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

/** how long we wait for the store to hand back a PaymentIntent */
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
 * Ask the store's edge function for a PaymentIntent client secret (same
 * endpoint the web store uses, so both charge through one Stripe account).
 * No money moves until the sheet is confirmed. The timeout keeps the pay
 * button from hanging on "preparing" forever.
 */
export const startExpressPayment = async (params: {
  amountCents: number;
  shippingMethod: string;
  /** optional; the wallet is often unknown until the sheet opens */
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
 * Turn a confirmed PaymentIntent into the details the order needs. Every
 * field is text, never null: missing values become '' and a missing address
 * uses the fallback (temporary, replaceable by a real form later).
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
 * Check the money was captured before writing the order; the sheet can close
 * without an error while the intent still needs action. Stripe reports the
 * status lowercase ("succeeded"), so compare ignoring case: an exact match on
 * "Succeeded" rejected every paid order.
 */
export const assertPaid = (paymentIntent: ConfirmedIntent): void => {
  const status = (paymentIntent.status ?? '').trim().toLowerCase();
  if (status !== 'succeeded') {
    throw new ExpressPaymentError(
      `Payment was not completed (${paymentIntent.status || 'unknown status'}).`,
    );
  }
};
