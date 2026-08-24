import { router } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Text, View } from 'react-native';

import { getApiErrorMessage } from '@/api/client';
import { mapApiProduct } from '@/api/mappers';
import { Button } from '@/components/kirnya/Button';
import { ProductCard } from '@/components/kirnya/ProductCard';
import { ScreenShell } from '@/components/kirnya/ScreenShell';
import { InlineLoader, LoadingBlock } from '@/components/kirnya/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { useGetProductByIdQuery, useGetProductsQuery } from '@/store/api';
import { productHref } from '@/utils/nav';

export default function WishlistScreen() {
  const { colors } = useAppTheme();
  const {
    isAuthenticated,
    wishlistIds,
    toggleWishlistItem,
    addProductToCart,
    loading: authLoading,
  } = useAuth();

  const cachedList = useGetProductsQuery({ limit: 40 });
  const cachedIds = useMemo(() => {
    return new Set((cachedList.data?.products || []).map((p) => p._id));
  }, [cachedList.data]);

  const cachedItems = useMemo(() => {
    const map = new Map((cachedList.data?.products || []).map((p) => [p._id, mapApiProduct(p)]));
    return wishlistIds.filter((id) => map.has(id)).map((id) => map.get(id)!);
  }, [cachedList.data, wishlistIds]);

  const missingIds = wishlistIds.filter((id) => !cachedIds.has(id));

  if (authLoading) {
    return (
      <ScreenShell>
        <LoadingBlock label="Loading wishlist..." />
      </ScreenShell>
    );
  }

  if (!isAuthenticated) {
    return (
      <ScreenShell>
        <View className="items-center px-6 pt-10">
          <Text className="text-xl font-bold" style={{ color: colors.text }}>
            Sign in to view wishlist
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
        <Text className="text-2xl font-extrabold tracking-wide" style={{ color: colors.text }}>
          YOUR WISHLIST
        </Text>
        <Text className="mt-1 text-sm" style={{ color: colors.textSecondary }}>
          Saved items you are keeping an eye on
        </Text>
        <View className="my-4 h-px" style={{ backgroundColor: colors.border }} />

        {wishlistIds.length === 0 ? (
          <Text style={{ color: colors.textSecondary }}>No saved items yet.</Text>
        ) : (
          <>
            {cachedItems.map((product) => (
              <WishlistCard
                key={product.id}
                product={product}
                onToggle={toggleWishlistItem}
                onAdd={addProductToCart}
              />
            ))}
            {missingIds.map((id) => (
              <MissingWishlistProduct
                key={id}
                id={id}
                onToggle={toggleWishlistItem}
                onAdd={addProductToCart}
              />
            ))}
          </>
        )}
      </View>
    </ScreenShell>
  );
}

function WishlistCard({
  product,
  onToggle,
  onAdd,
}: {
  product: ReturnType<typeof mapApiProduct>;
  onToggle: (id: string) => Promise<string>;
  onAdd: (payload: {
    productId: string;
    quantity?: number;
    color?: string;
    size?: string;
  }) => Promise<string>;
}) {
  return (
    <ProductCard
      product={product}
      wishlisted
      onPress={(pid) => router.push(productHref(pid))}
      onQuickView={(pid) => router.push(productHref(pid))}
      onToggleWishlist={async (pid) => {
        try {
          await onToggle(pid);
        } catch (err) {
          Alert.alert('Wishlist', getApiErrorMessage(err));
        }
      }}
      onAddToCart={async (pid, options) => {
        try {
          const message = await onAdd({
            productId: pid,
            quantity: 1,
            color: options?.color,
            size: options?.size,
          });
          Alert.alert('Cart', message);
        } catch (err) {
          Alert.alert('Cart', getApiErrorMessage(err));
        }
      }}
      onBuy={async (pid, options) => {
        try {
          await onAdd({
            productId: pid,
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
  );
}

function MissingWishlistProduct({
  id,
  onToggle,
  onAdd,
}: {
  id: string;
  onToggle: (id: string) => Promise<string>;
  onAdd: (payload: {
    productId: string;
    quantity?: number;
    color?: string;
    size?: string;
  }) => Promise<string>;
}) {
  const { data, isLoading, isError } = useGetProductByIdQuery(id);

  if (isLoading) {
    return (
      <View className="mb-4 items-center py-4">
        <InlineLoader />
      </View>
    );
  }
  if (isError || !data?.product) return null;
  return <WishlistCard product={mapApiProduct(data.product)} onToggle={onToggle} onAdd={onAdd} />;
}
