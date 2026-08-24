import type { ReactNode } from 'react';
import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/context/ThemeContext';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'onDark';

type ButtonProps = {
  label: string;
  variant?: ButtonVariant;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
  leftIcon?: ReactNode;
  disabled?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const sizeStyles = {
  sm: { paddingVertical: 8, paddingHorizontal: 14, fontSize: 12 },
  md: { paddingVertical: 12, paddingHorizontal: 20, fontSize: 14 },
  lg: { paddingVertical: 14, paddingHorizontal: 24, fontSize: 14 },
};

export function Button({
  label,
  variant = 'primary',
  fullWidth = false,
  size = 'md',
  leftIcon,
  disabled,
  style,
  onPress,
  accessibilityLabel,
}: ButtonProps) {
  const { isDark, colors } = useAppTheme();
  const s = sizeStyles[size];

  let backgroundColor = '#ffffff';
  let textColor = '#000000';
  let borderWidth = 0;
  let borderColor = 'transparent';

  if (variant === 'onDark') {
    backgroundColor = '#ffffff';
    textColor = '#0a0a0a';
  } else if (variant === 'primary') {
    // Solid contrast pill — readable on both themes
    backgroundColor = isDark ? '#ffffff' : '#0a0a0a';
    textColor = isDark ? '#0a0a0a' : '#ffffff';
  } else if (variant === 'secondary') {
    backgroundColor = isDark ? '#1a1a1a' : '#ffffff';
    textColor = isDark ? '#ffffff' : '#0a0a0a';
    borderWidth = 1;
    borderColor = colors.border;
  } else {
    // outline — theme-aware text (fixes invisible BUY on light theme)
    backgroundColor = 'transparent';
    textColor = colors.text;
    borderWidth = 1.5;
    borderColor = isDark ? '#6b7280' : '#0a0a0a';
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      className={`items-center justify-center rounded-full ${fullWidth ? 'w-full' : ''}`}
      style={[
        {
          backgroundColor,
          borderWidth,
          borderColor,
          paddingVertical: s.paddingVertical,
          paddingHorizontal: s.paddingHorizontal,
          opacity: disabled ? 0.5 : 1,
          flexDirection: 'row',
          gap: 8,
        },
        style,
      ]}>
      {leftIcon}
      <Text
        numberOfLines={1}
        style={{
          color: textColor,
          fontSize: s.fontSize,
          fontWeight: '600',
          letterSpacing: 0.2,
        }}>
        {label}
      </Text>
    </Pressable>
  );
}
