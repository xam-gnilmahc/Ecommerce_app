import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { LinkDisplay, useStripe } from '@stripe/stripe-react-native';
import { ResponseNotificationContext } from '../../context/ResponseNotificationContext';
import { formatCurrency, pluralizeItems } from '../../utils/format';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';
import {
  EXPRESS_COUNTRY,
  EXPRESS_MERCHANT_NAME,
  EXPRESS_SHIPPING_METHOD,
  EXPRESS_CURRENCY,
} from './expressCheckoutConfig';
import {
  assertPaid,
  startExpressPayment,
  toExpressAuthorization,
} from './expressCheckoutService';
import {
  ExpressAuthorization,
  ExpressLineItem,
  ExpressPaymentError,
} from './types';

type Props = {
  /** Total to charge in cents: subtotal plus shipping. */
  amountCents: number;
  /** Product lines, shown in the section like the web store shows them. */
  lineItems: ExpressLineItem[];
  /** Set while the order is being saved, or when the checkout is not ready. */
  disabled?: boolean;
  /** Why the button is blocked, shown under it so the tap is never a mystery. */
  disabledReason?: string | null;
  /** Buyer email, prefilled into the sheet for Link lookup. */
  email?: string;
  /** Called after Stripe confirms the payment. */
  onAuthorized: (result: ExpressAuthorization) => Promise<void>;
};

/**
 * Express checkout block: one button opens the prepared Stripe sheet, which
 * holds every method Stripe offers — Google Pay, Link, card and the rest.
 * The order is saved after Stripe reports success.
 */
