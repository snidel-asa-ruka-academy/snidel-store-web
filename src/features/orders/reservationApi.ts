import { apiClient } from "@/lib/apiClient";

export interface ReservationItemInput {
  variantId: number;
  quantity: number;
}

export interface CreateReservationRequest {
  checkoutSessionKey: string;
  items: ReservationItemInput[];
}

export interface ReservationItemResult {
  variantId: number;
  reservedQty: number;
  availableAfter: number;
}

export interface ReservationCreated {
  reservationToken: string;
  expiresAt: string;
  ttlSeconds: number;
  items: ReservationItemResult[];
}

export type ReservationStatus = "ACTIVE" | "CONSUMED" | "RELEASED" | "EXPIRED" | string;

export interface ReservationState {
  reservationToken: string;
  status: ReservationStatus;
  expiresAt: string;
  remainingSeconds: number;
}

export function createReservation(payload: CreateReservationRequest): Promise<ReservationCreated> {
  return apiClient.post<ReservationCreated>("/api/v1/reservations", payload, {
    skipAuth: true,
  });
}

export function getReservation(token: string): Promise<ReservationState> {
  return apiClient.get<ReservationState>(
    `/api/v1/reservations/${encodeURIComponent(token)}`,
    { skipAuth: true },
  );
}

export function releaseReservation(token: string): Promise<void> {
  return apiClient.delete<void>(`/api/v1/reservations/${encodeURIComponent(token)}`, {
    skipAuth: true,
  });
}
