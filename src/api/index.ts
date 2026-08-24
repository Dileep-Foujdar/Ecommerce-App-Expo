export { default as api, API_URL, clearAuthTokens, getApiErrorMessage, saveAuthTokens } from '@/api/client';
export {
  checkEmail,
  requestOtp,
  verifyOtp,
  getMe,
  logoutApi,
  googleLogin,
} from '@/api/auth';
export {
  getProducts,
  getProductById,
  getRelatedProducts,
  getProductCategories,
  getCatalogItems,
  getCatalogCategories,
  getBrandsStats,
} from '@/api/products';
export {
  getProfile,
  updateProfile,
  updatePermissions,
  reverseGeocode,
  lookupPincode,
  addAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
  getCart,
  addToCart,
  updateCartItem,
  toggleWishlist,
  toggleLike,
  validateCoupon,
  getWalletReferrals,
} from '@/api/users';
export { createOrder, previewOrder, getMyOrders, getOrderById, cancelOrder, returnOrder } from '@/api/orders';
export { getProductReviews, getReviewSummary, createReview, deleteReview } from '@/api/reviews';
export { createRazorpayPayment, createRazorpaySession, verifyPayment } from '@/api/payments';
export {
  mapApiProduct,
  getWishlistIds,
  formatINR,
  SORT_API_MAP,
  applyClientFilters,
  sortProducts,
  prepareCatalog,
} from '@/api/mappers';
export type * from '@/api/types';
export type { ApiOrder, CreateOrderPayload } from '@/api/orders';
