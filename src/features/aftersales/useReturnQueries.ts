"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { aftersalesApi } from "./aftersalesApi";
import type { CreateReturnPayload } from "./types";

export const RETURN_QUERY_KEYS = {
  orderReturns: (orderCode: string, contactEmail?: string) =>
    ["returns", orderCode, contactEmail ?? ""] as const,
};

export function useOrderReturnsQuery(
  orderCode: string | undefined,
  contactEmail: string | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: RETURN_QUERY_KEYS.orderReturns(orderCode ?? "", contactEmail),
    queryFn: () => aftersalesApi.fetchOrderReturns(orderCode ?? "", contactEmail),
    enabled: Boolean(orderCode) && enabled,
  });
}

export function useCreateReturnMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateReturnPayload) => aftersalesApi.createReturnRequest(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["returns"] });
    },
  });
}
