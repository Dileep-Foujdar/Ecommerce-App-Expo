import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';

import { getApiErrorMessage } from '@/api/client';
import { formatINR } from '@/api/mappers';
import { previewOrder, type OrderPreviewResult } from '@/api/orders';
import type { ApiProduct, CartItem } from '@/api/types';
import { Button } from '@/components/kirnya/Button';
import { ScreenShell } from '@/components/kirnya/ScreenShell';
import { LoadingBlock } from '@/components/kirnya/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { catalogHref } from '@/utils/nav';

const PLACEHOLDER =
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80';

function resolveProduct(item: CartItem): ApiProduct | null {
  if (!item.product) return null;
  if (typeof item.product === 'string') return null;
  return item.product;
}

export default function CartScreen() {
  const { colors, isDark } = useAppTheme();
  const {
    isAuthenticated,
    cart,
    adjustCartQuantity,
    updateCartQuantity,
    validateCouponCode,
    refreshSession,
    loading: authLoading,
  } = useAuth();

  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [preview, setPreview] = useState<OrderPreviewResult | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) refreshSession();
    }, [isAuthenticated, refreshSession])
  );

  const lines = useMemo(() => {
    return cart
      .map((item) => {
        const product = resolveProduct(item);
        if (!product || !item._id) return null;
        return { item, product };
      })
      .filter(Boolean) as { item: CartItem; product: ApiProduct }[];
  }, [cart]);

  const fallbackSubtotal = lines.reduce(
    (sum, { item, product }) => sum + product.salePrice * item.quantity,
    0
  );

  useEffect(() => {
    if (!isAuthenticated || lines.length === 0) {
      setPreview(null);
      return;
    }

    let cancelled = false;
    previewOrder({
      items: lines.map(({ item, product }) => ({
        product: product._id,
        quantity: item.quantity,
        color: item.color,
        size: item.size,
      })),
      couponCode: appliedCoupon || undefined,
    })
      .then((data) => {
        if (!cancelled) setPreview(data);
      })
      .catch(() => {
        if (!cancelled) setPreview(null);
      });

    return () => {
      cancelled = true;
    };
  }, [appliedCoupon, isAuthenticated, lines]);

  const subtotal = preview?.subtotal ?? fallbackSubtotal;
  const discount = preview?.couponDiscount ?? 0;
  const tax = preview?.gst ?? 0;
  const shipping = preview?.shipping ?? 0;
  const total = preview?.total ?? fallbackSubtotal;

  if (authLoading) {
    return (
      <ScreenShell>
        <LoadingBlock label="Loading your bag..." />
      </ScreenShell>
    );
  }

  if (!isAuthenticated) {
    return (
      <ScreenShell>
        <View className="items-center px-6 pt-10">
          <Text className="text-xl font-bold" style={{ color: colors.text }}>
            Sign in to view your bag
          </Text>
          <View className="mt-6 w-full">
            <Button label="Sign In" fullWidth onPress={() => router.push('/auth')} />
          </View>
        </View>
      </ScreenShell>
    );
  }

  if (lines.length === 0) {
    return (
      <ScreenShell>
        <View className="items-center px-6 pt-10">
          <View
            className="h-16 w-16 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.card }}>
            <Ionicons name="bag-outline" size={28} color="#22d3ee" />
          </View>
          <Text className="mt-5 text-2xl font-light" style={{ color: colors.text }}>
            Your bag is empty
          </Text>
          <Text className="mt-2 text-center" style={{ color: colors.textSecondary }}>
            Nothing here yet. Pick something from the edit and start a bag.
          </Text>
          <View className="mt-6 w-full">
            <Button label="Start shopping" fullWidth onPress={() => router.push(catalogHref())} />
          </View>
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <View className="px-4 pt-4">
        <Text className="text-2xl font-extrabold tracking-wide" style={{ color: colors.text }}>
          YOUR SHOPPING BAG
        </Text>
        <Text className="mt-1 text-sm" style={{ color: colors.textSecondary }}>
          Review items, apply coupons, and checkout
        </Text>

        <View className="mt-5 gap-4">
          {lines.map(({ item, product }) => {
            const itemId = item._id!;
            return (
              <View
                key={itemId}
                className="flex-row gap-3 rounded-2xl p-3"
                style={{ backgroundColor: colors.card }}>
                <Image
                  source={{ uri: product.images?.[0] || PLACEHOLDER }}
                  style={{ width: 84, height: 84, borderRadius: 12 }}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
                <View className="flex-1">
                  <View className="flex-row items-start justify-between">
                    <Text
                      className="mr-2 flex-1 font-bold"
                      style={{ color: colors.text }}
                      numberOfLines={2}>
                      {product.title}
                    </Text>
                    <Pressable
                      hitSlop={8}
                      onPress={() => {
                        void updateCartQuantity(itemId, 0).catch((err) =>
                          Alert.alert('Cart', getApiErrorMessage(err))
                        );
                      }}>
                      <Ionicons name="trash-outline" size={18} color={colors.textSecondary} />
                    </Pressable>
                  </View>
                  <Text className="mt-1 text-[10px] tracking-wide" style={{ color: colors.textSecondary }}>
                    BRAND: {(product.brand || 'KIRNYA').toUpperCase()}
                  </Text>
                  <Text className="text-[10px] tracking-wide" style={{ color: colors.textSecondary }}>
                    SIZE: {(item.size || '-').toUpperCase()} COLOR: {(item.color || '-').toUpperCase()}
                  </Text>

                  <View className="mt-3 flex-row items-center justify-between">
                    <View
                      className="flex-row items-center rounded-lg border"
                      style={{ borderColor: colors.border }}>
                      <Pressable
                        className="px-3 py-1"
                        hitSlop={8}
                        onPress={() => {
                          void adjustCartQuantity(itemId, -1).catch((err) =>
                            Alert.alert('Cart', getApiErrorMessage(err))
                          );
                        }}>
                        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>−</Text>
                      </Pressable>
                      <Text
                        className="min-w-[28px] px-2 text-center font-bold"
                        style={{ color: colors.text }}>
                        {item.quantity}
                      </Text>
                      <Pressable
                        className="px-3 py-1"
                        hitSlop={8}
                        onPress={() => {
                          void adjustCartQuantity(itemId, 1).catch((err) =>
                            Alert.alert('Cart', getApiErrorMessage(err))
                          );
                        }}>
                        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>+</Text>
                      </Pressable>
                    </View>
                    <Text className="text-lg font-extrabold" style={{ color: colors.text }}>
                      {formatINR(product.salePrice * item.quantity)}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}

          <View className="rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
            <View className="mb-3 flex-row items-center gap-2">
              <Ionicons name="gift-outline" size={18} color="#eab308" />
              <Text className="font-bold tracking-wide" style={{ color: colors.text }}>
                APPLY COUPON
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <TextInput
                value={coupon}
                onChangeText={setCoupon}
                placeholder="ENTER CODE (e.g. SAVE10)"
                placeholderTextColor={colors.muted}
                autoCapitalize="characters"
                className="flex-1 rounded-xl px-3 py-3"
                style={{ backgroundColor: isDark ? '#1a1a1a' : '#f4f4f5', color: colors.text }}
              />
              <Button
                label={couponBusy ? '...' : 'Apply'}
                size="sm"
                disabled={couponBusy || lines.length === 0}
                onPress={async () => {
                  setCouponBusy(true);
                  try {
                    const res = await validateCouponCode(coupon.trim(), fallbackSubtotal);
                    setAppliedCoupon(res.code);
                    Alert.alert('Coupon', res.message);
                  } catch (err) {
                    setAppliedCoupon(null);
                    Alert.alert('Coupon', getApiErrorMessage(err));
                  } finally {
                    setCouponBusy(false);
                  }
                }}
              />
            </View>
            {appliedCoupon ? (
              <Text className="mt-2 text-xs" style={{ color: colors.success }}>
                Coupon {appliedCoupon} applied (−{formatINR(discount)})
              </Text>
            ) : null}
          </View>

          <View className="rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
            <Text className="mb-3 font-bold tracking-wide" style={{ color: colors.text }}>
              PRICING SUMMARY
            </Text>
            <SummaryRow label="Bag Subtotal" value={formatINR(subtotal)} colors={colors} />
            {discount > 0 ? (
              <SummaryRow label="Coupon Discount" value={`−${formatINR(discount)}`} colors={colors} />
            ) : null}
            <SummaryRow label="GST" value={formatINR(tax)} colors={colors} />
            <SummaryRow
              label="Shipping Charges"
              value={shipping === 0 ? 'FREE' : formatINR(shipping)}
              valueColor={shipping === 0 ? colors.success : undefined}
              colors={colors}
            />
            <View className="my-3 h-px" style={{ backgroundColor: colors.border }} />
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-extrabold" style={{ color: colors.text }}>
                Total Amount
              </Text>
              <Text className="text-base font-extrabold" style={{ color: colors.text }}>
                {formatINR(total)}
              </Text>
            </View>
          </View>

          <Button
            label="PROCEED TO CHECKOUT"
            fullWidth
            size="lg"
            leftIcon={<Ionicons name="lock-closed" size={16} color="#000" />}
            disabled={lines.length === 0}
            onPress={() =>
              router.push({
                pathname: '/checkout',
                params: appliedCoupon ? { coupon: appliedCoupon } : undefined,
              })
            }
          />
        </View>
      </View>
    </ScreenShell>
  );
}

function SummaryRow({
  label,
  value,
  valueColor,
  colors,
}: {
  label: string;
  value: string;
  valueColor?: string;
  colors: { text: string; textSecondary: string };
}) {
  return (
    <View className="mb-2 flex-row items-center justify-between">
      <Text style={{ color: colors.textSecondary }}>{label}</Text>
      <Text style={{ color: valueColor ?? colors.text, fontWeight: '600' }}>{value}</Text>
    </View>
  );
}
