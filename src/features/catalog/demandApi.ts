"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/apiClient";

export interface DemandSignals {
  productSlug: string;
  waitingRestockCount: number;
  wishlistCount: number;
}

export function fetchDemandSignals(slug: string): Promise<DemandSignals> {
  return apiClient.get<DemandSignals>(
    `/api/v1/products/${encodeURIComponent(slug)}/demand-signals`,
    { skipAuth: true },
  );
}

export const DEMAND_SIGNALS_QUERY_KEY = (slug: string) =>
  ["catalog", "demand-signals", slug] as const;

/** Silent by design: callers render nothing while pending, on 404, or on failure. */
export function useDemandSignalsQuery(slug: string | undefined) {
  return useQuery({
    queryKey: DEMAND_SIGNALS_QUERY_KEY(slug ?? ""),
    queryFn: () => fetchDemandSignals(slug ?? ""),
    enabled: Boolean(slug),
    staleTime: 60_000,
    retry: false,
  });
}
