/** currency for the store checkout, same as the web store */
export const EXPRESS_CURRENCY = 'usd';

// Stripe needs both for the payment sheet: the name prints at the top of the
// sheet, the country tells Google Pay where the shop is. Everything else is
// read from the PaymentIntent on the server.

/** shop name Stripe shows at the top of the payment sheet */
export const EXPRESS_MERCHANT_NAME = 'MyEcommerceApp';

/** shop country for Google Pay, as a two-letter code */
export const EXPRESS_COUNTRY = 'US';

// Apple Pay is off: it needs an Apple merchant identifier this store does not
// have. Google Pay and Link need no identifier.

/** shipping method id stored on the order; matches the store's free rate */
export const EXPRESS_SHIPPING_METHOD = 'free';

