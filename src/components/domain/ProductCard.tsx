import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';
import { useNavigation } from '@react-navigation/native';
import { fitSize, useNaturalSize } from '../../utils/imageSize';
import { getImageUrl } from '../../utils/imageUrl';
import { formatCurrency } from '../../utils/format';
import { PriceTag } from './PriceTag';

type ProductCardProps = {
  name: string;
  banner_url?: string;
  rating?: number;
  id?: number;
  amount?: number;
};

// one product per row; memo so a scroll doesn't re-render unchanged rows
const ProductCard = React.memo(function ProductCard({
  name,
  banner_url,
  rating,
  id,
  amount,
}: ProductCardProps) {
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();
  // db holds either a full URL or a bare file name
  const imageUri = banner_url ? getImageUrl(banner_url) : undefined;

  const padding = width < 360 ? 16 : 20;
  const listWidth = Math.min(width, 640) - padding * 2;
  // roomy but stops short of taking over the row
  const frameHeight = Math.min(listWidth * 0.62, 280);
  const frameWidth = listWidth - 32; // imageWrapper padding, 16 a side

  const natural = useNaturalSize(imageUri);
  const fit = natural
    ? fitSize(natural.w, natural.h, frameWidth, frameHeight)
    : null;

  const a11yLabel = [
    name,
    amount !== undefined ? formatCurrency(amount) : '',
    rating !== undefined ? `rated ${Number(rating).toFixed(1)}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => navigation.navigate('ProductDetail', { id })}
      style={styles.touchable}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityHint="Opens product details"
    >
      <View style={[styles.imageWrapper, { height: frameHeight }]}>
        {imageUri ? (
          // mount only once the fit is known; rendering at the default box
          // first and re-fitting after getSize caused a visible jump
          fit ? (
            <Image
              source={{ uri: imageUri }}
              style={[styles.productImage, fit]}
              resizeMode="contain"
            />
          ) : null
        ) : (
          <View style={styles.imageFallback}>
            <Ionicons name="image-outline" size={22} color={BRAND.muted} />
          </View>
        )}
      </View>

      <View style={styles.info}>
        <View style={styles.left}>
          <Text style={styles.nameText} numberOfLines={2}>
            {name}
          </Text>
          {rating !== undefined && (
            <View style={styles.rating}>
              <Ionicons name="star" size={10} color={BRAND.warning} />
              <Text style={styles.ratingText}>{Number(rating).toFixed(1)}</Text>
            </View>
          )}
        </View>

        {amount !== undefined && (
          <PriceTag value={amount} style={styles.priceText} />
        )}
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  // flat and shadowless; spacing alone separates the rows
  touchable: { width: '100%', paddingVertical: 22 },
  imageWrapper: {
    width: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  productImage: { width: '100%', height: '100%' },
  imageFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  info: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  left: { flex: 1, paddingRight: 12 },
  nameText: {
    fontFamily: FONT, fontSize: BRAND_TEXT.md,
    fontWeight: '400',
    color: BRAND.ink,
    lineHeight: 21,
  },
  rating: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  ratingText: {
    marginLeft: 3,
    color: BRAND.muted,
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
  },
  priceText: {
    color: BRAND.ink,
    fontWeight: '500',
    fontFamily: FONT, fontSize: BRAND_TEXT.base,
  },
});

export default ProductCard;
