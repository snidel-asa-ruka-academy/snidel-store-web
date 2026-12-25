"use client";

import { useMemo } from "react";
import { formatVnd } from "@/lib/format";
import { useActiveVouchersQuery } from "./useVoucherQueries";
import type { ActiveVoucher } from "./voucherApi";
import { voucherBenefitLabel } from "./voucherLabels";

export interface VoucherTeaserProps {
  subtotal: number;
  className?: string;
}

function pickUpcoming(vouchers: ActiveVoucher[]): ActiveVoucher | undefined {
  return vouchers
    .filter((v) => !v.eligible && v.shortfall > 0)
    .sort((a, b) => a.shortfall - b.shortfall || b.estimatedDiscount - a.estimatedDiscount)[0];
}

function pickEligible(vouchers: ActiveVoucher[]): ActiveVoucher | undefined {
  return vouchers
    .filter((v) => v.eligible)
    .sort((a, b) => b.estimatedDiscount - a.estimatedDiscount)[0];
}

/**
 * Editorial reverse-suggestion banner: nudges the shopper toward the closest
 * voucher they can unlock, or confirms an already-eligible voucher.
 */
export function VoucherTeaser({ subtotal, className = "" }: VoucherTeaserProps) {
  const query = useActiveVouchersQuery(subtotal);

  const { upcoming, eligible } = useMemo(() => {
    const vouchers = query.data ?? [];
    return {
      upcoming: pickUpcoming(vouchers),
      eligible: pickEligible(vouchers),
    };
  }, [query.data]);

  if (subtotal <= 0) return null;

  if (query.isLoading) {
    return (
      <div
        aria-busy="true"
        aria-label="Đang tải gợi ý mã giảm giá"
        className={`rounded-sm border border-[#D4C9BC]/80 bg-[#FAF7F2] px-4 py-3 ${className}`}
      >
        <div className="skeleton-shimmer h-2.5 w-24 rounded-sm bg-[#EAE1D5]" aria-hidden="true" />
        <div
          className="skeleton-shimmer mt-2 h-3.5 w-3/4 rounded-sm bg-[#EAE1D5]"
          aria-hidden="true"
        />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div
        role="alert"
        className={`flex items-center justify-between gap-3 rounded-sm border border-[#D4C9BC]/80 bg-[#FAF7F2] px-4 py-3 ${className}`}
      >
        <p className="text-xs text-[#7A6658]">Không lấy được gợi ý mã giảm giá.</p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="shrink-0 cursor-pointer text-xs font-medium text-[#1F1B1A] underline underline-offset-4 hover:text-[#7A6658] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
        >
          Thử lại
        </button>
      </div>
    );
  }

  if (!query.data || query.data.length === 0) {
    return (
      <div
        className={`rounded-sm border border-[#D4C9BC]/80 bg-[#FAF7F2] px-4 py-3 ${className}`}
      >
        <p className="text-xs text-[#7A6658]">Hiện chưa có mã giảm giá khả dụng.</p>
      </div>
    );
  }

  if (upcoming) {
    return (
      <div
        className={`rounded-sm border border-[#D4C9BC]/80 border-l-2 border-l-[#C7929B] bg-[#FAF7F2] px-4 py-3 ${className}`}
      >
        <p className="text-[10px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
          Gợi ý mã giảm giá
        </p>
        <p className="mt-1 text-sm leading-snug text-[#1F1B1A]">
          Thêm{" "}
          <span className="font-semibold tabular-nums">{formatVnd(upcoming.shortfall)}</span> để
          dùng mã{" "}
          <span className="font-semibold tracking-[0.04em]">{upcoming.code}</span> (
          {voucherBenefitLabel(upcoming)})
        </p>
      </div>
    );
  }

  if (eligible) {
    return (
      <div
        className={`rounded-sm border border-[#D4C9BC]/80 border-l-2 border-l-[#5B7A67] bg-[#FAF7F2] px-4 py-3 ${className}`}
      >
        <p className="text-[10px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
          Gợi ý mã giảm giá
        </p>
        <p className="mt-1 text-sm leading-snug text-[#1F1B1A]">
          Đơn hàng đủ điều kiện dùng mã{" "}
          <span className="font-semibold tracking-[0.04em]">{eligible.code}</span> (
          {voucherBenefitLabel(eligible)})
        </p>
      </div>
    );
  }

  return (
    <div className={`rounded-sm border border-[#D4C9BC]/80 bg-[#FAF7F2] px-4 py-3 ${className}`}>
      <p className="text-xs text-[#7A6658]">Chưa có mã giảm giá phù hợp cho đơn này.</p>
    </div>
  );
}
