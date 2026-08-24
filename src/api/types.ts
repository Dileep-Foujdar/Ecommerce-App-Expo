export type LocationPermission = 'granted' | 'denied' | 'manual' | 'default';

export type UserLocation = {
  permission?: LocationPermission;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  city?: string;
  address?: string;
};

export type ApiUser = {
  _id: string;
  name?: string;
  email: string;
  mobile?: string;
  role?: string;
  walletBalance?: number;
  referralCode?: string;
  cart?: CartItem[];
  wishlist?: string[] | ApiProduct[];
  likes?: string[];
  notifications?: { permission?: string; enabled?: boolean };
  location?: UserLocation;
  permissionsOnboardingCompleted?: boolean;
  addresses?: Address[];
};

export type Address = {
  _id?: string;
  name: string;
  phone: string;
  houseNo?: string;
  street: string;
  landmark?: string;
  city: string;
  state: string;
  zipCode: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  isDefault?: boolean;
};

export type GeocodedAddress = {
  houseNo?: string;
  street?: string;
  landmark?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  formatted?: string;
  displayName?: string;
  latitude?: number;
  longitude?: number;
};

export type PincodeLookup = {
  city?: string;
  state?: string;
  country?: string;
};

export type OrderPreview = {
  success: boolean;
  subtotal: number;
  couponDiscount: number;
  gst: number;
  shipping: number;
  walletUsed: number;
  total: number;
  message?: string;
};

export type ProductReview = {
  _id: string;
  productId?: string;
  rating: number;
  comment?: string;
  user?: { name?: string; _id?: string };
  createdAt?: string;
};

export type ReviewSummary = {
  average?: number;
  count?: number;
  rating?: number;
  reviewCount?: number;
};

export type ApiCategory = {
  _id: string;
  name: string;
  slug?: string;
  image?: string;
  subcategories?: string[];
};

export type ApiProduct = {
  _id: string;
  title: string;
  description?: string;
  sku?: string;
  mrp: number;
  salePrice: number;
  brand?: string;
  category?: ApiCategory | string;
  subcategory?: string;
  images?: string[];
  colors?: string[];
  sizes?: string[];
  stock?: number;
  rating?: number;
  reviewCount?: number;
  featured?: boolean;
  trending?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  latest?: boolean;
  offerProduct?: boolean;
  soldCount?: number;
  stockStatus?: string;
  createdAt?: string;
};

export type CartItem = {
  _id?: string;
  product: ApiProduct | string;
  quantity: number;
  color?: string;
  size?: string;
};

export type CatalogItem = {
  _id: string;
  type: string;
  title?: string;
  imageUrl?: string;
  linkUrl?: string;
  isEnabled?: boolean;
  order?: number;
};

export type AuthTokens = {
  token: string;
  refreshToken: string;
};

export type ApiErrorBody = {
  success?: boolean;
  message?: string;
  code?: string;
};
