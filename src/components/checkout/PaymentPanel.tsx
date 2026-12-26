"use client";

import { useCallback, useState } from "react";
import { Check, Copy, QrCode } from "lucide-react";
import { Button } from "@/components/ui";
import { submitSepayCheckoutForm } from "@/features/orders/sepayRedirect";
import { formatVnd } from "@/lib/format";
import type { PaymentSession, PaymentStatus } from "@/types/api";

export interface PaymentCopyField {
  label: string;
  value: string;
}

export interface SePayPaymentDetails {
  qrUrl?: string | null;
  bankName?: string | null;
  accountNumber?: string | null;
  accountName?: string | null;
  transferContent?: string | null;
  amount?: number | null;
}

const PAYMENT_HOSTS = new Set(["pay.sepay.vn", "pay-sandbox.sepay.vn", "qr.sepay.vn", "img.vietqr.io"]);

function isAllowedPaymentHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return PAYMENT_HOSTS.has(host) || host.endsWith(".sepay.vn") || host.endsWith(".vietqr.io");
}

export function validateQrUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:") return null;
    return url.href;
  } catch {
    return null;
  }
}

export function validateCheckoutUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:") return null;
    return isAllowedPaymentHost(url.hostname) ? url.href : null;
  } catch {
    return null;
  }
}

export function extractSePayDetails(
  payment: PaymentSession | null | undefined,
  orderTotal: number,
  orderCode: string,
): SePayPaymentDetails {
  if (!payment) {
    return { amount: orderTotal, transferContent: orderCode };
  }
  const fields = payment.formFields ?? {};
  const pick = (...keys: string[]): string | undefined => {
    for (const key of keys) {
      const value = fields[key];
      if (value && String(value).trim().length > 0) return String(value);
    }
    return undefined;
  };

  const amountRaw = pick("amount", "totalAmount", "sum");
  const parsedAmount = amountRaw ? Number(amountRaw) : Number.NaN;

  const rawQrUrl = pick("qrUrl", "qr_url", "qrCodeUrl", "checkoutUrl") ?? payment.checkoutUrl ?? null;

  return {
    qrUrl: validateQrUrl(rawQrUrl),
    bankName: pick("bankName", "bank_name", "bank"),
    accountNumber: pick("accountNumber", "account_number", "accountNo", "stk"),
    accountName: pick("accountName", "account_name", "beneficiaryName"),
    transferContent: pick("transferContent", "transfer_content", "description", "content") ?? orderCode,
    amount: Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : orderTotal,
  };
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable (permissions/insecure context) — leave value selectable.
    }
  }, [value]);

  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#D4C9BC]/60 py-2.5 last:border-b-0">
      <div className="min-w-0">
        <p className="text-[11px] font-medium tracking-[0.08em] text-[#7A6658] uppercase">
          {label}
        </p>
        <p className="truncate text-sm font-medium text-[#1F1B1A] tabular-nums" title={value}>
          {value}
        </p>
      </div>
      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label={`Sao chép ${label}`}
        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#D4C9BC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F1B1A] transition-colors hover:border-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#2D6A4F]" aria-hidden="true" /> Đã chép
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Chép
          </>
        )}
      </button>
    </div>
  );
}

export interface PaymentPanelProps {
  payment: PaymentSession;
  orderCode: string;
  orderTotal: number;
  paymentStatus: PaymentStatus;
  isPolling: boolean;
  onRetry: () => void;
  isRetrying: boolean;
}

