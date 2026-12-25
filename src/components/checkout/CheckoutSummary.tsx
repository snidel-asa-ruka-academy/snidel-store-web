"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { resolveProductImage } from "@/features/catalog";
import type { UnifiedCartItem } from "@/features/cart";
import type { VoucherPreview } from "@/features/voucher";
import { formatVnd } from "@/lib/format";

export interface CheckoutSummaryProps {
  items: UnifiedCartItem[];
  subtotal: number;
  /** Estimated or confirmed shipping fee. */
  shippingFee?: number | null;
  estimatedDays?: string | null;
  total?: number | null;
  /** Validated voucher preview, when a voucher has been applied. */
  voucherPreview?: VoucherPreview | null;
  isMobileCollapsible?: boolean;
  /** Deposit percent (10–100) when the cart contains pre-order items. */
  preorderDepositPercent?: number | null;
}

function resolveSummaryTotal(
  subtotal: number,
  shippingFee: number | null | undefined,
  total: number | null | undefined,
  voucherPreview: VoucherPreview | null | undefined,
): number {
  if (total != null) return total;
  const validVoucher = voucherPreview?.valid ? voucherPreview : null;
  const discountAmount = validVoucher?.discountAmount ?? 0;
  const shippingDiscount = validVoucher?.shippingDiscount ?? 0;
  const effectiveShippingFee =
    shippingFee != null ? Math.max(0, shippingFee - shippingDiscount) : 0;
  return Math.max(0, subtotal + effectiveShippingFee - discountAmount);
}

