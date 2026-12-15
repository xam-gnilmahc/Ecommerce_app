import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useNotifications } from '../../queries/useNotificationQueries';
import RenderHtml from 'react-native-render-html';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';
import { NotificationSkeleton } from '../../components/common/Skeletons';
import { EmptyState } from '../../components/common';
import { formatDate, formatTime, isSameDay } from '../../utils/format';

type NotificationItem = {
  id: number;
  message: string;
  order_id: number;
  type: number;
  created_at: string;
};

const formatStamp = (d: string) =>
  isSameDay(d) ? formatTime(d) : formatDate(d);

const typeLabel = (type: number) => {
  switch (type) {
    case 0:
      return 'New order';
    case 1:
      return 'Out for delivery';
    default:
      return 'Update';
  }
};

const typeIcon = (type: number) => {
  switch (type) {
    case 0:
      return 'receipt-outline';
    case 1:
      return 'bicycle-outline';
    default:
      return 'notifications-outline';
  }
};

const Separator = () => <View style={styles.separator} />;

// memo: HTML rendering is slow. A scroll must not render a row again.
const AnimatedNotification = React.memo(
  ({
    item,
    index,
    fadeAnim,
    bodyWidth,
    animatedIndexes,
  }: {
    item: NotificationItem;
    index: number;
    fadeAnim?: Animated.Value;
    bodyWidth: number;
    animatedIndexes: React.MutableRefObject<Set<number>>;
  }) => {
    const navigation = useNavigation<any>();

    useEffect(() => {
      if (!fadeAnim || animatedIndexes.current.has(index)) return;
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: Math.min(index, 8) * 60,
        useNativeDriver: true,
      }).start();
      animatedIndexes.current.add(index);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fadeAnim, index]);

    const unread = isSameDay(item.created_at);
    // Rows tied to an order open it; the rest stay plain (no dead taps).
    const canOpenOrder = item.order_id > 0;

    return (
      <Animated.View style={{ opacity: fadeAnim ?? 1 }}>
        <TouchableOpacity
          style={styles.row}
          activeOpacity={canOpenOrder ? 0.7 : 1}
          disabled={!canOpenOrder}
          onPress={
            canOpenOrder
              ? () => navigation.navigate('OrderDetail', { id: item.order_id })
              : undefined
          }
        >
          <View style={styles.rowIcon}>
            <Ionicons name={typeIcon(item.type)} size={18} color={BRAND.ink} />
          </View>
          <View style={styles.rowBody}>
            <View style={styles.rowTop}>
              <View style={styles.typeGroup}>
                {unread && <View style={styles.unreadDot} />}
                <Text style={styles.typeText}>{typeLabel(item.type)}</Text>
              </View>
              <Text style={styles.time}>{formatStamp(item.created_at)}</Text>
            </View>
            <RenderHtml
              contentWidth={bodyWidth}
              source={
                item.message ? { html: item.message } : { html: '<p></p>' }
              }
              tagsStyles={{
                a: { color: '#0d6efd', textDecorationLine: 'underline' },
                b: { fontWeight: '700' },
                p: { margin: 0 },
                span: { fontWeight: '600', color: BRAND.success },
              }}
            />
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  },
);

const NotificationScreen = () => {
  const { width } = useWindowDimensions();
  const tabBarHeight = useBottomTabBarHeight();

  const { data, isPending, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useNotifications();

  const notifications = React.useMemo(
    () => (data?.pages ?? []).flat() as NotificationItem[],
    [data],
  );
  const loading = isPending && !data;
  const loadingMore = isFetchingNextPage;

  const fadeAnimRef = useRef<Animated.Value[]>([]);
  const animatedIndexes = useRef<Set<number>>(new Set());

  // One fade value per row, reused when the list grows.
  const fadeAnims = React.useMemo(() => {
    while (fadeAnimRef.current.length < notifications.length) {
      fadeAnimRef.current.push(new Animated.Value(0));
    }
    return fadeAnimRef.current;
  }, [notifications.length]);

  // Rows are capped at 640 like the rest of the app. RenderHtml needs the
  // real pixel width of the text column, or long messages overflow the row.
  const listWidth = Math.min(width, 640) - 40;
  const bodyWidth = listWidth - 36 - 12; // icon circle + gap

  const handleLoadMore = () => {
    if (loading || loadingMore || !hasNextPage) return;
    fetchNextPage();
  };

  const keyExtractor = (item: NotificationItem, index: number) =>
    `${item.id}-${index}`;

  const renderItem = ({
    item,
    index,
  }: {
    item: NotificationItem;
    index: number;
  }) => (
    <AnimatedNotification
      item={item}
      index={index}
      fadeAnim={fadeAnims[index]}
      bodyWidth={bodyWidth}
      animatedIndexes={animatedIndexes}
    />
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        {!loading && notifications.length > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{notifications.length}</Text>
          </View>
        )}
      </View>

      {loading && notifications.length === 0 ? (
        <View style={styles.skeletonWrap}>
          <NotificationSkeleton />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={7}
          updateCellsBatchingPeriod={50}
          contentContainerStyle={[
            styles.listContent,
            // Clear the floating tab bar so the last row is never under it.
            { paddingBottom: tabBarHeight + 24 },
          ]}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={Separator}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                size="small"
                color={BRAND.ink}
                style={styles.footerLoader}
              />
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              icon="notifications-outline"
              title="No notifications yet"
              hint="Order updates will show up here"
            />
          }
        />
      )}
    </SafeAreaView>
  );
};

export default NotificationScreen;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BRAND.background },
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
  skeletonWrap: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  listContent: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    flexGrow: 1,
  },
  footerLoader: { marginVertical: 12 },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: BRAND.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 16,
    gap: 12,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BRAND.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: { flex: 1 },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  typeGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: BRAND.success,
  },
  typeText: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontWeight: '600',
    color: BRAND.ink,
  },
  time: { fontFamily: FONT, fontSize: 12, color: BRAND.muted },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: BRAND.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: FONT, fontSize: BRAND_TEXT.lg,
    color: BRAND.ink,
    marginBottom: 4,
  },
  emptyHint: {
    fontFamily: FONT, fontSize: BRAND_TEXT.body,
    color: BRAND.muted,
    textAlign: 'center',
  },
});
