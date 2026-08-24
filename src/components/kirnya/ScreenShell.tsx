import type { ReactNode } from 'react';
import { ScrollView, View, type ViewProps } from 'react-native';

import { Navbar } from '@/components/kirnya/Navbar';
import { useAuthOptional } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';

type ScreenShellProps = ViewProps & {
  children: ReactNode;
  scrollable?: boolean;
  wishlistCount?: number;
  cartCount?: number;
  contentClassName?: string;
};

export function ScreenShell({
  children,
  scrollable = true,
  wishlistCount,
  cartCount,
  contentClassName,
  style,
  ...rest
}: ScreenShellProps) {
  const { colors } = useAppTheme();
  const auth = useAuthOptional();

  return (
    <View className="flex-1" style={[{ backgroundColor: colors.background }, style]} {...rest}>
      <Navbar
        wishlistCount={wishlistCount ?? auth?.wishlistCount}
        cartCount={cartCount ?? auth?.cartCount}
      />

      {scrollable ? (
        <ScrollView
          className={contentClassName}
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View className={`flex-1 ${contentClassName ?? ''}`}>{children}</View>
      )}
    </View>
  );
}
