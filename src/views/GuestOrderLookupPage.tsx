"use client";

import { useState, type FormEvent } from "react";
import { Link } from "@/lib/router-compat";
import { Badge, Button, Field, Input } from "@/components/ui";
import {
  useGuestLookupMutation,
  getOrderStatusMeta,
  getPaymentStatusMeta,
  submitSepayCheckoutForm,
  useCancelGuestOrderMutation,
  useRetryGuestPaymentMutation,
} from "@/features/orders";
import {
  getReturnStatusMeta,
  getReturnTypeLabel,
  useOrderReturnsQuery,
} from "@/features/aftersales";
import { CareGuideCard } from "@/components/order/CareGuideCard";
import { ReturnRequestModal } from "@/components/order/ReturnRequestModal";
import { resolveProductImage } from "@/features/catalog";
import { formatDateTimeVN, formatVnd } from "@/lib/format";
import { showToast } from "@/lib/toastStore";
import { isApiError } from "@/types/problemDetail";
import type { Order } from "@/types/api";

function friendlyLookupError(error: unknown): string {
  if (isApiError(error)) {
    if (error.status === 404) {
      return "Không tìm thấy đơn hàng khớp với mã đơn và email / số điện thoại đã nhập. Vui lòng kiểm tra lại thông tin đặt hàng.";
    }
    return error.detail;
  }
  return "Không tra cứu được đơn hàng lúc này. Vui lòng thử lại sau ít phút.";
}

