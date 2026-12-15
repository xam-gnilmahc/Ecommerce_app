import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ResponseNotificationContext } from '../../context/ResponseNotificationContext';
import { usePlaceOrder } from '../../queries/useOrderQueries';
import { useAuth } from '../../context/AuthContext';
import {
  ExpressCheckout,
  ExpressAuthorization,
  ExpressLineItem,
} from '../../features/expressCheckout';
import { getImageUrl } from '../../utils/imageUrl';
import { formatCurrency, pluralizeItems } from '../../utils/format';
import { BRAND, BRAND_TEXT, SHADOWS, FONT } from '../../theme';
import {
  AppButton,
  AppHeader,
  CheckoutSkeleton,
  EmptyState,
  ScreenWrapper,
} from '../../components/common';
import {
  useAddresses,
  useCreateAddress,
  useUpdateAddress,
  useDeleteAddress,
  useSetDefaultAddress,
  type ShippingAddress,
} from '../../queries/useAddressQueries';
import type { CartItem } from '../../types/cart';
import type { RootStackParamList } from '../../types/navigation';

type CheckoutRouteProp = RouteProp<RootStackParamList, 'Checkout'>;

const LABELS = ['Home', 'Work', 'Other'];

const emptyForm = {
  label: 'Home',
  address_line1: '',
  address_line2: '',
  country: '',
  state: '',
  zip_code: '',
  is_default: false,
};

/** Money from the database: anything unusable becomes zero, never NaN. */
const toMoney = (value: unknown): number => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
};

/** Item count from the database: anything unusable becomes zero. */
const toCount = (value: unknown): number => {
  const count = Number(value);
  return Number.isFinite(count) && count > 0 ? count : 0;
};

