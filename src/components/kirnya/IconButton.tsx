import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View, type PressableProps } from 'react-native';

type IconButtonProps = PressableProps & {
  name: keyof typeof Ionicons.glyphMap;
  color?: string;
  size?: number;
  badgeCount?: number;
  badgeColor?: string;
};

export function IconButton({
  name,
  color = '#ffffff',
  size = 22,
  badgeCount,
  badgeColor = '#ef4444',
  style,
  ...rest
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      className="items-center justify-center p-1"
      style={style}
      {...rest}>
      <View>
        <Ionicons name={name} size={size} color={color} />
        {typeof badgeCount === 'number' && badgeCount > 0 ? (
          <View
            className="absolute -right-1.5 -top-1 min-w-[16px] items-center rounded-full px-1"
            style={{ backgroundColor: badgeColor }}>
            <Text
              className="text-[10px] font-bold"
              style={{ color: badgeColor === '#ffffff' ? '#000000' : '#ffffff' }}>
              {badgeCount}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