export default function GuestOrderLookupPage() {
  const [orderCode, setOrderCode] = useState("");
  const [contact, setContact] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ orderCode?: string; contact?: string }>({});
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [result, setResult] = useState<Order | null>(null);
  const [lookupContact, setLookupContact] = useState("");
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);

  const lookupMutation = useGuestLookupMutation();
  const cancelGuestMutation = useCancelGuestOrderMutation();
  const retryGuestPaymentMutation = useRetryGuestPaymentMutation();
  const lookupEmail = lookupContact.includes("@") ? lookupContact : undefined;
  const returnsQuery = useOrderReturnsQuery(result?.orderCode, lookupEmail, Boolean(result));
  const returns = returnsQuery.data ?? [];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLookupError(null);

    const cleanCode = orderCode.trim().toUpperCase();
    const cleanContact = contact.trim();
    const next: { orderCode?: string; contact?: string } = {};
    if (!cleanCode) next.orderCode = "Vui lòng nhập mã đơn hàng.";
    if (!cleanContact) next.contact = "Vui lòng nhập email hoặc số điện thoại đã dùng khi đặt hàng.";
    else if (cleanContact.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanContact)) {
      next.contact = "Địa chỉ email không đúng định dạng.";
    } else if (!cleanContact.includes("@") && !/^[+\d][\d\s().-]{7,}$/.test(cleanContact)) {
      next.contact = "Số điện thoại chưa đúng định dạng.";
    }
    setFieldErrors(next);
    if (Object.keys(next).length > 0) return;

    try {
      const order = await lookupMutation.mutateAsync({ orderCode: cleanCode, contact: cleanContact });
      setLookupContact(cleanContact);
      setResult(order);
      setConfirmingCancel(false);
      setCancelReason("");
      setCancelError(null);
      setRetryError(null);
    } catch (caught) {
      setResult(null);
      setLookupError(friendlyLookupError(caught));
    }
  }

  async function handleCancelGuestOrder() {
    if (!result) return;
    setCancelError(null);
    try {
      const updated = await cancelGuestMutation.mutateAsync({
        orderCode: result.orderCode,
        contact: lookupContact,
        reason: cancelReason.trim() || null,
      });
      setResult(updated);
      setConfirmingCancel(false);
      setCancelReason("");
      showToast({
        kind: "success",
        title: "Đã hủy đơn hàng",
        description: `Đơn ${updated.orderCode} đã được hủy.`,
      });
    } catch (caught) {
      setCancelError(
        isApiError(caught)
          ? caught.detail
          : "Không hủy được đơn hàng lúc này. Vui lòng thử lại.",
      );
    }
  }

  async function handleRetryGuestPayment() {
    if (!result) return;
    setRetryError(null);
    try {
      const session = await retryGuestPaymentMutation.mutateAsync({
        orderCode: result.orderCode,
        contact: lookupContact,
      });
      const checkoutUrl = session.checkoutUrl ?? "";
      const formFields = session.formFields ?? {};
      const opened = checkoutUrl ? submitSepayCheckoutForm(checkoutUrl, formFields) : false;
      if (!opened) {
        setRetryError("Không mở được cổng thanh toán SePay. Vui lòng thử lại sau giây lát.");
        return;
      }
      showToast({
        kind: "success",
        title: "Đã tạo phiên thanh toán SePay mới",
        description: "Vui lòng hoàn tất chuyển khoản ở tab vừa mở.",
      });
    } catch (caught) {
      setRetryError(
        isApiError(caught)
          ? caught.detail
          : "Không tạo được phiên thanh toán mới. Vui lòng thử lại.",
      );
    }
  }

  const canCancelGuest =
    result?.status === "PENDING" || result?.status === "CONFIRMED";
  const canRetrySepay =
    result?.paymentMethod === "SEPAY" &&
    result?.status === "PENDING" &&
    result?.paymentStatus === "UNPAID";

  const statusMeta = result ? getOrderStatusMeta(result.status) : null;
  const paymentMeta = result ? getPaymentStatusMeta(result.paymentStatus) : null;
  const timeline =
    result?.statusHistory
      ? [...result.statusHistory].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        )
      : [];

  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-16 md:px-10 md:py-24">
      <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
        Tra cứu đơn hàng
      </p>
      <h1 className="mt-3 font-display text-5xl text-[#1F1B1A] italic md:text-6xl">
        Tra cứu đơn khách
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#7A6658]">
        Nhập mã đơn kèm email hoặc số điện thoại đã dùng khi đặt hàng để xem trạng thái đơn.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-10 max-w-2xl">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mã đơn hàng" required error={fieldErrors.orderCode}>
            <Input
              type="text"
              autoComplete="off"
              placeholder="SNIDEL-1023-...."
              value={orderCode}
              onChange={(event) => setOrderCode(event.target.value)}
              disabled={lookupMutation.isPending}
            />
          </Field>
          <Field
            label="Email hoặc SĐT đặt hàng"
            required
            error={fieldErrors.contact}
            hint="Điền đúng thông tin đã dùng khi đặt hàng."
          >
            <Input
              type="text"
              inputMode="email"
              autoComplete="email"
              placeholder="ban@example.com hoặc 09xx xxx xxx"
              value={contact}
              onChange={(event) => setContact(event.target.value)}
              disabled={lookupMutation.isPending}
            />
          </Field>
        </div>

        {lookupError ? (
          <p role="alert" className="mt-4 text-sm leading-relaxed text-[#9F2D37]">
            {lookupError}
          </p>
        ) : null}

        <Button type="submit" variant="primary" loading={lookupMutation.isPending} className="mt-6">
          Tra cứu đơn
        </Button>
      </form>

      {lookupMutation.isPending ? (
        <div aria-busy="true" aria-label="Đang tra cứu đơn hàng" className="mt-10 max-w-2xl">
          <div className="flex flex-col gap-3">
            <div className="skeleton-shimmer h-28 w-full rounded-sm bg-[#EAE1D5]" />
            <div className="skeleton-shimmer h-36 w-full rounded-sm bg-[#EAE1D5]" />
          </div>
        </div>
      ) : null}

      {result && statusMeta ? (
        <article aria-label={`Kết quả tra cứu đơn ${result.orderCode}`} className="mt-10 max-w-3xl border border-[#D4C9BC] bg-white px-5 py-6 sm:px-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
                Đơn hàng
              </p>
              <h2 className="mt-1 font-display text-3xl text-[#1F1B1A] italic">{result.orderCode}</h2>
              <p className="mt-1 text-[13px] text-[#7A6658]">{formatDateTimeVN(result.createdAt)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge label={statusMeta.label} tone={statusMeta.tone} />
              {paymentMeta ? <Badge label={paymentMeta.label} tone={paymentMeta.tone} /> : null}
            </div>
          </div>

          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">Người nhận</dt>
              <dd className="mt-1 text-[#1F1B1A]">
                {result.recipientName} · {result.recipientPhone}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">Tổng tiền</dt>
              <dd className="mt-1 font-semibold text-[#1F1B1A]">{formatVnd(result.totalAmount)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">Địa chỉ giao hàng</dt>
              <dd className="mt-1 leading-relaxed text-[#1F1B1A]">{result.shippingAddress}</dd>
            </div>
          </dl>

          {returns.length > 0 ? (
            <section aria-label="Yêu cầu đổi trả" className="mt-6">
              <h3 className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
                Yêu cầu đổi / trả
              </h3>
              <ul className="mt-3 flex flex-col gap-2">
                {returns.map((req) => {
                  const meta = getReturnStatusMeta(req.status);
                  return (
                    <li
                      key={req.id}
                      className="flex flex-wrap items-start justify-between gap-2 border border-[#D4C9BC]/80 bg-[#FAF7F2] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1F1B1A]">{req.productName}</p>
                        <p className="mt-0.5 text-[13px] text-[#7A6658]">
                          {getReturnTypeLabel(req.requestedType)}
                          {req.requestedSize ? ` → Size ${req.requestedSize}` : ""} ·{" "}
                          {formatDateTimeVN(req.createdAt)}
                        </p>
                        {req.adminNote ? (
                          <p className="mt-1 text-[13px] text-[#7A6658]">Phản hồi: {req.adminNote}</p>
                        ) : null}
                      </div>
                      <Badge label={meta.label} tone={meta.tone} />
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <section aria-label="Sản phẩm trong đơn" className="mt-6">
            <h3 className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
              Sản phẩm
            </h3>
            <ul className="mt-3 flex flex-col divide-y divide-[#D4C9BC]/70">
              {result.items.map((item) => (
                <li key={item.id} className="flex gap-3 py-3">
                  <img
                    src={resolveProductImage(item.productName, item.imageUrl)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-16 w-12 shrink-0 rounded-sm bg-[#F3EDE4] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#1F1B1A]">{item.productName}</p>
                    <p className="mt-0.5 text-[13px] text-[#7A6658]">
                      {item.colorName} · Size {item.size} · SL {item.quantity}
                    </p>
                    <p className="mt-1 text-sm text-[#1F1B1A]">{formatVnd(item.lineTotal)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <CareGuideCard items={result.items} className="mt-6" />

          <section aria-label="Tiến trình đơn hàng" className="mt-6">
            <h3 className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
              Tiến trình
            </h3>
            {timeline.length > 0 ? (
              <ol className="relative mt-4 flex flex-col gap-4 border-l border-[#D4C9BC] pl-5">
                {timeline.map((entry, index) => {
                  const meta = getOrderStatusMeta(entry.toStatus);
                  return (
                    <li key={`${entry.createdAt}-${index}`} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute top-1 -left-[25px] h-2.5 w-2.5 rounded-full border border-[#7A6658] bg-[#FAF7F2]"
                      />
                      <p className="text-sm font-medium text-[#1F1B1A]">{meta.label}</p>
                      <p className="mt-0.5 text-[13px] text-[#7A6658]">{formatDateTimeVN(entry.createdAt)}</p>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-[#7A6658]">
                Đơn đang ở trạng thái {statusMeta.label}. Tiến trình chi tiết sẽ được cập nhật khi đơn tiến triển.
              </p>
            )}
          </section>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#D4C9BC] pt-4">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setReturnModalOpen(true)}
                disabled={result.status === "CANCELLED" || result.status === "REJECTED"}
              >
                Yêu cầu đổi size / trả hàng
              </Button>
              {canRetrySepay ? (
                <Button
                  type="button"
                  variant="primary"
                  loading={retryGuestPaymentMutation.isPending}
                  onClick={() => void handleRetryGuestPayment()}
                >
                  Thanh toán lại SePay
                </Button>
              ) : null}
              {canCancelGuest && !confirmingCancel ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setConfirmingCancel(true)}
                >
                  Hủy đơn hàng
                </Button>
              ) : null}
            </div>
            <Link
              to={`/orders/${encodeURIComponent(result.orderCode)}`}
              className="text-sm font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
            >
              Mở trang đơn hàng →
            </Link>
          </div>

          {retryError ? (
            <p role="alert" className="mt-3 text-sm text-[#9F2D37]">
              {retryError}
            </p>
          ) : null}

          {confirmingCancel ? (
            <div className="mt-4 flex flex-col gap-3 border border-[#9F2D37]/30 bg-[#FAF7F2] px-4 py-4">
              <p className="text-sm font-medium text-[#1F1B1A]">
                Bạn chắc chắn muốn hủy đơn này?
              </p>
              <Field label="Lý do hủy (không bắt buộc)">
                <textarea
                  rows={3}
                  value={cancelReason}
                  onChange={(event) => setCancelReason(event.target.value)}
                  disabled={cancelGuestMutation.isPending}
                  placeholder="Ví dụ: tôi đặt nhầm size"
                  className="w-full rounded-sm border border-[#D4C9BC] bg-white px-3.5 py-2.5 text-sm text-[#1F1B1A] placeholder:text-[#7A6658]/70 focus:border-[#1F1B1A] focus:outline-none disabled:opacity-50"
                />
              </Field>
              {cancelError ? (
                <p role="alert" className="text-sm text-[#9F2D37]">
                  {cancelError}
                </p>
              ) : null}
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setConfirmingCancel(false);
                    setCancelError(null);
                  }}
                  disabled={cancelGuestMutation.isPending}
                >
                  Giữ đơn
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  loading={cancelGuestMutation.isPending}
                  onClick={() => void handleCancelGuestOrder()}
                >
                  Xác nhận hủy đơn
                </Button>
              </div>
            </div>
          ) : null}
        </article>
      ) : null}

      {result ? (
        <ReturnRequestModal
          open={returnModalOpen}
          onClose={() => setReturnModalOpen(false)}
          order={result}
          contactEmail={lookupEmail}
          contactPhone={lookupEmail ? undefined : lookupContact || undefined}
        />
      ) : null}

      <p className="mt-10 text-[13px] text-[#7A6658]">
        Bạn đã đăng nhập? Theo dõi mọi đơn hàng tại{" "}
        <Link to="/account" className="font-medium text-[#1F1B1A] underline-offset-4 hover:underline">
          Tài khoản của tôi
        </Link>
        .
      </p>
    </section>
  );
}
