import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getApiErrorMessage } from '@/api/client';
import { formatINR } from '@/api/mappers';
import { createOrder, previewOrder, type OrderPreviewResult } from '@/api/orders';
import { createRazorpaySession, verifyPayment } from '@/api/payments';
import type { Address, ApiProduct, CartItem } from '@/api/types';
import { getProfile } from '@/api/users';
import { Button } from '@/components/kirnya/Button';
import { useRazorpayCheckout } from '@/components/kirnya/RazorpayCheckout';
import { ScreenShell } from '@/components/kirnya/ScreenShell';
import { LoadingBlock } from '@/components/kirnya/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { orderHref } from '@/utils/nav';

function resolveProduct(item: CartItem): ApiProduct | null {
  if (!item.product || typeof item.product === 'string') return null;
  return item.product;
}

type PayMethod = 'COD' | 'Razorpay';

export default function CheckoutScreen() {
  const { colors, isDark } = useAppTheme();
  const params = useLocalSearchParams<{ coupon?: string }>();
  const { isAuthenticated, user, cart, refreshSession, loading } = useAuth();
  const { open: openRazorpay, CheckoutUI } = useRazorpayCheckout();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [coupon, setCoupon] = useState(typeof params.coupon === 'string' ? params.coupon : '');
  const [appliedCoupon, setAppliedCoupon] = useState(
    typeof params.coupon === 'string' ? params.coupon : ''
  );
  const [useWallet, setUseWallet] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PayMethod>('COD');
  const [preview, setPreview] = useState<OrderPreviewResult | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  const lines = useMemo(
    () =>
      cart
        .map((item) => {
          const product = resolveProduct(item);
          return product ? { item, product } : null;
        })
        .filter(Boolean) as { item: CartItem; product: ApiProduct }[],
    [cart]
  );

  const selectedAddress =
    addresses.find((a) => a._id === selectedId) || addresses.find((a) => a.isDefault) || addresses[0];

  const previewItems = useMemo(
    () =>
      lines.map(({ item, product }) => ({
        product: product._id,
        quantity: item.quantity,
        color: item.color,
        size: item.size,
      })),
    [lines]
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    (async () => {
      setLoadingAddresses(true);
      try {
        await refreshSession();
        const profile = await getProfile();
        const list = profile.user?.addresses || [];
        setAddresses(list);
        setSelectedId(list.find((a) => a.isDefault)?._id || list[0]?._id || null);
      } catch (err) {
        Alert.alert('Checkout', getApiErrorMessage(err));
      } finally {
        setLoadingAddresses(false);
      }
    })();
  }, [isAuthenticated, refreshSession]);

  useEffect(() => {
    if (!isAuthenticated || previewItems.length === 0) {
      setPreview(null);
      return;
    }

    let cancelled = false;
    setPreviewing(true);
    previewOrder({
      items: previewItems,
      couponCode: appliedCoupon || undefined,
      useWallet,
    })
      .then((data) => {
        if (!cancelled) setPreview(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setPreview(null);
          Alert.alert('Pricing', getApiErrorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) setPreviewing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [appliedCoupon, isAuthenticated, previewItems, useWallet]);

  if (loading || loadingAddresses) {
    return (
      <ScreenShell>
        <LoadingBlock label="Preparing checkout..." />
      </ScreenShell>
    );
  }

  if (!isAuthenticated) {
    return (
      <ScreenShell>
        <View className="items-center px-6 pt-10">
          <Text className="text-xl font-bold" style={{ color: colors.text }}>
            Sign in to checkout
          </Text>
          <View className="mt-6 w-full">
            <Button label="Sign In" fullWidth onPress={() => router.push('/auth')} />
          </View>
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      {CheckoutUI}
      <View className="px-4 pt-4">
        <Text className="text-2xl font-extrabold" style={{ color: colors.text }}>
          Checkout
        </Text>
        <Text className="mt-1" style={{ color: colors.textSecondary }}>
          Server-priced totals · {paymentMethod === 'COD' ? 'Cash on Delivery' : 'Razorpay'}
        </Text>

        <View className="mt-5 rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="font-bold" style={{ color: colors.text }}>
              Shipping Address
            </Text>
            <Pressable onPress={() => router.push('/addresses')}>
              <Text className="font-semibold" style={{ color: isDark ? '#f9a8d4' : '#db2777' }}>
                Manage
              </Text>
            </Pressable>
          </View>

          {addresses.length === 0 ? (
            <View>
              <Text style={{ color: colors.textSecondary }}>No address saved yet.</Text>
              <View className="mt-3">
                <Button label="Add Address" onPress={() => router.push('/addresses')} />
              </View>
            </View>
          ) : (
            addresses.map((address) => {
              const active = (selectedAddress?._id || '') === (address._id || '');
              return (
                <Pressable
                  key={address._id || `${address.street}-${address.zipCode}`}
                  onPress={() => setSelectedId(address._id || null)}
                  className="mb-2 rounded-xl border p-3"
                  style={{
                    borderColor: active ? colors.text : colors.border,
                    backgroundColor: colors.input,
                  }}>
                  <Text className="font-bold" style={{ color: colors.text }}>
                    {address.name} · {address.phone}
                    {address.isDefault ? ' · Default' : ''}
                  </Text>
                  <Text className="mt-1 text-sm" style={{ color: colors.textSecondary }}>
                    {[address.houseNo, address.street, address.landmark, address.city, address.state, address.zipCode]
                      .filter(Boolean)
                      .join(', ')}
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>

        <View className="mt-4 rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
          <Text className="mb-3 font-bold" style={{ color: colors.text }}>
            Order Items ({lines.length})
          </Text>
          {lines.map(({ item, product }) => (
            <View key={item._id} className="mb-2 flex-row justify-between">
              <Text className="flex-1 pr-3" style={{ color: colors.text }} numberOfLines={1}>
                {product.title} × {item.quantity}
              </Text>
              <Text style={{ color: colors.text }}>{formatINR(product.salePrice * item.quantity)}</Text>
            </View>
          ))}
        </View>

        <View className="mt-4 rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
          <Text className="mb-3 font-bold" style={{ color: colors.text }}>
            Coupon
          </Text>
          <View className="flex-row gap-2">
            <TextInput
              value={coupon}
              onChangeText={setCoupon}
              placeholder="CODE"
              placeholderTextColor={colors.muted}
              autoCapitalize="characters"
              className="flex-1 rounded-xl px-3 py-3"
              style={{ backgroundColor: colors.input, color: colors.text }}
            />
            <Button
              label="Apply"
              size="sm"
              onPress={() => setAppliedCoupon(coupon.trim())}
            />
          </View>
        </View>

        <View className="mt-4 rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
          <Text className="mb-3 font-bold" style={{ color: colors.text }}>
            Payment
          </Text>
          {(['COD', 'Razorpay'] as const).map((method) => {
            const active = paymentMethod === method;
            return (
              <Pressable
                key={method}
                onPress={() => setPaymentMethod(method)}
                className="mb-2 rounded-xl border p-3"
                style={{
                  borderColor: active ? colors.text : colors.border,
                  backgroundColor: colors.input,
                }}>
                <Text className="font-bold" style={{ color: colors.text }}>
                  {method === 'COD' ? 'Cash on Delivery' : 'Razorpay'}
                </Text>
              </Pressable>
            );
          })}
          <Pressable onPress={() => setUseWallet((value) => !value)} className="mt-1">
            <Text style={{ color: colors.textSecondary }}>
              {useWallet ? 'Using wallet balance' : 'Tap to apply wallet balance'}
            </Text>
          </Pressable>
        </View>

        <View className="mt-4 rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
          {previewing && !preview ? (
            <Text style={{ color: colors.textSecondary }}>Calculating server totals...</Text>
          ) : null}
          <Row label="Subtotal" value={formatINR(preview?.subtotal || 0)} colors={colors} />
          {(preview?.couponDiscount || 0) > 0 ? (
            <Row label="Discount" value={`−${formatINR(preview!.couponDiscount)}`} colors={colors} />
          ) : null}
          <Row label="GST" value={formatINR(preview?.gst || 0)} colors={colors} />
          <Row
            label="Shipping"
            value={(preview?.shipping || 0) === 0 ? 'FREE' : formatINR(preview?.shipping || 0)}
            colors={colors}
          />
          {(preview?.walletUsed || 0) > 0 ? (
            <Row label="Wallet" value={`−${formatINR(preview!.walletUsed)}`} colors={colors} />
          ) : null}
          <View className="my-2 h-px" style={{ backgroundColor: colors.border }} />
          <Row label="Total" value={formatINR(preview?.total || 0)} colors={colors} bold />
        </View>

        <View className="mt-6 mb-4">
          <Button
            label={
              busy
                ? 'Placing Order...'
                : paymentMethod === 'COD'
                  ? 'Place COD Order'
                  : 'Pay with Razorpay'
            }
            fullWidth
            size="lg"
            disabled={busy || previewing || !selectedAddress || lines.length === 0 || !preview}
            onPress={async () => {
              if (!selectedAddress) return;
              setBusy(true);
              try {
                const payload = {
                  items: previewItems,
                  shippingAddress: {
                    name: selectedAddress.name,
                    phone: selectedAddress.phone,
                    houseNo: selectedAddress.houseNo,
                    street: selectedAddress.street,
                    landmark: selectedAddress.landmark,
                    city: selectedAddress.city,
                    state: selectedAddress.state,
                    zipCode: selectedAddress.zipCode,
                    country: selectedAddress.country || 'India',
                  },
                  paymentMethod,
                  couponCode: appliedCoupon || undefined,
                  useWallet,
                };
                const res = await createOrder(payload);

                if (paymentMethod === 'Razorpay') {
                  try {
                    const session = await createRazorpaySession(
                      res.order._id,
                      preview?.total || res.order.pricing?.total
                    );
                    const paid = await openRazorpay({
                      ...session,
                      name: 'Kirnya',
                      description: res.order.orderNumber || 'Kirnya order',
                      prefill: {
                        name: user?.name || selectedAddress.name,
                        email: user?.email,
                        contact: user?.mobile || selectedAddress.phone,
                      },
                    });
                    await verifyPayment({
                      orderId: res.order._id,
                      razorpay_order_id: paid.razorpay_order_id,
                      razorpay_payment_id: paid.razorpay_payment_id,
                      razorpay_signature: paid.razorpay_signature,
                    });
                    Alert.alert('Payment successful', 'Your order is confirmed.');
                  } catch (payErr) {
                    Alert.alert(
                      'Payment pending',
                      getApiErrorMessage(payErr, 'You can complete Razorpay from the order page.')
                    );
                  }
                } else {
                  Alert.alert('Order placed', res.message || 'Success');
                }

                await refreshSession({ force: true });
                router.replace(orderHref(res.order._id));
              } catch (err) {
                Alert.alert('Checkout', getApiErrorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          />
        </View>
      </View>
    </ScreenShell>
  );
}

function Row({
  label,
  value,
  colors,
  bold,
}: {
  label: string;
  value: string;
  colors: { text: string; textSecondary: string };
  bold?: boolean;
}) {
  return (
    <View className="mb-1 flex-row justify-between">
      <Text style={{ color: colors.textSecondary, fontWeight: bold ? '800' : '400' }}>{label}</Text>
      <Text style={{ color: colors.text, fontWeight: bold ? '800' : '600' }}>{value}</Text>
    </View>
  );
}
