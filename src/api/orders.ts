import api from '@/api/client';
import type { Address } from '@/api/types';

export type OrderItemInput = {
  product: string;
  quantity: number;
  color?: string;
  size?: string;
};

export type CreateOrderPayload = {
  items: OrderItemInput[];
  shippingAddress: Address;
  paymentMethod: 'COD' | 'Razorpay' | 'Stripe';
  couponCode?: string;
  useWallet?: boolean;
};

export type OrderPricing = {
  subtotal: number;
  gst: number;
  shipping: number;
  couponDiscount?: number;
  total: number;
};

export type ApiOrder = {
  _id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  pricing: OrderPricing;
  items: Array<{
    product?: { _id?: string; title?: string; images?: string[]; salePrice?: number };
    quantity: number;
    color?: string;
    size?: string;
  }>;
  shippingAddress?: Address;
  trackingHistory?: Array<{ status: string; message?: string; timestamp?: string }>;
  createdAt?: string;
};

export type OrderPreviewPayload = {
  items?: OrderItemInput[];
  couponCode?: string;
  useWallet?: boolean;
};

export type OrderPreviewResult = {
  success: boolean;
  message?: string;
  subtotal: number;
  couponDiscount: number;
  gst: number;
  shipping: number;
  walletUsed: number;
  total: number;
};

function normalizePreview(data: {
  success?: boolean;
  message?: string;
  subtotal?: number;
  couponDiscount?: number;
  gst?: number;
  shipping?: number;
  walletUsed?: number;
  total?: number;
  pricing?: Partial<OrderPricing> & { walletUsed?: number };
}): OrderPreviewResult {
  const p = data.pricing || {};
  return {
    success: data.success !== false,
    message: data.message,
    subtotal: data.subtotal ?? p.subtotal ?? 0,
    couponDiscount: data.couponDiscount ?? p.couponDiscount ?? 0,
    gst: data.gst ?? p.gst ?? 0,
    shipping: data.shipping ?? p.shipping ?? 0,
    walletUsed: data.walletUsed ?? p.walletUsed ?? 0,
    total: data.total ?? p.total ?? 0,
  };
}

export async function previewOrder(payload: OrderPreviewPayload = {}) {
  const { data } = await api.post('/orders/preview', payload);
  return normalizePreview(data);
}

export async function returnOrder(id: string, reason?: string) {
  const { data } = await api.put<{ success: boolean; message?: string; order?: ApiOrder }>(
    `/orders/${id}/return`,
    reason ? { reason } : {}
  );
  return data;
}

export async function createOrder(payload: CreateOrderPayload) {
  const { data } = await api.post<{
    success: boolean;
    message?: string;
    order: ApiOrder;
    walletDeducted?: number;
    amountToPay?: number;
  }>('/orders', payload);
  return data;
}

export async function getMyOrders() {
  const { data } = await api.get<{ success: boolean; orders: ApiOrder[] }>('/orders/my');
  return data;
}

export async function getOrderById(id: string) {
  const { data } = await api.get<{ success: boolean; order: ApiOrder }>(`/orders/${id}`);
  return data;
}

export async function cancelOrder(id: string, reason?: string) {
  const { data } = await api.put<{ success: boolean; message?: string; order?: ApiOrder }>(
    `/orders/${id}/cancel`,
    reason ? { reason } : {}
  );
  return data;
}
