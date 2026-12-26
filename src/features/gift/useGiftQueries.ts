"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { claimGift, createGift, fetchGiftCard, fetchMyGifts } from "./giftApi";
import type { ClaimGiftRequest, CreateGiftRequest, GiftCard } from "./types";

export const GIFT_QUERY_KEYS = {
  card: (token: string) => ["gifts", "card", token] as const,
  mine: ["gifts", "me"] as const,
};

function isGiftCard(value: unknown): value is GiftCard {
  return (
    typeof value === "object" &&
    value !== null &&
    "giftToken" in value &&
    "availableVariants" in value
  );
}

export function useGiftCardQuery(token: string | undefined) {
  return useQuery({
    queryKey: GIFT_QUERY_KEYS.card(token ?? ""),
    queryFn: () => fetchGiftCard(token ?? ""),
    enabled: Boolean(token),
    retry: (failureCount, error) => {
      const status =
        typeof error === "object" && error !== null && "status" in error
          ? (error as { status?: number }).status
          : undefined;
      if (status === 404) return false;
      return failureCount < 1;
    },
  });
}

export function useCreateGiftMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateGiftRequest) => createGift(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: GIFT_QUERY_KEYS.mine });
    },
  });
}

export function useClaimGiftMutation(token: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ClaimGiftRequest) => claimGift(token, payload),
    onSuccess: (result) => {
      if (isGiftCard(result)) {
        qc.setQueryData(GIFT_QUERY_KEYS.card(token), result);
      } else {
        void qc.invalidateQueries({ queryKey: GIFT_QUERY_KEYS.card(token) });
      }
      void qc.invalidateQueries({ queryKey: GIFT_QUERY_KEYS.mine });
    },
  });
}

export function useMyGiftsQuery(enabled = true) {
  return useQuery({
    queryKey: GIFT_QUERY_KEYS.mine,
    queryFn: fetchMyGifts,
    enabled,
  });
}
