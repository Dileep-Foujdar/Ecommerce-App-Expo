import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getApiErrorMessage } from '@/api/client';
import { mapApiProduct, SORT_API_MAP } from '@/api/mappers';
import type { ProductQuery } from '@/api/products';
import { FilterSheet, type ProductFilters } from '@/components/kirnya/FilterSheet';
import { ProductCard } from '@/components/kirnya/ProductCard';
import { ProductCardSkeleton } from '@/components/kirnya/Skeleton';
import { ScreenShell } from '@/components/kirnya/ScreenShell';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { SORT_OPTIONS } from '@/data/mock';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import {
  useGetBrandsQuery,
  useGetCategoriesQuery,
  useGetProductsQuery,
} from '@/store/api';
import { productHref } from '@/utils/nav';

const PAGE_SIZE = 10;

function buildShopQuery(
  search: string,
  categoryId: string,
  sort: string,
  filters: ProductFilters,
  page: number
): ProductQuery {
  const minPrice = filters.minPrice ? Number(filters.minPrice) : undefined;
  const maxPrice = filters.maxPrice ? Number(filters.maxPrice) : undefined;
  const rating = filters.rating ? Number(filters.rating) : undefined;

  return {
    search: search || undefined,
    category: categoryId !== 'ALL' ? categoryId : undefined,
    brand: filters.brand,
    minPrice: minPrice != null && !Number.isNaN(minPrice) ? minPrice : undefined,
    maxPrice: maxPrice != null && !Number.isNaN(maxPrice) ? maxPrice : undefined,
    color: filters.color,
    size: filters.size,
    rating: rating != null && !Number.isNaN(rating) ? rating : undefined,
    featured: filters.featured || undefined,
    newArrival: filters.newArrival || undefined,
    trending: filters.trending || undefined,
    offerProduct: filters.offerProduct || undefined,
    stockStatus: filters.inStock ? 'in_stock' : undefined,
    sort: SORT_API_MAP[sort],
    page,
    limit: PAGE_SIZE,
  };
}

