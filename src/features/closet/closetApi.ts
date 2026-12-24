import { apiClient } from "@/lib/apiClient";
import type {
  ClosetItem,
  ClosetMatchResponse,
  ClosetOverviewResponse,
  CreateClosetItemPayload,
} from "./types";

export function fetchClosetOverview(): Promise<ClosetOverviewResponse> {
  return apiClient.get<ClosetOverviewResponse>("/api/v1/closet");
}

export function addClosetItem(payload: CreateClosetItemPayload): Promise<ClosetItem> {
  return apiClient.post<ClosetItem>("/api/v1/closet", payload);
}

export function deleteClosetItem(id: number): Promise<void> {
  return apiClient.delete<void>(`/api/v1/closet/${id}`);
}

export function fetchClosetMatches(productSlug: string): Promise<ClosetMatchResponse> {
  return apiClient.get<ClosetMatchResponse>(
    `/api/v1/closet/matches/${encodeURIComponent(productSlug)}`,
  );
}
