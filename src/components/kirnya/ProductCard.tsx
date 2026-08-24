import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/kirnya/Button';
import { formatINR, type Product } from '@/data/mock';
import { useAppTheme } from '@/context/ThemeContext';

type ProductCardProps = {
  product: Product;
  compact?: boolean;
  variant?: 'shop' | 'look';
  wishlisted?: boolean;
  onPress?: (id: string) => void;
  onToggleWishlist?: (id: string) => void;
  onAddToCart?: (id: string, options?: { color?: string; size?: string }) => void;
  onBuy?: (id: string, options?: { color?: string; size?: string }) => void;
  onQuickView?: (id: string) => void;
};

export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View className="mb-1 self-start rounded-full px-2 py-1" style={{ backgroundColor: color }}>
      <Text className="text-[10px] font-bold text-white">{label}</Text>
    </View>
  );
}

export function ProductCard({
  product,
  compact = false,
  variant = 'shop',
  wishlisted = false,
  onPress,
  onToggleWishlist,
  onAddToCart,
  onBuy,
  onQuickView,
}: ProductCardProps) {
  const { colors, isDark } = useAppTheme();
  const look = variant === 'look';
  const [selectedColor, setSelectedColor] = useState(product.colors[0]);
  const [selectedSize, setSelectedSize] = useState(product.sizes[0]);

  const openDetail = () => {
    onPress?.(product.id);
    onQuickView?.(product.id);
  };

  return (
    <View
      className={`overflow-hidden rounded-2xl ${compact ? '' : 'mb-4'}`}
      style={{ backgroundColor: colors.card, borderWidth: isDark ? 0 : 1, borderColor: colors.border }}>
      <Pressable onPress={openDetail} className="relative">
        <Image
          source={{ uri: product.image }}
          style={{ width: '100%', height: look ? 210 : compact ? 140 : 220 }}
          contentFit="cover"
          cachePolicy="memory-disk"
          recyclingKey={product.id}
          transition={0}
        />

        <View className="absolute left-2 top-2" pointerEvents="none">
          {product.badges.slice(0, 3).map((badge) => (
            <Badge key={badge.label} label={badge.label} color={badge.color} />
          ))}
        </View>

        <View className="absolute right-2 top-2 gap-2">
          <ActionCircle
            icon={wishlisted ? 'heart' : 'heart-outline'}
            color={wishlisted ? '#ef4444' : '#ffffff'}
            onPress={() => onToggleWishlist?.(product.id)}
          />
          {look ? null : <ActionCircle icon="eye-outline" onPress={openDetail} />}
        </View>
      </Pressable>

      <Pressable onPress={openDetail} className="gap-2 p-3">
        <Text className="text-xs" style={{ color: colors.textSecondary }} numberOfLines={1}>
          <Text className="font-bold" style={{ color: colors.text }}>
            {product.brand}
          </Text>{' '}
          {product.category}
        </Text>

        <Text className="text-sm font-semibold" style={{ color: colors.text }} numberOfLines={2}>
          {product.name}
        </Text>

        <View className="flex-row items-center gap-1">
          <Ionicons name="star" size={12} color="#facc15" />
          <Text className="text-xs" style={{ color: colors.textSecondary }}>
            {product.rating} ({product.reviewCount} reviews)
          </Text>
        </View>

        {!compact ? (
          <>
            <Text className="text-xs" style={{ color: colors.textSecondary }}>
              {product.soldCount} sold
            </Text>

            <View className="flex-row flex-wrap gap-1.5">
              {product.colors.map((color) => (
                <Pressable
                  key={color}
                  onPress={() => setSelectedColor(color)}
                  className="rounded-full px-2.5 py-1"
                  style={{
                    backgroundColor:
                      selectedColor === color ? (isDark ? '#2a2a2a' : '#e4e4e7') : colors.input,
                    borderWidth: 1,
                    borderColor: selectedColor === color ? colors.text : colors.border,
                  }}>
                  <Text className="text-[10px]" style={{ color: colors.text }}>
                    {color}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View className="flex-row flex-wrap gap-1.5">
              {product.sizes.map((size) => (
                <Pressable
                  key={size}
                  onPress={() => setSelectedSize(size)}
                  className="min-w-[28px] items-center rounded-md px-2 py-1"
                  style={{
                    backgroundColor:
                      selectedSize === size ? (isDark ? '#2a2a2a' : '#e4e4e7') : colors.input,
                    borderWidth: 1,
                    borderColor: selectedSize === size ? colors.text : colors.border,
                  }}>
                  <Text className="text-[10px] font-semibold" style={{ color: colors.text }}>
                    {size}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        <View className="mt-1 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Text className="text-lg font-bold" style={{ color: colors.text }}>
              {formatINR(product.price)}
            </Text>
            <Text
              className="text-xs"
              style={{ color: colors.textSecondary, textDecorationLine: 'line-through' }}>
              {formatINR(product.originalPrice)}
            </Text>
          </View>
          {product.inStock ? (
            <Text className="text-xs font-semibold" style={{ color: colors.success }}>
              In Stock
            </Text>
          ) : (
            <Text className="text-xs font-semibold" style={{ color: colors.danger }}>
              Out of Stock
            </Text>
          )}
        </View>

        {look ? null : (
          <View className="mt-1 flex-row gap-2">
            <View className="flex-1">
              <Button
                label="CART"
                size="sm"
                variant="primary"
                onPress={() =>
                  onAddToCart?.(product.id, { color: selectedColor, size: selectedSize })
                }
              />
            </View>
            <View className="flex-1">
              <Button
                label="BUY"
                size="sm"
                variant="outline"
                onPress={() => onBuy?.(product.id, { color: selectedColor, size: selectedSize })}
              />
            </View>
          </View>
        )}
      </Pressable>
    </View>
  );
}

function ActionCircle({
  icon,
  color = '#ffffff',
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={(e) => {
        e?.stopPropagation?.();
        onPress?.();
      }}
      className="h-8 w-8 items-center justify-center rounded-full"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}>
      <Ionicons name={icon} size={14} color={color} />
    </Pressable>
  );
}
