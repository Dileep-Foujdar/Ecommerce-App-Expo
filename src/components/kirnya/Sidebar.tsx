import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getProductCategories } from '@/api/products';
import type { ApiCategory } from '@/api/types';
import { BrandLogo } from '@/components/kirnya/BrandLogo';
import { IconButton } from '@/components/kirnya/IconButton';
import { SearchBar, SidebarItem } from '@/components/kirnya/SearchBar';
import { SIDEBAR_CATEGORIES } from '@/data/mock';
import { useAppTheme } from '@/context/ThemeContext';

type SidebarProps = {
  visible: boolean;
  onClose: () => void;
};

export function Sidebar({ visible, onClose }: SidebarProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();
  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState<{ label: string; href: string }[]>(
    SIDEBAR_CATEGORIES.map((item) => ({ label: item.label, href: item.href }))
  );

  useEffect(() => {
    if (!visible) return;
    (async () => {
      try {
        const res = await getProductCategories();
        const mapped = (res.categories || []).map((item: ApiCategory) => ({
          label: item.name,
          href: `/catalog?category=${item._id}`,
        }));
        if (mapped.length) setCategories(mapped);
      } catch {
        // keep fallback categories
      }
    })();
  }, [visible]);

  const filtered = categories.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 flex-row">
        <View
          className="h-full w-[78%] px-6"
          style={{
            backgroundColor: isDark ? '#0c0c0c' : '#ffffff',
            paddingTop: insets.top + 12,
            paddingBottom: insets.bottom + 16,
          }}>
          <View className="mb-6 flex-row items-center justify-between">
            <BrandLogo size="md" lightText={isDark} />
            <IconButton
              name="close"
              color={colors.text}
              size={26}
              onPress={onClose}
              accessibilityLabel="Close menu"
            />
          </View>

          <SearchBar value={query} onChangeText={setQuery} />

          <ScrollView className="mt-8" showsVerticalScrollIndicator={false}>
            <View className="gap-6">
              {filtered.map((item) => (
                <SidebarItem
                  key={item.label}
                  label={item.label}
                  href={item.href}
                  onPress={onClose}
                />
              ))}
              {filtered.length === 0 ? (
                <Text style={{ color: colors.textSecondary }}>No categories found</Text>
              ) : null}
            </View>
          </ScrollView>

          <Pressable
            onPress={() => {
              onClose();
              router.push('/catalog');
            }}
            className="mt-4 rounded-full py-3"
            style={{ backgroundColor: isDark ? '#1a1a1a' : '#f4f4f5' }}>
            <Text className="text-center font-bold" style={{ color: colors.text }}>
              View All Products
            </Text>
          </Pressable>
        </View>

        <Pressable
          className="flex-1"
          style={{ backgroundColor: colors.overlay }}
          onPress={onClose}
          accessibilityLabel="Dismiss menu"
        />
      </View>
    </Modal>
  );
}
