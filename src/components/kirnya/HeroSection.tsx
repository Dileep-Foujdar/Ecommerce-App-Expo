import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRef, useState } from 'react';
import {
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

export type HeroSlide = {
  id: string;
  brandLabel: string;
  title: string;
  subtitle: string;
  ctaText: string;
  backgroundImage: string;
};

type HeroSectionProps = {
  slides: HeroSlide[];
  onCtaPress?: (slide: HeroSlide) => void;
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ACCENT = '#22d3ee';

export function HeroSection({ slides, onCtaPress }: HeroSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const active = slides[activeIndex] ?? slides[0];

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (index !== activeIndex) setActiveIndex(index);
  };

  const title = active?.title || '';
  const words = title.split(' ');
  const lastWord = words.pop() || '';
  const lead = words.join(' ');

  return (
    <View className="flex-1">
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}>
        {slides.map((slide) => (
          <View key={slide.id} style={{ width: SCREEN_WIDTH }} className="flex-1">
            <Image
              source={{ uri: slide.backgroundImage }}
              style={{ position: 'absolute', width: '100%', height: '100%' }}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
            <LinearGradient
              colors={['rgba(0,0,0,0.15)', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.88)']}
              style={{ position: 'absolute', width: '100%', height: '100%' }}
            />
          </View>
        ))}
      </ScrollView>

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 10,
          top: 28,
          bottom: 90,
          justifyContent: 'center',
        }}>
        <Text
          style={{
            color: 'rgba(255,255,255,0.28)',
            fontSize: 11,
            fontWeight: '800',
            letterSpacing: 4,
            transform: [{ rotate: '-90deg' }],
            width: 140,
            textAlign: 'center',
          }}>
          KIRNYA
        </Text>
      </View>

      <View className="absolute bottom-0 left-0 right-0 px-6 pb-10">
        <Text
          style={{
            color: ACCENT,
            fontSize: 10,
            fontWeight: '700',
            letterSpacing: 3,
            marginBottom: 8,
          }}>
          {active?.brandLabel || 'KIRNYA ATELIER'}
        </Text>
        <Text
          style={{
            color: '#ffffff',
            fontSize: 30,
            fontWeight: '300',
            lineHeight: 34,
            letterSpacing: 0.4,
          }}>
          {lead ? `${lead} ` : ''}
          <Text style={{ fontWeight: '800', color: ACCENT }}>{lastWord}</Text>
        </Text>
        <View style={{ width: 42, height: 2, backgroundColor: ACCENT, marginVertical: 12 }} />
        <Text
          style={{
            color: 'rgba(255,255,255,0.78)',
            fontSize: 13,
            lineHeight: 19,
            maxWidth: '88%',
            marginBottom: 16,
          }}>
          {active?.subtitle}
        </Text>
        <Pressable
          onPress={() => active && onCtaPress?.(active)}
          className="self-start flex-row items-center"
          style={{
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.35)',
            paddingHorizontal: 16,
            paddingVertical: 10,
          }}>
          <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '800', letterSpacing: 1.6 }}>
            {(active?.ctaText || 'ENTER THE EDIT').toUpperCase()}
          </Text>
        </Pressable>
      </View>

      <View className="absolute right-5 top-8 gap-1.5">
        {slides.map((slide, index) => (
          <View
            key={slide.id}
            style={{
              width: 2,
              height: index === activeIndex ? 22 : 8,
              backgroundColor: index === activeIndex ? ACCENT : 'rgba(255,255,255,0.35)',
            }}
          />
        ))}
      </View>
    </View>
  );
}
