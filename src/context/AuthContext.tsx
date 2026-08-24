import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import * as authApi from '@/api/auth';
import { clearAuthTokens, getApiErrorMessage } from '@/api/client';
import { getWishlistIds } from '@/api/mappers';
import { getSecureItem, TOKEN_KEYS } from '@/api/storage';
import type { ApiProduct, ApiUser, CartItem } from '@/api/types';
import * as userApi from '@/api/users';

type AuthContextValue = {
  user: ApiUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  cart: CartItem[];
  wishlistIds: string[];
  cartCount: number;
  wishlistCount: number;
  refreshSession: (opts?: { force?: boolean }) => Promise<void>;
  setSessionUser: (user: ApiUser | null) => void;
  logout: () => Promise<void>;
  requireAuth: () => boolean;
  addProductToCart: (payload: {
    productId: string;
    quantity?: number;
    color?: string;
    size?: string;
  }) => Promise<string>;
  adjustCartQuantity: (itemId: string, delta: number) => Promise<void>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  toggleWishlistItem: (productId: string) => Promise<string>;
  validateCouponCode: (
    code: string,
    cartSubtotal: number
  ) => Promise<{ discount: number; message: string; code: string }>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const SESSION_FRESH_MS = 30_000;

function normalizeUser(user: ApiUser): ApiUser {
  return {
    ...user,
    cart: user.cart || [],
    wishlist: user.wishlist || [],
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const lastRefreshAt = useRef(0);

  const applyUser = useCallback((next: ApiUser | null) => {
    if (!next) {
      setUser(null);
      setCart([]);
      setWishlistIds([]);
      return;
    }
    const normalized = normalizeUser(next);
    setUser(normalized);
    setCart(normalized.cart || []);
    setWishlistIds(getWishlistIds(normalized.wishlist as string[] | ApiProduct[]));
  }, []);

  const refreshSession = useCallback(
    async (opts?: { force?: boolean }) => {
      const now = Date.now();
      if (!opts?.force && lastRefreshAt.current && now - lastRefreshAt.current < SESSION_FRESH_MS) {
        return;
      }

      const token = await getSecureItem(TOKEN_KEYS.access);
      if (!token) {
        applyUser(null);
        return;
      }

      try {
        const [meSettled, cartSettled] = await Promise.allSettled([
          authApi.getMe(),
          userApi.getCart(),
        ]);

        if (meSettled.status === 'fulfilled' && meSettled.value.success && meSettled.value.user) {
          applyUser(meSettled.value.user);
          if (cartSettled.status === 'fulfilled' && cartSettled.value.success) {
            setCart(cartSettled.value.cart || []);
          }
          lastRefreshAt.current = Date.now();
          return;
        }
        applyUser(null);
      } catch {
        await clearAuthTokens();
        applyUser(null);
      }
    },
    [applyUser]
  );

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    try {
      const res = await userApi.getProfile();
      if (res.success && res.user) applyUser(res.user);
    } catch {
      // ignore
    }
  }, [applyUser, user]);

  useEffect(() => {
    (async () => {
      try {
        await refreshSession({ force: true });
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshSession]);

  const logout = useCallback(async () => {
    try {
      await authApi.logoutApi();
    } catch {
      await clearAuthTokens();
    } finally {
      applyUser(null);
      lastRefreshAt.current = 0;
    }
  }, [applyUser]);

  const requireAuth = useCallback(() => Boolean(user), [user]);

  const addProductToCart = useCallback(
    async (payload: {
      productId: string;
      quantity?: number;
      color?: string;
      size?: string;
    }) => {
      if (!user) throw new Error('Please sign in to add items to cart');
      const res = await userApi.addToCart(payload);
      if (res.cart) {
        setCart(res.cart);
      } else {
        const cartRes = await userApi.getCart();
        setCart(cartRes.cart || []);
      }
      lastRefreshAt.current = Date.now();
      return res.message || 'Added to cart';
    },
    [user]
  );

  const cartSyncTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pendingQty = useRef<Record<string, number>>({});

  const updateCartQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      if (!user) throw new Error('Please sign in');

      pendingQty.current[itemId] = quantity;
      setCart((prev) => {
        if (quantity <= 0) return prev.filter((item) => item._id !== itemId);
        return prev.map((item) =>
          item._id === itemId ? { ...item, quantity } : item
        );
      });

      if (cartSyncTimers.current[itemId]) {
        clearTimeout(cartSyncTimers.current[itemId]);
      }

      // Debounce API sync so rapid +/- feels instant
      cartSyncTimers.current[itemId] = setTimeout(() => {
        const qty = pendingQty.current[itemId] ?? quantity;
        void (async () => {
          try {
            const res = await userApi.updateCartItem(itemId, qty);
            if (Array.isArray(res.cart)) setCart(res.cart);
            lastRefreshAt.current = Date.now();
          } catch {
            try {
              const cartRes = await userApi.getCart();
              setCart(cartRes.cart || []);
            } catch {
              // keep optimistic UI
            }
          }
        })();
      }, 280);
    },
    [user]
  );

  const adjustCartQuantity = useCallback(
    async (itemId: string, delta: number) => {
      if (!user) throw new Error('Please sign in');
      const current =
        pendingQty.current[itemId] ??
        cart.find((item) => item._id === itemId)?.quantity ??
        0;
      const next = Math.max(0, current + delta);
      await updateCartQuantity(itemId, next);
    },
    [user, cart, updateCartQuantity]
  );

  const toggleWishlistItem = useCallback(
    async (productId: string) => {
      if (!user) throw new Error('Please sign in to manage wishlist');
      const res = await userApi.toggleWishlist(productId);
      setWishlistIds(res.wishlist || []);
      return res.message || 'Wishlist updated';
    },
    [user]
  );

  const validateCouponCode = useCallback(
    async (code: string, cartSubtotal: number) => {
      if (!user) throw new Error('Please sign in to apply coupons');
      const res = await userApi.validateCoupon(code, cartSubtotal);
      return {
        discount: res.discount,
        message: res.message || 'Coupon applied',
        code: res.coupon?.code || code,
      };
    },
    [user]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + (item.quantity || 0), 0),
    [cart]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      cart,
      wishlistIds,
      cartCount,
      wishlistCount: wishlistIds.length,
      refreshSession,
      setSessionUser: applyUser,
      logout,
      requireAuth,
      addProductToCart,
      updateCartQuantity,
      adjustCartQuantity,
      toggleWishlistItem,
      validateCouponCode,
      refreshProfile,
    }),
    [
      user,
      loading,
      cart,
      wishlistIds,
      cartCount,
      refreshSession,
      applyUser,
      logout,
      requireAuth,
      addProductToCart,
      updateCartQuantity,
      adjustCartQuantity,
      toggleWishlistItem,
      validateCouponCode,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function useAuthOptional() {
  return useContext(AuthContext);
}

export { getApiErrorMessage };
