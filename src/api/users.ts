import api from '@/api/client';
import type {
  Address,
  ApiUser,
  CartItem,
  GeocodedAddress,
  PincodeLookup,
  UserLocation,
} from '@/api/types';

export async function getProfile() {
  const { data } = await api.get<{ success: boolean; user: ApiUser }>('/users/profile');
  return data;
}

export async function updateProfile(payload: Partial<Pick<ApiUser, 'name' | 'email' | 'mobile'>>) {
  const { data } = await api.put<{ success?: boolean; user?: ApiUser; message?: string }>(
    '/users/profile',
    payload
  );
  return data;
}

export async function updatePermissions(payload: {
  mobile?: string;
  notifications?: { permission?: string; enabled?: boolean };
  location?: UserLocation;
  completeOnboarding?: boolean;
}) {
  const { data } = await api.put('/users/permissions', payload);
  return data;
}

export async function reverseGeocode(latitude: number, longitude: number) {
  const { data } = await api.post<{ success: boolean; address: GeocodedAddress }>(
    '/users/geocode/reverse',
    { latitude, longitude }
  );
  return data;
}

export async function lookupPincode(pin: string) {
  const { data } = await api.get<{ success: boolean; address?: PincodeLookup } & PincodeLookup>(
    `/users/pincode/${pin}`
  );
  return {
    city: data.address?.city || data.city,
    state: data.address?.state || data.state,
    country: data.address?.country || data.country,
  };
}

export async function addAddress(payload: Address) {
  const { data } = await api.post('/users/address', payload);
  return data;
}

export async function updateAddress(id: string, payload: Address) {
  const { data } = await api.put(`/users/address/${id}`, payload);
  return data;
}

export async function setDefaultAddress(id: string) {
  const { data } = await api.put(`/users/address/${id}/default`);
  return data;
}

export async function deleteAddress(id: string) {
  const { data } = await api.delete(`/users/address/${id}`);
  return data;
}

export async function getCart() {
  const { data } = await api.get<{ success: boolean; cart: CartItem[] }>('/users/cart');
  return data;
}

export async function addToCart(payload: {
  productId: string;
  quantity?: number;
  color?: string;
  size?: string;
}) {
  const { data } = await api.post<{ success: boolean; cart?: CartItem[]; message?: string }>(
    '/users/cart',
    payload
  );
  return data;
}

export async function updateCartItem(itemId: string, quantity: number) {
  const { data } = await api.put<{ success: boolean; cart?: CartItem[]; message?: string }>(
    `/users/cart/${itemId}`,
    { quantity }
  );
  return data;
}

export async function toggleWishlist(productId: string) {
  const { data } = await api.post<{
    success: boolean;
    message?: string;
    wishlist: string[];
  }>('/users/wishlist', { productId });
  return data;
}

export async function toggleLike(productId: string) {
  const { data } = await api.post<{
    success: boolean;
    message?: string;
    likes: string[];
  }>('/users/like', { productId });
  return data;
}

export async function validateCoupon(code: string, cartSubtotal: number) {
  const { data } = await api.post<{
    success: boolean;
    message?: string;
    discount: number;
    coupon: { code: string; discountType: string; value: number };
  }>('/coupons/validate', { code, subtotal: cartSubtotal, cartSubtotal });
  return data;
}

export async function getWalletReferrals() {
  const { data } = await api.get<{
    success: boolean;
    walletBalance?: number;
    referralCode?: string;
    referrals?: unknown[];
  }>('/users/wallet-referrals');
  return data;
}
