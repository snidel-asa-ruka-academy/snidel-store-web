import { formatVnd } from "@/lib/format";
import type { VoucherDiscountType } from "./voucherApi";

export interface VoucherBenefitSource {
  discountType: VoucherDiscountType;
  discountValue: number;
  maxDiscount?: number | null;
}

/** Human-readable Vietnamese benefit label, e.g. "giảm 200.000 ₫" or "miễn phí vận chuyển". */
export function voucherBenefitLabel(voucher: VoucherBenefitSource): string {
  switch (voucher.discountType) {
    case "PERCENT": {
      const cap =
        voucher.maxDiscount != null && voucher.maxDiscount > 0
          ? ` (tối đa ${formatVnd(voucher.maxDiscount)})`
          : "";
      return `giảm ${voucher.discountValue}%${cap}`;
    }
    case "FIXED":
      return `giảm ${formatVnd(voucher.discountValue)}`;
    case "FREESHIP":
      return "miễn phí vận chuyển";
  }
}
