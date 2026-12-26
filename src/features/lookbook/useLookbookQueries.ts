"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createLookbook,
  deleteLookbook,
  fetchMyLookbooks,
  fetchSharedLookbook,
} from "./lookbookApi";
import type { CreateLookbookRequest, LookbookResponse } from "./types";

export const LOOKBOOK_QUERY_KEYS = {
  shared: (shareSlug: string) => ["lookbooks", "shared", shareSlug] as const,
  mine: ["lookbooks", "me"] as const,
};

export function useSharedLookbookQuery(shareSlug: string | undefined) {
  return useQuery({
    queryKey: LOOKBOOK_QUERY_KEYS.shared(shareSlug ?? ""),
    queryFn: () => fetchSharedLookbook(shareSlug ?? ""),
    enabled: Boolean(shareSlug),
  });
}

export function useMyLookbooksQuery(enabled = true) {
  return useQuery({
    queryKey: LOOKBOOK_QUERY_KEYS.mine,
    queryFn: fetchMyLookbooks,
    enabled,
  });
}

export function useCreateLookbookMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateLookbookRequest) => createLookbook(payload),
    onSuccess: (created) => {
      qc.setQueryData(LOOKBOOK_QUERY_KEYS.shared(created.shareSlug), created);
      void qc.invalidateQueries({ queryKey: LOOKBOOK_QUERY_KEYS.mine });
    },
  });
}

export function useDeleteLookbookMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteLookbook(id),
    onSuccess: (_data, id) => {
      qc.setQueryData<LookbookResponse[]>(LOOKBOOK_QUERY_KEYS.mine, (prev) =>
        prev ? prev.filter((item) => item.id !== id) : prev,
      );
      void qc.invalidateQueries({ queryKey: LOOKBOOK_QUERY_KEYS.mine });
    },
  });
}
