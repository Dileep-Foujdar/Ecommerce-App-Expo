import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Pressable, Text, View } from 'react-native';

import { formatINR } from '@/api/mappers';
import { Button } from '@/components/kirnya/Button';
import { ScreenShell } from '@/components/kirnya/ScreenShell';
import { LoadingBlock } from '@/components/kirnya/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';

export default function AccountScreen() {
  const { colors, isDark, toggleTheme } = useAppTheme();
  const { user, isAuthenticated, loading, logout, cartCount, wishlistCount } = useAuth();

  if (loading) {
    return (
      <ScreenShell>
        <LoadingBlock label="Loading account..." />
      </ScreenShell>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <ScreenShell>
        <View className="items-center px-6 pt-10">
          <Text className="text-2xl font-bold" style={{ color: colors.text }}>
            Your Account
          </Text>
          <Text className="mt-2 text-center" style={{ color: colors.textSecondary }}>
            Sign in to manage orders, addresses, and wishlist.
          </Text>
          <View className="mt-6 w-full">
            <Button label="Sign In / Create Account" fullWidth onPress={() => router.push('/auth')} />
          </View>
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <View className="px-4 pt-4">
        <Text className="text-2xl font-bold" style={{ color: colors.text }}>
          Account
        </Text>
        <View className="mt-4 rounded-2xl p-4" style={{ backgroundColor: colors.card }}>
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-lg font-bold" style={{ color: colors.text }}>
                {user.name || 'Kirnya Member'}
              </Text>
              <Text className="mt-1" style={{ color: colors.textSecondary }}>
                {user.email}
              </Text>
              {user.mobile ? (
                <Text className="mt-1" style={{ color: colors.textSecondary }}>
                  +91 {user.mobile}
                </Text>
              ) : null}
            </View>
            <Button
              label="Edit"
              size="sm"
              variant="outline"
              onPress={() => router.push('/edit-profile')}
            />
          </View>
          <View className="mt-4 flex-row gap-3">
            <Stat label="Cart" value={String(cartCount)} colors={colors} />
            <Stat label="Wishlist" value={String(wishlistCount)} colors={colors} />
            <Stat
              label="Wallet"
              value={formatINR(user.walletBalance || 0)}
              colors={colors}
            />
          </View>
          {user.referralCode ? (
            <Text className="mt-3 text-xs" style={{ color: colors.textSecondary }}>
              Referral: {user.referralCode}
            </Text>
          ) : null}
        </View>

        <View className="mt-4 gap-2">
          <MenuRow
            icon="create-outline"
            label="Edit Profile"
            onPress={() => router.push('/edit-profile')}
            colors={colors}
          />
          <MenuRow
            icon="receipt-outline"
            label="My Orders"
            onPress={() => router.push('/orders')}
            colors={colors}
          />
          <MenuRow
            icon="location-outline"
            label="Saved Addresses"
            onPress={() => router.push('/addresses')}
            colors={colors}
          />
          <MenuRow
            icon="heart-outline"
            label="Wishlist"
            onPress={() => router.push('/wishlist')}
            colors={colors}
          />
          <MenuRow
            icon="bag-outline"
            label="Shopping Bag"
            onPress={() => router.push('/cart')}
            colors={colors}
          />
          <MenuRow
            icon={isDark ? 'sunny-outline' : 'moon-outline'}
            label={isDark ? 'Light Theme' : 'Dark Theme'}
            onPress={toggleTheme}
            colors={colors}
          />
        </View>

        <View className="mt-6">
          <Button
            label="Sign Out"
            variant="outline"
            fullWidth
            onPress={async () => {
              await logout();
              Alert.alert('Signed out', 'See you soon!');
            }}
          />
        </View>
      </View>
    </ScreenShell>
  );
}

function Stat({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: { input: string; text: string; textSecondary: string };
}) {
  return (
    <View className="flex-1 rounded-xl p-3" style={{ backgroundColor: colors.input }}>
      <Text className="text-xs" style={{ color: colors.textSecondary }}>
        {label}
      </Text>
      <Text className="mt-1 font-bold" style={{ color: colors.text }}>
        {value}
      </Text>
    </View>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
  colors,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  colors: { card: string; text: string; border: string };
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between rounded-2xl border px-4 py-4"
      style={{ backgroundColor: colors.card, borderColor: colors.border }}>
      <View className="flex-row items-center gap-3">
        <Ionicons name={icon} size={20} color={colors.text} />
        <Text className="font-semibold" style={{ color: colors.text }}>
          {label}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.text} />
    </Pressable>
  );
}
