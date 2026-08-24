import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Dimensions,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getApiErrorMessage } from '@/api/client';
import { formatINR, mapApiProduct } from '@/api/mappers';
import { createReview, getProductReviews } from '@/api/reviews';
import type { ProductReview } from '@/api/types';
import { Button } from '@/components/kirnya/Button';
import { IconButton } from '@/components/kirnya/IconButton';
import { ProductCard } from '@/components/kirnya/ProductCard';
import { LoadingBlock } from '@/components/kirnya/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { useGetProductByIdQuery } from '@/store/api';
import { productHref } from '@/utils/nav';

const WIDTH = Dimensions.get('window').width;

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();
  const { isAuthenticated, wishlistIds, addProductToCart, toggleWishlistItem } = useAuth();
  const { data, isLoading, isError } = useGetProductByIdQuery(id || '', {
    skip: !id,
  });

  const apiProduct = data?.product;
  const product = apiProduct ? mapApiProduct(apiProduct) : null;
  const related = (data?.relatedProducts || []).map(mapApiProduct);
  const [color, setColor] = useState<string | undefined>();
  const [size, setSize] = useState<string | undefined>();
  const [imageIndex, setImageIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  const images = useMemo(() => {
    if (!apiProduct?.images?.length) return product ? [product.image] : [];
    return apiProduct.images;
  }, [apiProduct, product]);

  useEffect(() => {
    if (!id) return;
    getProductReviews(id)
      .then(setReviews)
      .catch(() => setReviews([]));
  }, [id]);

  const selectedColor = color || product?.colors[0];
  const selectedSize = size || product?.sizes[0];
  const wishlisted = product ? wishlistIds.includes(product.id) : false;

  const ensureAuth = () => {
    if (!isAuthenticated) {
      Alert.alert('Sign in required', 'Please sign in to continue.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/auth') },
      ]);
      return false;
    }
    return true;
  };

  if (isLoading) {
    return <LoadingBlock fullScreen label="Loading product..." />;
  }

  if (isError || !product || !apiProduct) {
    return (
      <View className="flex-1 items-center justify-center px-6" style={{ backgroundColor: colors.background }}>
        <Text style={{ color: colors.text }}>Product not found</Text>
        <View className="mt-4 w-full">
          <Button label="Go Back" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1" style={{ backgroundColor: colors.background }}>
      <View
        className="absolute left-0 right-0 top-0 z-20 flex-row items-center justify-between px-3"
        style={{ paddingTop: insets.top + 8 }}>
        <IconButton name="arrow-back" color="#fff" onPress={() => router.back()} />
        <IconButton
          name={wishlisted ? 'heart' : 'heart-outline'}
          color={wishlisted ? '#ef4444' : '#fff'}
          onPress={async () => {
            if (!ensureAuth()) return;
            try {
              await toggleWishlistItem(product.id);
            } catch (err) {
              Alert.alert('Wishlist', getApiErrorMessage(err));
            }
          }}
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={(e) => setImageIndex(Math.round(e.nativeEvent.contentOffset.x / WIDTH))}
          scrollEventThrottle={16}>
          {images.map((uri, index) => (
            <Image
              key={`${uri}-${index}`}
              source={{ uri }}
              style={{ width: WIDTH, height: WIDTH }}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ))}
        </ScrollView>
        <View className="mt-2 flex-row justify-center gap-1.5">
          {images.map((_, index) => (
            <View
              key={index}
              className="rounded-full"
              style={{
                width: index === imageIndex ? 16 : 6,
                height: 6,
                backgroundColor: index === imageIndex ? colors.text : colors.border,
              }}
            />
          ))}
        </View>

        <View className="px-4 pt-4">
          <Text className="text-xs" style={{ color: colors.textSecondary }}>
            {product.brand} · {product.category}
          </Text>
          <Text className="mt-1 text-2xl font-extrabold" style={{ color: colors.text }}>
            {product.name}
          </Text>
          <View className="mt-2 flex-row items-center gap-2">
            <Ionicons name="star" size={14} color="#facc15" />
            <Text style={{ color: colors.textSecondary }}>
              {product.rating} ({product.reviewCount} reviews) · {product.soldCount} sold
            </Text>
          </View>

          <View className="mt-3 flex-row items-center gap-3">
            <Text className="text-2xl font-extrabold" style={{ color: colors.text }}>
              {formatINR(product.price)}
            </Text>
            <Text style={{ color: colors.textSecondary, textDecorationLine: 'line-through' }}>
              {formatINR(product.originalPrice)}
            </Text>
            <Text className="font-semibold" style={{ color: product.inStock ? colors.success : colors.danger }}>
              {product.inStock ? 'In Stock' : 'Out of Stock'}
            </Text>
          </View>

          <Text className="mt-5 text-xs font-bold tracking-widest" style={{ color: colors.textSecondary }}>
            COLOR
          </Text>
          <View className="mt-2 flex-row flex-wrap gap-2">
            {product.colors.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                className="rounded-full border px-3 py-2"
                style={{
                  borderColor: selectedColor === c ? colors.text : colors.border,
                  backgroundColor: selectedColor === c ? (isDark ? '#222' : '#eee') : 'transparent',
                }}>
                <Text style={{ color: colors.text }}>{c}</Text>
              </Pressable>
            ))}
          </View>

          <Text className="mt-5 text-xs font-bold tracking-widest" style={{ color: colors.textSecondary }}>
            SIZE
          </Text>
          <View className="mt-2 flex-row flex-wrap gap-2">
            {product.sizes.map((s) => (
              <Pressable
                key={s}
                onPress={() => setSize(s)}
                className="min-w-[44px] items-center rounded-lg border px-3 py-2"
                style={{
                  borderColor: selectedSize === s ? colors.text : colors.border,
                  backgroundColor: selectedSize === s ? (isDark ? '#222' : '#eee') : 'transparent',
                }}>
                <Text style={{ color: colors.text }}>{s}</Text>
              </Pressable>
            ))}
          </View>

          {apiProduct.description ? (
            <>
              <Text className="mt-5 text-xs font-bold tracking-widest" style={{ color: colors.textSecondary }}>
                DESCRIPTION
              </Text>
              <Text className="mt-2 leading-6" style={{ color: colors.textSecondary }}>
                {apiProduct.description}
              </Text>
            </>
          ) : null}

          <Text className="mt-6 text-xs font-bold tracking-widest" style={{ color: colors.textSecondary }}>
            REVIEWS
          </Text>
          {reviews.length === 0 ? (
            <Text className="mt-2" style={{ color: colors.textSecondary }}>
              No reviews yet.
            </Text>
          ) : (
            reviews.slice(0, 8).map((review) => (
              <View key={review._id} className="mt-3 rounded-2xl p-3" style={{ backgroundColor: colors.card }}>
                <Text className="font-bold" style={{ color: colors.text }}>
                  {review.user?.name || 'Customer'} · {review.rating}/5
                </Text>
                {review.comment ? (
                  <Text className="mt-1" style={{ color: colors.textSecondary }}>
                    {review.comment}
                  </Text>
                ) : null}
              </View>
            ))
          )}

          {isAuthenticated ? (
            <View className="mt-4 rounded-2xl p-3" style={{ backgroundColor: colors.card }}>
              <Text className="font-bold" style={{ color: colors.text }}>
                Write a review
              </Text>
              <View className="mt-2 flex-row gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Pressable key={star} onPress={() => setReviewRating(star)}>
                    <Ionicons
                      name={star <= reviewRating ? 'star' : 'star-outline'}
                      size={22}
                      color="#facc15"
                    />
                  </Pressable>
                ))}
              </View>
              <TextInput
                value={reviewComment}
                onChangeText={setReviewComment}
                placeholder="Share your fit and fabric notes"
                placeholderTextColor={colors.muted}
                multiline
                className="mt-3 rounded-xl px-3 py-3"
                style={{ backgroundColor: colors.input, color: colors.text, minHeight: 80 }}
              />
              <View className="mt-3">
                <Button
                  label={reviewBusy ? 'Posting...' : 'Post review'}
                  disabled={reviewBusy}
                  onPress={async () => {
                    setReviewBusy(true);
                    try {
                      await createReview({
                        productId: product.id,
                        rating: reviewRating,
                        comment: reviewComment.trim() || undefined,
                      });
                      setReviewComment('');
                      const next = await getProductReviews(product.id);
                      setReviews(next);
                      Alert.alert('Review', 'Thanks for your review.');
                    } catch (err) {
                      Alert.alert('Review', getApiErrorMessage(err));
                    } finally {
                      setReviewBusy(false);
                    }
                  }}
                />
              </View>
            </View>
          ) : (
            <Text className="mt-3" style={{ color: colors.textSecondary }}>
              Sign in to write a review.
            </Text>
          )}

          {related.length ? (
            <>
              <Text className="mt-6 text-xs font-bold tracking-widest" style={{ color: colors.textSecondary }}>
                RELATED
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3">
                <View className="flex-row gap-3">
                  {related.map((item) => (
                    <View key={item.id} style={{ width: 168 }}>
                      <ProductCard
                        product={item}
                        compact
                        wishlisted={wishlistIds.includes(item.id)}
                        onPress={(relatedId) => router.push(productHref(relatedId))}
                        onQuickView={(relatedId) => router.push(productHref(relatedId))}
                        onToggleWishlist={async (relatedId) => {
                          if (!ensureAuth()) return;
                          try {
                            await toggleWishlistItem(relatedId);
                          } catch (err) {
                            Alert.alert('Wishlist', getApiErrorMessage(err));
                          }
                        }}
                        onAddToCart={async (relatedId, options) => {
                          if (!ensureAuth()) return;
                          try {
                            const message = await addProductToCart({
                              productId: relatedId,
                              quantity: 1,
                              color: options?.color,
                              size: options?.size,
                            });
                            Alert.alert('Cart', message);
                          } catch (err) {
                            Alert.alert('Cart', getApiErrorMessage(err));
                          }
                        }}
                        onBuy={async (relatedId, options) => {
                          if (!ensureAuth()) return;
                          try {
                            await addProductToCart({
                              productId: relatedId,
                              quantity: 1,
                              color: options?.color,
                              size: options?.size,
                            });
                            router.push('/checkout');
                          } catch (err) {
                            Alert.alert('Buy', getApiErrorMessage(err));
                          }
                        }}
                      />
                    </View>
                  ))}
                </View>
              </ScrollView>
            </>
          ) : null}
        </View>
      </ScrollView>

      <View
        className="absolute bottom-0 left-0 right-0 flex-row gap-3 px-4 pt-3"
        style={{
          backgroundColor: colors.background,
          paddingBottom: insets.bottom + 12,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        }}>
        <View className="flex-1">
          <Button
            label={busy ? 'Adding...' : 'Add to Cart'}
            fullWidth
            disabled={busy || !product.inStock}
            onPress={async () => {
              if (!ensureAuth()) return;
              setBusy(true);
              try {
                const message = await addProductToCart({
                  productId: product.id,
                  quantity: 1,
                  color: selectedColor,
                  size: selectedSize,
                });
                Alert.alert('Cart', message);
              } catch (err) {
                Alert.alert('Cart', getApiErrorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          />
        </View>
        <View className="flex-1">
          <Button
            label="Buy Now"
            variant="outline"
            fullWidth
            disabled={busy || !product.inStock}
            onPress={async () => {
              if (!ensureAuth()) return;
              setBusy(true);
              try {
                await addProductToCart({
                  productId: product.id,
                  quantity: 1,
                  color: selectedColor,
                  size: selectedSize,
                });
                router.push('/checkout');
              } catch (err) {
                Alert.alert('Buy', getApiErrorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          />
        </View>
      </View>
    </View>
  );
}
