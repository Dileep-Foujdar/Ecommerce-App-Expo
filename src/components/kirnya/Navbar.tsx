import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/kirnya/BrandLogo';
import { IconButton } from '@/components/kirnya/IconButton';
import { useAuthOptional } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { homeHref } from '@/utils/nav';

type NavbarProps = {
  wishlistCount?: number;
  cartCount?: number;
};

export function Navbar({ wishlistCount, cartCount }: NavbarProps) {
  const insets = useSafeAreaInsets();
  const { toggleTheme, isDark } = useAppTheme();
  const auth = useAuthOptional();

  const heartCount = wishlistCount ?? auth?.wishlistCount ?? 0;
  const bagCount = cartCount ?? auth?.cartCount ?? 0;

  return (
    <View
      className="z-20 flex-row items-center justify-between px-3 pb-3"
      style={{
        backgroundColor: '#000000',
        paddingTop: insets.top + 8,
      }}>
      <BrandLogo size="sm" showName lightText onPress={() => router.push(homeHref())} />

      <View className="flex-row items-center gap-1">
        <IconButton
          name={isDark ? 'sunny' : 'moon'}
          color={isDark ? '#fbbf24' : '#93c5fd'}
          onPress={toggleTheme}
          accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          style={{
            backgroundColor: isDark ? 'rgba(251,191,36,0.18)' : 'rgba(147,197,253,0.22)',
            borderRadius: 999,
            padding: 6,
          }}
        />
        <IconButton
          name="heart-outline"
          color="#ffffff"
          badgeCount={heartCount}
          onPress={() => router.push('/wishlist')}
          accessibilityLabel="Wishlist"
        />
        <IconButton
          name="bag-outline"
          color="#ffffff"
          badgeCount={bagCount}
          badgeColor={bagCount > 0 ? '#ffffff' : '#ef4444'}
          onPress={() => router.push('/cart')}
          accessibilityLabel="Shopping bag"
        />
      </View>
    </View>
  );
}
