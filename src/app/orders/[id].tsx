import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { getApiErrorMessage } from '@/api/client';
import { formatINR } from '@/api/mappers';
import { cancelOrder, getOrderById, returnOrder, type ApiOrder } from '@/api/orders';
import { createRazorpaySession, verifyPayment } from '@/api/payments';
import { Button } from '@/components/kirnya/Button';
import { useRazorpayCheckout } from '@/components/kirnya/RazorpayCheckout';
import { ScreenShell } from '@/components/kirnya/ScreenShell';
import { LoadingBlock } from '@/components/kirnya/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';

export default function OrderDetailScreen() {
  const { colors } = useAppTheme();
  const { user } = useAuth();
  const { open: openRazorpay, CheckoutUI } = useRazorpayCheckout();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      try {
        const res = await getOrderById(id);
        setOrder(res.order);
      } catch (err) {
        Alert.alert('Order', getApiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <ScreenShell>
        <LoadingBlock label="Loading order..." />
      </ScreenShell>
    );
  }

  if (!order) {
    return (
      <ScreenShell>
        <View className="items-center px-6 pt-10">
          <Text style={{ color: colors.text }}>Order not found</Text>
          <View className="mt-4 w-full">
            <Button label="Back" onPress={() => router.back()} />
          </View>
        </View>
      </ScreenShell>
    );
  }

  const canCancel = ['Pending', 'Confirmed'].includes(order.orderStatus);
  const canReturn = ['Delivered', 'Completed'].includes(order.orderStatus);
  const paymentPaid = /paid|success|captured|completed/i.test(order.paymentStatus || '');
  const canPay =
    /razorpay/i.test(order.paymentMethod || '') && !paymentPaid && !['Cancelled', 'Canceled'].includes(order.orderStatus);

  return (
    <ScreenShell>
      {CheckoutUI}
      <View className="px-4 pt-4">
        <Text className="text-2xl font-extrabold" style={{ color: colors.text }}>
          {order.orderNumber}
        </Text>
        <Text className="mt-1" style={{ color: colors.textSecondary }}>
          {order.orderStatus} · {order.paymentMethod} · {order.paymentStatus}
        </Text>

        <View className="mt-5 rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
          <Text className="mb-3 font-bold" style={{ color: colors.text }}>
            Items
          </Text>
          {(order.items || []).map((item, index) => (
            <View key={index} className="mb-2 flex-row justify-between">
              <Text className="flex-1 pr-3" style={{ color: colors.text }} numberOfLines={2}>
                {item.product?.title || 'Product'} × {item.quantity}
              </Text>
              <Text style={{ color: colors.text }}>
                {formatINR((item.product?.salePrice || 0) * item.quantity)}
              </Text>
            </View>
          ))}
        </View>

        {order.shippingAddress ? (
          <View className="mt-4 rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
            <Text className="mb-2 font-bold" style={{ color: colors.text }}>
              Shipping
            </Text>
            <Text style={{ color: colors.textSecondary }}>
              {order.shippingAddress.name} · {order.shippingAddress.phone}
            </Text>
            <Text className="mt-1" style={{ color: colors.textSecondary }}>
              {[
                order.shippingAddress.houseNo,
                order.shippingAddress.street,
                order.shippingAddress.city,
                order.shippingAddress.state,
                order.shippingAddress.zipCode,
              ]
                .filter(Boolean)
                .join(', ')}
            </Text>
          </View>
        ) : null}

        <View className="mt-4 rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
          <Text className="mb-2 font-bold" style={{ color: colors.text }}>
            Pricing
          </Text>
          <Row label="Subtotal" value={formatINR(order.pricing?.subtotal || 0)} colors={colors} />
          <Row label="GST" value={formatINR(order.pricing?.gst || 0)} colors={colors} />
          <Row label="Shipping" value={formatINR(order.pricing?.shipping || 0)} colors={colors} />
          {(order.pricing?.couponDiscount || 0) > 0 ? (
            <Row
              label="Discount"
              value={`−${formatINR(order.pricing.couponDiscount || 0)}`}
              colors={colors}
            />
          ) : null}
          <Row label="Total" value={formatINR(order.pricing?.total || 0)} colors={colors} bold />
        </View>

        {(order.trackingHistory || []).length ? (
          <View className="mt-4 rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
            <Text className="mb-2 font-bold" style={{ color: colors.text }}>
              Tracking
            </Text>
            {order.trackingHistory!.map((event, index) => (
              <View key={index} className="mb-2">
                <Text className="font-semibold" style={{ color: colors.text }}>
                  {event.status}
                </Text>
                {event.message ? (
                  <Text style={{ color: colors.textSecondary }}>{event.message}</Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {canPay ? (
          <View className="mt-6 mb-2">
            <Button
              label={busy ? 'Opening Razorpay...' : 'Pay with Razorpay'}
              fullWidth
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                try {
                  const session = await createRazorpaySession(order._id, order.pricing?.total);
                  const paid = await openRazorpay({
                    ...session,
                    name: 'Kirnya',
                    description: order.orderNumber || 'Kirnya order',
                    prefill: {
                      name: user?.name || order.shippingAddress?.name,
                      email: user?.email,
                      contact: user?.mobile || order.shippingAddress?.phone,
                    },
                  });
                  await verifyPayment({
                    orderId: order._id,
                    razorpay_order_id: paid.razorpay_order_id,
                    razorpay_payment_id: paid.razorpay_payment_id,
                    razorpay_signature: paid.razorpay_signature,
                  });
                  const refreshed = await getOrderById(order._id);
                  setOrder(refreshed.order);
                  Alert.alert('Payment successful', 'Your order is confirmed.');
                } catch (err) {
                  Alert.alert('Payment', getApiErrorMessage(err));
                } finally {
                  setBusy(false);
                }
              }}
            />
          </View>
        ) : null}

        {canCancel ? (
          <View className="mt-6 mb-4">
            <Button
              label={busy ? 'Cancelling...' : 'Cancel Order'}
              variant="outline"
              fullWidth
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                try {
                  const res = await cancelOrder(order._id, 'Changed my mind');
                  Alert.alert('Order', res.message || 'Cancelled');
                  const refreshed = await getOrderById(order._id);
                  setOrder(refreshed.order);
                } catch (err) {
                  Alert.alert('Order', getApiErrorMessage(err));
                } finally {
                  setBusy(false);
                }
              }}
            />
          </View>
        ) : null}

        {canReturn ? (
          <View className="mt-3 mb-4">
            <Button
              label={busy ? 'Requesting...' : 'Request Return / Replace'}
              variant="outline"
              fullWidth
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                try {
                  const res = await returnOrder(order._id, 'Need a return or replacement');
                  Alert.alert('Order', res.message || 'Return requested');
                  const refreshed = await getOrderById(order._id);
                  setOrder(refreshed.order);
                } catch (err) {
                  Alert.alert('Order', getApiErrorMessage(err));
                } finally {
                  setBusy(false);
                }
              }}
            />
          </View>
        ) : null}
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
