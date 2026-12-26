"use client";

import { useQuery } from "@tanstack/react-query";
import { voucherApi } from "./voucherApi";

export const VOUCHER_QUERY_KEYS = {
  active: (subtotal: number) => ["vouchers", "active", subtotal] as const,
  preview: (code: string | null, subtotal: number, shippingFee: number) =>
    ["vouchers", "preview", code, subtotal, shippingFee] as const,
};

export function useActiveVouchersQuery(subtotal: number) {
  return useQuery({
    queryKey: VOUCHER_QUERY_KEYS.active(subtotal),
    queryFn: () => voucherApi.fetchActiveVouchers(subtotal),
    enabled: subtotal > 0,
    staleTime: 1000 * 30,
  });
}

export function useVoucherPreviewQuery(
  code: string | null,
  subtotal: number,
  shippingFee: number,
) {
  return useQuery({
    queryKey: VOUCHER_QUERY_KEYS.preview(code, subtotal, shippingFee),
    queryFn: () => voucherApi.previewVoucher({ code: code ?? "", subtotal, shippingFee }),
    enabled: Boolean(code),
    staleTime: 1000 * 30,
    retry: false,
  });
}
