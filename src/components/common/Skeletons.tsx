import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { BRAND } from '../../theme';

// One pulse for every block, so the whole screen breathes together.
const usePulse = () => {
  const value = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(value, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [value]);

  return value;
};

type BlockProps = {
  width?: number | `${number}%`;
  height?: number;
  radius?: number;
  style?: ViewStyle;
  opacity: Animated.Value;
};

export const SkeletonBlock = ({
  width = '100%',
  height = 12,
  radius = 4,
  style,
  opacity,
}: BlockProps) => (
  <Animated.View
    style={[
      styles.block,
      { width, height, borderRadius: radius, opacity },
      style,
    ]}
  />
);

// One product row in a list: photo, type line, name and price.
export const ProductCardSkeleton = ({ compact }: { compact?: boolean }) => {
  const opacity = usePulse();
  return (
    <View style={styles.card}>
      <SkeletonBlock
        height={compact ? 150 : 260}
        radius={14}
        opacity={opacity}
      />
      <View style={styles.row}>
        <View style={styles.grow}>
          <SkeletonBlock width="30%" height={9} opacity={opacity} />
          <SkeletonBlock
            width="80%"
            height={13}
            style={styles.mt8}
            opacity={opacity}
          />
          <SkeletonBlock
            width="45%"
            height={10}
            style={styles.mt8}
            opacity={opacity}
          />
        </View>
        <SkeletonBlock width={64} height={14} opacity={opacity} />
      </View>
    </View>
  );
};

// One row in the bag: small photo, name, price and a quantity box.
export const CartRowSkeleton = () => {
  const opacity = usePulse();
  return (
    <View style={styles.cartRow}>
      <SkeletonBlock width={76} height={76} radius={10} opacity={opacity} />
      <View style={[styles.grow, styles.pl14]}>
        <SkeletonBlock width="75%" height={13} opacity={opacity} />
        <SkeletonBlock
          width="35%"
          height={11}
          style={styles.mt8}
          opacity={opacity}
        />
        <SkeletonBlock
          width={96}
          height={34}
          radius={17}
          style={styles.mt12}
          opacity={opacity}
        />
      </View>
      <SkeletonBlock width={58} height={14} opacity={opacity} />
    </View>
  );
};

// Product details: gallery tile, title, price row and section lines —
// mirrors the real screen so nothing jumps when the data arrives.
export const ProductDetailSkeleton = () => {
  const opacity = usePulse();
  const { width } = useWindowDimensions();
  const contentW = Math.min(width, 640) - 40;
  const frameH = Math.min(contentW, 400);

  return (
    <View style={styles.detail}>
      <View style={styles.imageFrame}>
        <SkeletonBlock
          width="100%"
          height={frameH}
          radius={14}
          opacity={opacity}
        />
      </View>
      <SkeletonBlock
        width="35%"
        height={9}
        style={styles.mt16}
        opacity={opacity}
      />
      <SkeletonBlock
        width="80%"
        height={22}
        style={styles.mt12}
        opacity={opacity}
      />
      <View style={styles.priceRowSkeleton}>
        <SkeletonBlock width={110} height={22} opacity={opacity} />
        <SkeletonBlock width={96} height={28} radius={14} opacity={opacity} />
      </View>
      <SkeletonBlock
        width="30%"
        height={9}
        style={styles.mt26}
        opacity={opacity}
      />
      <SkeletonBlock
        width="100%"
        height={12}
        style={styles.mt14}
        opacity={opacity}
      />
      <SkeletonBlock
        width="92%"
        height={12}
        style={styles.mt8}
        opacity={opacity}
      />
      <SkeletonBlock
        width="68%"
        height={12}
        style={styles.mt8}
        opacity={opacity}
      />
      <SkeletonBlock
        width="25%"
        height={9}
        style={styles.mt26}
        opacity={opacity}
      />
      {[0, 1, 2].map(i => (
        <View key={i} style={styles.specSkeletonRow}>
          <SkeletonBlock width="35%" height={12} opacity={opacity} />
          <SkeletonBlock width="30%" height={12} opacity={opacity} />
        </View>
      ))}
    </View>
  );
};

