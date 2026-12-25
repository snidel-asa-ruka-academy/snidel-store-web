"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { loyaltyApi } from "./loyaltyApi";

export const LOYALTY_KEYS = {
  overview: ["loyalty", "me"] as const,
  transactions: (type: "POINTS" | "CREDIT") => ["loyalty", "tx", type] as const,
};

export function useLoyaltyOverviewQuery(enabled = true) {
  return useQuery({
    queryKey: LOYALTY_KEYS.overview,
    queryFn: loyaltyApi.getOverview,
    enabled,
    staleTime: 30_000,
  });
}

export function useLoyaltyTransactionsQuery(type: "POINTS" | "CREDIT", enabled = true) {
  return useQuery({
    queryKey: LOYALTY_KEYS.transactions(type),
    queryFn: () => loyaltyApi.getTransactions(type),
    enabled,
  });
}

export function useRedeemPointsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (points: number) => loyaltyApi.redeemPoints(points),
    onSuccess: (data) => {
      qc.setQueryData(LOYALTY_KEYS.overview, data);
      void qc.invalidateQueries({ queryKey: ["loyalty", "tx"] });
    },
  });
}