const ExpressCheckout = ({
  amountCents,
  lineItems,
  disabled,
  disabledReason,
  email,
  onAuthorized,
}: Props) => {
  const { showResponse } = useContext(ResponseNotificationContext);
  const { initPaymentSheet, presentPaymentSheet, retrievePaymentIntent } =
    useStripe();

  /** Client secret of the prepared intent, or null while not ready. */
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  // Starts true when there is something to charge, so the button never shows
  // a ready-looking label for one frame before the effect prepares the sheet.
  const [preparing, setPreparing] = useState(amountCents > 0);
  const [prepareFailed, setPrepareFailed] = useState(false);
  /** True while the sheet is charging the payment. */
  const [paying, setPaying] = useState<'sheet' | null>(null);
  /** Bumped by the Retry button to ask the store for a fresh intent. */
  const [prepareAttempt, setPrepareAttempt] = useState(0);

  /**
   * Synchronous guard: setState alone is async, so two taps in the same frame
   * would both pass the `busy` check and open the sheet twice.
   */
  const busyRef = useRef(false);

  /**
   * The prepare effect reads the toast through a ref so a toast (or a network
   * blip that changes `offline`) never re-runs it and creates a second intent.
   */
  const showResponseRef = useRef(showResponse);
  useEffect(() => {
    showResponseRef.current = showResponse;
  }, [showResponse]);

  const itemCount = lineItems.length;
  const busy = preparing || paying !== null;
  const blocked = Boolean(disabled) || Boolean(disabledReason);
  const ready = Boolean(clientSecret) && !blocked;

  /**
   * Prepare the sheet: ask the store for an intent, then give it to Stripe.
   * Runs when the cart total changes, so the sheet always shows the right sum.
   */
  useEffect(() => {
    let active = true;

    const prepare = async () => {
      if (amountCents <= 0) {
        setClientSecret(null);
        setPrepareFailed(false);
        setPreparing(false);
        return;
      }

      setPreparing(true);
      setPrepareFailed(false);
      setClientSecret(null);

      try {
        const secret = await startExpressPayment({
          amountCents,
          shippingMethod: EXPRESS_SHIPPING_METHOD,
        });
        if (!active) return;

        const { error } = await initPaymentSheet({
          merchantDisplayName: EXPRESS_MERCHANT_NAME,
          paymentIntentClientSecret: secret,
          // Prefill the buyer email so Link can look up their account.
          ...(email ? { defaultBillingDetails: { email } } : {}),
          link: { display: LinkDisplay.AUTOMATIC },
          // Google Pay inside the sheet: Stripe confirms the wallet itself,
          // so the bank page works there when the card needs a sign-in.
          googlePay: {
            merchantCountryCode: EXPRESS_COUNTRY,
            testEnv: true,
            currencyCode : EXPRESS_CURRENCY,
          },
          // Put the wallets above the card form in the sheet.
          paymentMethodOrder: ['link', 'card', 'google_pay'],
          allowsDelayedPaymentMethods: false,
        });
        if (!active) return;
        if (error) {
          throw new ExpressPaymentError(error.message);
        }

        setClientSecret(secret);
      } catch (error) {
        if (!active) return;
        setPrepareFailed(true);
        const message =
          error instanceof Error
            ? error.message
            : 'Could not prepare the payment. Please try again.';
        showResponseRef.current(message, 'error');
      } finally {
        if (active) setPreparing(false);
      }
    };

    prepare();

    return () => {
      active = false;
    };
  }, [amountCents, email, initPaymentSheet, prepareAttempt]);

  /**
   * Stripe keeps the open sheet and its intent in the native layer. After a
   * failure that sheet is closed and the intent can be dead, so the next tap
   * must not present it again. Drop the secret and let the prepare step fetch
   * a fresh intent, so a second tap always starts clean.
   */
  const resetIntent = useCallback(() => {
    setClientSecret(null);
    setPrepareAttempt(attempt => attempt + 1);
  }, []);

  /** One button: open the prepared sheet, then save the order. */
  const pay = useCallback(async () => {
    if (!clientSecret || busyRef.current || blocked) return;
    busyRef.current = true;
    setPaying('sheet');

    try {
      const { error } = await presentPaymentSheet();
      // Closing the sheet is the customer's choice, not a failure.
      if (error?.code === 'Canceled') return;
      if (error) throw new ExpressPaymentError(error.message);

      const { paymentIntent, error: retrieveError } =
        await retrievePaymentIntent(clientSecret);
      if (retrieveError) throw new ExpressPaymentError(retrieveError.message);
      if (!paymentIntent) {
        throw new ExpressPaymentError(
          'The payment needs an extra step. Please try again.',
        );
      }

      // Never save an order for money that was not captured.
      assertPaid(paymentIntent);

      await onAuthorized({
        ...toExpressAuthorization(paymentIntent),
        items: lineItems,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Payment could not be completed. Please try again.';
      // The sheet is gone or the intent is used up. Throw it away, so the
      // next tap prepares a new one instead of failing on the old sheet.
      resetIntent();
      showResponse(message, 'error');
    } finally {
      busyRef.current = false;
      setPaying(null);
    }
  }, [
    blocked,
    clientSecret,
    lineItems,
    onAuthorized,
    presentPaymentSheet,
    resetIntent,
    retrievePaymentIntent,
    showResponse,
  ]);

  const retryPrepare = useCallback(() => {
    if (preparing) return;
    setPrepareAttempt(attempt => attempt + 1);
  }, [preparing]);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Express checkout</Text>
      <Text style={styles.hint}>Pay in one tap with your wallet.</Text>

      <View style={styles.itemsRow}>
        <Text style={styles.itemsText}>
          {pluralizeItems(itemCount)} · {formatCurrency(amountCents / 100)}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.payButton, (busy || !ready) && styles.buttonDisabled]}
        onPress={pay}
        disabled={busy || !ready}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Pay with express checkout"
        accessibilityState={{
          disabled: busy || !ready,
          busy,
        }}
      >
        {preparing || paying === 'sheet' ? (
          <>
            <ActivityIndicator size="small" color={BRAND.onDark} />
            <Text style={styles.payText}>
              {preparing ? 'Preparing payment' : 'Processing payment'}
            </Text>
          </>
        ) : (
          <>
            <Ionicons name="wallet" size={18} color={BRAND.onDark} />
            <Text style={styles.payText}>Express checkout</Text>
          </>
        )}
      </TouchableOpacity>

      {prepareFailed && !busy ? (
        <View style={styles.errorRow}>
          <Ionicons
            name="alert-circle-outline"
            size={16}
            color={BRAND.danger}
          />
          <Text style={styles.errorText}>Payment could not be prepared.</Text>
          <TouchableOpacity
            onPress={retryPrepare}
            style={styles.retryButton}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Retry preparing payment"
          >
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {blocked && disabledReason ? (
        <Text style={styles.reason}>{disabledReason}</Text>
      ) : null}

      <View style={styles.walletRow}>
        <Ionicons name="logo-google" size={14} color={BRAND.muted} />
        <Ionicons name="link" size={14} color={BRAND.muted} />
        <Text style={styles.walletText}>Google Pay and Link</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: BRAND.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BRAND.border,
    padding: 18,
  },
  title: {
    fontFamily: FONT, fontSize: BRAND_TEXT.base,
    fontWeight: '500',
    color: BRAND.ink,
  },
  hint: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    lineHeight: 18,
    color: BRAND.muted,
    marginTop: 4,
  },
  itemsRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
  },
  itemsText: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.inkSoft,
  },
  payButton: {
    marginTop: 14,
    height: 50,
    borderRadius: 999,
    backgroundColor: BRAND.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  payText: {
    color: BRAND.onDark,
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    fontWeight: '500',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  buttonDisabled: { opacity: 0.5 },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: BRAND.border,
    backgroundColor: BRAND.surface,
  },
  errorText: {
    flex: 1,
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    lineHeight: 16,
    color: BRAND.danger,
  },
  retryButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BRAND.borderStrong,
    backgroundColor: BRAND.background,
  },
  retryText: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    fontWeight: '500',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: BRAND.ink,
  },
  reason: {
    marginTop: 10,
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    lineHeight: 18,
    color: BRAND.muted,
    textAlign: 'center',
  },
  walletRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  walletText: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    color: BRAND.muted,
  },
});

export default ExpressCheckout;