export default function CatalogScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ category?: string; q?: string }>();
  const { isAuthenticated, wishlistIds, addProductToCart, toggleWishlistItem } = useAuth();

  const [categoryId, setCategoryId] = useState<string | 'ALL'>(
    typeof params.category === 'string' ? params.category : 'ALL'
  );
  const [search, setSearch] = useState(typeof params.q === 'string' ? params.q : '');
  const [sort, setSort] = useState<(typeof SORT_OPTIONS)[number]>('Featured');
  const [sortOpen, setSortOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<ProductFilters>({});
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebouncedValue(search, 350);

  useEffect(() => {
    if (typeof params.category === 'string' && params.category) setCategoryId(params.category);
  }, [params.category]);

  useEffect(() => {
    if (typeof params.q === 'string') setSearch(params.q);
  }, [params.q]);

  const shopQuery = useMemo(
    () => buildShopQuery(debouncedSearch, categoryId, sort, filters, page),
    [debouncedSearch, categoryId, sort, filters, page]
  );

  const activeFilterCount = useMemo(
    () => Object.values(filters).filter((value) => value !== undefined && value !== '').length,
    [filters]
  );

  const categoriesQ = useGetCategoriesQuery();
  const brandsQ = useGetBrandsQuery();
  const productsQ = useGetProductsQuery(shopQuery);
  const pageProducts = productsQ.data?.products || [];
  const total = productsQ.data?.total ?? pageProducts.length;
  const pages = productsQ.data?.pages ?? 1;

  const [accumulated, setAccumulated] = useState(pageProducts);

  useEffect(() => {
    setPage(1);
    setAccumulated([]);
  }, [categoryId, debouncedSearch, sort, filters]);

  useEffect(() => {
    if (!productsQ.data) return;
    setAccumulated((prev) => {
      if (page === 1) return productsQ.data!.products;
      const seen = new Set(prev.map((item) => item._id));
      return [...prev, ...productsQ.data!.products.filter((item) => !seen.has(item._id))];
    });
  }, [productsQ.data, page]);

  const products = accumulated.map(mapApiProduct);
  const hasMore = page < pages;
  const isCold = productsQ.isLoading && accumulated.length === 0;

  const filterOptions = useMemo(
    () => ({
      brands: brandsQ.data?.length
        ? brandsQ.data
        : ([...new Set(accumulated.map((p) => p.brand).filter(Boolean))] as string[]),
      colors: [...new Set(accumulated.flatMap((p) => p.colors || []))],
      sizes: [...new Set(accumulated.flatMap((p) => p.sizes || []))],
    }),
    [accumulated, brandsQ.data]
  );

  const loadMore = () => {
    if (!hasMore || productsQ.isFetching || isCold) return;
    setPage((current) => current + 1);
  };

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

  return (
    <ScreenShell scrollable={false}>
      <FlatList
        style={{ flex: 1 }}
        data={isCold || productsQ.isError ? [] : products}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={{ justifyContent: 'space-between', paddingHorizontal: 16 }}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 40, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={0.35}
        refreshControl={
          <RefreshControl
            refreshing={productsQ.isFetching && accumulated.length > 0 && page === 1}
            onRefresh={() => {
              setPage(1);
              productsQ.refetch();
              categoriesQ.refetch();
              brandsQ.refetch();
            }}
          />
        }
        ListHeaderComponent={
          <View className="px-4 pb-2">
            <Text className="text-xs font-semibold tracking-[2px]" style={{ color: colors.textSecondary }}>
              CATALOG
            </Text>
            <Text className="mt-1 text-2xl font-extrabold" style={{ color: colors.text }}>
              All Products
            </Text>
            {total > 0 ? (
              <Text className="mt-1 text-xs" style={{ color: colors.textSecondary }}>
                Showing {products.length} of {total}
              </Text>
            ) : null}

            <View
              className="mt-4 flex-row items-center rounded-full px-4 py-3"
              style={{ backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border }}>
              <Ionicons name="search" size={18} color={colors.muted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search products..."
                placeholderTextColor={colors.muted}
                className="ml-2 flex-1"
                style={{ color: colors.text }}
              />
            </View>

            <View className="mt-4 flex-row gap-3">
              <Pressable
                onPress={() => setFiltersOpen(true)}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border py-3"
                style={{ borderColor: colors.border }}>
                <Ionicons name="funnel-outline" size={16} color={colors.text} />
                <Text className="font-bold" style={{ color: colors.text }}>
                  {activeFilterCount ? `FILTERS (${activeFilterCount})` : 'FILTERS'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setSortOpen(true)}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border py-3"
                style={{ borderColor: colors.border }}>
                <Text className="font-bold" style={{ color: colors.text }} numberOfLines={1}>
                  {sort}
                </Text>
                <Ionicons name="chevron-down" size={16} color={colors.text} />
              </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-4">
              <View className="flex-row gap-2 pb-2">
                <Chip
                  label="ALL"
                  active={categoryId === 'ALL'}
                  onPress={() => setCategoryId('ALL')}
                  colors={colors}
                />
                {(categoriesQ.data || []).map((item) => (
                  <Chip
                    key={item._id}
                    label={item.name.toUpperCase()}
                    active={categoryId === item._id}
                    onPress={() => setCategoryId(item._id)}
                    colors={colors}
                  />
                ))}
              </View>
            </ScrollView>

            {isCold ? (
              <View className="mt-4 flex-row flex-wrap justify-between">
                {[1, 2, 3, 4].map((n) => (
                  <ProductCardSkeleton key={n} compact />
                ))}
              </View>
            ) : null}

            {productsQ.isError ? (
              <Text className="mt-8 text-center" style={{ color: colors.danger }}>
                Failed to load products
              </Text>
            ) : null}

            {!isCold && !productsQ.isError && products.length === 0 ? (
              <Text className="mt-8 text-center" style={{ color: colors.textSecondary }}>
                No products found.
              </Text>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={{ width: '48%', marginBottom: 16 }}>
            <ProductCard
              product={item}
              compact
              wishlisted={wishlistIds.includes(item.id)}
              onPress={(id) => router.push(productHref(id))}
              onQuickView={(id) => router.push(productHref(id))}
              onToggleWishlist={async (id) => {
                if (!ensureAuth()) return;
                try {
                  await toggleWishlistItem(id);
                } catch (err) {
                  Alert.alert('Wishlist', getApiErrorMessage(err));
                }
              }}
              onAddToCart={async (id, options) => {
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
              }}
              onBuy={async (id, options) => {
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
              }}
            />
          </View>
        )}
        ListFooterComponent={
          hasMore || (productsQ.isFetching && page > 1) ? (
            <View className="items-center py-4">
              <ActivityIndicator color={colors.text} />
            </View>
          ) : products.length > 0 ? (
            <Text className="py-3 text-center text-xs" style={{ color: colors.textSecondary }}>
              End of catalog
            </Text>
          ) : null
        }
      />

      <Modal visible={sortOpen} transparent animationType="fade" onRequestClose={() => setSortOpen(false)}>
        <View className="flex-1 justify-end">
          <Pressable
            className="absolute inset-0"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
            onPress={() => setSortOpen(false)}
          />
          <View className="rounded-t-3xl px-5 pt-4 pb-8" style={{ backgroundColor: colors.card }}>
            <Text className="mb-3 text-lg font-extrabold" style={{ color: colors.text }}>
              Sort by
            </Text>
            {SORT_OPTIONS.map((option) => {
              const active = option === sort;
              return (
                <Pressable
                  key={option}
                  onPress={() => {
                    setSort(option);
                    setSortOpen(false);
                  }}
                  className="rounded-xl px-3 py-3"
                  style={{ backgroundColor: active ? colors.input : 'transparent' }}>
                  <Text className="font-semibold" style={{ color: colors.text }}>
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>

      <FilterSheet
        visible={filtersOpen}
        value={filters}
        brands={filterOptions.brands.slice(0, 12)}
        colors={filterOptions.colors.slice(0, 16)}
        sizes={filterOptions.sizes.slice(0, 12)}
        onClose={() => setFiltersOpen(false)}
        onApply={setFilters}
        onClear={() => setFilters({})}
      />
    </ScreenShell>
  );
}

function Chip({
  label,
  active,
  onPress,
  colors,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  colors: { border: string; textSecondary: string };
}) {
  return (
    <Pressable
      onPress={onPress}
      className="rounded-full border px-4 py-2"
      style={{
        backgroundColor: active ? '#ffffff' : 'transparent',
        borderColor: active ? '#ffffff' : colors.border,
      }}>
      <Text className="text-xs font-bold" style={{ color: active ? '#000000' : colors.textSecondary }}>
        {label}
      </Text>
    </Pressable>
  );
}
