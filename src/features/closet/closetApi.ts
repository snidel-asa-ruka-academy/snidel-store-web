import { apiClient } from "@/lib/apiClient";
import type {
  CalendarEntry,
  ClosetItem,
  ClosetItemSource,
  ClosetMatchResponse,
  ClosetOverviewResponse,
  CreateCalendarEntryPayload,
  CreateClosetItemPayload,
  RecordWearPayload,
  WearStat,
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

export function fetchWearStats(): Promise<WearStat[]> {
  return apiClient.get<WearStat[]>("/api/v1/closet/wear-stats");
}

export function recordClosetWear(itemSource: ClosetItemSource, itemRefId: number): Promise<WearStat> {
  const payload: RecordWearPayload = { itemSource, itemRefId };
  return apiClient.post<WearStat>("/api/v1/closet/wear", payload);
}

export function fetchClosetCalendar(from: string, to: string): Promise<CalendarEntry[]> {
  return apiClient.get<CalendarEntry[]>(
    `/api/v1/closet/calendar?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  );
}

export function createCalendarEntry(payload: CreateCalendarEntryPayload): Promise<unknown> {
  return apiClient.post<unknown>("/api/v1/closet/calendar", payload);
}

export function toggleCalendarWorn(id: number, worn: boolean): Promise<{ id: number; worn: boolean }> {
  return apiClient.patch<{ id: number; worn: boolean }>(`/api/v1/closet/calendar/${id}/worn`, {
    worn,
  });
}

export function deleteCalendarEntry(id: number): Promise<void> {
  return apiClient.delete<void>(`/api/v1/closet/calendar/${id}`);
}
