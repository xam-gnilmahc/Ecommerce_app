import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { BRAND, BRAND_TEXT, FONT } from '../../theme';
import { OrderListSkeleton } from '../../components/common/Skeletons';
import {
  BottomSheet,
  EmptyState,
  FadeInRow,
  ScreenHeader,
  ScreenWrapper,
} from '../../components/common';
import { OrderStatusBadge, PriceTag } from '../../components/domain';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';
import { formatDate, pluralizeItems } from '../../utils/format';
import { getImageUrl } from '../../utils/imageUrl';
import { statusRank, statusSlug } from '../../utils/orderStatus';

const keyExtractor = (item: any) => String(item.id);

type StatusChip = { slug: string; label: string; count: number };
type SheetOption = { slug: string | null; label: string; count: number };

const OrdersScreen = () => {
  const navigation = useNavigation<any>();

  const { data, isPending, isError, isFetching, refetch } = useOrders();
  const orders = useMemo(() => data ?? [], [data]);
  // a retry after a failure shows the skeleton again instead of the stale error
  const loading = (isPending || (isError && isFetching)) && !data;

  // applied filter (null = All) and the sheet's uncommitted selection;
  // the list only changes on "Apply", same as Home
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const listRef = useRef<FlatList<any>>(null);

  // only offer statuses that exist in the list, so a pick never comes back empty
  const chips = useMemo<StatusChip[]>(() => {
    const bySlug = new Map<string, StatusChip>();
    for (const order of orders) {
      const slug = statusSlug(order.status);
      const found = bySlug.get(slug);
      if (found) {
        found.count += 1;
      } else {
        bySlug.set(slug, {
          slug,
          label: String(order.status || 'Unknown'),
          count: 1,
        });
      }
    }
    return [...bySlug.values()].sort(
      (a, b) => statusRank(a.slug) - statusRank(b.slug),
    );
  }, [orders]);

  const sheetOptions = useMemo<SheetOption[]>(
    () => [{ slug: null, label: 'All', count: orders.length }, ...chips],
    [chips, orders.length],
  );

  const filteredOrders = useMemo(
    () =>
      statusFilter
        ? orders.filter(order => statusSlug(order.status) === statusFilter)
        : orders,
    [orders, statusFilter],
  );

  // rows fade in once, one after the other; the set resets when the filter
  // or the shown list changes
  const fadeSeen = useRef<Set<number>>(new Set());
  const listKey = `${statusFilter ?? 'all'}-${filteredOrders
    .map((order: any) => order.id)
    .join(',')}`;
  const listGen = useRef(listKey);
  if (listGen.current !== listKey) {
    listGen.current = listKey;
    fadeSeen.current = new Set();
  }

  const hasFilter = statusFilter !== null;
  const draftLabel =
    sheetOptions.find(option => option.slug === draftStatus)?.label ?? 'All';

  const openFilters = () => {
    setDraftStatus(statusFilter);
    setFilterOpen(true);
  };

  const applyFilter = () => {
    setStatusFilter(draftStatus);
    setFilterOpen(false);
  };

  const clearDraft = () => setDraftStatus(null);

  const toggleDraftStatus = (slug: string | null) =>
    setDraftStatus(prev => (prev === slug ? null : slug));

  // filters usually land deep in a long list, so jump back to the newest order to show the result
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [statusFilter]);

  const { refreshing, onRefresh } = usePullToRefresh(refetch);
  // refetch on focus so the newest order shows when the tab opens again
  useRefreshOnFocus(refetch);

  const renderItem = useCallback(
    ({ item, index }: { item: any; index: number }) => {
      const items = item.order_items || [];
      const itemCount = items.length;
      const totalQty = items.reduce(
        (sum: number, it: any) => sum + (Number(it.quantity) || 0),
        0,
      );

      return (
        <FadeInRow index={index} seen={fadeSeen}>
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
        </FadeInRow>
      );
    },
    [navigation],
  );

  return (
    <ScreenWrapper>
      <ScreenHeader
        title="My orders"
        count={
          !loading && orders.length > 0
            ? hasFilter
              ? `${filteredOrders.length}/${orders.length}`
              : orders.length
            : undefined
        }
        right={
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={openFilters}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Filter orders"
          >
            <Ionicons name="options-outline" size={20} color={BRAND.ink} />
            {hasFilter && (
              <View pointerEvents="none" style={styles.filterDot} />
            )}
          </TouchableOpacity>
        }
      />

      {loading ? (
        <View style={styles.skeletonContainer}>
          <OrderListSkeleton />
        </View>
      ) : isError && orders.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Couldn't load orders"
          hint="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => refetch()}
        />
      ) : (
        <FlatList
          ref={listRef}
          data={filteredOrders}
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
            statusFilter ? (
              <EmptyState
                icon="funnel-outline"
                title="No matching orders"
                hint="No orders in your list have this status yet"
                actionLabel="Clear filter"
                onAction={() => setStatusFilter(null)}
              />
            ) : (
              <EmptyState
                icon="cube-outline"
                title="No orders yet"
                hint="Orders you place will show up here"
                actionLabel="Start shopping"
                onAction={() => navigation.navigate('Home')}
              />
            )
          }
        />
      )}

      <BottomSheet
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filter"
        subtitle={
          draftStatus ? `Only ${draftLabel} orders` : 'Browse by status'
        }
        closeLabel="Close filters"
        onClear={clearDraft}
        clearDisabled={!draftStatus}
        onApply={applyFilter}
      >
        <View style={styles.groupBlock}>
          <View style={styles.groupHeader}>
            <Text style={styles.groupTitle}>Status</Text>
            {draftStatus && (
              <View style={styles.groupBadge}>
                <Text style={styles.groupBadgeText}>1</Text>
              </View>
            )}
          </View>
          {sheetOptions.length > 1 ? (
            <View style={styles.chipWrap}>
              {sheetOptions.map(option => {
                const active = draftStatus === option.slug;
                return (
                  <TouchableOpacity
                    key={option.slug ?? 'all'}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => toggleDraftStatus(option.slug)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {option.label}
                    </Text>
                    <Text
                      style={[
                        styles.chipCount,
                        active && styles.chipCountActive,
                      ]}
                    >
                      {option.count}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <Text style={styles.groupEmpty}>No orders yet.</Text>
          )}
        </View>
      </BottomSheet>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  // 40px box; hitSlop in the JSX makes the real tap 52px
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  filterDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BRAND.ink,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: BRAND.border,
    backgroundColor: BRAND.background,
    paddingHorizontal: 14,
    minHeight: 40,
    borderRadius: 999,
  },
  chipActive: { backgroundColor: BRAND.ink, borderColor: BRAND.ink },
  chipText: { fontFamily: FONT, fontSize: BRAND_TEXT.sm, color: BRAND.inkSoft },
  chipTextActive: { color: '#FFFFFF' },
  chipCount: { fontFamily: FONT, fontSize: 12, fontWeight: '600', color: BRAND.muted },
  chipCountActive: { color: '#FFFFFF', opacity: 0.75 },
  groupBlock: { marginBottom: 22 },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  groupTitle: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: BRAND.muted,
  },
  groupBadge: {
    marginLeft: 8,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: BRAND.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupBadgeText: { fontFamily: FONT, fontSize: 12, color: '#FFFFFF', fontWeight: '600' },
  groupEmpty: { fontFamily: FONT, fontSize: BRAND_TEXT.sm, color: BRAND.muted },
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
  thumbCountText: { color: '#FFFFFF', fontFamily: FONT, fontSize: 10, fontWeight: '600' },
  itemDetails: { flex: 1, paddingHorizontal: 8, gap: 6 },
  infoTop: { gap: 2 },
  refRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  refLabel: {
    fontFamily: FONT, fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: BRAND.muted,
  },
  refValue: { fontFamily: FONT, fontSize: BRAND_TEXT.xs, color: BRAND.ink, flex: 1 },
  refDate: { fontFamily: FONT, fontSize: BRAND_TEXT.xs, color: BRAND.muted },
  headline: { fontFamily: FONT, fontSize: BRAND_TEXT.body, color: BRAND.ink, lineHeight: 20 },
  infoBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  meta: { fontFamily: FONT, fontSize: BRAND_TEXT.xs, color: BRAND.muted },
  itemPrice: { alignItems: 'flex-end', minWidth: 80 },
  amountText: { fontFamily: FONT, fontSize: BRAND_TEXT.base, fontWeight: '600' },
});

export default OrdersScreen;
