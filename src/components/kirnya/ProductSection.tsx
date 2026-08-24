import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ProductCard } from '@/components/kirnya/ProductCard';
import { ProductCardSkeleton } from '@/components/kirnya/Skeleton';
import { useAppTheme } from '@/context/ThemeContext';
import type { Product } from '@/data/mock';
import { catalogHref, productHref } from '@/utils/nav';

type ProductSectionProps = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  products: Product[];
  loading?: boolean;
  wishlistIds: string[];
  cardVariant?: 'shop' | 'look';
  onToggleWishlist: (id: string) => void;
  onAddToCart: (id: string, options?: { color?: string; size?: string }) => void;
  onBuy: (id: string, options?: { color?: string; size?: string }) => void;
  viewAllHref?: Href;
};

export function ProductSection({
  eyebrow,
  title,
  subtitle,
  products,
  loading,
  wishlistIds,
  cardVariant = 'look',
  onToggleWishlist,
  onAddToCart,
  onBuy,
  viewAllHref = catalogHref(),
}: ProductSectionProps) {
  const { colors } = useAppTheme();

  return (
    <View className="mt-8">
      <View className="mb-4 flex-row items-end justify-between px-4">
        <View className="flex-1 pr-3">
          {eyebrow ? (
            <Text
              style={{
                color: '#22d3ee',
                fontSize: 10,
                fontWeight: '800',
                letterSpacing: 2.4,
                marginBottom: 4,
              }}>
              {eyebrow}
            </Text>
          ) : null}
          <Text
            style={{
              color: colors.text,
              fontSize: 26,
              fontWeight: '300',
              letterSpacing: 0.4,
            }}>
            {title}
          </Text>
          <View style={{ width: 28, height: 2, backgroundColor: '#22d3ee', marginTop: 8 }} />
          {subtitle ? (
            <Text className="mt-2 text-sm" style={{ color: colors.textSecondary }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <Pressable onPress={() => router.push(viewAllHref)}>
          <Text
            style={{
              color: colors.text,
              fontSize: 11,
              fontWeight: '700',
              letterSpacing: 1.2,
            }}>
            VIEW ALL
          </Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}>
        {loading && products.length === 0
          ? [1, 2, 3].map((n) => (
              <View key={n} style={{ width: 168 }}>
                <ProductCardSkeleton compact />
              </View>
            ))
          : products.map((product) => (
              <View key={product.id} style={{ width: 168 }}>
                <ProductCard
                  product={product}
                  compact
                  variant={cardVariant}
                  wishlisted={wishlistIds.includes(product.id)}
                  onPress={(id) => router.push(productHref(id))}
                  onQuickView={(id) => router.push(productHref(id))}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={onAddToCart}
                  onBuy={onBuy}
                />
              </View>
            ))}
      </ScrollView>
    </View>
  );
}
