"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams } from "@/lib/router-compat";
import { Badge, Button } from "@/components/ui";
import { PaymentPanel } from "@/components/checkout/PaymentPanel";
import { useAuthStore } from "@/features/auth/authStore";
import { resolveProductImage } from "@/features/catalog";
import { clearLookbookRef, getLookbookRef, recordLookbookReferral } from "@/features/lookbook";
import { isApiError } from "@/types/problemDetail";
import {
  getOrderStatusMeta,
  getPaymentStatusMeta,
  isTerminalPaymentStatus,
  useGuestPaymentStatusQuery,
  useOrderDetailQuery,
  useOrderRealtime,
  usePaymentStatusQuery,
  useRetryGuestPaymentMutation,
  useRetryPaymentMutation,
} from "@/features/orders";
import { formatDateTimeVN, formatVnd } from "@/lib/format";
import { showToast } from "@/lib/toastStore";
import type { Order, OrderStatus, PaymentSession, PaymentStatus } from "@/types/api";

interface OrderLocationState {
  order?: Order;
  payment?: PaymentSession;
  guestContact?: string;
}

const GUEST_ORDER_STORAGE_PREFIX = "snidel:guest-order:";

function readStoredGuestContact(orderCode: string | undefined): string | null {
  if (!orderCode) return null;
  try {
    return window.sessionStorage.getItem(`${GUEST_ORDER_STORAGE_PREFIX}${orderCode}`);
  } catch {
    return null;
  }
}

