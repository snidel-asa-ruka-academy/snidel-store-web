import { apiClient } from "@/lib/apiClient";
import type { PromotionEvaluateItem, PromotionEvaluateResponse } from "./types";

export const promotionApi = {
  evaluate: (items: PromotionEvaluateItem[]) =>
    apiClient.post<PromotionEvaluateResponse>(
      "/api/v1/promotions/evaluate",
      { items },
      { skipAuth: true },
    ),
};
