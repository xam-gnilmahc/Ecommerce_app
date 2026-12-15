import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useOrders } from '../../queries/useOrderQueries';
import { BRAND, BRAND_TEXT, SHADOWS, FONT } from '../../theme';
import { OrderListSkeleton } from '../../components/common/Skeletons';
import { EmptyState, FadeInRow, ScreenWrapper } from '../../components/common';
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
  const insets = useSafeAreaInsets();

  const { data, isPending, refetch } = useOrders();
  const orders = useMemo(() => data ?? [], [data]);
  const loading = isPending && !data;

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
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>My orders</Text>
          {!loading && orders.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>
                {hasFilter
                  ? `${filteredOrders.length}/${orders.length}`
                  : orders.length}
              </Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={openFilters}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Filter orders"
        >
          <Ionicons name="options-outline" size={20} color={BRAND.ink} />
          {hasFilter && <View pointerEvents="none" style={styles.filterDot} />}
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.skeletonContainer}>
          <OrderListSkeleton />
        </View>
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

      <Modal
        visible={filterOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setFilterOpen(false)}
        />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.grabber} />
          <View style={styles.sheetHeader}>
            <View style={styles.sheetHeaderText}>
              <Text style={styles.sheetTitle}>Filter</Text>
              <Text style={styles.sheetSubtitle}>
                {draftStatus
                  ? `Only ${draftLabel} orders`
                  : 'Browse by status'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setFilterOpen(false)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel="Close filters"
            >
              <Ionicons name="close" size={18} color={BRAND.ink} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetBody}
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
          </ScrollView>

          <View style={styles.sheetFooter}>
            <TouchableOpacity
              style={[
                styles.clearBtn,
                !draftStatus && styles.clearBtnDisabled,
              ]}
              onPress={clearDraft}
              disabled={!draftStatus}
              accessibilityRole="button"
              accessibilityLabel="Clear selected filter"
            >
              <Text
                style={[
                  styles.clearText,
                  !draftStatus && styles.clearTextDisabled,
                ]}
              >
                Clear all
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.applyBtn}
              onPress={applyFilter}
              accessibilityRole="button"
              accessibilityLabel="Apply filters"
            >
              <Text style={styles.applyText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  headerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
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
  sheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
    gap: 10,
  },
  clearBtn: {
    height: 48,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 999,
  },
  clearBtnDisabled: { opacity: 0.5 },
  clearText: { fontFamily: FONT, fontSize: BRAND_TEXT.sm, color: BRAND.ink },
  clearTextDisabled: { color: BRAND.muted },
  applyBtn: {
    flex: 1,
    height: 48,
    backgroundColor: BRAND.ink,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    color: '#FFFFFF',
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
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
