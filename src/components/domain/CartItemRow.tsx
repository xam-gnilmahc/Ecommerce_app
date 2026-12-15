import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';
import { CartItem } from '../../types/cart';
import { formatCurrency, formatLineTotal } from '../../utils/format';
import { getImageUrl } from '../../utils/imageUrl';

type Props = {
  item: CartItem;
  busy?: boolean;
  onIncrease: () => void;
  onDecrease: () => void;
  onRemove: () => void;
};

export const CartItemRow = ({
  item,
  busy = false,
  onIncrease,
  onDecrease,
  onRemove,
}: Props) => {
  const unit = Number(item.amount || item.products?.amount || 0);

  return (
    <View style={styles.item}>
      <View style={styles.itemImage}>
        <Image
          source={{ uri: getImageUrl(item.products?.banner_url) }}
          style={styles.image}
          resizeMode="contain"
        />
      </View>

      <View style={styles.itemDetails}>
        <Text style={styles.itemName} numberOfLines={2}>
          {item.products?.name || 'Product not found'}
        </Text>
        <Text style={styles.itemPrice}>{formatCurrency(unit)}</Text>

        <View style={styles.itemBottom}>
          <View style={styles.qtyBox}>
            <TouchableOpacity
              style={styles.qtyBtn}
              disabled={busy}
              onPress={onDecrease}
              hitSlop={{ top: 6, bottom: 6, left: 4 }}
              accessibilityRole="button"
              accessibilityLabel="Decrease quantity"
            >
              <Text style={styles.qtySign}>−</Text>
            </TouchableOpacity>
            <Text style={styles.qtyValue}>{item.quantity}</Text>
            <TouchableOpacity
              style={styles.qtyBtn}
              disabled={busy}
              onPress={onIncrease}
              hitSlop={{ top: 6, bottom: 6, right: 4 }}
              accessibilityRole="button"
              accessibilityLabel="Increase quantity"
            >
              <Text style={styles.qtySign}>+</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            disabled={busy}
            onPress={onRemove}
            style={styles.removeBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Remove item"
          >
            <Feather name="trash-2" size={15} color={BRAND.ink} />
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.linePrice}>
        {formatLineTotal(unit, item.quantity)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  itemImage: {
    width: 76,
    height: 76,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  image: { width: '100%', height: '100%' },
  itemDetails: { flex: 1, paddingHorizontal: 14 },
  itemName: {
    fontFamily: FONT, fontSize: BRAND_TEXT.body,
    letterSpacing: 0.3,
    color: BRAND.ink,
    lineHeight: 19,
  },
  itemPrice: {
    marginTop: 4,
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.muted,
  },
  itemBottom: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 34,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 999,
    paddingHorizontal: 2,
  },
  qtyBtn: {
    width: 34,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtySign: { fontFamily: FONT, fontSize: 16, color: BRAND.ink },
  qtyValue: {
    minWidth: 24,
    textAlign: 'center',
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.ink,
  },
  removeBtn: {
    marginLeft: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: BRAND.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linePrice: {
    fontFamily: FONT, fontSize: BRAND_TEXT.base,
    fontWeight: '500',
    color: BRAND.ink,
    marginLeft: 6,
  },
});
