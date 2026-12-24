import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addClosetItem, deleteClosetItem, fetchClosetMatches, fetchClosetOverview } from "./closetApi";
import type { ClosetMatchResponse, ClosetOverviewResponse, CreateClosetItemPayload } from "./types";

export const CLOSET_QUERY_KEYS = {
  overview: ["closet"] as const,
  matches: (productSlug: string) => ["closet", "matches", productSlug] as const,
};

export function useClosetOverviewQuery(enabled: boolean) {
  return useQuery({
    queryKey: CLOSET_QUERY_KEYS.overview,
    queryFn: fetchClosetOverview,
    enabled,
  });
}

export function useAddClosetItemMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateClosetItemPayload) => addClosetItem(payload),
    onSuccess: (created) => {
      qc.setQueryData<ClosetOverviewResponse>(CLOSET_QUERY_KEYS.overview, (prev) =>
        prev ? { ...prev, customItems: [created, ...prev.customItems] } : prev,
      );
      void qc.invalidateQueries({ queryKey: CLOSET_QUERY_KEYS.overview });
    },
  });
}

export function useDeleteClosetItemMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteClosetItem(id),
    onSuccess: (_data, id) => {
      qc.setQueryData<ClosetOverviewResponse>(CLOSET_QUERY_KEYS.overview, (prev) =>
        prev
          ? { ...prev, customItems: prev.customItems.filter((item) => item.id !== id) }
          : prev,
      );
      void qc.invalidateQueries({ queryKey: CLOSET_QUERY_KEYS.overview });
    },
  });
}

export function useClosetMatchesQuery(productSlug: string | undefined, enabled: boolean) {
  return useQuery<ClosetMatchResponse>({
    queryKey: CLOSET_QUERY_KEYS.matches(productSlug ?? ""),
    queryFn: () => fetchClosetMatches(productSlug!),
    enabled: enabled && Boolean(productSlug),
  });
}
