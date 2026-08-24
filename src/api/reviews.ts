import api from '@/api/client';
import type { ProductReview, ReviewSummary } from '@/api/types';

export async function getProductReviews(productId: string) {
  const { data } = await api.get<{
    success: boolean;
    reviews?: ProductReview[];
    data?: ProductReview[];
  }>(`/reviews/${productId}`);
  return data.reviews || data.data || [];
}

export async function getReviewSummary(productId: string) {
  const { data } = await api.get<ReviewSummary & { success?: boolean; summary?: ReviewSummary }>(
    `/reviews/${productId}/summary`
  );
  return data.summary || data;
}

export async function createReview(payload: { productId: string; rating: number; comment?: string }) {
  const { data } = await api.post<{ success: boolean; message?: string; review?: ProductReview }>(
    '/reviews',
    payload
  );
  return data;
}

export async function deleteReview(id: string) {
  const { data } = await api.delete<{ success: boolean; message?: string }>(`/reviews/${id}`);
  return data;
}
