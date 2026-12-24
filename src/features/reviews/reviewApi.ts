import { apiClient } from "@/lib/apiClient";
import type {
  CreateReviewPayload,
  ProductReview,
  ProductReviewsSummary,
  ReviewEligibility,
} from "./types";

export const reviewApi = {
  fetchProductReviews: (slug: string) =>
    apiClient.get<ProductReviewsSummary>(`/api/v1/products/${encodeURIComponent(slug)}/reviews`, {
      skipAuth: true,
    }),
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
