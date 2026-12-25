"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchProductReviewSummary, reviewApi } from "./reviewApi";
import type { CreateReviewPayload } from "./types";

export const REVIEW_QUERY_KEYS = {
  summary: (slug: string) => ["reviews", slug] as const,
  aiSummary: (slug: string) => ["reviews", slug, "ai-summary"] as const,
  eligibility: (slug: string) => ["reviews", slug, "eligibility"] as const,
  sizeTwin: (slug: string, heightCm: number, weightKg: number) =>
    ["reviews", slug, "size-twin", heightCm, weightKg] as const,
};

export function useProductReviewsQuery(slug: string) {
  return useQuery({
    queryKey: REVIEW_QUERY_KEYS.summary(slug),
    queryFn: () => reviewApi.fetchProductReviews(slug),
    enabled: Boolean(slug),
  });
}

export function useProductReviewSummaryQuery(slug: string) {
  return useQuery({
    queryKey: REVIEW_QUERY_KEYS.aiSummary(slug),
    queryFn: () => fetchProductReviewSummary(slug),
    enabled: Boolean(slug),
    staleTime: 5 * 60_000,
  });
}

export function useSizeTwinQuery(
  slug: string,
  heightCm: number,
  weightKg: number,
  enabled: boolean,
) {
  return useQuery({
    queryKey: REVIEW_QUERY_KEYS.sizeTwin(slug, heightCm, weightKg),
    queryFn: () => reviewApi.fetchSizeTwin(slug, heightCm, weightKg),
    enabled: Boolean(slug) && enabled,
    staleTime: 60_000,
  });
}

export function useReviewEligibilityQuery(slug: string, enabled: boolean) {
  return useQuery({
    queryKey: REVIEW_QUERY_KEYS.eligibility(slug),
    queryFn: () => reviewApi.fetchReviewEligibility(slug),
    enabled: Boolean(slug) && enabled,
  });
}

export function useCreateReviewMutation(slug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateReviewPayload) => reviewApi.createProductReview(slug, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: REVIEW_QUERY_KEYS.summary(slug) });
      void qc.invalidateQueries({ queryKey: REVIEW_QUERY_KEYS.eligibility(slug) });
    },
  });
}
