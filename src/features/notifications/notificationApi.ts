import { apiClient } from "@/lib/apiClient";
import type { StoreNotification } from "./types";

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value : undefined;
}

/**
 * The backend notification payload may vary slightly (message/body/content,
 * read/isRead); normalize to the UI-facing shape.
 */
export function normalizeNotification(raw: unknown): StoreNotification {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = r.id;
  return {
    id: typeof id === "number" || typeof id === "string" ? id : "",
    type: optionalString(r.type),
    title: optionalString(r.title),
    message: optionalString(r.message) ?? optionalString(r.body) ?? optionalString(r.content) ?? "",
    read: r.read === true || r.isRead === true,
    createdAt: typeof r.createdAt === "string" ? r.createdAt : "",
    link: optionalString(r.link) ?? optionalString(r.url) ?? null,
  };
}

/** GET /api/v1/notifications?page=0&size=15 — accepts a page envelope or a bare array. */
export async function fetchNotifications(): Promise<StoreNotification[]> {
  const payload = await apiClient.get<unknown>(
    "/api/v1/notifications?page=0&size=15",
  );
  if (Array.isArray(payload)) {
    return payload.map(normalizeNotification);
  }
  const items = (payload as { items?: unknown[] } | null)?.items;
  return Array.isArray(items) ? items.map(normalizeNotification) : [];
}

/** PATCH /api/v1/notifications/:id/read */
export function markNotificationRead(id: number | string): Promise<void> {
  return apiClient.patch<void>(`/api/v1/notifications/${encodeURIComponent(String(id))}/read`);
}

/** PATCH /api/v1/notifications/read-all */
export function markAllNotificationsRead(): Promise<void> {
  return apiClient.patch<void>("/api/v1/notifications/read-all");
}
