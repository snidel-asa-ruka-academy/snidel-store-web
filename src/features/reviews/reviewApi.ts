import { apiClient } from "@/lib/apiClient";
import type {
  CreateReviewPayload,
  ProductReview,
  ProductReviewAiSummary,
  ProductReviewsSummary,
  ReviewEligibility,
  SizeTwinResponse,
} from "./types";

export function fetchProductReviewSummary(slug: string): Promise<ProductReviewAiSummary> {
  return apiClient.get<ProductReviewAiSummary>(
    `/api/v1/products/${encodeURIComponent(slug)}/reviews/summary`,
    { skipAuth: true },
  );
}

export const reviewApi = {
  fetchProductReviews: (slug: string) =>
    apiClient.get<ProductReviewsSummary>(`/api/v1/products/${encodeURIComponent(slug)}/reviews`, {
      skipAuth: true,
    }),
  fetchProductReviewSummary,
  fetchSizeTwin: (slug: string, heightCm: number, weightKg: number) =>
    apiClient.get<SizeTwinResponse>(
      `/api/v1/products/${encodeURIComponent(slug)}/size-twin?heightCm=${heightCm}&weightKg=${weightKg}`,
      { skipAuth: true },
    ),
  fetchReviewEligibility: (slug: string) =>
    apiClient.get<ReviewEligibility>(
      `/api/v1/products/${encodeURIComponent(slug)}/reviews/eligibility`,
    ),
  createProductReview: (slug: string, payload: CreateReviewPayload) =>
    apiClient.post<ProductReview>(
      `/api/v1/products/${encodeURIComponent(slug)}/reviews`,
      payload,
    ),
};
