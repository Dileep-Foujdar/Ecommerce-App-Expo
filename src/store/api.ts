import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';

import {
  getBrandsStats,
  getCatalogItems,
  getProductById,
  getProductCategories,
  getProducts,
  getRelatedProducts,
  type ProductQuery,
} from '@/api/products';
import type { ApiCategory, ApiProduct, CatalogItem } from '@/api/types';

export type ProductDetailResult = {
  product: ApiProduct;
  relatedProducts: ApiProduct[];
};

export type ProductsResult = {
  success: boolean;
  count: number;
  total: number;
  page: number;
  pages: number;
  products: ApiProduct[];
};

function serializeQuery(params: ProductQuery = {}) {
  return JSON.stringify(params);
}

export const kirnyaApi = createApi({
  reducerPath: 'kirnyaApi',
  baseQuery: fakeBaseQuery(),
  keepUnusedDataFor: 120,
  tagTypes: ['Products', 'Product', 'Categories', 'Catalog'],
  endpoints: (builder) => ({
    getProducts: builder.query<ProductsResult, ProductQuery | void>({
      async queryFn(params) {
        try {
          const data = await getProducts(params || {});
          return { data };
        } catch (error) {
          return {
            error: {
              status: 'CUSTOM_ERROR',
              error: error instanceof Error ? error.message : 'Failed to load products',
            },
          };
        }
      },
      serializeQueryArgs: ({ endpointName, queryArgs }) =>
        `${endpointName}(${serializeQuery(queryArgs || {})})`,
      forceRefetch({ currentArg, previousArg }) {
        return serializeQuery(currentArg || {}) !== serializeQuery(previousArg || {});
      },
      providesTags: (result) =>
        result
          ? [
              ...result.products.map(({ _id }) => ({ type: 'Product' as const, id: _id })),
              { type: 'Products', id: 'LIST' },
            ]
          : [{ type: 'Products', id: 'LIST' }],
    }),

    getProductById: builder.query<ProductDetailResult, string>({
      async queryFn(id) {
        try {
          const data = await getProductById(id);
          if (!data.product) {
            return { error: { status: 'CUSTOM_ERROR', error: 'Product not found' } };
          }
          let relatedProducts = data.relatedProducts || [];
          if (!relatedProducts.length) {
            try {
              relatedProducts = await getRelatedProducts(id);
            } catch {
              relatedProducts = [];
            }
          }
          return { data: { product: data.product, relatedProducts } };
        } catch (error) {
          return {
            error: {
              status: 'CUSTOM_ERROR',
              error: error instanceof Error ? error.message : 'Failed to load product',
            },
          };
        }
      },
      providesTags: (_r, _e, id) => [{ type: 'Product', id }],
    }),

    getBrands: builder.query<string[], void>({
      async queryFn() {
        try {
          const data = await getBrandsStats();
          const raw = (data as { brands?: unknown; data?: unknown }).brands
            || (data as { data?: unknown }).data
            || data;
          const list = Array.isArray(raw) ? raw : [];
          const names = list
            .map((item) => {
              if (typeof item === 'string') return item;
              if (item && typeof item === 'object') {
                const row = item as { name?: string; brand?: string; _id?: string };
                return row.brand || row.name || row._id || '';
              }
              return '';
            })
            .filter(Boolean);
          return { data: [...new Set(names)] };
        } catch (error) {
          return {
            error: {
              status: 'CUSTOM_ERROR',
              error: error instanceof Error ? error.message : 'Failed to load brands',
            },
          };
        }
      },
      providesTags: [{ type: 'Products', id: 'BRANDS' }],
    }),

    getCategories: builder.query<ApiCategory[], void>({
      async queryFn() {
        try {
          const data = await getProductCategories();
          return { data: data.categories || [] };
        } catch (error) {
          return {
            error: {
              status: 'CUSTOM_ERROR',
              error: error instanceof Error ? error.message : 'Failed to load categories',
            },
          };
        }
      },
      providesTags: [{ type: 'Categories', id: 'LIST' }],
    }),

    getCatalogItems: builder.query<CatalogItem[], void>({
      async queryFn() {
        try {
          const data = await getCatalogItems();
          return { data: data.items || [] };
        } catch (error) {
          return {
            error: {
              status: 'CUSTOM_ERROR',
              error: error instanceof Error ? error.message : 'Failed to load catalog',
            },
          };
        }
      },
      providesTags: [{ type: 'Catalog', id: 'LIST' }],
    }),
  }),
});

export const CATALOG_QUERY: ProductQuery = { limit: 100 };

export const {
  useGetProductsQuery,
  useGetProductByIdQuery,
  useGetCategoriesQuery,
  useGetCatalogItemsQuery,
  useGetBrandsQuery,
  useLazyGetProductsQuery,
  usePrefetch,
} = kirnyaApi;
