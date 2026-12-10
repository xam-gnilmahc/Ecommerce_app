/** Currency used by the store checkout, like the web store. */
export const EXPRESS_CURRENCY = 'usd';

// Stripe needs these two values for the payment sheet, so they cannot go:
// - the shop name is printed at the top of the sheet;
// - the country tells Google Pay where the shop is.
// Everything else is read from the PaymentIntent on the server.

/** Shop name Stripe shows at the top of the payment sheet. */
export const EXPRESS_MERCHANT_NAME = 'MyEcommerceApp';

/** Shop country for Google Pay, as a two-letter code. */
export const EXPRESS_COUNTRY = 'US';

// Apple Pay is off on purpose: it needs an Apple merchant identifier, and
// this store does not use one. Google Pay and Link need no identifier.

/** Shipping method id stored on the order. Matches the store's free rate. */
export const EXPRESS_SHIPPING_METHOD = 'free';

