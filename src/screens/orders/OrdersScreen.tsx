import React, { useCallback } from 'react';
import {
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useOrders } from '../../queries/useOrderQueries';
import { BRAND, BRAND_TEXT } from '../../theme';
import { OrderListSkeleton } from '../../components/common/Skeletons';
import { EmptyState, ScreenWrapper } from '../../components/common';
import { OrderStatusBadge, PriceTag } from '../../components/domain';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { formatDate, pluralizeItems } from '../../utils/format';
import { getImageUrl } from '../../utils/imageUrl';

const keyExtractor = (item: any) => String(item.id);

const OrdersScreen = () => {
  const navigation = useNavigation<any>();

  const { data, isPending, refetch } = useOrders();
  const orders = data ?? [];
  const loading = isPending && !data;

  const { refreshing, onRefresh } = usePullToRefresh(refetch);
  // Show the newest order when the tab opens again.
  useRefreshOnFocus(refetch);

  const renderItem = useCallback(
    ({ item }: { item: any }) => {
      const items = item.order_items || [];
      const itemCount = items.length;
      const totalQty = items.reduce(
        (sum: number, it: any) => sum + (Number(it.quantity) || 0),
        0,
      );

      return (
        <TouchableOpacity
          style={styles.orderRow}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('OrderDetail', { id: item.id })}
          accessibilityRole="button"
          accessibilityLabel={`Order ${item.tracking_number || item.id}`}
        >
          <View style={styles.itemImage}>
            {items.length > 0 ? (
              <Image
                source={{ uri: getImageUrl(items[0].products?.banner_url) }}
                style={styles.image}
                resizeMode="contain"
              />
            ) : (
              <Ionicons name="cube-outline" size={28} color={BRAND.muted} />
            )}
            {itemCount > 1 && (
              <View style={styles.thumbCount}>
                <Text style={styles.thumbCountText}>+{itemCount - 1}</Text>
              </View>
            )}
          </View>

          <View style={styles.itemDetails}>
            <View style={styles.infoTop}>
              <View style={styles.refRow}>
                <Text style={styles.refLabel}>Order</Text>
                <Text style={styles.refValue} numberOfLines={1}>
                  {item.tracking_number || item.id}
                </Text>
              </View>
              <Text style={styles.refDate}>{formatDate(item.created_at)}</Text>
            </View>

            <Text style={styles.headline}>
              {item.status === 'Cancelled'
                ? 'Order cancelled'
                : item.status === 'Delivered'
                ? `Delivered ${formatDate(item.order_date || item.created_at)}`
                : `Arriving ${formatDate(item.order_date || item.created_at)}`}
            </Text>

            <View style={styles.infoBottom}>
              <Text style={styles.meta}>{pluralizeItems(totalQty)}</Text>
              <OrderStatusBadge status={item.status} />
            </View>
          </View>

          <View style={styles.itemPrice}>
            <PriceTag value={item.total_amount} style={styles.amountText} />
          </View>
        </TouchableOpacity>
      );
    },
    [navigation],
  );

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My orders</Text>
        {!loading && orders.length > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{orders.length}</Text>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.skeletonContainer}>
          <OrderListSkeleton />
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={7}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[BRAND.ink]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="cube-outline"
              title="No orders yet"
              hint="Orders you place will show up here"
              actionLabel="Start shopping"
              onAction={() => navigation.navigate('Home')}
            />
          }
        />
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
    fontSize: BRAND_TEXT.md,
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
  countText: { fontSize: 11, color: BRAND.ink },
  listContent: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 100,
    flexGrow: 1,
  },
  skeletonContainer: { paddingHorizontal: 20, paddingTop: 8 },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  itemImage: {
    width: 76,
    height: 76,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 12,
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  thumbCount: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: BRAND.ink,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  thumbCountText: { color: '#FFFFFF', fontSize: 9, fontWeight: '600' },
  itemDetails: { flex: 1, paddingHorizontal: 8, gap: 6 },
  infoTop: { gap: 2 },
  refRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  refLabel: {
    fontSize: 9,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: BRAND.muted,
  },
  refValue: { fontSize: BRAND_TEXT.xs, color: BRAND.ink, flex: 1 },
  refDate: { fontSize: BRAND_TEXT.xs, color: BRAND.muted },
  headline: { fontSize: BRAND_TEXT.body, color: BRAND.ink, lineHeight: 20 },
  infoBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  meta: { fontSize: BRAND_TEXT.xs, color: BRAND.muted },
  itemPrice: { alignItems: 'flex-end', minWidth: 80 },
  amountText: { fontSize: BRAND_TEXT.base, fontWeight: '600' },
});

export default OrdersScreen;