// Order detail: ref + status pill, item rows, totals and payment blocks —
// mirrors the real screen.
export const OrderDetailSkeleton = () => {
  const opacity = usePulse();
  return (
    <View style={styles.orderDetail}>
      <View style={styles.odHeadRow}>
        <SkeletonBlock width={170} height={22} opacity={opacity} />
        <SkeletonBlock width={96} height={28} radius={14} opacity={opacity} />
      </View>
      <SkeletonBlock
        width="55%"
        height={10}
        style={styles.mt12}
        opacity={opacity}
      />

      <SkeletonBlock
        width="25%"
        height={9}
        style={styles.mt26}
        opacity={opacity}
      />
      {[0, 1, 2].map(i => (
        <View key={i} style={styles.odItemRow}>
          <SkeletonBlock width={56} height={56} radius={10} opacity={opacity} />
          <View style={styles.odItemGrow}>
            <SkeletonBlock width="80%" height={13} opacity={opacity} />
            <SkeletonBlock
              width="50%"
              height={10}
              style={styles.mt8}
              opacity={opacity}
            />
          </View>
          <SkeletonBlock width={64} height={14} opacity={opacity} />
        </View>
      ))}

      <View style={styles.odTotals}>
        <SkeletonBlock width="100%" height={12} opacity={opacity} />
        <SkeletonBlock
          width="65%"
          height={12}
          style={styles.mt10}
          opacity={opacity}
        />
        <SkeletonBlock
          width="100%"
          height={16}
          style={styles.mt14}
          opacity={opacity}
        />
      </View>

      <SkeletonBlock
        width="25%"
        height={9}
        style={styles.mt26}
        opacity={opacity}
      />
      <View style={styles.odPayRow}>
        <SkeletonBlock width="45%" height={12} opacity={opacity} />
        <SkeletonBlock width="35%" height={12} opacity={opacity} />
      </View>
    </View>
  );
};

// Notifications list: icon circle, label and message lines per row.
export const NotificationSkeleton = () => {
  const opacity = usePulse();
  return (
    <View>
      {[0, 1, 2, 3, 4].map(i => (
        <View key={i} style={styles.notifRow}>
          <SkeletonBlock width={36} height={36} radius={18} opacity={opacity} />
          <View style={styles.notifGrow}>
            <SkeletonBlock width="40%" height={9} opacity={opacity} />
            <SkeletonBlock
              width="90%"
              height={13}
              style={styles.mt8}
              opacity={opacity}
            />
            <SkeletonBlock
              width="60%"
              height={13}
              style={styles.mt8}
              opacity={opacity}
            />
          </View>
        </View>
      ))}
    </View>
  );
};

// Orders list page skeleton
export const OrderListSkeleton = () => {
  const opacity = usePulse();
  return (
    <View style={styles.orderList}>
      {[1, 2, 3, 4, 5, 6].map(k => (
        <View key={k} style={styles.orderRowSkeleton}>
          <SkeletonBlock width={76} height={76} radius={10} opacity={opacity} />
          <View style={styles.listRowBody}>
            <SkeletonBlock width="50%" height={9} opacity={opacity} />
            <SkeletonBlock width="40%" height={9} opacity={opacity} />
            <SkeletonBlock width="60%" height={13} opacity={opacity} />
            <View style={styles.rowBetween}>
              <SkeletonBlock width="35%" height={11} opacity={opacity} />
              <SkeletonBlock
                width={80}
                height={20}
                radius={10}
                opacity={opacity}
              />
            </View>
          </View>
          <SkeletonBlock width={70} height={14} opacity={opacity} />
        </View>
      ))}
    </View>
  );
};

