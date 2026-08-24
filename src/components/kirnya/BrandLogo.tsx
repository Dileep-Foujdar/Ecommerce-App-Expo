import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

type BrandLogoProps = {
  size?: 'sm' | 'md' | 'lg';
  onPress?: () => void;
  showName?: boolean;
  showTagline?: boolean;
  lightText?: boolean;
};

const sizeMap = {
  sm: { height: 36, width: 32, name: 18 },
  md: { height: 64, width: 58, name: 24 },
  lg: { height: 92, width: 83, name: 30 },
};

export function BrandLogo({ size = 'md', onPress, showName, lightText }: BrandLogoProps) {
  const s = sizeMap[size];

  const content = (
    <View className="flex-row items-center" style={{ gap: 8 }}>
      <View style={{ height: s.height, width: s.width }}>
        <Image
          source={require('@/assets/images/brand-logo.png')}
          style={{ width: '100%', height: '100%' }}
          contentFit="contain"
          cachePolicy="memory-disk"
          accessibilityLabel="Kirnya"
        />
      </View>
      {showName ? (
        <Text
          style={{
            color: lightText ? '#ffffff' : '#111111',
            fontSize: s.name,
            fontWeight: '800',
            letterSpacing: 1.4,
          }}>
          KIRNYA
        </Text>
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Kirnya home">
        {content}
      </Pressable>
    );
  }

  return content;
}