function SummaryBody({
  items,
  subtotal,
  shippingFee,
  estimatedDays,
  total,
  voucherPreview,
  preorderDepositPercent,
}: Omit<CheckoutSummaryProps, "isMobileCollapsible">) {
  const validVoucher = voucherPreview?.valid ? voucherPreview : null;
  const discountAmount = validVoucher?.discountAmount ?? 0;
  const shippingDiscount = validVoucher?.shippingDiscount ?? 0;
  const isFreeShippingVoucher = validVoucher?.discountType === "FREESHIP";
  const effectiveShippingFee =
    shippingFee != null ? Math.max(0, shippingFee - shippingDiscount) : null;
  const resolvedTotal = resolveSummaryTotal(subtotal, shippingFee, total, voucherPreview);
  const depositPercent =
    preorderDepositPercent != null
      ? Math.min(100, Math.max(10, preorderDepositPercent))
      : null;
  const depositAmount =
    depositPercent != null
      ? Math.min(
          resolvedTotal,
          Math.max(1000, Math.round((subtotal * depositPercent) / 100 / 1000) * 1000),
        )
      : null;
  const remainingAmount =
    depositAmount != null ? Math.max(0, resolvedTotal - depositAmount) : null;

  return (
    <div>
      <ul className="divide-y divide-[#D4C9BC]/60">
        {items.map((item) => (
          <li key={item.key} className="flex items-center gap-3 py-3">
            <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-sm bg-white">
              <img
                src={resolveProductImage(item.productSlug, item.imageUrl ?? undefined)}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              <span className="absolute right-1 bottom-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1F1B1A] px-1 text-[10px] font-semibold text-[#FAF7F2] tabular-nums">
                {item.quantity}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-[#1F1B1A]">{item.productName}</span>
              <span className="block text-xs text-[#7A6658]">
                {item.colorName} · {item.size}
              </span>
            </span>
            <span className="shrink-0 text-sm tabular-nums">{formatVnd(item.lineTotal)}</span>
          </li>
        ))}
      </ul>

      <dl className="mt-2 space-y-2 border-t border-[#D4C9BC]/70 pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-[#7A6658]">Tạm tính</dt>
          <dd className="tabular-nums">{formatVnd(subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-[#7A6658]">
            Phí vận chuyển
            {estimatedDays ? <span className="text-xs"> ({estimatedDays})</span> : null}
          </dt>
          <dd className="tabular-nums">
            {shippingFee == null
              ? isFreeShippingVoucher
                ? "Miễn phí"
                : "Tính khi đặt hàng"
              : effectiveShippingFee === 0
                ? "Miễn phí"
                : formatVnd(effectiveShippingFee ?? 0)}
          </dd>
        </div>
        {validVoucher && discountAmount > 0 ? (
          <div className="flex justify-between">
            <dt className="text-[#7A6658]">
              Giảm giá voucher{" "}
              <span className="text-[11px] font-semibold tracking-[0.04em] text-[#1F1B1A]">
                {validVoucher.code}
              </span>
            </dt>
            <dd className="text-[#5B7A67] tabular-nums">−{formatVnd(discountAmount)}</dd>
          </div>
        ) : null}
        {validVoucher && isFreeShippingVoucher ? (
          <div className="flex justify-between">
            <dt className="text-[#7A6658]">
              Miễn phí vận chuyển{" "}
              <span className="text-[11px] font-semibold tracking-[0.04em] text-[#1F1B1A]">
                {validVoucher.code}
              </span>
            </dt>
            <dd className="text-[#5B7A67] tabular-nums">
              {shippingDiscount > 0 ? `−${formatVnd(shippingDiscount)}` : "Đã áp dụng"}
            </dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between border-t border-[#D4C9BC]/70 pt-3">
          <dt className="font-semibold text-[#1F1B1A]">Tổng cộng</dt>
          <dd className="text-lg font-semibold text-[#1F1B1A] tabular-nums">
            {formatVnd(resolvedTotal)}
          </dd>
        </div>
        {depositAmount != null && remainingAmount != null && depositPercent != null ? (
          <div className="mt-3 space-y-1.5 rounded-sm border border-[#D4C9BC] bg-white/60 px-3 py-2.5 text-xs">
            <p className="text-[10px] font-semibold tracking-[0.16em] text-[#7A6658] uppercase">
              Đặt cọc đơn đặt trước · {depositPercent}%
            </p>
            <div className="flex justify-between gap-3">
              <dt className="text-[#7A6658]">Đặt cọc hôm nay (SePay)</dt>
              <dd className="font-semibold text-[#1F1B1A] tabular-nums">
                {formatVnd(depositAmount)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#7A6658]">Còn lại khi hàng về</dt>
              <dd className="text-[#1F1B1A] tabular-nums">{formatVnd(remainingAmount)}</dd>
            </div>
          </div>
        ) : null}
      </dl>
      {shippingFee == null ? (
        <p className="mt-2 text-xs text-[#7A6658]">
          {isFreeShippingVoucher
            ? `Phí vận chuyển được miễn phí theo mã ${validVoucher?.code ?? ""} và xác nhận khi đặt hàng.`
            : "Phí vận chuyển cuối cùng sẽ được xác nhận trong đơn hàng sau khi đặt."}
        </p>
      ) : null}
    </div>
  );
}

export function CheckoutSummary({
  items,
  subtotal,
  shippingFee,
  estimatedDays,
  total,
  voucherPreview,
  isMobileCollapsible = false,
  preorderDepositPercent = null,
}: CheckoutSummaryProps) {
  const [expanded, setExpanded] = useState(false);
  const resolvedTotal = resolveSummaryTotal(subtotal, shippingFee, total, voucherPreview);

  if (isMobileCollapsible) {
    return (
      <div className="rounded-sm border border-[#D4C9BC] bg-[#F3EDE4]">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
        >
          <span className="text-sm">
            <span className="text-[#7A6658]">Tổng cộng</span>{" "}
            <span className="font-semibold tabular-nums">{formatVnd(resolvedTotal)}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1F1B1A]">
            {expanded ? "Thu gọn" : "Xem chi tiết"}
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </span>
        </button>
        {expanded ? (
          <div className="border-t border-[#D4C9BC]/70 px-4 pb-4">
            <SummaryBody
              items={items}
              subtotal={subtotal}
              shippingFee={shippingFee}
              estimatedDays={estimatedDays}
              total={total}
              voucherPreview={voucherPreview}
              preorderDepositPercent={preorderDepositPercent}
            />
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rounded-sm border border-[#D4C9BC] bg-[#F3EDE4] p-5">
      <h2 className="font-display text-xl text-[#1F1B1A] italic">Đơn hàng của bạn</h2>
      <div className="mt-2">
        <SummaryBody
          items={items}
          subtotal={subtotal}
          shippingFee={shippingFee}
          estimatedDays={estimatedDays}
          total={total}
          voucherPreview={voucherPreview}
          preorderDepositPercent={preorderDepositPercent}
        />
      </div>
    </div>
  );
}