export function PaymentPanel({
  payment,
  orderCode,
  orderTotal,
  paymentStatus,
  isPolling,
  onRetry,
  isRetrying,
}: PaymentPanelProps) {
  const details = extractSePayDetails(payment, orderTotal, orderCode);
  const safeCheckoutUrl = validateCheckoutUrl(payment.checkoutUrl);
  const formFields = payment.formFields ?? {};
  const hasSepayForm =
    Boolean(safeCheckoutUrl) &&
    Object.keys(formFields).length > 0 &&
    paymentStatus !== "PAID";
  const isSandboxCheckout = safeCheckoutUrl
    ? new URL(safeCheckoutUrl).hostname.includes("sandbox")
    : false;
  const amount = details.amount ?? orderTotal;
  const isPaid = paymentStatus === "PAID";
  const needsRetry = paymentStatus === "FAILED" || paymentStatus === "UNPAID";

  const statusText = isPaid
    ? "Thanh toán đã thành công. Đơn hàng sẽ sớm được xác nhận và giao đi."
    : paymentStatus === "FAILED"
      ? "Thanh toán chưa thành công. Vui lòng thử lại thanh toán bên dưới."
      : isPolling
        ? "Đang chờ xác nhận chuyển khoản từ ngân hàng… Trang này tự cập nhật khi thanh toán hoàn tất."
        : "Vui lòng quét mã QR hoặc chuyển khoản theo thông tin bên dưới.";

  const copyFields: PaymentCopyField[] = [
    ...(details.bankName ? [{ label: "Ngân hàng", value: details.bankName }] : []),
    ...(details.accountNumber
      ? [{ label: "Số tài khoản", value: details.accountNumber }]
      : []),
    ...(details.accountName ? [{ label: "Chủ tài khoản", value: details.accountName }] : []),
    { label: "Số tiền", value: formatVnd(amount) },
    {
      label: "Nội dung chuyển khoản",
      value: details.transferContent ?? orderCode,
    },
  ];

  return (
    <section
      aria-label="Thanh toán chuyển khoản SePay"
      className="rounded-sm border border-[#D4C9BC] bg-white p-5 md:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl text-[#1F1B1A] italic">
            Chuyển khoản SePay QR
          </h2>
          <p className="mt-1 text-sm text-[#7A6658]">
            Chuyển đúng số tiền và nội dung bên dưới để hệ thống tự xác nhận thanh toán.
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-[0.06em] uppercase ${
            isPaid
              ? "bg-[#CDE0D5] text-[#2D6A4F]"
              : paymentStatus === "FAILED"
                ? "bg-[#EBC8CF] text-[#9F2D37]"
                : "bg-[#F3EDE4] text-[#7A6658]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              isPaid ? "bg-[#2D6A4F]" : paymentStatus === "FAILED" ? "bg-[#9F2D37]" : "bg-[#7A6658] motion-safe:animate-pulse"
            }`}
          />
          {isPaid ? "Đã thanh toán" : paymentStatus === "FAILED" ? "Thanh toán lỗi" : "Chờ thanh toán"}
        </span>
      </div>

      <div className="mt-5 grid gap-6 sm:grid-cols-[220px_1fr]">
        <div className="mx-auto w-full max-w-[220px] sm:mx-0">
          <div className="flex aspect-square items-center justify-center overflow-hidden rounded-sm border border-[#D4C9BC] bg-white p-3">
            {details.qrUrl ? (
              <img
                src={details.qrUrl}
                alt={`Mã QR thanh toán đơn ${orderCode}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-center text-[#7A6658]">
                <QrCode className="h-16 w-16" aria-hidden="true" />
                <p className="px-2 text-xs leading-relaxed">
                  Mã QR sẽ hiển thị tại đây. Nếu chưa thấy, hãy bấm “Thử lại thanh toán” sau
                  giây lát.
                </p>
              </div>
            )}
          </div>
          <p className="mt-2 text-center text-xs text-[#7A6658]">
            Quét bằng ứng dụng ngân hàng để chuyển khoản nhanh
          </p>
        </div>

        <div>
          <dl>
            {copyFields.map((field) => (
              <CopyRow key={field.label} label={field.label} value={field.value} />
            ))}
          </dl>

          <p role="status" aria-live="polite" className="mt-4 text-sm text-[#7A6658]">
            {statusText}
          </p>

          {needsRetry ? (
            <div className="mt-4">
              <Button variant="secondary" onClick={onRetry} loading={isRetrying}>
                Thử lại thanh toán
              </Button>
            </div>
          ) : null}

          {hasSepayForm && safeCheckoutUrl ? (
            <div className="mt-4">
              <Button
                variant="primary"
                onClick={() => submitSepayCheckoutForm(safeCheckoutUrl, formFields)}
              >
                Mở cổng thanh toán SePay
              </Button>
              <p className="mt-2 text-xs text-[#7A6658]">
                Mở trang thanh toán SePay ở tab mới. Trạng thái đơn tại đây tự cập nhật sau khi
                thanh toán.
              </p>
              {isSandboxCheckout ? (
                <p className="mt-1 text-xs text-[#7A6658]">
                  Chế độ Sandbox (thử nghiệm — không trừ tiền thật)
                </p>
              ) : null}
            </div>
          ) : safeCheckoutUrl && details.qrUrl !== safeCheckoutUrl ? (
            <p className="mt-3 text-xs text-[#7A6658]">
              <a
                href={safeCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1F1B1A] underline underline-offset-4 hover:text-[#7A6658]"
              >
                Mở trang thanh toán SePay
              </a>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
