import { apiClient } from "@/lib/apiClient";
import type { OrderStatus, PaymentStatus } from "@/types/api";

export interface RealtimeTicket {
  ticket: string;
  expiresAt: string;
}

export interface PaymentUpdateEvent {
  orderCode: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  amount: number;
  fullyPaid: boolean;
  updatedAt: string;
}

export interface OrderUpdateEvent {
  orderCode: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  updatedAt: string;
}

export function getApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://snidel-store-api.onrender.com";
  return raw.replace(/\/+$/, "");
}

export function requestMemberRealtimeTicket(orderCode: string): Promise<RealtimeTicket> {
  return apiClient.post<RealtimeTicket>(
    `/api/v1/realtime/orders/${encodeURIComponent(orderCode)}/ticket`,
    {},
  );
}

export function requestGuestRealtimeTicket(payload: {
  orderCode: string;
  contact: string;
}): Promise<RealtimeTicket> {
  return apiClient.post<RealtimeTicket>("/api/v1/orders/guest/realtime-ticket", payload, {
    skipAuth: true,
  });
}

export function buildOrderStreamUrl(orderCode: string, ticket: string): string {
  return `${getApiBaseUrl()}/api/v1/realtime/orders/${encodeURIComponent(orderCode)}/stream?ticket=${encodeURIComponent(ticket)}`;
}
