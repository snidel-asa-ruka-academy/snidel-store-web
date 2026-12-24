import { apiClient } from "@/lib/apiClient";
import type { ProductSummary } from "@/types/api";

export type VibeSearchMode = "AI_VIBE" | "KEYWORD_FALLBACK";

export interface VibeSearchItem {
  product: ProductSummary;
  matchScore: number;
  matchReason: string;
  vibeTags: string[];
}

export interface VibeSearchResponse {
  query: string;
  mode: VibeSearchMode;
  summary: string;
  items: VibeSearchItem[];
}

export function searchByVibe(
  q: string,
  limit = 6,
  signal?: AbortSignal,
): Promise<VibeSearchResponse> {
  const params = new URLSearchParams({ q: q.trim(), limit: String(limit) });
  return apiClient.get<VibeSearchResponse>(`/api/v1/products/vibe-search?${params.toString()}`, {
    skipAuth: true,
    signal,
  });
}
