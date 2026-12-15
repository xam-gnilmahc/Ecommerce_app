import React, { useContext, useRef } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import Feather from 'react-native-vector-icons/Feather';
import {
  useCart,
  useRemoveCartItem,
  useUpdateCartQuantity,
} from '../../queries/useCartQueries';
import { ResponseNotificationContext } from '../../context/ResponseNotificationContext';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';
import { CartRowSkeleton } from '../../components/common/Skeletons';
import { EmptyState, FadeInRow, ScreenWrapper } from '../../components/common';
import { CartItemRow } from '../../components/domain';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { formatCurrency } from '../../utils/format';

const CartScreen = () => {
  const { showResponse } = useContext(ResponseNotificationContext);
  const navigation = useNavigation<any>();
  const tabBarHeight = useBottomTabBarHeight();

  const { data, isPending, refetch } = useCart();
  const cartItems = data ?? [];
  const loading = isPending && !data;

  // rows fade in once, one after the other; the set resets when the shown
  // cart items change
  const fadeSeen = useRef<Set<number>>(new Set());
  const listKey = cartItems
    .map((item: any) => `${item.id}:${item.quantity}`)
    .join(',');
  const listGen = useRef(listKey);
  if (listGen.current !== listKey) {
    listGen.current = listKey;
    fadeSeen.current = new Set();
  }

  const updateQuantity = useUpdateCartQuantity();
  const removeItemMutation = useRemoveCartItem();

  const { refreshing, onRefresh } = usePullToRefresh(refetch);
  // refresh so the bag is current every time the tab opens
  useRefreshOnFocus(refetch);

  const busyItemId = updateQuantity.isPending
    ? updateQuantity.variables?.cartItemId
    : removeItemMutation.isPending
    ? removeItemMutation.variables?.cartItemId
    : null;

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce(
    (sum, item) =>
      sum + Number(item.amount || item.products?.amount || 0) * item.quantity,
    0,
  );

  const changeQuantity = async (item: any, change: number) => {
    if (item.quantity + change < 1) return;
    if (updateQuantity.isPending) return;

    try {
      const result = await updateQuantity.mutateAsync({
        cartItemId: item.id,
        productId: item.products.id,
        change,
      });
      if (!result.success) showResponse(result.message, 'error');
    } catch (err: any) {
      if (err?.isOffline) return;
      showResponse(err?.message || 'Failed to update cart', 'error');
    }
  };

  const removeItem = async (item: any) => {
    if (removeItemMutation.isPending) return;

    try {
      const result = await removeItemMutation.mutateAsync({
        cartItemId: item.id,
      });
      showResponse(result.message, 'success');
    } catch (err: any) {
      if (err?.isOffline) return;
      showResponse(err?.message || 'Failed to remove item', 'error');
    }
  };

  const hasItems = cartItems.length > 0;
  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={[BRAND.ink]}
    />
  );

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Bag</Text>
        {totalItems > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{totalItems}</Text>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.list}>
          {[1, 2, 3, 4, 5, 6, 7].map(key => (
            <CartRowSkeleton key={key} />
          ))}
        </View>
      ) : !hasItems ? (
        <ScrollView
          contentContainerStyle={styles.emptyScroll}
          refreshControl={refreshControl}
        >
          <EmptyState
            icon="bag-handle-outline"
            showIconCircle={false}
            title="Your bag is empty"
            hint="Add some items before checking out."
            actionLabel="Continue shopping"
            onAction={() => navigation.navigate('Home')}
          />
        </ScrollView>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: tabBarHeight + 110 },
          ]}
          refreshControl={refreshControl}
        >
          {cartItems.map((item: any, index: number) => (
            <FadeInRow key={item.id} index={index} seen={fadeSeen}>
              <CartItemRow
                item={item}
                busy={busyItemId === item.id}
                onDecrease={() => changeQuantity(item, -1)}
                onIncrease={() => changeQuantity(item, 1)}
                onRemove={() => removeItem(item)}
              />
            </FadeInRow>
          ))}
        </ScrollView>
      )}

      {hasItems && !loading && (
        <View style={[styles.footer, { bottom: tabBarHeight }]}>
          <View style={styles.footerInner}>
            <View style={styles.totalRow}>
              <View style={styles.totalInfo}>
                <Text style={styles.totalLabel}>Estimated total</Text>
                <Text style={styles.totalItems}>
                  {totalItems} item{totalItems !== 1 ? 's' : ''}
                </Text>
              </View>
              <Text style={styles.totalValue}>{formatCurrency(subtotal)}</Text>
            </View>
            <TouchableOpacity
              style={styles.checkoutBtn}
              onPress={() =>
                navigation.navigate('Checkout', { cart: cartItems })
              }
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Checkout"
            >
              <Text style={styles.btnText}>Checkout</Text>
              <Feather name="arrow-right" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  header: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  headerTitle: {
    fontFamily: FONT, fontSize: BRAND_TEXT.md,
    fontWeight: '400',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: BRAND.ink,
  },
  countBadge: {
    marginLeft: 8,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: BRAND.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  countText: { fontFamily: FONT, fontSize: 12, color: BRAND.ink },
  list: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  emptyScroll: { flexGrow: 1, justifyContent: 'center' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: BRAND.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
    paddingTop: 12,
    paddingBottom: 14,
  },
  footerInner: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    // top-align: the price sits on the first line, not floating between the two label lines
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  totalInfo: { flex: 1 },
  totalLabel: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: BRAND.muted,
  },
  totalItems: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    color: BRAND.muted,
    marginTop: 2,
  },
  totalValue: {
    fontFamily: FONT, fontSize: 18,
    fontWeight: '600',
    color: BRAND.ink,
  },
  checkoutBtn: {
    height: 52,
    borderRadius: 999,
    backgroundColor: BRAND.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    color: '#FFFFFF',
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    fontWeight: '500',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});

export default CartScreen;
