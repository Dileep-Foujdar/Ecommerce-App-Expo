import type { ApiProduct } from '@/api/types';
import type { Product } from '@/data/mock';

const PLACEHOLDER_IMAGE =
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80';

export function mapApiProduct(product: ApiProduct): Product {
  const categoryName =
    typeof product.category === 'string'
      ? product.category
      : product.category?.name || product.subcategory || 'Fashion';

  const badges: Product['badges'] = [];
  if (product.newArrival || product.latest) badges.push({ label: 'NEW', color: '#000000' });
  if (product.offerProduct || (product.mrp > 0 && product.salePrice < product.mrp)) {
    badges.push({ label: 'SALE', color: '#ef4444' });
  }
  if (product.trending) badges.push({ label: 'TRENDING', color: '#3b82f6' });
  if (product.bestSeller) badges.push({ label: 'BEST SELLER', color: '#f97316' });
  if (product.featured) badges.push({ label: 'FEATURED', color: '#6366f1' });

  return {
    id: product._id,
    image: product.images?.[0] || PLACEHOLDER_IMAGE,
    brand: product.brand || 'KIRNYA',
    category: categoryName,
    name: product.title,
    rating: product.rating ?? 0,
    reviewCount: product.reviewCount ?? 0,
    soldCount: product.soldCount ?? 0,
    colors: product.colors?.length ? product.colors : ['Default'],
    sizes: product.sizes?.length ? product.sizes : ['Free'],
    price: product.salePrice,
    originalPrice: product.mrp || product.salePrice,
    inStock: product.stockStatus
      ? product.stockStatus === 'in_stock'
      : (product.stock ?? 0) > 0,
    badges,
  };
}

export function getWishlistIds(
  wishlist: Array<string | ApiProduct> | undefined
): string[] {
  if (!wishlist?.length) return [];
  return wishlist.map((item) => (typeof item === 'string' ? item : item._id));
}

export function formatINR(amount: number) {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export const SORT_API_MAP: Record<string, string | undefined> = {
  Featured: 'featured',
  Newest: 'newest',
  'Price: Low to High': 'salePrice',
  'Price: High to Low': '-salePrice',
  'Highest Rated': 'rating',
  'Most Popular': 'popular',
  'Best Selling': 'sold',
};

export type ClientProductFilters = {
  minPrice?: string;
  maxPrice?: string;
  color?: string;
  size?: string;
  brand?: string;
  rating?: string;
  featured?: boolean;
  offerProduct?: boolean;
  newArrival?: boolean;
  trending?: boolean;
};

export function sortProducts(products: ApiProduct[], sort: string): ApiProduct[] {
  const list = [...products];

  switch (sort) {
    case 'Featured':
      return list.sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || (b.rating ?? 0) - (a.rating ?? 0));
    case 'Newest':
      return list.sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
    case 'Price: Low to High':
      return list.sort((a, b) => a.salePrice - b.salePrice);
    case 'Price: High to Low':
      return list.sort((a, b) => b.salePrice - a.salePrice);
    case 'Highest Rated':
      return list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    case 'Most Popular':
      return list.sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
    case 'Best Selling':
      return list.sort(
        (a, b) => Number(!!b.bestSeller) - Number(!!a.bestSeller) || (b.soldCount ?? 0) - (a.soldCount ?? 0)
      );
    default:
      return list;
  }
}

export function applyClientFilters(
  products: ApiProduct[],
  filters: ClientProductFilters
): ApiProduct[] {
  const minPrice = filters.minPrice ? Number(filters.minPrice) : undefined;
  const maxPrice = filters.maxPrice ? Number(filters.maxPrice) : undefined;
  const rating = filters.rating ? Number(filters.rating) : undefined;

  return products.filter((product) => {
    if (filters.featured && !product.featured) return false;
    if (filters.offerProduct && !product.offerProduct) return false;
    if (filters.newArrival && !(product.newArrival || product.latest)) return false;
    if (filters.trending && !product.trending) return false;
    if (filters.brand && product.brand !== filters.brand) return false;
    if (filters.color && !(product.colors || []).includes(filters.color)) return false;
    if (filters.size && !(product.sizes || []).includes(filters.size)) return false;
    if (minPrice != null && !Number.isNaN(minPrice) && product.salePrice < minPrice) return false;
    if (maxPrice != null && !Number.isNaN(maxPrice) && product.salePrice > maxPrice) return false;
    if (rating != null && !Number.isNaN(rating) && (product.rating ?? 0) < rating) return false;
    return true;
  });
}

function categoryIdOf(product: ApiProduct) {
  if (!product.category) return '';
  return typeof product.category === 'string' ? product.category : product.category._id;
}

function categoryLabelOf(product: ApiProduct) {
  if (!product.category) return product.subcategory || '';
  return typeof product.category === 'string' ? product.category : product.category.name || '';
}

export function prepareCatalog(
  products: ApiProduct[],
  opts: {
    filters?: ClientProductFilters;
    sort?: string;
    search?: string;
    categoryId?: string | 'ALL';
  } = {}
) {
  let list = applyClientFilters(products, opts.filters || {});

  if (opts.categoryId && opts.categoryId !== 'ALL') {
    list = list.filter((product) => categoryIdOf(product) === opts.categoryId);
  }

  const q = opts.search?.trim().toLowerCase();
  if (q) {
    list = list.filter((product) => {
      const hay = `${product.title} ${product.brand || ''} ${categoryLabelOf(product)}`.toLowerCase();
      return hay.includes(q);
    });
  }

  return sortProducts(list, opts.sort || 'Featured').map(mapApiProduct);
}