const Checkout = () => {
  const route = useRoute<CheckoutRouteProp>();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { showResponse } = useContext(ResponseNotificationContext);
  const { user } = useAuth();
  const placeOrder = usePlaceOrder();

  const addressesQuery = useAddresses();
  // Stable reference: the pre-select effect depends on this list.
  const addresses = useMemo(
    () => addressesQuery.data ?? [],
    [addressesQuery.data],
  );
  // `isLoading`, not `isPending`: a disabled query (signed out) stays pending
  // forever and would leave the screen stuck on a skeleton.
  const loadingAddresses = addressesQuery.isLoading;
  const addressesFailed = addressesQuery.isError && addresses.length === 0;

  const createAddress = useCreateAddress();
  const updateAddress = useUpdateAddress();
  const deleteAddress = useDeleteAddress();
  const setDefaultAddress = useSetDefaultAddress();

  const cart = route.params?.cart ?? [];
  const [showAllItems, setShowAllItems] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(
    null,
  );
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ShippingAddress | null>(null);
  const [form, setForm] = useState(emptyForm);
  /**
   * Set once Stripe has confirmed the money but the order could not be saved.
   * The customer retries the save instead of paying a second time.
   */
  const [pendingAuth, setPendingAuth] = useState<ExpressAuthorization | null>(
    null,
  );

  const unitPrice = (item: CartItem) =>
    toMoney(item.amount || item.products?.amount);
  const quantity = (item: CartItem) => toCount(item.quantity);

  const subtotal = cart.reduce(
    (sum, item) => sum + unitPrice(item) * quantity(item),
    0,
  );
  const shipping = 0;
  const total = subtotal + shipping;
  const totalItems = cart.reduce((sum, item) => sum + quantity(item), 0);

  const lineItems: ExpressLineItem[] = cart.map(item => ({
    name: item.products?.name || 'Product',
    amount: unitPrice(item) * quantity(item),
  }));

  // Pre-select the default address once the list loads.
  useEffect(() => {
    if (selectedAddressId != null) return;
    if (!addresses.length) return;
    const def = addresses.find(a => a.is_default) || addresses[0];
    setSelectedAddressId(def.id);
  }, [addresses, selectedAddressId]);

  const selectedAddress = addresses.find(a => a.id === selectedAddressId);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyForm, is_default: addresses.length === 0 });
    setShowForm(true);
  };

  const openEdit = (addr: ShippingAddress) => {
    setEditing(addr);
    setForm({
      label: addr.label || 'Home',
      address_line1: addr.address_line1 || '',
      address_line2: addr.address_line2 || '',
      country: addr.country || '',
      state: addr.state || '',
      zip_code: addr.zip_code || '',
      is_default: addr.is_default,
    });
    setShowForm(true);
  };

  const savingAddress = createAddress.isPending || updateAddress.isPending;

  const saveForm = () => {
    if (
      !form.address_line1.trim() ||
      !form.country.trim() ||
      !form.state.trim() ||
      !form.zip_code.trim()
    ) {
      showResponse('Please fill in all required fields.', 'error');
      return;
    }
    if (savingAddress) return;

    if (editing) {
      updateAddress.mutate(
        { id: editing.id, data: { ...form } },
        {
          onSuccess: () => {
            showResponse('Address updated', 'success');
            setShowForm(false);
          },
          onError: (e: any) =>
            showResponse(e?.message || 'Could not update address', 'error'),
        },
      );
    } else {
      createAddress.mutate(
        { ...form },
        {
          onSuccess: () => {
            showResponse('Address saved', 'success');
            setShowForm(false);
          },
          onError: (e: any) =>
            showResponse(e?.message || 'Could not save address', 'error'),
        },
      );
    }
  };

  const confirmDelete = (addr: ShippingAddress) => {
    if (deleteAddress.isPending) return;
    Alert.alert('Delete address?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteAddress.mutate(addr.id, {
            onSuccess: () => {
              if (selectedAddressId === addr.id) setSelectedAddressId(null);
              showResponse('Address deleted', 'success');
            },
            onError: (e: any) =>
              showResponse(e?.message || 'Could not delete address', 'error'),
          });
        },
      },
    ]);
  };

  const handleSetDefault = (addr: ShippingAddress) => {
    if (setDefaultAddress.isPending) return;
    setDefaultAddress.mutate(addr.id, {
      onSuccess: () => showResponse('Default address updated', 'success'),
      onError: (e: any) =>
        showResponse(e?.message || 'Could not set default', 'error'),
    });
  };

  /**
   * Everything the order needs, validated before it is written. Throws with a
   * message that is safe to show the customer.
   */
  const saveOrder = async (auth: ExpressAuthorization) => {
    const address = selectedAddress
      ? {
          addressLine1: selectedAddress.address_line1,
          addressLine2: selectedAddress.address_line2 || '',
          country: selectedAddress.country,
          state: selectedAddress.state,
          zipCode: selectedAddress.zip_code,
        }
      : {
          addressLine1: auth.address.line1,
          addressLine2: auth.address.line2,
          country: auth.address.country,
          state: auth.address.state,
          zipCode: auth.address.postalCode,
        };

    if (!String(address.addressLine1 || '').trim()) {
      throw new Error('Add a shipping address before paying.');
    }
    if (!Number.isFinite(total) || total <= 0) {
      throw new Error('The order total is not valid. Please go back.');
    }

    const email = user?.email?.trim() || auth.email || '';
    const name = user?.name?.trim() || auth.name || email;

    await placeOrder.mutateAsync({
      orderData: {
        email,
        name,
        address,
        amount: total,
        payment_status: 'success',
        shipping_method: 'free',
        token: auth.paymentIntentId,
        token_type: 'payment_intent',
        ...(auth.wallet ? { wallet: auth.wallet } : {}),
      },
      stripeData: {
        transactionId: auth.paymentIntentId,
        chargeId: '',
        message: 'Payment successful',
        status: 'succeeded',
        ...(auth.wallet ? { wallet: auth.wallet } : {}),
      },
      // The cart that was priced, so the saved lines match the charge.
      cart,
    });
  };

  /**
   * Stripe already confirmed the payment here. A failure from here on must not
   * re-open the sheet (that would charge twice): the authorization is kept in
   * `pendingAuth` and the screen offers a retry that only re-saves it.
   */
  const handleAuthorized = async (auth: ExpressAuthorization) => {
    if (!user) {
      throw new Error('Please sign in to pay.');
    }

    try {
      await saveOrder(auth);
    } catch (error: any) {
      setPendingAuth(auth);
      showResponse(
        error?.isOffline
          ? 'You are offline. Your payment went through — retry when you are back online.'
          : 'Payment received, but we could not save your order. Tap retry below.',
        'error',
      );
      return;
    }

    showResponse('Payment successful', 'success');
    navigation.goBack();
  };

  const retrySave = async () => {
    if (!pendingAuth || placeOrder.isPending) return;
    try {
      await saveOrder(pendingAuth);
    } catch (error: any) {
      showResponse(
        error?.isOffline
          ? 'You are offline. Try again when you are back online.'
          : error?.message || 'We could not save your order. Please try again.',
        'error',
      );
      return;
    }

    setPendingAuth(null);
    showResponse('Payment successful', 'success');
    navigation.goBack();
  };

  const addressReady = Boolean(selectedAddress);
  const canPay = Boolean(user) && addressReady && cart.length > 0 && total > 0;
  const payBlocked =
    !canPay || Boolean(pendingAuth) || placeOrder.isPending;
  const payReason = pendingAuth
    ? 'Order not saved yet — tap retry below to finish.'
    : !user
    ? 'Sign in to check out.'
    : !addressReady
    ? 'Select a shipping address to continue.'
    : total <= 0
    ? 'Your order total must be greater than $0.00.'
    : null;

  const summaryItems = showAllItems ? cart : cart.slice(0, 3);
  const isEmptyCart = cart.length === 0;
  // The pay button lives in the fixed footer, so it only shows once there is
  // something to charge and the address data (and totals) are loaded.
  const showPayment = !isEmptyCart && !loadingAddresses;

  return (
    <ScreenWrapper>
      <AppHeader title="Checkout" />

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          isEmptyCart && styles.emptyContent,
        ]}
      >
        {isEmptyCart ? (
          <EmptyState
            icon="bag-outline"
            title="Your cart is empty"
            hint="Add some items before checking out."
            actionLabel="Continue shopping"
            onAction={() => navigation.navigate('Home')}
          />
        ) : loadingAddresses ? (
          <CheckoutSkeleton itemCount={Math.min(cart.length, 3) || 1} />
        ) : (
          <>
            {/* Order summary */}
            <Text style={[styles.sectionTitle, styles.sectionTitleFirst]}>
              Order summary
            </Text>
            <View style={styles.card}>
              {summaryItems.map((item, index) => (
                <View
                  key={item.id}
                  style={[
                    styles.itemRow,
                    index < summaryItems.length - 1 && styles.itemDivider,
                  ]}
                >
                  <View style={styles.itemImage}>
                    <Image
                      source={{ uri: getImageUrl(item.products?.banner_url) }}
                      style={styles.itemImageImg}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName} numberOfLines={2}>
                      {item.products?.name || 'Product'}
                    </Text>
                    <Text style={styles.itemMeta}>Qty {quantity(item)}</Text>
                  </View>
                  <Text style={styles.itemPrice}>
                    {formatCurrency(unitPrice(item) * quantity(item))}
                  </Text>
                </View>
              ))}

              {cart.length > 3 && (
                <TouchableOpacity
                  onPress={() => setShowAllItems(value => !value)}
                  style={styles.moreButton}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showAllItems ? 'Show fewer items' : 'Show all items'
                  }
                >
                  <Text style={styles.moreText}>
                    {showAllItems
                      ? 'Show less'
                      : `Show ${cart.length - 3} more`}
                  </Text>
                  <Ionicons
                    name={showAllItems ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color={BRAND.ink}
                  />
                </TouchableOpacity>
              )}

              <View style={styles.totals}>
                <View style={styles.totalLine}>
                  <Text style={styles.totalLabel}>
                    Subtotal · {pluralizeItems(totalItems)}
                  </Text>
                  <Text style={styles.totalValue}>
                    {formatCurrency(subtotal)}
                  </Text>
                </View>
                <View style={styles.totalLine}>
                  <Text style={styles.totalLabel}>Shipping</Text>
                  <Text style={styles.totalValue}>
                    {shipping > 0 ? formatCurrency(shipping) : 'Free'}
                  </Text>
                </View>
                <View style={styles.totalGrand}>
                  <Text style={styles.totalLabelGrand}>Total</Text>
                  <Text style={styles.totalValueGrand}>
                    {formatCurrency(total)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Shipping address */}
            <Text style={styles.sectionTitle}>Shipping address</Text>
            {addressesFailed ? (
              <View style={styles.card}>
                <Text style={styles.cardNote}>
                  We could not load your saved addresses.
                </Text>
                <AppButton
                  label="Try again"
                  variant="secondary"
                  height={44}
                  onPress={() => addressesQuery.refetch()}
                  style={styles.mt12}
                />
              </View>
            ) : addresses.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.cardNote}>
                  No saved addresses yet. Add one to continue.
                </Text>
                <AppButton
                  label="Add new address"
                  icon="add"
                  height={46}
                  onPress={openAdd}
                  style={styles.mt12}
                />
              </View>
            ) : (
              <>
                {addresses.map(addr => {
                  const selected = addr.id === selectedAddressId;
                  return (
                    <View
                      key={addr.id}
                      style={[
                        styles.addressCard,
                        selected && styles.addressCardSelected,
                      ]}
                    >
                      <TouchableOpacity
                        style={styles.addressRow}
                        onPress={() => setSelectedAddressId(addr.id)}
                        activeOpacity={0.85}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        accessibilityLabel={`Ship to ${
                          addr.label || 'address'
                        }`}
                      >
                        <Ionicons
                          name={
                            selected ? 'radio-button-on' : 'radio-button-off'
                          }
                          size={20}
                          color={selected ? BRAND.ink : BRAND.muted}
                        />
                        <View style={styles.addressInfo}>
                          <View style={styles.addressLabelRow}>
                            <Text style={styles.addressLabel}>
                              {addr.label || 'Address'}
                            </Text>
                            {addr.is_default && (
                              <View style={styles.badge}>
                                <Text style={styles.badgeText}>Default</Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.addressText}>
                            {addr.address_line1}
                            {addr.address_line2
                              ? `, ${addr.address_line2}`
                              : ''}
                          </Text>
                          <Text style={styles.addressText}>
                            {addr.state}, {addr.country} {addr.zip_code}
                          </Text>
                        </View>
                      </TouchableOpacity>

                      {selected && (
                        <View style={styles.addressActions}>
                          <TouchableOpacity
                            onPress={() => openEdit(addr)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            accessibilityRole="button"
                            accessibilityLabel="Edit address"
                          >
                            <Text style={styles.actionText}>Edit</Text>
                          </TouchableOpacity>
                          {!addr.is_default && (
                            <TouchableOpacity
                              onPress={() => handleSetDefault(addr)}
                              hitSlop={{
                                top: 8,
                                bottom: 8,
                                left: 8,
                                right: 8,
                              }}
                              accessibilityRole="button"
                              accessibilityLabel="Set as default address"
                            >
                              <Text style={styles.actionText}>
                                Set default
                              </Text>
                            </TouchableOpacity>
                          )}
                          <TouchableOpacity
                            onPress={() => confirmDelete(addr)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            accessibilityRole="button"
                            accessibilityLabel="Delete address"
                          >
                            <Text
                              style={[styles.actionText, styles.dangerText]}
                            >
                              Delete
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                })}

                <AppButton
                  label="Add new address"
                  icon="add"
                  variant="secondary"
                  height={46}
                  onPress={openAdd}
                  style={styles.addAddressBtn}
                />
              </>
            )}

            {pendingAuth && (
              <View style={styles.noticeCard}>
                <View style={styles.noticeHead}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color={BRAND.danger}
                  />
                  <Text style={styles.noticeTitle}>Payment received</Text>
                </View>
                <Text style={styles.noticeText}>
                  We could not save your order. Tap retry to finish — your card
                  will not be charged again.
                </Text>
                <AppButton
                  label={
                    placeOrder.isPending ? 'Retrying…' : 'Retry saving order'
                  }
                  onPress={retrySave}
                  loading={placeOrder.isPending}
                  disabled={placeOrder.isPending}
                  height={46}
                  style={styles.mt12}
                />
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Fixed pay bar: always visible, no scrolling to reach it. */}
      {showPayment && (
        <View style={styles.footer}>
          <View
            style={[
              styles.footerInner,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <ExpressCheckout
              amountCents={Math.round(total * 100)}
              lineItems={lineItems}
              disabled={payBlocked}
              disabledReason={payReason}
              email={user?.email ?? undefined}
              onAuthorized={handleAuthorized}
            />
          </View>
        </View>
      )}

      {/* Add/Edit address — bottom sheet, same presentation as the Home filter */}
      <Modal
        visible={showForm}
        animationType="slide"
        transparent
        onRequestClose={() => setShowForm(false)}
      >
        <KeyboardAvoidingView
          style={styles.kav}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable
            style={styles.backdrop}
            onPress={() => setShowForm(false)}
          />
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <View style={styles.grabber} />
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderText}>
                <Text style={styles.sheetTitle}>
                  {editing ? 'Edit address' : 'Add address'}
                </Text>
                <Text style={styles.sheetSubtitle}>
                  {editing
                    ? 'Update where this order ships.'
                    : 'Where should we deliver your order?'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setShowForm(false)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Ionicons name="close" size={18} color={BRAND.ink} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetBody}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.labelRow}>
                {LABELS.map(label => (
                  <TouchableOpacity
                    key={label}
                    style={[
                      styles.labelChip,
                      form.label === label && styles.labelChipActive,
                    ]}
                    onPress={() => setForm(f => ({ ...f, label }))}
                    accessibilityRole="button"
                    accessibilityState={{ selected: form.label === label }}
                  >
                    <Text
                      style={[
                        styles.labelChipText,
                        form.label === label && styles.labelChipTextActive,
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                style={styles.input}
                placeholder="Address line 1 *"
                placeholderTextColor={BRAND.muted}
                value={form.address_line1}
                onChangeText={v => setForm(f => ({ ...f, address_line1: v }))}
                autoCapitalize="words"
                autoCorrect={false}
              />
              <TextInput
                style={styles.input}
                placeholder="Address line 2"
                placeholderTextColor={BRAND.muted}
                value={form.address_line2}
                onChangeText={v => setForm(f => ({ ...f, address_line2: v }))}
                autoCapitalize="words"
                autoCorrect={false}
              />
              <TextInput
                style={styles.input}
                placeholder="Country (ISO code, e.g. NP) *"
                placeholderTextColor={BRAND.muted}
                value={form.country}
                onChangeText={v =>
                  setForm(f => ({ ...f, country: v.toUpperCase() }))
                }
                autoCapitalize="characters"
                autoCorrect={false}
              />
              <TextInput
                style={styles.input}
                placeholder="State (ISO code, e.g. BA) *"
                placeholderTextColor={BRAND.muted}
                value={form.state}
                onChangeText={v => setForm(f => ({ ...f, state: v.toUpperCase() }))}
                autoCapitalize="characters"
                autoCorrect={false}
              />
              <TextInput
                style={styles.input}
                placeholder="Zip code *"
                placeholderTextColor={BRAND.muted}
                value={form.zip_code}
                onChangeText={v => setForm(f => ({ ...f, zip_code: v }))}
                autoCapitalize="characters"
                autoCorrect={false}
                keyboardType="numbers-and-punctuation"
              />

            </ScrollView>

            <View style={styles.sheetFooter}>
              <AppButton
                label="Cancel"
                variant="secondary"
                height={44}
                fullWidth={false}
                onPress={() => setShowForm(false)}
                style={styles.sheetCancelBtn}
              />
              <AppButton
                label={savingAddress ? 'Saving…' : 'Save'}
                height={44}
                fullWidth={false}
                onPress={saveForm}
                loading={savingAddress}
                disabled={savingAddress}
                style={styles.sheetSaveBtn}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenWrapper>
  );
};

export default Checkout;

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 48,
  },
  scroll: { flex: 1 },
  footer: {
    width: '100%',
    backgroundColor: BRAND.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
    paddingTop: 12,
  },
  footerInner: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  emptyContent: { flexGrow: 1, justifyContent: 'center', paddingTop: 0 },
  sectionTitle: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: BRAND.muted,
    marginTop: 26,
    marginBottom: 10,
  },
  sectionTitleFirst: { marginTop: 4 },
  card: {
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 16,
    backgroundColor: BRAND.background,
    padding: 16,
  },
  cardNote: {
    fontFamily: FONT, fontSize: BRAND_TEXT.body,
    lineHeight: 21,
    color: BRAND.muted,
  },
  mt12: { marginTop: 12 },
  addAddressBtn: { marginTop: 10 },

  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  itemDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  itemImage: {
    width: 56,
    height: 56,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 10,
    backgroundColor: BRAND.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    overflow: 'hidden',
  },
  itemImageImg: { width: '100%', height: '100%' },
  itemInfo: { flex: 1 },
  itemName: {
    fontFamily: FONT, fontSize: BRAND_TEXT.body,
    lineHeight: 20,
    color: BRAND.ink,
  },
  itemMeta: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    color: BRAND.muted,
    marginTop: 2,
  },
  itemPrice: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    fontWeight: '500',
    color: BRAND.ink,
  },
  moreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    paddingVertical: 6,
  },
  moreText: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontWeight: '500',
    color: BRAND.ink,
  },
  totals: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
  },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
    gap: 12,
  },
  totalLabel: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.muted,
    flexShrink: 1,
  },
  totalValue: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.ink,
  },
  totalGrand: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
  },
  totalLabelGrand: {
    fontFamily: FONT, fontSize: BRAND_TEXT.md,
    color: BRAND.ink,
  },
  totalValueGrand: {
    fontFamily: FONT, fontSize: BRAND_TEXT.md,
    fontWeight: '600',
    color: BRAND.ink,
  },

  addressCard: {
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 12,
    backgroundColor: BRAND.background,
    padding: 14,
    marginBottom: 10,
  },
  addressCardSelected: {
    borderColor: BRAND.borderStrong,
    backgroundColor: BRAND.surface,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  addressInfo: { flex: 1 },
  addressLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  addressLabel: {
    fontFamily: FONT, fontSize: BRAND_TEXT.base,
    fontWeight: '500',
    color: BRAND.ink,
  },
  badge: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BRAND.border,
    backgroundColor: BRAND.background,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontFamily: FONT, fontSize: 10,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: BRAND.muted,
  },
  addressText: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    lineHeight: 18,
    color: BRAND.muted,
    marginTop: 2,
  },
  addressActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
  },
  actionText: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontWeight: '500',
    color: BRAND.ink,
  },
  dangerText: { color: BRAND.danger },

  noticeCard: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 16,
    backgroundColor: BRAND.surface,
    padding: 16,
  },
  noticeHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noticeTitle: {
    fontFamily: FONT, fontSize: BRAND_TEXT.base,
    fontWeight: '500',
    color: BRAND.ink,
  },
  noticeText: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    lineHeight: 19,
    color: BRAND.muted,
    marginTop: 6,
  },

  kav: { flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.32)',
  },
  sheet: {
    backgroundColor: BRAND.background,
    maxHeight: '76%',
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    ...SHADOWS.sheet,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: BRAND.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  sheetHeaderText: { flex: 1, paddingRight: 12 },
  sheetTitle: {
    fontFamily: FONT, fontSize: BRAND_TEXT.md,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: BRAND.ink,
  },
  sheetSubtitle: {
    marginTop: 4,
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    color: BRAND.muted,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BRAND.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: { paddingTop: 18, paddingBottom: 4 },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  labelChip: {
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: BRAND.background,
  },
  labelChipActive: {
    backgroundColor: BRAND.accent,
    borderColor: BRAND.borderStrong,
  },
  labelChipText: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.inkSoft,
  },
  labelChipTextActive: { color: BRAND.onDark },
  input: {
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FONT, fontSize: BRAND_TEXT.base,
    lineHeight: 20,
    color: BRAND.ink,
    backgroundColor: BRAND.surface,
    marginBottom: 10,
  },
  sheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
    gap: 10,
  },
  sheetCancelBtn: { paddingHorizontal: 22 },
  sheetSaveBtn: { flex: 1 },
});
