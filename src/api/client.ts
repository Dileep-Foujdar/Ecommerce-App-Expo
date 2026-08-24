import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { deleteSecureItem, getSecureItem, setSecureItem, TOKEN_KEYS } from '@/api/storage';

export const API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://valios-lux-fashion.vercel.app/api';

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await getSecureItem(TOKEN_KEYS.refresh);
  if (!refreshToken) return null;

  const refreshRes = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
  if (!refreshRes.data?.success || !refreshRes.data?.token) {
    return null;
  }

  await setSecureItem(TOKEN_KEYS.access, refreshRes.data.token);
  if (refreshRes.data.refreshToken) {
    await setSecureItem(TOKEN_KEYS.refresh, refreshRes.data.refreshToken);
  }
  return refreshRes.data.token as string;
}

export async function clearAuthTokens() {
  await deleteSecureItem(TOKEN_KEYS.access);
  await deleteSecureItem(TOKEN_KEYS.refresh);
}

export async function saveAuthTokens(token: string, refreshToken: string) {
  await setSecureItem(TOKEN_KEYS.access, token);
  await setSecureItem(TOKEN_KEYS.refresh, refreshToken);
}

api.interceptors.request.use(async (config) => {
  const token = await getSecureItem(TOKEN_KEYS.access);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryConfig | undefined;
    const status = error.response?.status;
    const code = (error.response?.data as { code?: string } | undefined)?.code;
    const shouldRefresh =
      originalRequest &&
      !originalRequest._retry &&
      (status === 401 || code === 'TOKEN_EXPIRED');

    if (!shouldRefresh) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      const newToken = await refreshPromise;
      if (!newToken) {
        await clearAuthTokens();
        return Promise.reject(error);
      }

      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      await clearAuthTokens();
      return Promise.reject(refreshError);
    }
  }
);

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong') {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    return data?.message || error.message || fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

export default api;
