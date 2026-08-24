import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getApiErrorMessage } from '@/api/client';
import { formatINR, mapApiProduct } from '@/api/mappers';
import { HeroSection, type HeroSlide } from '@/components/kirnya/HeroSection';
import { ProductSection } from '@/components/kirnya/ProductSection';
import { ScreenShell } from '@/components/kirnya/ScreenShell';
import { Skeleton } from '@/components/kirnya/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { HERO_SLIDES } from '@/data/mock';
import {
  CATALOG_QUERY,
  useGetCatalogItemsQuery,
  useGetCategoriesQuery,
  useGetProductsQuery,
} from '@/store/api';
import { catalogHref, productHref } from '@/utils/nav';

const ACCENT = '#22d3ee';

export default function HomeScreen() {
  const { colors, isDark } = useAppTheme();
  const { isAuthenticated, wishlistIds, addProductToCart, toggleWishlistItem } = useAuth();
  const [search, setSearch] = useState('');

  const { data: catalogItems } = useGetCatalogItemsQuery();
  const categoriesQ = useGetCategoriesQuery();
  const catalogQ = useGetProductsQuery(CATALOG_QUERY);

  const slides: HeroSlide[] = useMemo(() => {
    const banners = (catalogItems || [])
      .filter((item) => item.isEnabled !== false && item.imageUrl)
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    if (!banners.length) return [...HERO_SLIDES];

    return banners.map((item, index) => ({
      id: item._id || String(index),
      brandLabel: 'KIRNYA ATELIER',
      title: (item.title || 'KIRNYA COLLECTION').toUpperCase(),
      subtitle: 'Limited silhouettes, cut for night and kept for the archive.',
      ctaText: 'ENTER THE EDIT',
      backgroundImage: item.imageUrl!,
    }));
  }, [catalogItems]);

  const allProducts = catalogQ.data?.products || [];
  const featured = useMemo(
    () => allProducts.filter((product) => product.featured).slice(0, 10).map(mapApiProduct),
    [allProducts]
  );
  const newest = useMemo(() => {
    const marked = allProducts.filter((product) => product.newArrival || product.latest);
    const source = marked.length ? marked : allProducts;
    return [...source]
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
      .slice(0, 10)
      .map(mapApiProduct);
  }, [allProducts]);
  const trending = useMemo(
    () => allProducts.filter((product) => product.trending).slice(0, 10).map(mapApiProduct),
    [allProducts]
  );

  const spotlight = featured[0];
  const featuredRail = featured.slice(1);
  const categories = (categoriesQ.data || []).slice(0, 8);

  const goSearch = () =>
    router.push(catalogHref({ q: search.trim() }));

  const ensureAuth = () => {
    if (!isAuthenticated) {
      Alert.alert('Sign in required', 'Please sign in to continue.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/auth') },
      ]);
      return false;
    }
    return true;
  };

  const onToggleWishlist = async (id: string) => {
    if (!ensureAuth()) return;
    try {
      await toggleWishlistItem(id);
    } catch (err) {
      Alert.alert('Wishlist', getApiErrorMessage(err));
    }
  };

  const onAddToCart = async (id: string, options?: { color?: string; size?: string }) => {
    if (!ensureAuth()) return;
    try {
      const message = await addProductToCart({
        productId: id,
        quantity: 1,
        color: options?.color,
        size: options?.size,
      });
      Alert.alert('Cart', message);
    } catch (err) {
      Alert.alert('Cart', getApiErrorMessage(err));
    }
  };

  const onBuy = async (id: string, options?: { color?: string; size?: string }) => {
    if (!ensureAuth()) return;
    try {
      await addProductToCart({
        productId: id,
        quantity: 1,
        color: options?.color,
        size: options?.size,
      });
      router.push('/checkout');
    } catch (err) {
      Alert.alert('Buy', getApiErrorMessage(err));
    }
  };

  return (
    <ScreenShell scrollable={false}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ height: 420 }}>
          <HeroSection slides={slides} onCtaPress={() => router.push(catalogHref())} />
        </View>

        <View className="px-4" style={{ marginTop: -22 }}>
          <View
            className="flex-row items-center px-4 py-3"
            style={{
              backgroundColor: isDark ? '#0c0c0c' : '#ffffff',
              borderWidth: 1,
              borderColor: isDark ? '#2a2a2a' : colors.border,
            }}>
            <Ionicons name="search" size={16} color={ACCENT} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search the atelier..."
              placeholderTextColor={colors.muted}
              className="ml-2 flex-1"
              style={{ color: colors.text, fontSize: 14 }}
              returnKeyType="search"
              onSubmitEditing={goSearch}
            />
            <Pressable onPress={goSearch}>
              <Text style={{ color: ACCENT, fontWeight: '800', letterSpacing: 1, fontSize: 11 }}>
                GO
              </Text>
            </Pressable>
          </View>
        </View>

        <View className="mt-7 px-4 flex-row items-end justify-between">
          <View>
            <Text style={{ color: ACCENT, fontSize: 10, fontWeight: '800', letterSpacing: 2.2 }}>
              LOOKBOOK
            </Text>
            <Text style={{ color: colors.text, fontSize: 22, fontWeight: '300', marginTop: 4 }}>
              Rooms
            </Text>
          </View>
          <Pressable onPress={() => router.push(catalogHref())}>
            <Text style={{ color: colors.text, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>
              ALL ROOMS
            </Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingTop: 14 }}>
          {categories.map((category) => (
            <Pressable
              key={category._id}
              onPress={() =>
                router.push(catalogHref({ category: category._id }))
              }
              style={{ width: 118 }}>
              <View style={{ height: 148, overflow: 'hidden', backgroundColor: colors.card }}>
                {category.image ? (
                  <Image
                    source={{ uri: category.image }}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <View className="flex-1 items-center justify-center">
                    <Text style={{ color: ACCENT, fontSize: 28, fontWeight: '200' }}>
                      {category.name.charAt(0)}
                    </Text>
                  </View>
                )}
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.82)']}
                  style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 70 }}
                />
                <Text
                  numberOfLines={2}
                  style={{
                    position: 'absolute',
                    left: 8,
                    right: 8,
                    bottom: 10,
                    color: '#ffffff',
                    fontSize: 11,
                    fontWeight: '700',
                    letterSpacing: 0.6,
                  }}>
                  {category.name.toUpperCase()}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        {catalogQ.isLoading && !spotlight ? (
          <View className="mt-8 px-4 gap-2">
            <Skeleton height={20} width="40%" />
            <Skeleton height={260} radius={4} />
          </View>
        ) : null}

        {spotlight ? (
          <View className="mt-9 px-4">
            <Text style={{ color: ACCENT, fontSize: 10, fontWeight: '800', letterSpacing: 2.2 }}>
              PIECE 01
            </Text>
            <Text style={{ color: colors.text, fontSize: 26, fontWeight: '300', marginTop: 4 }}>
              Tonight&apos;s edit
            </Text>
            <View style={{ width: 28, height: 2, backgroundColor: ACCENT, marginTop: 8, marginBottom: 14 }} />

            <Pressable
              onPress={() => router.push(productHref(spotlight.id))}
              style={{ overflow: 'hidden', backgroundColor: colors.card }}>
              <Image
                source={{ uri: spotlight.image }}
                style={{ width: '100%', height: 320 }}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.88)']}
                style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 160 }}
              />
              <Pressable
                onPress={() => onToggleWishlist(spotlight.id)}
                className="absolute right-3 top-3 h-9 w-9 items-center justify-center"
                style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}>
                <Ionicons
                  name={wishlistIds.includes(spotlight.id) ? 'heart' : 'heart-outline'}
                  size={16}
                  color={wishlistIds.includes(spotlight.id) ? '#ef4444' : '#ffffff'}
                />
              </Pressable>
              <View className="absolute bottom-0 left-0 right-0 p-4">
                <Text style={{ color: ACCENT, fontSize: 10, fontWeight: '700', letterSpacing: 1.6 }}>
                  {spotlight.brand.toUpperCase()}
                </Text>
                <Text
                  numberOfLines={2}
                  style={{ color: '#ffffff', fontSize: 20, fontWeight: '300', marginTop: 4 }}>
                  {spotlight.name}
                </Text>
                <View className="mt-3 flex-row items-end justify-between">
                  <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: '700' }}>
                    {formatINR(spotlight.price)}
                  </Text>
                  <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '700', letterSpacing: 1.2 }}>
                    VIEW PIECE →
                  </Text>
                </View>
              </View>
            </Pressable>
          </View>
        ) : null}

        <ProductSection
          eyebrow="THE ARCHIVE"
          title="Featured"
          subtitle="Hand-chosen silhouettes"
          products={featuredRail.length ? featuredRail : featured}
          loading={catalogQ.isFetching && !featured.length}
          wishlistIds={wishlistIds}
          onToggleWishlist={onToggleWishlist}
          onAddToCart={onAddToCart}
          onBuy={onBuy}
        />
        <ProductSection
          eyebrow="JUST CUT"
          title="New drop"
          subtitle="This week’s arrivals"
          products={newest}
          loading={catalogQ.isFetching && !newest.length}
          wishlistIds={wishlistIds}
          onToggleWishlist={onToggleWishlist}
          onAddToCart={onAddToCart}
          onBuy={onBuy}
        />
        <ProductSection
          eyebrow="ON REPEAT"
          title="Trending"
          subtitle="What the city is wearing"
          products={trending}
          loading={catalogQ.isFetching && !trending.length}
          wishlistIds={wishlistIds}
          onToggleWishlist={onToggleWishlist}
          onAddToCart={onAddToCart}
          onBuy={onBuy}
        />

        <Pressable
          onPress={() => router.push(catalogHref())}
          className="mx-4 mt-10 items-center py-8"
          style={{
            borderWidth: 1,
            borderColor: isDark ? '#2a2a2a' : colors.border,
            backgroundColor: isDark ? '#0a0a0a' : colors.card,
          }}>
          <Text style={{ color: ACCENT, fontSize: 10, fontWeight: '800', letterSpacing: 2.4 }}>
            KIRNYA
          </Text>
          <Text
            style={{
              color: colors.text,
              fontSize: 22,
              fontWeight: '300',
              marginTop: 8,
              textAlign: 'center',
            }}>
            The house is open.
          </Text>
          <Text style={{ color: colors.textSecondary, marginTop: 6, fontSize: 13 }}>
            Browse the full collection
          </Text>
        </Pressable>
      </ScrollView>
    </ScreenShell>
  );
}