// Checkout: order summary, shipping address and the payment card — mirrors
// the real screen section by section so nothing jumps when the data lands.
export const CheckoutSkeleton = ({
  itemCount = 2,
  addressCount = 2,
}: {
  /** Summary rows to draw: the real screen shows up to three. */
  itemCount?: number;
  /** Address cards to draw while the list is still loading. */
  addressCount?: number;
}) => {
  const opacity = usePulse();
  const summaryRows = Math.max(1, Math.min(itemCount, 3));
  const addressRows = Math.max(1, addressCount);

  return (
    <View>
      <SkeletonBlock
        width={118}
        height={10}
        radius={5}
        style={styles.coSectionFirst}
        opacity={opacity}
      />
      <View style={styles.coCard}>
        {Array.from({ length: summaryRows }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.coItemRow,
              i < summaryRows - 1 && styles.coItemDivider,
            ]}
          >
            <SkeletonBlock width={56} height={56} radius={10} opacity={opacity} />
            <View style={styles.coItemGrow}>
              <SkeletonBlock width="72%" height={13} opacity={opacity} />
              <SkeletonBlock
                width="34%"
                height={10}
                style={styles.mt8}
                opacity={opacity}
              />
            </View>
            <SkeletonBlock width={64} height={14} opacity={opacity} />
          </View>
        ))}
        <View style={styles.coTotals}>
          <SkeletonBlock width="48%" height={12} opacity={opacity} />
          <SkeletonBlock
            width="34%"
            height={12}
            style={styles.mt10}
            opacity={opacity}
          />
          <SkeletonBlock
            width="72%"
            height={16}
            style={styles.mt14}
            opacity={opacity}
          />
        </View>
      </View>

      <SkeletonBlock
        width={142}
        height={10}
        radius={5}
        style={styles.coSection}
        opacity={opacity}
      />
      <View style={styles.coCard}>
        {Array.from({ length: addressRows }).map((_, i) => (
          <View key={i} style={styles.coAddrRow}>
            <SkeletonBlock width={20} height={20} radius={10} opacity={opacity} />
            <View style={styles.coAddrGrow}>
              <SkeletonBlock width="42%" height={13} opacity={opacity} />
              <SkeletonBlock
                width="88%"
                height={11}
                style={styles.mt8}
                opacity={opacity}
              />
              <SkeletonBlock
                width="58%"
                height={11}
                style={styles.mt6}
                opacity={opacity}
              />
            </View>
          </View>
        ))}
        <SkeletonBlock
          width="100%"
          height={46}
          radius={23}
          style={styles.mt12}
          opacity={opacity}
        />
      </View>

      <SkeletonBlock
        width={86}
        height={10}
        radius={5}
        style={styles.coSection}
        opacity={opacity}
      />
      <View style={styles.coCard}>
        <SkeletonBlock width="56%" height={16} opacity={opacity} />
        <SkeletonBlock
          width="76%"
          height={11}
          style={styles.mt8}
          opacity={opacity}
        />
        <SkeletonBlock
          width="100%"
          height={12}
          style={styles.coPayDivider}
          opacity={opacity}
        />
        <SkeletonBlock
          width="100%"
          height={50}
          radius={25}
          style={styles.mt16}
          opacity={opacity}
        />
        <SkeletonBlock
          width="48%"
          height={10}
          style={styles.mt14}
          opacity={opacity}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  block: { backgroundColor: '#E7E7E7' },
  mt6: { marginTop: 6 },
  coSectionFirst: { marginTop: 4, marginBottom: 10 },
  coSection: { marginTop: 26, marginBottom: 10 },
  coCard: {
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 16,
    backgroundColor: BRAND.background,
    padding: 16,
  },
  coItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  coItemDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  coItemGrow: { flex: 1 },
  coTotals: { marginTop: 14 },
  coAddrRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 10,
    marginBottom: 4,
  },
  coAddrGrow: { flex: 1 },
  coPayDivider: { marginTop: 16, marginBottom: 4 },
  mt8: { marginTop: 8 },
  mt10: { marginTop: 10 },
  mt12: { marginTop: 12 },
  mt14: { marginTop: 14 },
  mt16: { marginTop: 16 },
  mt26: { marginTop: 26 },
  pl14: { paddingLeft: 14 },
  listRowBody: { flex: 1, paddingHorizontal: 14, gap: 8 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  card: { paddingVertical: 22 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  grow: { flex: 1, paddingRight: 12 },
  cartRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  detail: { paddingTop: 14 },
  imageFrame: {
    width: '100%',
    aspectRatio: 1,
    maxHeight: 400,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceRowSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  specSkeletonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  orderDetail: { paddingTop: 14 },
  odHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  odItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  odItemGrow: { flex: 1 },
  odTotals: { marginTop: 14 },
  odPayRow: { flexDirection: 'row', gap: 16 },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 16,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  notifGrow: { flex: 1 },
  orderList: { paddingTop: 8 },
  orderRowSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
});
