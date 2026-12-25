import { apiClient } from "@/lib/apiClient";
import type {
  ClaimGiftRequest,
  CreateGiftRequest,
  GiftCard,
  GiftCreated,
  SentGift,
} from "./types";

export function createGift(payload: CreateGiftRequest): Promise<GiftCreated> {
  return apiClient.post<GiftCreated>("/api/v1/gifts", payload);
}

/** Public endpoint: recipient opens the gift link without signing in. */
export function fetchGiftCard(token: string): Promise<GiftCard> {
  return apiClient.get<GiftCard>(`/api/v1/gifts/${encodeURIComponent(token)}`, {
    skipAuth: true,
  });
}

/** Public endpoint: recipient claims the gift without signing in. */
export function claimGift(token: string, payload: ClaimGiftRequest): Promise<GiftCard> {
  return apiClient.post<GiftCard>(
    `/api/v1/gifts/${encodeURIComponent(token)}/claim`,
    payload,
    { skipAuth: true },
  );
}

/** Authenticated endpoint: gifts sent by the current member, newest first. */
export function fetchMyGifts(): Promise<SentGift[]> {
  return apiClient.get<SentGift[]>("/api/v1/gifts/me");
}
