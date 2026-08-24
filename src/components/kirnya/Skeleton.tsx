import { ActivityIndicator, Text, View } from 'react-native';

import { useAppTheme } from '@/context/ThemeContext';

export function Skeleton({
  height = 16,
  width = '100%',
  radius = 8,
}: {
  height?: number;
  width?: number | `${number}%`;
  radius?: number;
}) {
  const { isDark } = useAppTheme();
  return (
    <View
      style={{
        height,
        width,
        borderRadius: radius,
        backgroundColor: isDark ? '#1f1f1f' : '#e5e5e5',
      }}
    />
  );
}

export function ProductCardSkeleton({ compact }: { compact?: boolean }) {
  return (
    <View style={{ width: compact ? '48%' : '100%', gap: 8, marginBottom: 12 }}>
      <Skeleton height={compact ? 140 : 220} radius={16} />
      <Skeleton height={12} width="40%" />
      <Skeleton height={14} width="80%" />
      <Skeleton height={12} width="55%" />
      <Skeleton height={36} radius={20} />
    </View>
  );
}

export function LoadingBlock({
  label = 'Loading...',
  fullScreen,
}: {
  label?: string;
  fullScreen?: boolean;
}) {
  const { colors, isDark } = useAppTheme();

  return (
    <View
      className={`items-center justify-center ${fullScreen ? 'flex-1' : 'py-12'}`}
      style={fullScreen ? { flex: 1, backgroundColor: colors.background } : undefined}>
      <ActivityIndicator size="large" color={isDark ? '#ffffff' : '#0a0a0a'} />
      <Text className="mt-3 text-sm" style={{ color: colors.textSecondary }}>
        {label}
      </Text>
    </View>
  );
}

export function InlineLoader({ size = 'small' }: { size?: 'small' | 'large' }) {
  const { isDark } = useAppTheme();
  return <ActivityIndicator size={size} color={isDark ? '#ffffff' : '#0a0a0a'} />;
}
