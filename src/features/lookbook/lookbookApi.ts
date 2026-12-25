import { apiClient } from "@/lib/apiClient";
import type {
  CreateLookbookRequest,
  LookbookReferralResponse,
  LookbookResponse,
} from "./types";

export function fetchSharedLookbook(shareSlug: string): Promise<LookbookResponse> {
  return apiClient.get<LookbookResponse>(
    `/api/v1/lookbooks/${encodeURIComponent(shareSlug)}`,
    { skipAuth: true },
  );
}

export function fetchMyLookbooks(): Promise<LookbookResponse[]> {
  return apiClient.get<LookbookResponse[]>("/api/v1/lookbooks/me");
}

export function createLookbook(payload: CreateLookbookRequest): Promise<LookbookResponse> {
  return apiClient.post<LookbookResponse>("/api/v1/lookbooks", payload);
}

export function deleteLookbook(id: number): Promise<void> {
  return apiClient.delete<void>(`/api/v1/lookbooks/${id}`);
}

export interface RecordLookbookReferralRequest {
  shareSlug: string;
  orderCode: string;
}

export function recordLookbookReferral(
  payload: RecordLookbookReferralRequest,
): Promise<LookbookReferralResponse> {
  return apiClient.post<LookbookReferralResponse>("/api/v1/lookbooks/referrals", payload);
}
