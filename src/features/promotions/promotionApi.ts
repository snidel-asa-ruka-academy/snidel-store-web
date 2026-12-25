import { apiClient } from "@/lib/apiClient";
import type { PromotionEvaluateItem, PromotionEvaluateResponse, PromotionRule } from "./types";

export const promotionApi = {
  listActive: () =>
    apiClient.get<PromotionRule[]>("/api/v1/promotions/active", { skipAuth: true }),
  evaluate: (items: PromotionEvaluateItem[]) =>
    apiClient.post<PromotionEvaluateResponse>(
      "/api/v1/promotions/evaluate",
      { items },
      { skipAuth: true },
    ),
};
