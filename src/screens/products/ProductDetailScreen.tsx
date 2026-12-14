import React, { useEffect, useState, useContext, useRef } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Share,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ResponseNotificationContext } from '../../context/ResponseNotificationContext';
import { BRAND, BRAND_TEXT } from '../../theme';
import { ProductDetailSkeleton } from '../../components/common/Skeletons';
import {
  AppButton,
  AppHeader,
  EmptyState,
  ScreenWrapper,
} from '../../components/common';
import { addRecentlyViewed } from '../../utils/recentlyViewed';
import { fitSize, useNaturalSize } from '../../utils/imageSize';
import { formatCurrency } from '../../utils/format';
import { getImageUrl } from '../../utils/imageUrl';
import {
  useProductDetail,
  useProductStock,
} from '../../queries/useProductQueries';
import { useAddToCart } from '../../queries/useCartQueries';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../queries/queryKeys';

type ProductDetailRouteProp = { params: { id: number } };

const ProductDetail = () => {
  const route = useRoute() as ProductDetailRouteProp;
  const navigation = useNavigation<any>();
  const { id } = route.params;
  const { showResponse } = useContext(ResponseNotificationContext);
  const insets = useSafeAreaInsets();
  const { width: winWidth } = useWindowDimensions();
  const queryClient = useQueryClient();

  const detailQuery = useProductDetail(id);
  const stockQuery = useProductStock(id);
  const addToCartMutation = useAddToCart();

  const product: any = detailQuery.data ?? null;
  const stock = stockQuery.isPending
    ? null
    : stockQuery.isError
    ? 0
    : stockQuery.data ?? 0;
  const loading = detailQuery.isPending;
  const buttonLoading = addToCartMutation.isPending;

  const images = React.useMemo(() => {
    const list: { id: string | number; url: string }[] = [];
    if (product?.banner_url) {
      list.push({ id: 'banner', url: getImageUrl(product.banner_url) });
    }
    (product?.product_images ?? []).forEach((img: any) => {
      list.push({ id: img.id, url: getImageUrl(img.image_url) });
    });
    return list;
  }, [product]);

  const [mainImage, setMainImage] = useState('');
  const busyRef = useRef(false);

  // Remember this product for Home, and refresh the list when it loads.
  useEffect(() => {
    if (!product) return;
    addRecentlyViewed(id).then(() => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recentlyViewed });
    });
  }, [id, product, queryClient]);

  // Default to the first image, but keep the user's pick when switching.
  useEffect(() => {
    if (!images.length) return;
    setMainImage(current =>
      current && images.some(img => img.url === current)
        ? current
        : images[0].url,
    );
  }, [images]);

  // The share icon did nothing before. Now it opens the system share sheet.
  const handleShare = async () => {
    if (!product) return;
    try {
      await Share.share({
        message: `${product.name} - ${formatCurrency(product.amount)}`,
      });
    } catch {
      // The user closed the sheet. Nothing to do.
    }
  };

  const handleAddToCart = async () => {
    if (!product || stock === 0 || busyRef.current) return;
    busyRef.current = true;
    try {
      const result = await addToCartMutation.mutateAsync(product.id);
      showResponse(result.message, result.success ? 'success' : 'error');
    } catch (error: any) {
      if (error?.isOffline) return;
      showResponse(error?.message || 'Something went wrong', 'error');
    } finally {
      busyRef.current = false;
    }
  };

  const price = Number(product?.amount);
  const hasPrice = !Number.isNaN(price);

  const variants: any[] = product?.product_items || [];
  const sizes = Array.from(
    new Set(variants.map(v => v.size).filter(Boolean)),
  ) as string[];
  const colors = Array.from(
    new Set(variants.map(v => v.color).filter(Boolean)),
  ) as string[];
  const sku = variants.find(v => v.sku_number)?.sku_number;

  const stockLabel =
    stock === null
      ? 'Checking stock'
      : stock === 0
      ? 'Out of stock'
      : stock <= 10
      ? `Only ${stock} left`
      : 'In stock';

  const specs = [
    { label: 'Category', value: product?.category },
    { label: 'Type', value: product?.type },
    { label: 'Brand', value: product?.brand },
    { label: 'Sizes', value: sizes.join(', ') },
    { label: 'Colours', value: colors.join(', ') },
    { label: 'SKU', value: sku },
  ].filter(s => !!s.value);

  const reviews = Number(product?.reviews_count) || 0;

  // Gallery tile geometry, mirrored from styles.imageFrame so the photo can
  // be capped at its natural resolution (no blurry upscaling).
  const contentW = Math.min(winWidth, 640) - 40;
  const frameH = Math.min(contentW, 400);
  const natural = useNaturalSize(mainImage || undefined);
  const fit = natural
    ? fitSize(natural.w, natural.h, contentW - 32, frameH - 32)
    : null;

  const imageIndex = images.findIndex(img => img.url === mainImage);

  return (
    <ScreenWrapper>
      <AppHeader
        title={product?.name ?? ''}
        onBack={() => navigation.goBack()}
        right={
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={handleShare}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Share product"
          >
            <Ionicons name="share-outline" size={18} color={BRAND.ink} />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <View style={styles.content}>
          <ProductDetailSkeleton />
        </View>
      ) : !product ? (
        <EmptyState
          icon="image-outline"
          title="Product not found."
          showIconCircle={false}
        />
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            <View style={styles.imageFrame}>
              {mainImage ? (
                <Image
                  source={{ uri: mainImage }}
                  style={[styles.image, fit]}
                  resizeMode="contain"
                />
              ) : (
                <Ionicons name="image-outline" size={26} color={BRAND.muted} />
              )}
              {images.length > 1 && (
                <View style={styles.counter}>
                  <Text style={styles.counterText}>
                    {Math.max(imageIndex + 1, 1)}/{images.length}
                  </Text>
                </View>
              )}
            </View>

            {images.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.thumbs}
              >
                {images.map(img => {
                  const selected = img.url === mainImage;
                  return (
                    <TouchableOpacity
                      key={img.id}
                      activeOpacity={0.8}
                      onPress={() => setMainImage(img.url)}
                      style={[styles.thumb, selected && styles.thumbSelected]}
                    >
                      <Image
                        source={{ uri: img.url }}
                        style={styles.thumbImage}
                        resizeMode="contain"
                      />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            <View style={styles.metaRow}>
              {!!product.category && (
                <Text style={styles.category}>{product.category}</Text>
              )}
              {product.rating !== undefined && product.rating !== null && (
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={11} color={BRAND.warning} />
                  <Text style={styles.ratingText}>
                    {Number(product.rating).toFixed(1)}
                  </Text>
                  {reviews > 0 && (
                    <Text style={styles.reviewText}>
                      ({reviews} review{reviews === 1 ? '' : 's'})
                    </Text>
                  )}
                </View>
              )}
            </View>

            <Text style={styles.title}>{product.name}</Text>

            <View style={styles.priceRow}>
              {hasPrice && (
                <Text style={styles.price}>{formatCurrency(price)}</Text>
              )}
              <View style={styles.stockPill}>
                <Text
                  style={[
                    styles.stockPillText,
                    stock !== null && stock === 0 && styles.stockTextOut,
                    stock !== null &&
                      stock > 0 &&
                      stock <= 10 &&
                      styles.stockTextLow,
                    stock === null && styles.stockTextWait,
                  ]}
                >
                  {stockLabel}
                </Text>
              </View>
            </View>

            {!!product.description &&
              product.description.trim() !== String(product.name).trim() && (
                <View style={styles.section}>
                  <Text style={styles.sectionLabel}>Description</Text>
                  <Text style={styles.description}>{product.description}</Text>
                </View>
              )}

            {specs.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Details</Text>
                {specs.map(spec => (
                  <View key={spec.label} style={styles.specRow}>
                    <Text style={styles.specLabel}>{spec.label}</Text>
                    <Text style={styles.specValue}>{spec.value}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Shipping</Text>
              <View style={styles.shipRow}>
                <Ionicons name="cube-outline" size={16} color={BRAND.ink} />
                <View style={styles.shipTextWrap}>
                  <Text style={styles.shipTitle}>Free shipping</Text>
                  <Text style={styles.shipText}>
                    Arrives in 7 to 20 business days.
                  </Text>
                </View>
              </View>
              <View style={styles.shipRow}>
                <Ionicons name="airplane-outline" size={16} color={BRAND.ink} />
                <View style={styles.shipTextWrap}>
                  <Text style={styles.shipTitle}>Express shipping $3.00</Text>
                  <Text style={styles.shipText}>
                    Arrives in 1 to 3 business days.
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
            <AppButton
              label={
                stock === 0
                  ? 'Out of stock'
                  : buttonLoading
                  ? 'Adding...'
                  : 'Add to bag'
              }
              icon="bag-handle-outline"
              onPress={handleAddToCart}
              loading={false}
              disabled={buttonLoading || stock === 0}
              accessibilityLabel="Add to bag"
            />
          </View>
        </>
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  headerBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
  },
  imageFrame: {
    width: '100%',
    aspectRatio: 1,
    maxHeight: 400,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  image: { width: '88%', height: '88%' },
  counter: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    backgroundColor: BRAND.background,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  counterText: { fontSize: 11, color: BRAND.muted, letterSpacing: 0.3 },
  thumbs: { paddingVertical: 12, gap: 8 },
  thumb: {
    width: 56,
    height: 56,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  thumbSelected: { borderColor: BRAND.ink, borderWidth: 2 },
  thumbImage: { width: '100%', height: '100%' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 8,
  },
  category: {
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: BRAND.muted,
  },
  ratingRow: { flexDirection: 'row', alignItems: 'center' },
  ratingText: {
    marginLeft: 4,
    fontSize: BRAND_TEXT.xs,
    color: BRAND.ink,
  },
  reviewText: {
    marginLeft: 4,
    fontSize: BRAND_TEXT.xs,
    color: BRAND.muted,
  },
  title: {
    fontSize: 22,
    fontWeight: '500',
    color: BRAND.ink,
    lineHeight: 28,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  price: { fontSize: 22, fontWeight: '600', color: BRAND.ink },
  stockPill: {
    backgroundColor: BRAND.surface,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  stockPillText: {
    fontSize: BRAND_TEXT.xs,
    fontWeight: '500',
    color: BRAND.success,
  },
  stockTextOut: { color: BRAND.danger },
  stockTextLow: { color: '#A15C00' },
  stockTextWait: { color: BRAND.muted },
  section: { marginTop: 26 },
  sectionLabel: {
    fontSize: BRAND_TEXT.xs,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: BRAND.muted,
    marginBottom: 10,
  },
  description: {
    fontSize: BRAND_TEXT.base,
    lineHeight: 24,
    color: BRAND.inkSoft,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  specLabel: {
    fontSize: BRAND_TEXT.sm,
    color: BRAND.muted,
    paddingRight: 16,
  },
  specValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: BRAND_TEXT.sm,
    color: BRAND.ink,
  },
  shipRow: { flexDirection: 'row', marginTop: 12 },
  shipTextWrap: { flex: 1, paddingLeft: 10 },
  shipTitle: {
    fontSize: BRAND_TEXT.sm,
    color: BRAND.ink,
    marginBottom: 2,
  },
  shipText: {
    fontSize: BRAND_TEXT.sm,
    lineHeight: 19,
    color: BRAND.muted,
  },
  footer: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: BRAND.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
  },
});

export default ProductDetail;
