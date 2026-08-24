import api from '@/api/client';

export type RazorpayOrder = {
  success: boolean;
  key?: string;
  keyId?: string;
  key_id?: string;
  orderId?: string;
  razorpayOrderId?: string;
  razorpay_order_id?: string;
  amount?: number;
  currency?: string;
  checkoutUrl?: string;
  order?: {
    id?: string;
    amount?: number;
    currency?: string;
  };
};

export type RazorpaySession = {
  key: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  checkoutUrl?: string;
};

export type RazorpayVerifyPayload = {
  orderId: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
};

function pickString(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function pickNumber(...values: unknown[]) {
  for (const value of values) {
    const n = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 0;
}

export function toPaise(amount: number, fallbackRupees?: number) {
  if (fallbackRupees && fallbackRupees > 0) {
    if (Math.abs(amount - fallbackRupees) < 1) return Math.round(fallbackRupees * 100);
    if (Math.abs(amount / 100 - fallbackRupees) < 1) return Math.round(amount);
    if (amount >= fallbackRupees * 50) return Math.round(amount);
  }
  return amount >= 1000 ? Math.round(amount) : Math.round(amount * 100);
}

export function normalizeRazorpayOrder(
  data: RazorpayOrder & Record<string, unknown>,
  fallbackRupees?: number
): RazorpaySession {
  const nested = (data.order || (data as { data?: RazorpayOrder['order'] }).data || {}) as
    | (RazorpayOrder['order'] & Record<string, unknown>)
    | Record<string, unknown>;
  const key = pickString(
    data.key,
    data.keyId,
    data.key_id,
    nested?.key,
    nested?.key_id,
    process.env.EXPO_PUBLIC_RAZORPAY_KEY
  );
  const nestedId = pickString(nested?.id, nested?.order_id);
  const maybeOrderId = pickString(data.orderId);
  const razorpayOrderId = pickString(
    data.razorpayOrderId,
    data.razorpay_order_id,
    nestedId.startsWith('order_') ? nestedId : '',
    maybeOrderId.startsWith('order_') ? maybeOrderId : '',
    nestedId,
    maybeOrderId
  );
  const amount = pickNumber(data.amount, nested?.amount);
  const currency = pickString(data.currency, nested?.currency) || 'INR';
  const checkoutUrl = pickString(data.checkoutUrl, nested?.checkoutUrl);

  if (!key || !razorpayOrderId) {
    throw new Error('Razorpay session is missing key or order id');
  }

  return {
    key,
    razorpayOrderId,
    amountPaise: toPaise(amount || fallbackRupees || 0, fallbackRupees),
    currency,
    checkoutUrl: checkoutUrl || undefined,
  };
}

export async function createRazorpayPayment(orderId: string) {
  const { data } = await api.post<RazorpayOrder>('/payments/razorpay', { orderId });
  return data;
}

export async function createRazorpaySession(orderId: string, fallbackRupees?: number) {
  const data = await createRazorpayPayment(orderId);
  return normalizeRazorpayOrder(data as RazorpayOrder & Record<string, unknown>, fallbackRupees);
}

export async function verifyPayment(payload: RazorpayVerifyPayload) {
  const { data } = await api.post<{ success: boolean; message?: string }>('/payments/verify', payload);
  return data;
}
