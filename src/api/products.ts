import api from '@/api/client';
import type { ApiCategory, ApiProduct, CatalogItem } from '@/api/types';

export type ProductQuery = {
  search?: string;
  q?: string;
  category?: string;
  subcategory?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  color?: string;
  size?: string;
  rating?: number;
  featured?: boolean;
  trending?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  offerProduct?: boolean;
  hasDiscount?: boolean;
  minDiscount?: number;
  stockStatus?: 'in_stock' | 'out_of_stock';
  page?: number;
  limit?: number;
  sort?: string;
};

function toApiQuery(params: ProductQuery) {
  const query: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (typeof value === 'boolean') {
      if (value) query[key] = 'true';
      continue;
    }
    query[key] = value as string | number;
  }

  if (params.newArrival) query.latest = 'true';
  if (params.search && !params.q) query.q = params.search;

  return query;
}

export async function getProducts(params: ProductQuery = {}) {
  const { data } = await api.get<{
    success: boolean;
    count: number;
    total?: number;
    totalProducts?: number;
    page?: number;
    currentPage?: number;
    pages?: number;
    totalPages?: number;
    products: ApiProduct[];
  }>('/products', { params: toApiQuery(params) });

  return {
    success: data.success,
    count: data.count,
    total: data.total ?? data.totalProducts ?? data.count,
    page: Number(data.page || data.currentPage) || 1,
    pages: Number(data.pages || data.totalPages) || 1,
    products: data.products || [],
  };
}

export async function getProductById(id: string) {
  const { data } = await api.get<{
    success: boolean;
    product: ApiProduct;
    relatedProducts?: ApiProduct[];
  }>(`/products/${id}`);
  return data;
}

export async function getRelatedProducts(id: string, limit = 6) {
  const { data } = await api.get<{ success: boolean; products?: ApiProduct[]; related?: ApiProduct[] }>(
    `/products/${id}/related`,
    { params: { limit } }
  );
  return data.products || data.related || [];
}

export async function getProductCategories() {
  const { data } = await api.get<{ success: boolean; categories: ApiCategory[] }>(
    '/products/categories'
  );
  return data;
}

export async function getCatalogItems() {
  const { data } = await api.get<{ success: boolean; items: CatalogItem[] }>('/catalog/items');
  return data;
}

export async function getCatalogCategories() {
  const { data } = await api.get<{ success: boolean; categories: ApiCategory[] }>(
    '/catalog/categories'
  );
  return data;
}

export async function getBrandsStats() {
  const { data } = await api.get('/products/brands-stats');
  return data;
}
