import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useOrderDetail } from '../../queries/useOrderQueries';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { OrderDetailSkeleton } from '../../components/common/Skeletons';
import { AppHeader, EmptyState, ScreenWrapper } from '../../components/common';
import { OrderStatusBadge } from '../../components/domain';
import { formatAddress, formatCurrency, formatDate } from '../../utils/format';
import { getImageUrl } from '../../utils/imageUrl';

type RouteProp = { params: { id: number | string } };

const OrderDetail = () => {
  const route = useRoute() as RouteProp;
  const { id } = route.params;
  const { data, isPending } = useOrderDetail(id);
  const order: any = data ?? null;
  const loading = isPending;

  const items = order?.order_items || [];
  const totalQty = items.reduce(
    (sum: number, it: any) => sum + (Number(it.quantity) || 0),
    0,
  );
  const subtotal = items.reduce(
    (sum: number, it: any) =>
      sum + Number(it.price_each || 0) * Number(it.quantity || 0),
    0,
  );
  const totalPaid = Number(order?.total_amount || subtotal);
  const shipping = Math.max(0, totalPaid - subtotal);

  return (
    <ScreenWrapper>
      <AppHeader title="Order details" />

      {loading ? (
        <View style={styles.content}>
          <OrderDetailSkeleton />
        </View>
      ) : !order ? (
        <EmptyState
          icon="cube-outline"
          title="Order not found."
          showIconCircle={false}
        />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.headRow}>
            <Text style={styles.title}>
              #{order.tracking_number || order.id}
            </Text>
            <OrderStatusBadge status={order.status} />
          </View>
          <Text style={styles.meta}>
            Placed {formatDate(order.created_at)}
            <Text style={styles.metaDot}> · </Text>
            {totalQty} item{totalQty !== 1 ? 's' : ''}
            <Text style={styles.metaDot}> · </Text>
            {formatCurrency(totalPaid)}
          </Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Items</Text>
            {items.map((it: any, i: number) => (
              <View
                key={i}
                style={[
                  styles.itemRow,
                  i < items.length - 1 && styles.itemRowDivider,
                ]}
              >
                <View style={styles.itemImage}>
                  <Image
                    source={{ uri: getImageUrl(it.products?.banner_url) }}
                    style={styles.itemImageImg}
                    resizeMode="contain"
                  />
                </View>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={2}>
                    {it.products?.name || 'Product'}
                  </Text>
                  <Text style={styles.itemQty}>
                    {formatCurrency(it.price_each)} × {it.quantity}
                  </Text>
                </View>
                <Text style={styles.itemTotal}>
                  {formatCurrency(
                    Number(it.price_each || 0) * Number(it.quantity || 0),
                  )}
                </Text>
              </View>
            ))}

            <View style={styles.totals}>
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>Subtotal</Text>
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
              <View style={styles.totalLineGrand}>
                <Text style={styles.totalLabelGrand}>Total paid</Text>
                <Text style={styles.totalValueGrand}>
                  {formatCurrency(totalPaid)}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment</Text>
            <View style={styles.paymentRow}>
              <View style={styles.paymentItem}>
                <Text style={styles.paymentLabel}>Method</Text>
                <Text style={styles.paymentValue}>
                  {order.payment_method || order.paymentMethod || 'Wallet'}
                </Text>
              </View>
              <View style={styles.paymentItem}>
                <Text style={styles.paymentLabel}>Status</Text>
                <Text style={styles.paymentValue}>
                  {order.payment_status || order.paymentStatus || '—'}
                </Text>
              </View>
            </View>
            {order.transaction_id && (
              <View style={styles.paymentTransaction}>
                <Text style={styles.paymentLabel}>Transaction ID</Text>
                <Text style={[styles.paymentValue, styles.mono]}>
                  {order.transaction_id}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Delivery</Text>
            <View style={styles.detailRow}>
              <Ionicons name="location-outline" size={16} color={BRAND.ink} />
              <Text style={styles.bodyText}>
                {formatAddress(order.shipping_address)}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="calendar-outline" size={16} color={BRAND.ink} />
              <Text style={styles.bodyText}>
                {order.status === 'Delivered' ? 'Delivered' : 'Arriving'}{' '}
                {formatDate(order.order_date || order.created_at)}
              </Text>
            </View>
          </View>

          {order.tracking_number && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Tracking number</Text>
              <View style={styles.monoPill}>
                <Text style={styles.mono}>{order.tracking_number}</Text>
              </View>
            </View>
          )}
        </ScrollView>
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 32,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  title: {
    fontFamily: FONT, fontSize: 20,
    fontWeight: '600',
    color: BRAND.ink,
    flex: 1,
    paddingRight: 12,
  },
  meta: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    color: BRAND.muted,
    marginBottom: 16,
  },
  metaDot: { color: BRAND.muted },
  section: {
    marginTop: 26,
  },
  sectionTitle: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: BRAND.muted,
    marginBottom: 10,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  itemRowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  itemImage: {
    width: 56,
    height: 56,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  itemImageImg: { width: '100%', height: '100%' },
  itemInfo: { flex: 1, paddingHorizontal: 12 },
  itemName: {
    fontFamily: FONT, fontSize: BRAND_TEXT.body,
    color: BRAND.ink,
    marginBottom: 2,
  },
  itemQty: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    color: BRAND.muted,
  },
  itemTotal: {
    fontFamily: FONT, fontSize: BRAND_TEXT.base,
    fontWeight: '500',
    color: BRAND.ink,
  },
  totals: {
    marginTop: 12,
  },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  totalLabel: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.muted,
  },
  totalValue: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.ink,
  },
  totalLineGrand: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
    marginTop: 6,
  },
  totalLabelGrand: {
    fontFamily: FONT, fontSize: BRAND_TEXT.base,
    color: BRAND.ink,
  },
  totalValueGrand: {
    fontFamily: FONT, fontSize: 16,
    fontWeight: '600',
    color: BRAND.ink,
  },
  bodyText: {
    flex: 1,
    fontFamily: FONT, fontSize: BRAND_TEXT.body,
    color: BRAND.inkSoft,
    lineHeight: 21,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
  },
  mono: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.ink,
    letterSpacing: 1,
  },
  monoPill: {
    alignSelf: 'flex-start',
    backgroundColor: BRAND.surface,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  paymentItem: {
    flex: 1,
    gap: 4,
  },
  paymentTransaction: {
    marginTop: 14,
    gap: 4,
  },
  paymentLabel: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: BRAND.muted,
  },
  paymentValue: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.ink,
  },
});

export default OrderDetail;