function OrderItemsList({ order }: { order: Order }) {
  const isPreorder = order.orderType === "PREORDER";
  return (
    <section aria-label="Sản phẩm trong đơn" className="rounded-sm border border-[#D4C9BC] bg-white p-5 md:p-6">
      <h2 className="font-display text-xl text-[#1F1B1A] italic">Sản phẩm đã đặt</h2>
      <ul className="mt-3 divide-y divide-[#D4C9BC]/60">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3.5 py-3">
            <span className="h-[76px] w-[57px] shrink-0 overflow-hidden rounded-sm bg-[#F3EDE4]">
              <img
                src={resolveProductImage(item.productName, item.imageUrl ?? undefined)}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-[#1F1B1A]">
                {item.productName}
              </span>
              <span className="block text-xs text-[#7A6658]">
                {item.colorName} · {item.size} · SL {item.quantity}
              </span>
            </span>
            <span className="shrink-0 text-sm tabular-nums">{formatVnd(item.lineTotal)}</span>
          </li>
        ))}
      </ul>

      <dl className="mt-2 space-y-2 border-t border-[#D4C9BC]/70 pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-[#7A6658]">Tạm tính</dt>
          <dd className="tabular-nums">{formatVnd(order.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#7A6658]">Phí vận chuyển</dt>
          <dd className="tabular-nums">{formatVnd(order.shippingFee)}</dd>
        </div>
        {order.discountAmount > 0 ? (
          <div className="flex justify-between">
            <dt className="text-[#7A6658]">Giảm giá</dt>
            <dd className="tabular-nums">−{formatVnd(order.discountAmount)}</dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between border-t border-[#D4C9BC]/70 pt-3">
          <dt className="font-semibold text-[#1F1B1A]">Tổng thanh toán</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatVnd(order.totalAmount)}</dd>
        </div>
        {isPreorder && order.depositAmount != null ? (
          <>
            <div className="flex justify-between border-t border-[#D4C9BC]/70 pt-3">
              <dt className="text-[#7A6658]">Tiền cọc đặt trước</dt>
              <dd className="font-semibold text-[#1F1B1A] tabular-nums">
                {formatVnd(order.depositAmount)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#7A6658]">Còn lại khi hàng về</dt>
              <dd className="tabular-nums">
                {formatVnd(order.remainingAmount ?? Math.max(0, order.totalAmount - order.depositAmount))}
              </dd>
            </div>
            {order.balanceDueAt ? (
              <div className="flex justify-between">
                <dt className="text-[#7A6658]">Hạn thanh toán phần còn lại</dt>
                <dd className="tabular-nums">{formatDateTimeVN(order.balanceDueAt)}</dd>
              </div>
            ) : null}
          </>
        ) : null}
      </dl>
    </section>
  );
}

export default function OrderSuccessPage() {
  const { orderCode } = useParams<{ orderCode: string }>();
  const location = useLocation();
  const stateOrder = (location.state as OrderLocationState | null)?.order;
  const statePayment = (location.state as OrderLocationState | null)?.payment;
  const stateGuestContact = (location.state as OrderLocationState | null)?.guestContact;

  const profile = useAuthStore((s) => s.profile);
  const isMember = Boolean(profile);

  const guestContact = isMember
    ? null
    : (stateGuestContact ?? readStoredGuestContact(orderCode));

  useEffect(() => {
    if (!orderCode || !stateGuestContact) return;
    try {
      window.sessionStorage.setItem(
        `${GUEST_ORDER_STORAGE_PREFIX}${orderCode}`,
        stateGuestContact,
      );
    } catch {
      // sessionStorage unavailable — polling still works via location state.
    }
  }, [orderCode, stateGuestContact]);

  const [paymentSession, setPaymentSession] = useState<PaymentSession | null>(
    statePayment ?? null,
  );
  const hasSeededFromState = useRef(false);

  useEffect(() => {
    if (hasSeededFromState.current) return;
    hasSeededFromState.current = true;
    if (statePayment) setPaymentSession(statePayment);
  }, [statePayment]);

  const orderQuery = useOrderDetailQuery(orderCode, stateOrder == null && isMember);
  const order: Order | undefined = stateOrder ?? orderQuery.data;

  const referralSentRef = useRef(false);
  useEffect(() => {
    if (!isMember || !orderCode || referralSentRef.current) return;
    const shareSlug = getLookbookRef();
    if (!shareSlug) return;
    referralSentRef.current = true;
    void recordLookbookReferral({ shareSlug, orderCode })
      .then(() => clearLookbookRef())
      .catch((error: unknown) => {
        if (isApiError(error) && (error.status === 400 || error.status === 404)) {
          clearLookbookRef();
        }
        // Other failures stay silent; order confirmation UI is never blocked.
      });
  }, [isMember, orderCode]);

  const isSepayOrder =
    order?.paymentMethod === "SEPAY" || paymentSession?.provider === "SEPAY";
  const isPreorder = order?.orderType === "PREORDER";

  const [livePaymentStatus, setLivePaymentStatus] = useState<PaymentStatus | undefined>(undefined);
  const [liveOrderStatus, setLiveOrderStatus] = useState<OrderStatus | undefined>(undefined);

  useEffect(() => {
    setLivePaymentStatus(undefined);
    setLiveOrderStatus(undefined);
  }, [orderCode]);

  const effectivePaymentStatus: PaymentStatus | undefined =
    livePaymentStatus ?? order?.paymentStatus ?? undefined;

  const shouldWatchPayment =
    Boolean(isSepayOrder && orderCode) &&
    !isTerminalPaymentStatus(effectivePaymentStatus, isPreorder);

  const realtime = useOrderRealtime({
    orderCode,
    enabled: shouldWatchPayment && (isMember || Boolean(guestContact)),
    isMember,
    guestContact,
    isPreorder,
    onPaymentUpdate: (event) => {
      setLivePaymentStatus(event.paymentStatus);
      setLiveOrderStatus(event.orderStatus);
    },
    onOrderUpdate: (event) => {
      setLiveOrderStatus(event.orderStatus);
      setLivePaymentStatus(event.paymentStatus);
    },
  });

  // Fallback polling only when SSE is unavailable/disconnected.
  const shouldPollBase = shouldWatchPayment && realtime.fallback;
  const shouldPollMember = shouldPollBase && isMember;
  const shouldPollGuest = shouldPollBase && !isMember && Boolean(guestContact);

  const paymentStatusQuery = usePaymentStatusQuery(
    shouldPollMember ? orderCode : undefined,
    shouldPollMember,
  );

  const guestPaymentStatusQuery = useGuestPaymentStatusQuery(
    shouldPollGuest && orderCode && guestContact
      ? { orderCode, contact: guestContact }
      : null,
    {
      enabled: shouldPollGuest,
      refetchInterval: shouldPollGuest ? 10000 : false,
    },
  );

  const polledStatus = isMember
    ? paymentStatusQuery.data?.paymentStatus
    : guestPaymentStatusQuery.data?.paymentStatus;
  const displayPaymentStatus: PaymentStatus =
    livePaymentStatus ?? polledStatus ?? effectivePaymentStatus ?? "UNPAID";
  const isPollingPayment =
    shouldWatchPayment && (isMember || Boolean(guestContact)) && (realtime.connected || realtime.fallback);

  const retryMutation = useRetryPaymentMutation();
  const guestRetryMutation = useRetryGuestPaymentMutation();

  const handleRetry = async () => {
    if (!orderCode) return;
    try {
      if (!isMember) {
        if (!guestContact) return;
        const session = await guestRetryMutation.mutateAsync({
          orderCode,
          contact: guestContact,
        });
        setPaymentSession(session);
      } else {
        const res = await retryMutation.mutateAsync(orderCode);
        setPaymentSession(res.payment);
      }
      showToast({
        kind: "success",
        title: "Đã tạo phiên thanh toán mới",
        description: "Vui lòng quét mã QR mới để hoàn tất chuyển khoản.",
      });
    } catch {
      showToast({
        kind: "error",
        title: "Chưa thử lại thanh toán được",
        description: "Vui lòng thử lại sau giây lát.",
      });
    }
  };

  const displayOrderStatus = liveOrderStatus ?? order?.status;
  const orderMeta = order && displayOrderStatus ? getOrderStatusMeta(displayOrderStatus) : null;
  const paymentMeta = getPaymentStatusMeta(displayPaymentStatus);

  const isLoadingGuestLookupHint = !order && !orderQuery.isLoading && !isMember;

  const heading = useMemo(() => {
    if (!order) return "Đơn hàng của bạn";
    if (order.orderType === "PREORDER" && displayPaymentStatus === "PARTIALLY_PAID") {
      return "Đã nhận tiền cọc đặt trước";
    }
    if (order.paymentMethod === "SEPAY" && displayPaymentStatus !== "PAID") {
      return "Hoàn tất chuyển khoản để xác nhận đơn";
    }
    return "Cảm ơn bạn đã mua sắm";
  }, [order, displayPaymentStatus]);

  if (orderQuery.isLoading && !order) {
    return (
      <div aria-busy="true" aria-label="Đang tải đơn hàng" className="mx-auto w-full max-w-3xl px-5 py-12 md:px-10">
        <div className="flex flex-col items-center gap-3" aria-hidden="true">
          <div className="skeleton-shimmer h-3 w-40 rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer h-10 w-72 rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer mt-4 h-64 w-full rounded-sm bg-[#EAE1D5]" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <section className="mx-auto w-full max-w-3xl px-5 py-16 text-center md:px-10">
        <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
          Đơn hàng {orderCode}
        </p>
        <h1 className="mt-3 font-display text-4xl text-[#1F1B1A] italic md:text-5xl">
          Chưa hiển thị được chi tiết đơn
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#7A6658]">
          {orderQuery.isError
            ? "Máy chủ đang gặp sự cố khi tải đơn hàng. Bạn có thể thử lại hoặc tra cứu đơn bằng mã đơn và số điện thoại đã đặt."
            : isLoadingGuestLookupHint
              ? "Đơn hàng khách vãng lai được bảo vệ — hãy tra cứu bằng mã đơn và thông tin liên hệ đã nhập khi đặt hàng để xem chi tiết và trạng thái thanh toán."
              : "Đơn hàng không tồn tại hoặc bạn không có quyền xem. Hãy kiểm tra lại mã đơn."}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {isMember ? (
            <Button variant="primary" onClick={() => void orderQuery.refetch()}>
              Thử lại
            </Button>
          ) : null}
          <Link
            to="/lookup"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#FAF7F2] uppercase transition-colors hover:bg-[#7A6658]"
          >
            Tra cứu đơn hàng
          </Link>
          <Link
            to="/shop"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#1F1B1A] uppercase transition-colors hover:bg-[#1F1B1A] hover:text-[#FAF7F2]"
          >
            Tiếp tục mua sắm
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-10 pb-16 md:px-10 lg:py-14">
      <div className="text-center">
        <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
          Đơn hàng {order.orderCode}
        </p>
        <h1 className="mt-3 font-display text-4xl text-[#1F1B1A] italic md:text-5xl">{heading}</h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#7A6658]">
          {order.paymentMethod === "COD"
            ? "Đơn hàng đã được ghi nhận. Bạn sẽ thanh toán khi nhận hàng — vui lòng chuẩn bị sẵn số tiền cần thanh toán."
            : isPreorder && displayPaymentStatus === "PARTIALLY_PAID"
              ? `Đã thanh toán tiền cọc · Còn lại ${
                  order.remainingAmount != null
                    ? formatVnd(order.remainingAmount)
                    : formatVnd(Math.max(0, order.totalAmount - (order.depositAmount ?? 0)))
                } khi hàng về. Cửa hàng sẽ thông báo khi hàng sẵn sàng giao.`
              : displayPaymentStatus === "PAID"
                ? "Thanh toán SePay đã được xác nhận. Đơn hàng sẽ sớm được xử lý và giao tới bạn."
                : "Đơn hàng đã được ghi nhận. Vui lòng hoàn tất chuyển khoản SePay bên dưới để cửa hàng xác nhận và giao hàng."}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {orderMeta ? <Badge label={orderMeta.label} tone={orderMeta.tone} /> : null}
          <Badge label={paymentMeta.label} tone={paymentMeta.tone} />
          <span className="text-xs text-[#7A6658] tabular-nums">
            {formatDateTimeVN(order.createdAt)}
          </span>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-5">
        {isSepayOrder ? (
          <PaymentPanel
            payment={paymentSession ?? { provider: "SEPAY", requiresRedirect: false }}
            orderCode={order.orderCode}
            orderTotal={
              isPreorder && order.depositAmount != null && order.depositAmount > 0
                ? order.depositAmount
                : order.totalAmount
            }
            paymentStatus={displayPaymentStatus}
            isPolling={isPollingPayment}
            onRetry={() => void handleRetry()}
            isRetrying={isMember ? retryMutation.isPending : guestRetryMutation.isPending}
          />
        ) : (
          <section
            aria-label="Thanh toán khi nhận hàng"
            className="rounded-sm border border-[#D4C9BC] bg-[#F3EDE4] p-5 md:p-6"
          >
            <h2 className="font-display text-xl text-[#1F1B1A] italic">
              Thanh toán khi nhận hàng (COD)
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#7A6658]">
              Số tiền cần chuẩn bị khi nhận hàng:{" "}
              <span className="font-semibold text-[#1F1B1A] tabular-nums">
                {formatVnd(order.totalAmount)}
              </span>
              . Vui lòng giữ điện thoại để nhân viên giao hàng liên hệ trước khi giao.
            </p>
          </section>
        )}

        <OrderItemsList order={order} />

        <section
          aria-label="Thông tin giao hàng"
          className="rounded-sm border border-[#D4C9BC] bg-white p-5 md:p-6"
        >
          <h2 className="font-display text-xl text-[#1F1B1A] italic">Thông tin giao hàng</h2>
          <dl className="mt-3 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[#7A6658]">Người nhận</dt>
              <dd className="text-right font-medium">{order.recipientName}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#7A6658]">Số điện thoại</dt>
              <dd className="text-right tabular-nums">{order.recipientPhone}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#7A6658]">Địa chỉ giao</dt>
              <dd className="max-w-[60%] text-right">{order.shippingAddress}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#7A6658]">Phương thức thanh toán</dt>
              <dd className="text-right font-medium">
                {order.paymentMethod === "COD"
                  ? "Thanh toán khi nhận hàng (COD)"
                  : "Chuyển khoản ngân hàng (SePay QR)"}
              </dd>
            </div>
            {order.note ? (
              <div className="flex justify-between gap-4">
                <dt className="text-[#7A6658]">Ghi chú</dt>
                <dd className="max-w-[60%] text-right">{order.note}</dd>
              </div>
            ) : null}
          </dl>
        </section>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/shop"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#FAF7F2] uppercase transition-colors hover:bg-[#7A6658]"
          >
            Tiếp tục mua sắm
          </Link>
          {isMember ? (
            <Link
              to="/account"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#1F1B1A] uppercase transition-colors hover:bg-[#1F1B1A] hover:text-[#FAF7F2]"
            >
              Xem lịch sử đơn hàng
            </Link>
          ) : (
            <Link
              to="/lookup"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#1F1B1A] uppercase transition-colors hover:bg-[#1F1B1A] hover:text-[#FAF7F2]"
            >
              Tra cứu đơn hàng
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
