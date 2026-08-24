import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, TextInput, View } from 'react-native';

import { useAppTheme } from '@/context/ThemeContext';

type SearchBarProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
};

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search clothing...',
}: SearchBarProps) {
  const { colors } = useAppTheme();

  return (
    <View
      className="flex-row items-center rounded-full px-4 py-3"
      style={{ backgroundColor: colors.input }}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        className="flex-1 text-base"
        style={{ color: colors.text }}
      />
      <Ionicons name="search" size={18} color={colors.muted} />
    </View>
  );
}

type SidebarItemProps = {
  label: string;
  href?: string;
  onPress?: () => void;
};

export function SidebarItem({ label, href, onPress }: SidebarItemProps) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      onPress={() => {
        onPress?.();
        if (href) router.push(href as never);
      }}>
      <Text className="text-base font-bold" style={{ color: colors.text }}>
        {label}
      </Text>
    </Pressable>
  );
}
