"use client";

import { useQuery } from "@tanstack/react-query";
import { promotionApi } from "./promotionApi";
import type { PromotionEvaluateItem } from "./types";

export const PROMOTION_QUERY_KEYS = {
  active: ["promotions", "active"] as const,
  evaluate: (items: PromotionEvaluateItem[]) => ["promotions", "evaluate", items] as const,
};

export function useActivePromotionsQuery() {
  return useQuery({
    queryKey: PROMOTION_QUERY_KEYS.active,
    queryFn: () => promotionApi.listActive(),
    staleTime: 60_000,
  });
}

export function usePromotionEvaluateQuery(items: PromotionEvaluateItem[], enabled: boolean) {
  return useQuery({
    queryKey: PROMOTION_QUERY_KEYS.evaluate(items),
    queryFn: () => promotionApi.evaluate(items),
    enabled: enabled && items.length > 0,
    staleTime: 30_000,
  });
}
