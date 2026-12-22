import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { resolveProductImage } from "@/features/catalog";
import type { UnifiedCartItem } from "@/features/cart";
import { formatVnd } from "@/lib/format";

export interface CheckoutSummaryProps {
  items: UnifiedCartItem[];
  subtotal: number;
  /** Shipping fee from the created order response, when known. */
  shippingFee?: number | null;
  total?: number | null;
  isMobileCollapsible?: boolean;
}

function SummaryBody({
  items,
  subtotal,
  shippingFee,
  total,
}: Omit<CheckoutSummaryProps, "isMobileCollapsible">) {
  const resolvedTotal = total ?? (shippingFee != null ? subtotal + shippingFee : subtotal);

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
        <div className="flex justify-between">
          <dt className="text-[#7A6658]">Phí vận chuyển</dt>
          <dd className="tabular-nums">
            {shippingFee == null ? "Tính khi đặt hàng" : formatVnd(shippingFee)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between border-t border-[#D4C9BC]/70 pt-3">
          <dt className="font-semibold text-[#1F1B1A]">Tổng cộng</dt>
          <dd className="text-lg font-semibold text-[#1F1B1A] tabular-nums">
            {formatVnd(resolvedTotal)}
          </dd>
        </div>
      </dl>
      {shippingFee == null ? (
        <p className="mt-2 text-xs text-[#7A6658]">
          Phí vận chuyển cuối cùng sẽ được xác nhận trong đơn hàng sau khi đặt.
        </p>
      ) : null}
    </div>
  );
}

export function CheckoutSummary({
  items,
  subtotal,
  shippingFee,
  total,
  isMobileCollapsible = false,
}: CheckoutSummaryProps) {
  const [expanded, setExpanded] = useState(false);
  const resolvedTotal = total ?? (shippingFee != null ? subtotal + shippingFee : subtotal);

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
            <SummaryBody items={items} subtotal={subtotal} shippingFee={shippingFee} total={total} />
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rounded-sm border border-[#D4C9BC] bg-[#F3EDE4] p-5">
      <h2 className="font-display text-xl text-[#1F1B1A] italic">Đơn hàng của bạn</h2>
      <div className="mt-2">
        <SummaryBody items={items} subtotal={subtotal} shippingFee={shippingFee} total={total} />
      </div>
    </div>
  );
}
