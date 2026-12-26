"use client";

import { useState, type KeyboardEvent } from "react";
import { Check, Lock } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { formatVnd } from "@/lib/format";
import { useActiveVouchersQuery } from "@/features/voucher/useVoucherQueries";
import type { ActiveVoucher, VoucherPreview } from "@/features/voucher/voucherApi";
import { voucherBenefitLabel } from "@/features/voucher/voucherLabels";
import { VoucherTeaser } from "@/features/voucher/VoucherTeaser";

export interface VoucherSectionProps {
  subtotal: number;
  appliedCode: string | null;
  preview: VoucherPreview | null;
  isChecking: boolean;
  previewError: string | null;
  submitError: string | null;
  onApply: (code: string) => void;
  onClear: () => void;
}

export function VoucherSection({
  subtotal,
  appliedCode,
  preview,
  isChecking,
  previewError,
  submitError,
  onApply,
  onClear,
}: VoucherSectionProps) {
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const activeQuery = useActiveVouchersQuery(subtotal);

  const apply = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      setInputError("Vui lòng nhập mã giảm giá.");
      return;
    }
    setInputError(null);
    setInput(code);
    onApply(code);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      apply(input);
    }
  };

  const handleClear = () => {
    setInput("");
    setInputError(null);
    onClear();
  };

  const handlePick = (voucher: ActiveVoucher) => {
    if (!voucher.eligible) return;
    apply(voucher.code);
  };

  const errorMessage = inputError ?? previewError ?? submitError;

  return (
    <div>
      <VoucherTeaser subtotal={subtotal} className="mb-4" />

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="min-w-0 flex-1">
          <Input
            aria-label="Mã giảm giá"
            placeholder="Nhập mã giảm giá, ví dụ SNIDEL200"
            autoComplete="off"
            autoCapitalize="characters"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (inputError) setInputError(null);
            }}
            onKeyDown={handleKeyDown}
          />
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            variant="secondary"
            onClick={() => apply(input)}
            disabled={isChecking}
            className="flex-1 sm:flex-none"
          >
            Áp dụng
          </Button>
          {appliedCode ? (
            <Button variant="ghost" onClick={handleClear} className="flex-1 sm:flex-none">
              Bỏ mã
            </Button>
          ) : null}
        </div>
      </div>

      {isChecking && appliedCode ? (
        <p role="status" className="mt-2 text-xs text-[#7A6658]">
          Đang kiểm tra mã {appliedCode}…
        </p>
      ) : null}

      {appliedCode && preview && !isChecking ? (
        <div className="mt-3 flex items-start justify-between gap-3 rounded-sm border border-[#5B7A67]/50 bg-[#5B7A67]/10 px-3.5 py-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[#1F1B1A]">
              <Check className="h-4 w-4 shrink-0 text-[#5B7A67]" aria-hidden="true" />
              <span className="tracking-[0.04em]">{preview.code}</span>
              <span className="font-normal text-[#7A6658]">· {preview.title}</span>
            </p>
            <p className="mt-1 text-xs text-[#1F1B1A]">
              {preview.discountType === "FREESHIP"
                ? preview.shippingDiscount > 0
                  ? `Miễn phí vận chuyển — giảm ${formatVnd(preview.shippingDiscount)}`
                  : "Miễn phí vận chuyển"
                : `Giảm ${formatVnd(preview.discountAmount)}`}
            </p>
          </div>
        </div>
      ) : null}

      {errorMessage ? (
        <p role="alert" className="mt-2 text-xs text-[#9F2D37]">
          {errorMessage}
        </p>
      ) : null}

      <div className="mt-5">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
          Mã đang hoạt động
        </p>

        {activeQuery.isLoading ? (
          <div
            aria-busy="true"
            aria-label="Đang tải mã giảm giá"
            className="mt-2.5 space-y-2"
          >
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="skeleton-shimmer h-14 w-full rounded-sm bg-[#EAE1D5]"
                aria-hidden="true"
              />
            ))}
          </div>
        ) : activeQuery.isError ? (
          <div role="alert" className="mt-2.5 flex items-center justify-between gap-3">
            <p className="text-xs text-[#7A6658]">Không lấy được danh sách mã giảm giá.</p>
            <button
              type="button"
              onClick={() => void activeQuery.refetch()}
              className="shrink-0 cursor-pointer text-xs font-medium text-[#1F1B1A] underline underline-offset-4 hover:text-[#7A6658] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
            >
              Thử lại
            </button>
          </div>
        ) : !activeQuery.data || activeQuery.data.length === 0 ? (
          <p className="mt-2.5 text-xs text-[#7A6658]">Hiện chưa có mã giảm giá khả dụng.</p>
        ) : (
          <ul className="mt-2.5 grid gap-2">
            {activeQuery.data.map((voucher) => {
              const isApplied = appliedCode === voucher.code;
              return (
                <li key={voucher.id}>
                  <button
                    type="button"
                    disabled={!voucher.eligible}
                    aria-pressed={isApplied}
                    onClick={() => handlePick(voucher)}
                    className={`flex w-full items-start justify-between gap-3 rounded-sm border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                      isApplied
                        ? "border-[#1F1B1A] bg-[#FAF7F2]"
                        : voucher.eligible
                          ? "cursor-pointer border-[#D4C9BC] bg-white hover:border-[#1F1B1A]"
                          : "cursor-not-allowed border-[#D4C9BC]/70 bg-[#F3EDE4] opacity-75"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-semibold tracking-[0.04em] text-[#1F1B1A]">
                          {voucher.code}
                        </span>
                        {!voucher.eligible ? (
                          <Lock className="h-3.5 w-3.5 text-[#7A6658]" aria-hidden="true" />
                        ) : null}
                        {isApplied ? (
                          <Check className="h-3.5 w-3.5 text-[#5B7A67]" aria-hidden="true" />
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-xs text-[#7A6658]">
                        {voucher.title}
                        {voucher.description ? ` · ${voucher.description}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-xs">
                      {voucher.eligible ? (
                        <span className="font-medium text-[#5B7A67]">
                          {voucherBenefitLabel(voucher)}
                        </span>
                      ) : (
                        <span className="text-[#7A6658]">
                          Thêm{" "}
                          <span className="font-semibold text-[#1F1B1A] tabular-nums">
                            {formatVnd(voucher.shortfall)}
                          </span>
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
