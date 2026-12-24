import { apiClient } from "@/lib/apiClient";

export type VoucherDiscountType = "PERCENT" | "FIXED" | "FREESHIP";

export interface ActiveVoucher {
  id: number;
  code: string;
  title: string;
  description?: string | null;
  discountType: VoucherDiscountType;
  discountValue: number;
  maxDiscount?: number | null;
  minOrderAmount: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  eligible: boolean;
  estimatedDiscount: number;
  shortfall: number;
}

export interface VoucherPreviewRequest {
  code: string;
  subtotal: number;
  shippingFee?: number;
}

export interface VoucherPreview {
  valid: boolean;
  code: string;
  title: string;
  discountType: VoucherDiscountType;
  discountAmount: number;
  shippingDiscount: number;
  reason: string | null;
  minOrderAmount: number;
  shortfall: number;
}

/**
 * Mirrors the shipping constants used by the backend OrderPlacementService so
 * the FREESHIP preview can show the actual shipping discount before order
 * placement (the order endpoint still recomputes everything server-side).
 */
export const BACKEND_FREE_SHIPPING_THRESHOLD = 2_000_000;
export const ESTIMATED_STANDARD_SHIPPING_FEE = 30_000;

export function estimateShippingFee(subtotal: number): number {
  return subtotal >= BACKEND_FREE_SHIPPING_THRESHOLD ? 0 : ESTIMATED_STANDARD_SHIPPING_FEE;
}

export const voucherApi = {
  fetchActiveVouchers: (subtotal: number) =>
    apiClient.get<ActiveVoucher[]>(
      `/api/v1/vouchers/active?subtotal=${encodeURIComponent(String(Math.max(0, Math.round(subtotal))))}`,
      { skipAuth: true },
    ),

  previewVoucher: (body: VoucherPreviewRequest) =>
    apiClient.post<VoucherPreview>("/api/v1/vouchers/preview", body, { skipAuth: true }),
};
