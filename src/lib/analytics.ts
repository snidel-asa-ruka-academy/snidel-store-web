import { getApiBaseUrl } from "@/features/orders/realtimeApi";

export type AnalyticsEventType =
  | "VIEW_PDP"
  | "USE_SIZE_TWIN"
  | "USE_TRYON"
  | "USE_PERSONAL_COLOR"
  | "USE_AI_STYLIST"
  | "STYLIST_ACTION_CONFIRMED"
  | "ADD_TO_CART"
  | "CHECKOUT_START";

interface QueuedEvent {
  sessionId: string;
  eventType: AnalyticsEventType;
  productId?: number | null;
  orderCode?: string | null;
  platform: "WEB";
  metadata?: Record<string, string | number | boolean>;
}

const SESSION_KEY = "snidel_analytics_sid";
const FLUSH_INTERVAL_MS = 5_000;
const MAX_BATCH = 20;

let queue: QueuedEvent[] = [];
let flushTimer: number | null = null;
let listenersAttached = false;

function getSessionId(): string {
  try {
    const existing = window.localStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const sid =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `sid-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(SESSION_KEY, sid);
    return sid;
  } catch {
    return "ephemeral-session";
  }
}

export function flushAnalytics(useBeacon = false): void {
  if (typeof window === "undefined" || queue.length === 0) return;
  const batch = queue.splice(0, MAX_BATCH);
  const url = `${getApiBaseUrl()}/api/v1/events/batch`;
  const payload = JSON.stringify({ events: batch });

  if (useBeacon && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    try {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon(url, blob);
      return;
    } catch {
      // Fallback to fetch below.
    }
  }

  void fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => undefined);
}

export function trackEvent(
  eventType: AnalyticsEventType,
  opts?: { productId?: number | null; metadata?: Record<string, string | number | boolean> },
): void {
  if (typeof window === "undefined") return;
  if (!listenersAttached) {
    listenersAttached = true;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flushAnalytics(true);
    });
  }
  queue.push({
    sessionId: getSessionId(),
    eventType,
    productId: opts?.productId ?? null,
    platform: "WEB",
    metadata: opts?.metadata,
  });
  if (queue.length >= MAX_BATCH) {
    flushAnalytics(false);
    return;
  }
  if (flushTimer === null) {
    flushTimer = window.setTimeout(() => {
      flushTimer = null;
      flushAnalytics(false);
    }, FLUSH_INTERVAL_MS);
  }
}
