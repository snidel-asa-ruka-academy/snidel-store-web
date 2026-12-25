"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addClosetItem,
  createCalendarEntry,
  deleteCalendarEntry,
  deleteClosetItem,
  fetchClosetCalendar,
  fetchClosetMatches,
  fetchClosetOverview,
  fetchWearStats,
  recordClosetWear,
  toggleCalendarWorn,
} from "./closetApi";
import type {
  CalendarEntry,
  ClosetItemSource,
  ClosetMatchResponse,
  ClosetOverviewResponse,
  CreateCalendarEntryPayload,
  CreateClosetItemPayload,
  WearStat,
} from "./types";

export const CLOSET_QUERY_KEYS = {
  overview: ["closet"] as const,
  matches: (productSlug: string) => ["closet", "matches", productSlug] as const,
  wearStats: ["closet", "wear-stats"] as const,
  calendar: (from: string, to: string) => ["closet", "calendar", from, to] as const,
  calendarRoot: ["closet", "calendar"] as const,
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

export function useClosetWearStatsQuery(enabled: boolean) {
  return useQuery<WearStat[]>({
    queryKey: CLOSET_QUERY_KEYS.wearStats,
    queryFn: fetchWearStats,
    enabled,
  });
}

export function useRecordClosetWearMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemSource, itemRefId }: { itemSource: ClosetItemSource; itemRefId: number }) =>
      recordClosetWear(itemSource, itemRefId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CLOSET_QUERY_KEYS.wearStats });
    },
  });
}

export function useClosetCalendarQuery(from: string, to: string, enabled: boolean) {
  return useQuery<CalendarEntry[]>({
    queryKey: CLOSET_QUERY_KEYS.calendar(from, to),
    queryFn: () => fetchClosetCalendar(from, to),
    enabled: enabled && Boolean(from) && Boolean(to),
  });
}

export function useCreateCalendarEntryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCalendarEntryPayload) => createCalendarEntry(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CLOSET_QUERY_KEYS.calendarRoot });
    },
  });
}

export function useToggleCalendarWornMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, worn }: { id: number; worn: boolean }) => toggleCalendarWorn(id, worn),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CLOSET_QUERY_KEYS.calendarRoot });
    },
  });
}

export function useDeleteCalendarEntryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteCalendarEntry(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CLOSET_QUERY_KEYS.calendarRoot });
    },
  });
}
