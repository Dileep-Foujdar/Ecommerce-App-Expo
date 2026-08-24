import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { getApiErrorMessage } from '@/api/client';
import { formatINR } from '@/api/mappers';
import { getMyOrders, type ApiOrder } from '@/api/orders';
import { Button } from '@/components/kirnya/Button';
import { ScreenShell } from '@/components/kirnya/ScreenShell';
import { LoadingBlock } from '@/components/kirnya/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { orderHref } from '@/utils/nav';

export default function OrdersScreen() {
  const { colors } = useAppTheme();
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await getMyOrders();
      setOrders(res.orders || []);
    } catch (err) {
      Alert.alert('Orders', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!isAuthenticated) {
    return (
      <ScreenShell>
        <View className="items-center px-6 pt-10">
          <Text className="text-xl font-bold" style={{ color: colors.text }}>
            Sign in to view orders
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
      <View className="px-4 pt-4">
        <Text className="text-2xl font-extrabold" style={{ color: colors.text }}>
          My Orders
        </Text>

        {loading ? <LoadingBlock label="Loading orders..." /> : null}

        {!loading && orders.length === 0 ? (
          <Text className="mt-6" style={{ color: colors.textSecondary }}>
            No orders yet.
          </Text>
        ) : null}

        <View className="mt-4 gap-3">
          {orders.map((order) => (
            <Pressable
              key={order._id}
              onPress={() => router.push(orderHref(order._id))}
              className="rounded-2xl p-4"
              style={{ backgroundColor: colors.card }}>
              <View className="flex-row items-center justify-between">
                <Text className="font-bold" style={{ color: colors.text }}>
                  {order.orderNumber}
                </Text>
                <Text className="text-xs font-semibold" style={{ color: colors.textSecondary }}>
                  {order.orderStatus}
                </Text>
              </View>
              <Text className="mt-2" style={{ color: colors.textSecondary }}>
                {order.paymentMethod} · {order.paymentStatus}
              </Text>
              <Text className="mt-1 font-extrabold" style={{ color: colors.text }}>
                {formatINR(order.pricing?.total || 0)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </ScreenShell>
  );
}
