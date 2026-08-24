import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/kirnya/Button';
import { useAppTheme } from '@/context/ThemeContext';

export type ProductFilters = {
  minPrice?: string;
  maxPrice?: string;
  color?: string;
  size?: string;
  brand?: string;
  rating?: string;
  featured?: boolean;
  offerProduct?: boolean;
  newArrival?: boolean;
  trending?: boolean;
  inStock?: boolean;
};

type FilterSheetProps = {
  visible: boolean;
  value: ProductFilters;
  brands?: string[];
  colors?: string[];
  sizes?: string[];
  onClose: () => void;
  onApply: (filters: ProductFilters) => void;
  onClear: () => void;
};

export function FilterSheet({
  visible,
  value,
  brands = [],
  colors = [],
  sizes = [],
  onClose,
  onApply,
  onClear,
}: FilterSheetProps) {
  const insets = useSafeAreaInsets();
  const { colors: theme, isDark } = useAppTheme();
  const [draft, setDraft] = useState<ProductFilters>(value);

  useEffect(() => {
    if (visible) setDraft(value);
  }, [visible, value]);

  const chip = (label: string, active: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      onPress={onPress}
      className="mr-2 mb-2 rounded-full border px-3 py-2"
      style={{
        backgroundColor: active ? '#ffffff' : 'transparent',
        borderColor: active ? '#ffffff' : theme.border,
      }}>
      <Text className="text-xs font-semibold" style={{ color: active ? '#000' : theme.text }}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable
          className="absolute inset-0"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          onPress={onClose}
        />
        <View
          className="max-h-[85%] rounded-t-3xl px-5 pt-4"
          style={{
            backgroundColor: isDark ? '#0c0c0c' : '#ffffff',
            paddingBottom: insets.bottom + 16,
          }}>
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-extrabold" style={{ color: theme.text }}>
              Filters
            </Text>
            <Pressable onPress={onClose}>
              <Text style={{ color: theme.textSecondary }}>Close</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text className="mb-2 text-xs font-bold tracking-widest" style={{ color: theme.textSecondary }}>
              PRICE RANGE
            </Text>
            <View className="mb-4 flex-row gap-3">
              <TextInput
                value={draft.minPrice || ''}
                onChangeText={(minPrice) => setDraft((d) => ({ ...d, minPrice }))}
                placeholder="Min"
                placeholderTextColor={theme.muted}
                keyboardType="numeric"
                className="flex-1 rounded-xl px-3 py-3"
                style={{ backgroundColor: theme.input, color: theme.text }}
              />
              <TextInput
                value={draft.maxPrice || ''}
                onChangeText={(maxPrice) => setDraft((d) => ({ ...d, maxPrice }))}
                placeholder="Max"
                placeholderTextColor={theme.muted}
                keyboardType="numeric"
                className="flex-1 rounded-xl px-3 py-3"
                style={{ backgroundColor: theme.input, color: theme.text }}
              />
            </View>

            {brands.length ? (
              <>
                <Text className="mb-2 text-xs font-bold tracking-widest" style={{ color: theme.textSecondary }}>
                  BRAND
                </Text>
                <View className="mb-4 flex-row flex-wrap">
                  {brands.map((brand) =>
                    chip(brand, draft.brand === brand, () =>
                      setDraft((d) => ({ ...d, brand: d.brand === brand ? undefined : brand }))
                    )
                  )}
                </View>
              </>
            ) : null}

            {colors.length ? (
              <>
                <Text className="mb-2 text-xs font-bold tracking-widest" style={{ color: theme.textSecondary }}>
                  COLOR
                </Text>
                <View className="mb-4 flex-row flex-wrap">
                  {colors.map((color) =>
                    chip(color, draft.color === color, () =>
                      setDraft((d) => ({ ...d, color: d.color === color ? undefined : color }))
                    )
                  )}
                </View>
              </>
            ) : null}

            {sizes.length ? (
              <>
                <Text className="mb-2 text-xs font-bold tracking-widest" style={{ color: theme.textSecondary }}>
                  SIZE
                </Text>
                <View className="mb-4 flex-row flex-wrap">
                  {sizes.map((size) =>
                    chip(size, draft.size === size, () =>
                      setDraft((d) => ({ ...d, size: d.size === size ? undefined : size }))
                    )
                  )}
                </View>
              </>
            ) : null}

            <Text className="mb-2 text-xs font-bold tracking-widest" style={{ color: theme.textSecondary }}>
              RATING
            </Text>
            <View className="mb-4 flex-row flex-wrap">
              {['4', '3', '2'].map((rating) =>
                chip(`${rating}+`, draft.rating === rating, () =>
                  setDraft((d) => ({ ...d, rating: d.rating === rating ? undefined : rating }))
                )
              )}
            </View>

            <Text className="mb-2 text-xs font-bold tracking-widest" style={{ color: theme.textSecondary }}>
              FLAGS
            </Text>
            <View className="mb-6 flex-row flex-wrap">
              {chip('Featured', !!draft.featured, () =>
                setDraft((d) => ({ ...d, featured: d.featured ? undefined : true }))
              )}
              {chip('On Sale', !!draft.offerProduct, () =>
                setDraft((d) => ({ ...d, offerProduct: d.offerProduct ? undefined : true }))
              )}
              {chip('New', !!draft.newArrival, () =>
                setDraft((d) => ({ ...d, newArrival: d.newArrival ? undefined : true }))
              )}
              {chip('Trending', !!draft.trending, () =>
                setDraft((d) => ({ ...d, trending: d.trending ? undefined : true }))
              )}
              {chip('In Stock', !!draft.inStock, () =>
                setDraft((d) => ({ ...d, inStock: d.inStock ? undefined : true }))
              )}
            </View>
          </ScrollView>

          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button
                label="Clear"
                variant="outline"
                fullWidth
                onPress={() => {
                  setDraft({});
                  onClear();
                }}
              />
            </View>
            <View className="flex-1">
              <Button
                label="Apply"
                fullWidth
                onPress={() => {
                  onApply(draft);
                  onClose();
                }}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
