"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notificationApi";

export const NOTIFICATION_QUERY_KEYS = {
  list: ["notifications", "list"] as const,
};

export function useNotificationsQuery(enabled: boolean) {
  return useQuery({
    queryKey: NOTIFICATION_QUERY_KEYS.list,
    queryFn: fetchNotifications,
    enabled,
  });
}

export function useMarkNotificationReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) => markNotificationRead(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: NOTIFICATION_QUERY_KEYS.list });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: NOTIFICATION_QUERY_KEYS.list });
    },
  });
}
