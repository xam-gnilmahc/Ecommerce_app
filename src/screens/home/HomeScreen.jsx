import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  RefreshControl,
  Modal,
  Pressable,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { BRAND, BRAND_TEXT, SHADOWS, FONT } from '../../theme';
import Ionicons from 'react-native-vector-icons/Ionicons';
import ProductCard from '../../components/domain/ProductCard';
import { ProductCardSkeleton } from '../../components/common/Skeletons';
import {
  useBrandCategoryProducts,
  useFilterOptions,
  useFilteredProducts,
  useProductsByIds,
  useRecentlyViewedIds,
} from '../../queries/useHomeQueries';
import { queryKeys } from '../../queries/queryKeys';
import { useUnreadCount } from '../../queries/useNotificationQueries';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { SectionHeader, FadeInRow } from '../../components/common';
import { pluralizeItems } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';

const FALLBACK_BRAND = 'Google';
const FALLBACK_CATEGORY = 'Earbuds';
const EMPTY_FILTERS = { categories: [], brands: [] };

// kept outside so the list doesn't recreate it each render
const keyExtractor = item => String(item.id);

const Home = () => {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // header profile shortcut: photo if any, else the first letter of the name.
  // AuthContext.refreshUser updates the user after a new photo upload, so
  // this avatar changes without a remount.
  const hasPhoto = !!user?.profile && user.profile.startsWith('http');
  const initial = (user?.name || user?.email || 'U').trim().charAt(0).toUpperCase();

  const hasFilters = filters.categories.length > 0 || filters.brands.length > 0;
  const selectedCount = draft.categories.length + draft.brands.length;
  const insets = useSafeAreaInsets();

  const optionsQuery = useFilterOptions();
  const options = useMemo(
    () =>
      optionsQuery.data ?? {
        categories: [],
        brands: [],
        categoryBrands: {},
      },
    [optionsQuery.data],
  );

  // Filters win, then recently viewed, then one brand.
  const recentQuery = useRecentlyViewedIds();
  const recentIds = recentQuery.data ?? [];
  const showRecent = !hasFilters && recentIds.length > 7;
  const deciding = !hasFilters && recentQuery.isPending;

  const filteredQuery = useFilteredProducts(filters, hasFilters);
  const recentProductsQuery = useProductsByIds(recentIds, showRecent);
  const brandQuery = useBrandCategoryProducts(
    FALLBACK_BRAND,
    FALLBACK_CATEGORY,
    !hasFilters && !showRecent && !recentQuery.isPending,
  );

  const mode = hasFilters ? 'filter' : showRecent ? 'recent' : 'brand';

  // rows fade in once, one after the other, like the notification list;
  // the set restarts when the shown list changes (filter or source)
  const fadeSeen = useRef(new Set());
  const listKey = hasFilters ? JSON.stringify(filters) : mode;
  const listGen = useRef(listKey);
  if (listGen.current !== listKey) {
    listGen.current = listKey;
    fadeSeen.current = new Set();
  }

  const products = useMemo(() => {
    if (mode === 'filter') return filteredQuery.data ?? [];
    if (mode === 'recent') return recentProductsQuery.data ?? [];
    return (brandQuery.data?.pages ?? []).flat();
  }, [mode, filteredQuery.data, recentProductsQuery.data, brandQuery.data]);

  const productLoading =
    deciding ||
    (mode === 'filter'
      ? filteredQuery.isPending
      : mode === 'recent'
      ? recentProductsQuery.isPending
      : brandQuery.isPending);

  const loadingMore = brandQuery.isFetchingNextPage;

  // brand list in the sheet follows the chosen categories, same as the web store
  const brandsForCategories = useCallback(
    categories => {
      if (!categories || categories.length === 0) {
        return options.brands || [];
      }
      const set = new Set();
      categories.forEach(c => {
        (options.categoryBrands?.[c] || []).forEach(b => set.add(b));
      });
      const list = Array.from(set);
      return list.length > 0 ? list.sort() : options.brands || [];
    },
    [options],
  );

  const availableBrands = useMemo(
    () => brandsForCategories(draft.categories),
    [draft.categories, brandsForCategories],
  );

  const refreshHome = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
    await queryClient.invalidateQueries({ queryKey: queryKeys.recentlyViewed });
  }, [queryClient]);

  const { refreshing, onRefresh } = usePullToRefresh(refreshHome);

  // refetch recently viewed when the tab comes back into view;
  // reconnect refetch is already handled by TanStack Query
  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recentlyViewed });
    }, [queryClient]),
  );

  const handleLoadMore = () => {
    if (mode !== 'brand') return;
    if (brandQuery.hasNextPage && !brandQuery.isFetchingNextPage) {
      brandQuery.fetchNextPage();
    }
  };

  const toggleDraft = (key, value) => {
    setDraft(prev => {
      const list = prev[key];
      const next = {
        ...prev,
        [key]: list.includes(value)
          ? list.filter(v => v !== value)
          : [...list, value],
      };
      // drop brands hidden by the new categories so they don't count toward "Apply (N)"
      if (key === 'categories') {
        const allowed = new Set(brandsForCategories(next.categories));
        next.brands = next.brands.filter(b => allowed.has(b));
      }
      return next;
    });
  };

  const openFilters = () => {
    setDraft(filters);
    setFilterOpen(true);
  };

  const applyFilters = () => {
    setFilters(draft);
    setFilterOpen(false);
  };

  // clears the sheet only; applied filters change on "Apply", so a stray tap keeps current results
  const resetDraft = () => setDraft(EMPTY_FILTERS);

  const clearFilters = () => {
    setDraft(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    setFilterOpen(false);
  };

  const unreadQuery = useUnreadCount();
  const unreadCount = unreadQuery.data ?? 0;

  const HomeHeader = (
    <View style={styles.header}>
      <Image
        source={require('../../assets/brand-logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
      <View style={styles.headerActions}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('History')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel={
            unreadCount > 0
              ? `Notifications, ${unreadCount} unread`
              : 'Notifications'
          }
        >
          <Ionicons name="notifications-outline" size={22} color={BRAND.ink} />
          {unreadCount > 0 && (
            <View style={styles.badge} pointerEvents="none">
              <Text style={styles.badgeText}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.avatarBtn}
          onPress={() => navigation.navigate('Profile')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Profile"
        >
          {hasPhoto ? (
            <Image source={{ uri: user.profile }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>{initial}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  const sectionTitle = hasFilters
    ? 'Filtered products'
    : mode === 'recent'
    ? 'Recently viewed'
    : 'Products';

  const renderProduct = useCallback(
    ({ item, index }) => (
      <FadeInRow index={index} seen={fadeSeen}>
        <ProductCard
          id={item.id}
          name={item.name}
          banner_url={item.banner_url}
          rating={item.rating}
          amount={item.amount}
        />
      </FadeInRow>
    ),
    [],
  );

  const listHeader = hasFilters ? (
    <SectionHeader
      title={sectionTitle}
      right={
        <Text style={styles.sectionCount}>
          {pluralizeItems(products.length)}
        </Text>
      }
    />
  ) : null;

  const renderChips = (key, list) => (
    <View style={styles.chipWrap}>
      {list.map(value => {
        const active = draft[key].includes(value);
        return (
          <TouchableOpacity
            key={value}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => toggleDraft(key, value)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>
              {value}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {HomeHeader}

      {productLoading ? (
        <ScrollView
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {[1, 2, 3].map(key => (
            <ProductCardSkeleton key={key} />
          ))}
        </ScrollView>
      ) : (
        <FlatList
          data={products}
          keyExtractor={keyExtractor}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={7}
          updateCellsBatchingPeriod={50}
          renderItem={renderProduct}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="search-outline" size={36} color={BRAND.muted} />
              <Text style={styles.emptyText}>No products found.</Text>
              {hasFilters && (
                <TouchableOpacity
                  onPress={clearFilters}
                  style={styles.emptyBtn}
                >
                  <Text style={styles.emptyBtnText}>Clear filters</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.loadingMore}>
                <ProductCardSkeleton compact />
              </View>
            ) : null
          }
        />
      )}

      <TouchableOpacity
        style={styles.filterFab}
        onPress={openFilters}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Filter products"
      >
        <Ionicons name="options-outline" size={22} color={BRAND.ink} />
        {hasFilters && <View pointerEvents="none" style={styles.filterDot} />}
      </TouchableOpacity>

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
                {selectedCount > 0
                  ? `${selectedCount} ${
                      selectedCount === 1 ? 'filter' : 'filters'
                    } selected`
                  : 'Browse by category and brand'}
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
                <Text style={styles.groupTitle}>Category</Text>
                {draft.categories.length > 0 && (
                  <View style={styles.groupBadge}>
                    <Text style={styles.groupBadgeText}>
                      {draft.categories.length}
                    </Text>
                  </View>
                )}
              </View>
              {options.categories.length > 0 ? (
                renderChips('categories', options.categories)
              ) : (
                <Text style={styles.groupEmpty}>No categories yet.</Text>
              )}
            </View>

            <View style={styles.groupBlock}>
              <View style={styles.groupHeader}>
                <Text style={styles.groupTitle}>Brand</Text>
                {draft.brands.length > 0 && (
                  <View style={styles.groupBadge}>
                    <Text style={styles.groupBadgeText}>
                      {draft.brands.length}
                    </Text>
                  </View>
                )}
              </View>
              {availableBrands.length > 0 ? (
                renderChips('brands', availableBrands)
              ) : (
                <Text style={styles.groupEmpty}>
                  No brands for this category.
                </Text>
              )}
            </View>
          </ScrollView>

          <View style={styles.sheetFooter}>
            <TouchableOpacity
              style={[
                styles.clearBtn,
                selectedCount === 0 && styles.clearBtnDisabled,
              ]}
              onPress={resetDraft}
              disabled={selectedCount === 0}
              accessibilityRole="button"
              accessibilityLabel="Clear selected filters"
            >
              <Text
                style={[
                  styles.clearText,
                  selectedCount === 0 && styles.clearTextDisabled,
                ]}
              >
                Clear all
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.applyBtn}
              onPress={applyFilters}
              accessibilityRole="button"
              accessibilityLabel="Apply filters"
            >
              <Text style={styles.applyText}>
                {selectedCount > 0 ? `Apply (${selectedCount})` : 'Apply'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BRAND.background },
  header: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 0,
    paddingBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // logo, nearly square so both sides are set
  logo: { width: 44, height: 34 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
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
    top: 9,
    right: 9,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BRAND.ink,
  },
  // unread count on the bell: small pill in the corner of the icon box
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: BRAND.danger,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: BRAND.background,
  },
  badgeText: {
    fontFamily: FONT,
    fontSize: 9,
    fontWeight: '700',
    color: BRAND.onDark,
  },
  // floating filter button: solid white, no glassy transparency
  filterFab: {
    position: 'absolute',
    left: 12,
    top: '50%',
    marginTop: -22,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: BRAND.background,
    borderWidth: 1,
    borderColor: BRAND.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  // profile shortcut in the header: round, 36px box
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginLeft: 4,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: BRAND.surface,
    borderWidth: 1.5,
    borderColor: BRAND.border,
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarText: {
    fontFamily: FONT,
    fontSize: 14,
    fontWeight: '600',
    color: BRAND.ink,
  },

  listContent: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 2,
    paddingBottom: 96,
    flexGrow: 1,
  },
  sectionCount: { fontFamily: FONT, fontSize: BRAND_TEXT.xs, color: BRAND.muted },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyText: {
    marginTop: 12,
    color: BRAND.muted,
    fontFamily: FONT, fontSize: BRAND_TEXT.body,
  },
  emptyBtn: { marginTop: 16, paddingVertical: 8, paddingHorizontal: 16 },
  emptyBtnText: {
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.ink,
    textDecorationLine: 'underline',
  },
  loadingMore: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  downloadCard: {
    marginTop: 20,
    borderWidth: 1,
    borderColor: BRAND.border,
    padding: 18,
  },
  downloadTop: { flexDirection: 'row', alignItems: 'flex-start' },
  downloadIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: BRAND.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  downloadTitle: {
    color: BRAND.ink,
    fontFamily: FONT, fontSize: BRAND_TEXT.body,
    marginBottom: 3,
  },
  downloadText: {
    color: BRAND.muted,
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    lineHeight: 19,
  },
  storeRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  storeBtn: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: BRAND.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeText: {
    color: BRAND.ink,
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    marginLeft: 6,
  },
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
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: BRAND.border,
    backgroundColor: BRAND.background,
    paddingHorizontal: 14,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 999,
  },
  chipActive: { backgroundColor: BRAND.ink, borderColor: BRAND.ink },
  chipText: { fontFamily: FONT, fontSize: BRAND_TEXT.sm, color: BRAND.inkSoft },
  chipTextActive: { color: '#FFFFFF' },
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
});

export default Home;
