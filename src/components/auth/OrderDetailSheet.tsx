"use client";

import { useEffect, useState } from "react";
import { Link } from "@/lib/router-compat";
import { Badge, Button, EditorialDialog, Field, Input } from "@/components/ui";
import {
  getOrderStatusMeta,
  getPaymentStatusMeta,
  useCancelOrderMutation,
  useOrderDetailQuery,
  useUpdateShippingAddressMutation,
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
import type { Order } from "@/types/api";
import { isApiError } from "@/types/problemDetail";

export interface OrderDetailSheetProps {
  orderCode: string | null;
  onClose: () => void;
}

function canCancel(order: Order | undefined): boolean {
  return Boolean(order && (order.status === "PENDING" || order.status === "CONFIRMED"));
}

function canChangeShippingAddress(order: Order | undefined): boolean {
  if (!order) return false;
  if (order.status !== "PENDING" && order.status !== "CONFIRMED") return false;
  const shipments = order.shipments ?? [];
  const hasActiveShipment = shipments.some(
    (s) => s.status === "IN_TRANSIT" || s.status === "DELIVERED",
  );
  return !hasActiveShipment;
}

export function OrderDetailSheet({ orderCode, onClose }: OrderDetailSheetProps) {
  const open = Boolean(orderCode);
  const detailQuery = useOrderDetailQuery(orderCode ?? undefined, open);
  const order = detailQuery.data;
  const returnsQuery = useOrderReturnsQuery(orderCode ?? undefined, undefined, open);
  const returns = returnsQuery.data ?? [];
  const cancelMutation = useCancelOrderMutation();
  const updateAddressMutation = useUpdateShippingAddressMutation();
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState({
    recipientName: "",
    recipientPhone: "",
    shippingAddress: "",
    note: "",
  });
  const [addressErrors, setAddressErrors] = useState<Record<string, string>>({});
  const [addressSuccess, setAddressSuccess] = useState(false);
  const [addressSubmitError, setAddressSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setReturnModalOpen(false);
      setConfirmingCancel(false);
      setCancelReason("");
      setCancelError(null);
      setShowAddressForm(false);
      setAddressSuccess(false);
      setAddressSubmitError(null);
    } else if (order) {
      setAddressForm({
        recipientName: order.recipientName,
        recipientPhone: order.recipientPhone,
        shippingAddress: order.shippingAddress,
        note: order.note ?? "",
      });
    }
  }, [open, orderCode, order]);

  const statusMeta = order ? getOrderStatusMeta(order.status) : null;
  const paymentMeta = order ? getPaymentStatusMeta(order.paymentStatus) : null;
  const timeline = order?.statusHistory
    ? [...order.statusHistory].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      )
    : [];

  async function handleCancel() {
    if (!order) return;
    setCancelError(null);
    try {
      await cancelMutation.mutateAsync({
        orderCode: order.orderCode,
        body: { reason: cancelReason.trim() || null },
      });
      setConfirmingCancel(false);
      setCancelReason("");
    } catch (caught) {
      setCancelError(
        isApiError(caught)
          ? caught.detail
          : "Không hủy được đơn hàng lúc này. Vui lòng thử lại.",
      );
    }
  }

  async function handleUpdateAddress() {
    if (!order) return;
    const errors: Record<string, string> = {};
    if (!addressForm.recipientName.trim()) {
      errors.recipientName = "Vui lòng nhập tên người nhận.";
    }
    if (!addressForm.recipientPhone.trim()) {
      errors.recipientPhone = "Vui lòng nhập số điện thoại.";
    }
    if (!addressForm.shippingAddress.trim()) {
      errors.shippingAddress = "Vui lòng nhập địa chỉ giao hàng.";
    }
    setAddressErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setAddressSubmitError(null);
    try {
      await updateAddressMutation.mutateAsync({
        orderCode: order.orderCode,
        payload: {
          recipientName: addressForm.recipientName.trim(),
          recipientPhone: addressForm.recipientPhone.trim(),
          shippingAddress: addressForm.shippingAddress.trim(),
          note: addressForm.note.trim() || null,
        },
      });
      setAddressSuccess(true);
      setShowAddressForm(false);
      setTimeout(() => setAddressSuccess(false), 3000);
    } catch (caught) {
      setAddressSubmitError(
        isApiError(caught) ? caught.detail : "Không cập nhật được địa chỉ lúc này.",
      );
    }
  }

  return (
    <EditorialDialog open={open} onClose={onClose} variant="sheet-right" label="Chi tiết đơn hàng">
      <div className="flex h-full flex-col">
        <div className="border-b border-[#D4C9BC] px-6 py-5">
          <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
            Đơn hàng
          </p>
          <h3 className="mt-1 font-display text-3xl text-[#1F1B1A] italic">
            {orderCode ?? "Chi tiết đơn"}
          </h3>
          {order && statusMeta ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge label={statusMeta.label} tone={statusMeta.tone} />
              {paymentMeta ? <Badge label={paymentMeta.label} tone={paymentMeta.tone} /> : null}
            </div>
          ) : null}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {detailQuery.isLoading ? (
            <div aria-busy="true" className="flex flex-col gap-3">
              <div className="skeleton-shimmer h-24 w-full rounded-sm bg-[#EAE1D5]" />
              <div className="skeleton-shimmer h-24 w-full rounded-sm bg-[#EAE1D5]" />
              <div className="skeleton-shimmer h-32 w-full rounded-sm bg-[#EAE1D5]" />
            </div>
          ) : detailQuery.isError ? (
            <div role="alert" className="flex flex-col items-start gap-3">
              <p className="text-sm leading-relaxed text-[#9F2D37]">
                Không lấy được chi tiết đơn hàng. Vui lòng thử lại.
              </p>
              <Button type="button" variant="secondary" onClick={() => void detailQuery.refetch()}>
                Thử lại
              </Button>
            </div>
          ) : order ? (
            <div className="flex flex-col gap-6">
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">Ngày đặt</dt>
                  <dd className="mt-1 text-[#1F1B1A]">{formatDateTimeVN(order.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">Tổng tiền</dt>
                  <dd className="mt-1 font-semibold text-[#1F1B1A]">{formatVnd(order.totalAmount)}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">Người nhận</dt>
                  <dd className="mt-1 text-[#1F1B1A]">
                    {order.recipientName} · {order.recipientPhone}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">Địa chỉ giao hàng</dt>
                  <dd className="mt-1 leading-relaxed text-[#1F1B1A]">{order.shippingAddress}</dd>
                </div>
              </dl>

              {addressSuccess ? (
                <p className="text-sm text-[#2E7D32]">Địa chỉ đã được cập nhật.</p>
              ) : null}

              {canChangeShippingAddress(order) && !showAddressForm ? (
                <button
                  type="button"
                  onClick={() => setShowAddressForm(true)}
                  className="mt-2 text-sm font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                >
                  Đổi địa chỉ nhận hàng
                </button>
              ) : null}

              {showAddressForm ? (
                <div className="mt-4 flex flex-col gap-4 border border-[#D4C9BC] bg-white p-4">
                  <p className="text-sm font-medium text-[#1F1B1A]">Cập nhật địa chỉ nhận hàng</p>
                  <Field label="Tên người nhận" required error={addressErrors.recipientName}>
                    <Input
                      value={addressForm.recipientName}
                      onChange={(e) => setAddressForm((p) => ({ ...p, recipientName: e.target.value }))}
                      disabled={updateAddressMutation.isPending}
                    />
                  </Field>
                  <Field label="Số điện thoại" required error={addressErrors.recipientPhone}>
                    <Input
                      type="tel"
                      inputMode="tel"
                      value={addressForm.recipientPhone}
                      onChange={(e) => setAddressForm((p) => ({ ...p, recipientPhone: e.target.value }))}
                      disabled={updateAddressMutation.isPending}
                    />
                  </Field>
                  <Field label="Địa chỉ giao hàng" required error={addressErrors.shippingAddress}>
                    <Input
                      value={addressForm.shippingAddress}
                      onChange={(e) => setAddressForm((p) => ({ ...p, shippingAddress: e.target.value }))}
                      disabled={updateAddressMutation.isPending}
                    />
                  </Field>
                  <Field label="Ghi chú (không bắt buộc)">
                    <Input
                      value={addressForm.note}
                      onChange={(e) => setAddressForm((p) => ({ ...p, note: e.target.value }))}
                      disabled={updateAddressMutation.isPending}
                    />
                  </Field>
                  {addressSubmitError ? (
                    <p role="alert" className="text-sm text-[#9F2D37]">
                      {addressSubmitError}
                    </p>
                  ) : null}
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setShowAddressForm(false);
                        setAddressErrors({});
                        setAddressSubmitError(null);
                        if (order) {
                          setAddressForm({
                            recipientName: order.recipientName,
                            recipientPhone: order.recipientPhone,
                            shippingAddress: order.shippingAddress,
                            note: order.note ?? "",
                          });
                        }
                      }}
                      disabled={updateAddressMutation.isPending}
                    >
                      Hủy
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      loading={updateAddressMutation.isPending}
                      onClick={handleUpdateAddress}
                    >
                      Lưu
                    </Button>
                  </div>
                </div>
              ) : null}

              {returns.length > 0 ? (
                <section aria-label="Yêu cầu đổi trả">
                  <h4 className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
                    Yêu cầu đổi / trả
                  </h4>
                  <ul className="mt-3 flex flex-col gap-2">
                    {returns.map((req) => {
                      const meta = getReturnStatusMeta(req.status);
                      return (
                        <li
                          key={req.id}
                          className="flex flex-wrap items-start justify-between gap-2 border border-[#D4C9BC]/80 bg-[#FAF7F2] px-3 py-2.5"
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

              <section aria-label="Sản phẩm trong đơn">
                <h4 className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
                  Sản phẩm
                </h4>
                <ul className="mt-3 flex flex-col divide-y divide-[#D4C9BC]/70">
                  {order.items.map((item) => (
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

              <CareGuideCard items={order.items} />

              <section aria-label="Tiến trình đơn hàng">
                <h4 className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
                  Tiến trình
                </h4>
                {timeline.length > 0 ? (
                  <ol className="relative mt-4 flex flex-col gap-5 border-l border-[#D4C9BC] pl-5">
                    {timeline.map((entry, index) => {
                      const meta = getOrderStatusMeta(entry.toStatus);
                      return (
                        <li key={`${entry.createdAt}-${index}`} className="relative">
                          <span
                            aria-hidden="true"
                            className="absolute top-1 -left-[25px] h-2.5 w-2.5 rounded-full border border-[#7A6658] bg-[#FAF7F2]"
                          />
                          <p className="text-sm font-medium text-[#1F1B1A]">{meta.label}</p>
                          <p className="mt-0.5 text-[13px] text-[#7A6658]">
                            {formatDateTimeVN(entry.createdAt)}
                            {entry.reason ? ` · ${entry.reason}` : ""}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <p className="mt-3 text-sm text-[#7A6658]">
                    Đơn đang ở trạng thái {statusMeta?.label}. Chúng tôi sẽ cập nhật tiến trình tại đây.
                  </p>
                )}
              </section>

              {order.note ? (
                <p className="border border-[#D4C9BC] bg-white px-4 py-3 text-sm leading-relaxed text-[#1F1B1A]">
                  <span className="font-medium">Ghi chú:</span> {order.note}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setReturnModalOpen(true)}
                  disabled={order.status === "CANCELLED" || order.status === "REJECTED"}
                >
                  Yêu cầu đổi size / trả hàng
                </Button>
                {canCancel(order) && !confirmingCancel ? (
                  <Button type="button" variant="secondary" onClick={() => setConfirmingCancel(true)}>
                    Hủy đơn
                  </Button>
                ) : null}
              </div>

              {confirmingCancel ? (
                <div className="flex flex-col gap-3 border border-[#9F2D37]/30 bg-white px-4 py-4">
                  <p className="text-sm font-medium text-[#1F1B1A]">Bạn chắc chắn muốn hủy đơn này?</p>
                  <Field label="Lý do hủy (không bắt buộc)">
                    <textarea
                      rows={3}
                      value={cancelReason}
                      onChange={(event) => setCancelReason(event.target.value)}
                      disabled={cancelMutation.isPending}
                      placeholder="Ví dụ: tôi booking nhầm size"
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
                      disabled={cancelMutation.isPending}
                    >
                      Giữ đơn
                    </Button>
                    <Button type="button" variant="primary" loading={cancelMutation.isPending} onClick={handleCancel}>
                      Xác nhận hủy đơn
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {order ? (
          <div className="border-t border-[#D4C9BC] px-6 py-4">
            <Link
              to={`/orders/${encodeURIComponent(order.orderCode)}`}
              onClick={onClose}
              className="text-sm font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
            >
              Mở trang đơn hàng →
            </Link>
          </div>
        ) : null}
      </div>
      {order ? (
        <ReturnRequestModal
          open={returnModalOpen}
          onClose={() => setReturnModalOpen(false)}
          order={order}
        />
      ) : null}
    </EditorialDialog>
  );
}
