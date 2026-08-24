import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';

import { CATALOG_QUERY, kirnyaApi } from '@/store/api';

export const store = configureStore({
  reducer: {
    [kirnyaApi.reducerPath]: kirnyaApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: false }).concat(kirnyaApi.middleware),
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export function prefetchBootstrapData() {
  store.dispatch(kirnyaApi.endpoints.getProducts.initiate(CATALOG_QUERY));
  store.dispatch(kirnyaApi.endpoints.getCategories.initiate());
  store.dispatch(kirnyaApi.endpoints.getCatalogItems.initiate());
  store.dispatch(kirnyaApi.endpoints.getBrands.initiate());
}
