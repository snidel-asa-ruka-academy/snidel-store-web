"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Button, Field, Input } from "@/components/ui";
import { useAuthStore } from "@/features/auth/authStore";
import { useAddressesQuery } from "@/features/auth/useAuthQueries";
import { useCart, useCartDrawerStore } from "@/features/cart";
import {
  createReservation,
  estimateShippingFee,
  releaseReservation,
  usePlaceGuestOrderMutation,
  usePlaceOrderMutation,
  type ReservationCreated,
} from "@/features/orders";
import { useVoucherPreviewQuery } from "@/features/voucher";
import { useLoyaltyOverviewQuery } from "@/features/loyalty";
import { formatVnd } from "@/lib/format";
import { generateIdempotencyKey } from "@/lib/idempotency";
import type {
  Address,
  PaymentMethod,
  PlaceOrderResponse,
} from "@/types/api";
import { ApiError } from "@/types/problemDetail";
import {
  CheckoutSection,
  CheckoutStepper,
  PaymentOptions,
  ShippingOptions,
  type ShippingMethod,
} from "./CheckoutSteps";
import { CheckoutSummary } from "./CheckoutSummary";
import { VoucherSection } from "./VoucherSection";

interface FormValues {
  recipientName: string;
  email: string;
  phone: string;
  streetLine: string;
  ward: string;
  district: string;
  province: string;
  note: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

const INITIAL_VALUES: FormValues = {
  recipientName: "",
  email: "",
  phone: "",
  streetLine: "",
  ward: "",
  district: "",
  province: "",
  note: "",
};

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[\s.+-]/g, "");
  return /^0\d{8,10}$/.test(digits) || /^\d{9,11}$/.test(digits);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function buildShippingAddress(values: FormValues): string {
  const parts = [
    values.streetLine.trim(),
    values.ward.trim() ? `Phường/Xã ${values.ward.trim()}` : "",
    values.district.trim() ? `Quận/Huyện ${values.district.trim()}` : "",
    values.province.trim(),
  ].filter(Boolean);
  return parts.join(", ");
}

function validate(values: FormValues, isGuest: boolean): FormErrors {
  const errors: FormErrors = {};
  if (!values.recipientName.trim()) errors.recipientName = "Vui lòng nhập họ tên người nhận.";
  if (!values.phone.trim()) {
    errors.phone = "Vui lòng nhập số điện thoại.";
  } else if (!isValidPhone(values.phone)) {
    errors.phone = "Số điện thoại chưa đúng định dạng.";
  }
  if (isGuest) {
    if (!values.email.trim()) {
      errors.email = "Vui lòng nhập email để tra cứu đơn hàng.";
    } else if (!isValidEmail(values.email)) {
      errors.email = "Email chưa đúng định dạng.";
    }
  } else if (values.email.trim() && !isValidEmail(values.email)) {
    errors.email = "Email chưa đúng định dạng.";
  }
  if (!values.streetLine.trim()) errors.streetLine = "Vui lòng nhập địa chỉ cụ thể.";
  if (!values.ward.trim()) errors.ward = "Vui lòng nhập phường/xã.";
  if (!values.province.trim()) errors.province = "Vui lòng nhập tỉnh/thành phố.";
  return errors;
}

function addressToFormValues(address: Address): Partial<FormValues> {
  return {
    recipientName: address.recipientName ?? "",
    phone: address.phone ?? "",
    streetLine: address.streetLine ?? "",
    ward: address.ward ?? "",
    district: address.district ?? "",
    province: address.province ?? "",
  };
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function extractVoucherOrderError(error: ApiError): string | null {
  if (error.status !== 400 && error.status !== 409) return null;
  const fieldError = error.errors?.voucherCode;
  const isVoucherError =
    Boolean(fieldError) ||
    error.field === "voucherCode" ||
    Boolean(error.code && error.code.startsWith("VOUCHER"));
  if (!isVoucherError) return null;
  return (
    fieldError ||
    error.detail ||
    "Mã giảm giá không hợp lệ hoặc đã hết lượt sử dụng. Vui lòng chọn mã khác."
  );
}

export function CheckoutForm() {
  const navigate = useNavigate();
  const cart = useCart();
  const profile = useAuthStore((s) => s.profile);
  const isGuest = !profile;

  const addressesQuery = useAddressesQuery(!isGuest && Boolean(profile));
  const placeOrderMutation = usePlaceOrderMutation();
  const placeGuestOrderMutation = usePlaceGuestOrderMutation();

  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("standard");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [selectedAddressId, setSelectedAddressId] = useState<string>("custom");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [appliedVoucherCode, setAppliedVoucherCode] = useState<string | null>(null);
  const [voucherSubmitError, setVoucherSubmitError] = useState<string | null>(null);
  const [useStoreCredit, setUseStoreCredit] = useState(false);
  const loyaltyQuery = useLoyaltyOverviewQuery(Boolean(profile));
  const storeCreditBalance = loyaltyQuery.data?.storeCreditBalance ?? 0;
  const formId = useId().replace(/:/g, "");

  const checkoutSessionKeyRef = useRef<string>(generateIdempotencyKey());
  const reservationTokenRef = useRef<string | null>(null);
  const orderPlacedRef = useRef(false);
  const reservationGenRef = useRef(0);
  const [reservation, setReservation] = useState<ReservationCreated | null>(null);
  const [reservationNotice, setReservationNotice] = useState<string | null>(null);
  const [reservationNonce, setReservationNonce] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const hasPreorder = cart.items.some((item) => item.isPreorder);
  const preorderDepositPercent = hasPreorder
    ? (cart.items.find((item) => item.isPreorder)?.preorderDepositPercent ?? 30)
    : null;
  const itemsKey = cart.items
    .map((item) => `${item.variantId}x${item.quantity}`)
    .join(",");

  const shippingMethodCode = shippingMethod === "express" ? "EXPRESS" : "STANDARD";
  const shippingQuote = estimateShippingFee(cart.subtotal, values.province, shippingMethodCode);
  const voucherPreviewQuery = useVoucherPreviewQuery(
    appliedVoucherCode,
    cart.subtotal,
    shippingQuote.shippingFee,
  );
  const appliedVoucherPreview =
    appliedVoucherCode && voucherPreviewQuery.data?.valid ? voucherPreviewQuery.data : null;
  const voucherPreviewError = useMemo(() => {
    if (!appliedVoucherCode || voucherPreviewQuery.isLoading) return null;
    if (voucherPreviewQuery.isError) {
      const err = voucherPreviewQuery.error;
      if (err instanceof ApiError) {
        return err.detail || "Không thể kiểm tra mã giảm giá. Vui lòng thử lại.";
      }
      return "Không thể kiểm tra mã giảm giá. Vui lòng thử lại.";
    }
    if (voucherPreviewQuery.data && !voucherPreviewQuery.data.valid) {
      return voucherPreviewQuery.data.reason ?? "Mã giảm giá không hợp lệ.";
    }
    return null;
  }, [
    appliedVoucherCode,
    voucherPreviewQuery.isLoading,
    voucherPreviewQuery.isError,
    voucherPreviewQuery.error,
    voucherPreviewQuery.data,
  ]);

  const handleApplyVoucher = (code: string) => {
    setVoucherSubmitError(null);
    setAppliedVoucherCode(code);
  };

  const handleClearVoucher = () => {
    setVoucherSubmitError(null);
    setAppliedVoucherCode(null);
  };

  const addresses = useMemo(() => addressesQuery.data ?? [], [addressesQuery.data]);

  // Prefill default address / profile once.
  useEffect(() => {
    if (isGuest) return;
    if (profile) {
      setValues((prev) => ({
        ...prev,
        recipientName: prev.recipientName || profile.fullName || "",
        phone: prev.phone || profile.phone || "",
        email: prev.email || profile.email || "",
      }));
    }
    if (addresses.length > 0) {
      const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0];
      setValues((prev) => {
        const isPristine =
          !prev.streetLine && !prev.province && !prev.ward;
        if (!isPristine) return prev;
        return { ...prev, ...addressToFormValues(defaultAddress) };
      });
      setSelectedAddressId(String(defaultAddress.id));
    }
    // Only prefill once when profile/addresses first arrive.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, addresses.length]);

  // Pre-order orders require a SePay deposit; COD is not available.
  useEffect(() => {
    if (hasPreorder && paymentMethod !== "SEPAY") {
      setPaymentMethod("SEPAY");
    }
  }, [hasPreorder, paymentMethod]);

  // Soft-lock stock for 15 minutes while checkout is open. 409 → polite warning;
  // 404/503/network → degrade silently, checkout still works without a token.
  useEffect(() => {
    if (cart.isLoading || cart.items.length === 0 || orderPlacedRef.current) return;
    const gen = ++reservationGenRef.current;
    let cancelled = false;
    setReservation(null);
    setReservationNotice(null);

    void createReservation({
      checkoutSessionKey: checkoutSessionKeyRef.current,
      items: cart.items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
    })
      .then((created) => {
        if (cancelled || gen !== reservationGenRef.current || orderPlacedRef.current) {
          void releaseReservation(created.reservationToken).catch(() => undefined);
          return;
        }
        reservationTokenRef.current = created.reservationToken;
        setReservation(created);
        setNowMs(Date.now());
      })
      .catch((error: unknown) => {
        if (cancelled || gen !== reservationGenRef.current) return;
        if (error instanceof ApiError && error.status === 409) {
          setReservationNotice(
            "Một số sản phẩm trong giỏ vừa được người khác giữ hàng hoặc không đủ tồn kho. Vui lòng kiểm tra lại số lượng trước khi đặt.",
          );
        }
        // 404 / 503 / network: graceful degradation — checkout proceeds without soft-lock.
      });

    return () => {
      cancelled = true;
      reservationGenRef.current += 1;
      const token = reservationTokenRef.current;
      reservationTokenRef.current = null;
      if (token && !orderPlacedRef.current) {
        void releaseReservation(token).catch(() => undefined);
      }
    };
  }, [cart.isLoading, itemsKey, reservationNonce]);

  // 1s tick for the soft-lock countdown.
  useEffect(() => {
    if (!reservation) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [reservation]);

  const reservationRemainingSeconds = reservation
    ? Math.max(0, Math.ceil((new Date(reservation.expiresAt).getTime() - nowMs) / 1000))
    : 0;
  const reservationExpired = Boolean(reservation) && reservationRemainingSeconds <= 0;

  // Empty cart guard: redirect to /shop + open empty drawer.
  useEffect(() => {
    if (cart.isLoading) return;
    if (cart.items.length === 0) {
      useCartDrawerStore.getState().open();
      navigate("/shop", { replace: true });
    }
  }, [cart.isLoading, cart.items.length, navigate]);

  const handleAddressSelect = (addressId: string) => {
    setSelectedAddressId(addressId);
    if (addressId === "custom") return;
    const found = addresses.find((a) => String(a.id) === addressId);
    if (!found) return;
    setValues((prev) => ({ ...prev, ...addressToFormValues(found) }));
    setErrors({});
  };

  const updateField = (field: keyof FormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = e.target.value;
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
    if (field !== "streetLine" && field !== "ward" && field !== "district" && field !== "province") {
      // keep address selection
    } else if (selectedAddressId !== "custom") {
      setSelectedAddressId("custom");
    }
  };

  const errorSummary = useMemo(() => Object.values(errors).filter(Boolean) as string[], [errors]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = validate(values, isGuest);
    setErrors(nextErrors);
    setSubmitError(null);

    if (Object.keys(nextErrors).length > 0) {
      const firstField = Object.keys(nextErrors)[0] as keyof FormValues;
      const el = document.getElementById(`${formId}-${firstField}`);
      el?.focus({ preventScroll: false });
      return;
    }

    if (cart.items.length === 0) {
      useCartDrawerStore.getState().open();
      navigate("/shop", { replace: true });
      return;
    }

    const shippingAddress = buildShippingAddress(values);
    const note = values.note.trim() || null;
    const noteWithShipping = [
      shippingMethod === "express"
        ? `Vận chuyển nhanh (${shippingQuote.estimatedDays})`
        : `Vận chuyển tiết kiệm (${shippingQuote.estimatedDays})`,
      note,
    ]
      .filter(Boolean)
      .join(" · ");
    const shippingProvince = values.province.trim();

    setIsSubmitting(true);
    try {
      const voucherCode = appliedVoucherPreview?.code ?? null;
      const reservationToken = reservationTokenRef.current;
      let response: PlaceOrderResponse;
      let guestContact: string | undefined;
      if (isGuest) {
        response = await placeGuestOrderMutation.mutateAsync({
          idempotencyKey,
          body: {
            guestEmail: values.email.trim(),
            guestPhone: values.phone.trim(),
            recipientName: values.recipientName.trim(),
            recipientPhone: values.phone.trim(),
            shippingAddress,
            paymentMethod,
            note: noteWithShipping,
            voucherCode,
            shippingMethod: shippingMethodCode,
            shippingProvince,
            items: cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
            reservationToken,
          },
        });
        guestContact = values.email.trim() || values.phone.trim();
        try {
          window.sessionStorage.setItem(
            `snidel:guest-order:${response.order.orderCode}`,
            guestContact,
          );
        } catch {
          // sessionStorage may be unavailable (private mode / quota) — location state still carries it.
        }
        await cart.clearCart().catch(() => undefined);
        // Fresh key for the next order attempt.
        setIdempotencyKey(generateIdempotencyKey());
      } else {
        const useSavedAddress =
          selectedAddressId !== "custom" && addresses.some((a) => String(a.id) === selectedAddressId);
        response = await placeOrderMutation.mutateAsync({
          idempotencyKey,
          body: useSavedAddress
            ? {
                addressId: Number(selectedAddressId),
                paymentMethod,
                note: noteWithShipping,
                voucherCode,
                shippingMethod: shippingMethodCode,
                shippingProvince,
                reservationToken,
                useStoreCredit: useStoreCredit && storeCreditBalance > 0,
              }
            : {
                recipientName: values.recipientName.trim(),
                recipientPhone: values.phone.trim(),
                shippingAddress,
                paymentMethod,
                note: noteWithShipping,
                voucherCode,
                shippingMethod: shippingMethodCode,
                shippingProvince,
                reservationToken,
                useStoreCredit: useStoreCredit && storeCreditBalance > 0,
              },
        });
        setIdempotencyKey(generateIdempotencyKey());
      }

      // Order consumed the reservation server-side — do not release it on unmount.
      orderPlacedRef.current = true;
      reservationTokenRef.current = null;

      navigate(`/orders/${response.order.orderCode}`, {
        replace: true,
        state: {
          order: response.order,
          payment: response.payment,
          ...(guestContact ? { guestContact } : {}),
        },
      });
    } catch (error) {
      if (error instanceof ApiError) {
        const voucherOrderError = extractVoucherOrderError(error);
        if (voucherOrderError) {
          setVoucherSubmitError(voucherOrderError);
          setSubmitError(voucherOrderError);
          setIdempotencyKey(generateIdempotencyKey());
          return;
        }
        if (error.errors && Object.keys(error.errors).length > 0) {
          const mapped: FormErrors = {};
          for (const [key, message] of Object.entries(error.errors)) {
            if (key in values) {
              mapped[key as keyof FormValues] = message;
            }
          }
          // Map common backend field names onto form fields.
          const rawErrors = error.errors as Record<string, string>;
          if (rawErrors.guestEmail && !mapped.email) mapped.email = rawErrors.guestEmail;
          if (rawErrors.guestPhone && !mapped.phone) mapped.phone = rawErrors.guestPhone;
          if (rawErrors.recipientPhone && !mapped.phone) mapped.phone = rawErrors.recipientPhone;
          if (rawErrors.shippingAddress && !mapped.streetLine)
            mapped.streetLine = rawErrors.shippingAddress;
          setErrors((prev) => ({ ...prev, ...mapped }));
          setSubmitError("Vui lòng kiểm tra lại các trường được đánh dấu bên dưới.");
        } else {
          setSubmitError(error.detail || "Không thể đặt hàng. Vui lòng thử lại.");
        }
        // Network errors (status 0): reuse the same key on retry per spec.
        if (error.status !== 0) {
          setIdempotencyKey(generateIdempotencyKey());
        }
      } else {
        setSubmitError("Không thể đặt hàng. Vui lòng kiểm tra kết nối và thử lại.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (cart.isLoading) {
    return (
      <div aria-busy="true" aria-label="Đang tải giỏ hàng" className="mx-auto w-full max-w-7xl px-5 py-10 md:px-10 lg:px-14">
        <div className="grid gap-8 lg:grid-cols-[560px_1fr] lg:gap-12">
          <div className="space-y-4" aria-hidden="true">
            <div className="skeleton-shimmer h-40 w-full rounded-sm bg-[#EAE1D5]" />
            <div className="skeleton-shimmer h-32 w-full rounded-sm bg-[#EAE1D5]" />
            <div className="skeleton-shimmer h-32 w-full rounded-sm bg-[#EAE1D5]" />
          </div>
          <div className="skeleton-shimmer hidden h-64 w-full rounded-sm bg-[#EAE1D5] lg:block" aria-hidden="true" />
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return null;
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 pb-28 md:px-10 lg:px-14 lg:pb-16">
      <h1 className="font-display text-[32px] text-[#1F1B1A] italic md:text-4xl">Thanh toán</h1>

      <div className="mt-3 lg:hidden">
        <CheckoutSummary
          items={cart.items}
          subtotal={cart.subtotal}
          shippingFee={shippingQuote.shippingFee}
          estimatedDays={shippingQuote.estimatedDays}
          voucherPreview={appliedVoucherPreview}
          isMobileCollapsible
          preorderDepositPercent={hasPreorder ? (preorderDepositPercent ?? 30) : null}
        />
      </div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,560px)_1fr] lg:gap-12">
        <form
          id={`${formId}-form`}
          onSubmit={handleSubmit}
          noValidate
          className="flex min-w-0 flex-col gap-5"
        >
          <CheckoutStepper currentStep={1} />

          {profile && storeCreditBalance > 0 ? (
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-sm border border-[#D4C9BC] bg-[#FAF7F2] px-4 py-3 text-sm text-[#1F1B1A]">
              <span className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={useStoreCredit}
                  onChange={(e) => setUseStoreCredit(e.target.checked)}
                  className="h-4 w-4 accent-[#1F1B1A]"
                />
                <span>
                  Dùng ví <strong>Store Credit</strong> (khả dụng {formatVnd(storeCreditBalance)})
                </span>
              </span>
              <span className="text-xs text-[#7A6658]">Tự động khấu trừ khi đặt đơn</span>
            </label>
          ) : null}

          {reservationNotice ? (
            <div
              role="status"
              className="rounded-sm border border-[#E2B77A] bg-[#FBF1E2] px-4 py-3 text-sm leading-relaxed text-[#8A5A1F]"
            >
              {reservationNotice}
            </div>
          ) : null}

          {reservation ? (
            <div
              role="status"
              aria-live="polite"
              className={`flex flex-wrap items-center justify-between gap-3 rounded-sm border px-4 py-3 text-sm ${
                reservationExpired
                  ? "border-[#E2B77A] bg-[#FBF1E2] text-[#8A5A1F]"
                  : reservationRemainingSeconds <= 120
                    ? "border-[#E2B77A] bg-[#FBF1E2] text-[#8A5A1F]"
                    : "border-[#D4C9BC] bg-[#F3EDE4] text-[#1F1B1A]"
              }`}
            >
              <div className="min-w-0">
                <p className="font-medium tabular-nums">
                  {reservationExpired
                    ? "Phiên giữ hàng đã hết hạn"
                    : `Giữ hàng trong ${formatCountdown(reservationRemainingSeconds)}`}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed opacity-80">
                  {reservationExpired
                    ? "Số lượng giữ chỗ đã được trả về kho. Nhấn “Giữ lại hàng” để giữ chỗ thêm 15 phút trước khi đặt."
                    : "Chúng tôi tạm giữ số lượng bạn chọn trong 15 phút để tránh bị người khác mua mất. Đặt hàng trước khi hết giờ."}
                </p>
              </div>
              {reservationExpired ? (
                <button
                  type="button"
                  onClick={() => setReservationNonce((n) => n + 1)}
                  className="shrink-0 cursor-pointer rounded-full border border-[#8A5A1F] px-4 py-1.5 text-xs font-semibold tracking-[0.06em] uppercase transition-colors hover:bg-[#8A5A1F] hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                >
                  Giữ lại hàng
                </button>
              ) : null}
            </div>
          ) : null}

          {errorSummary.length > 0 || submitError ? (
            <div
              role="alert"
              className="rounded-sm border border-[#EBC8CF] bg-[#EBC8CF]/25 px-4 py-3 text-sm text-[#9F2D37]"
            >
              <p className="font-semibold">Vui lòng kiểm tra lại thông tin giao hàng</p>
              {submitError && errorSummary.length === 0 ? (
                <p className="mt-1">{submitError}</p>
              ) : (
                <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                  {(submitError ? [submitError, ...errorSummary] : errorSummary).map((msg, i) => (
                    <li key={`${msg}-${i}`}>{msg}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          {!isGuest && addresses.length > 0 ? (
            <CheckoutSection number="—" title="Sổ địa chỉ của bạn" current={false}>
              <Field label="Chọn địa chỉ giao hàng">
                <select
                  value={selectedAddressId}
                  onChange={(e) => handleAddressSelect(e.target.value)}
                  className="w-full rounded-sm border border-[#D4C9BC] bg-white px-3.5 py-2.5 text-sm text-[#1F1B1A] transition-colors focus:border-[#1F1B1A] focus:outline-none"
                >
                  <option value="custom">Nhập địa chỉ mới</option>
                  {addresses.map((a) => (
                    <option key={a.id} value={String(a.id)}>
                      {a.recipientName} · {a.streetLine}, {a.ward}
                      {a.district ? `, ${a.district}` : ""}, {a.province}
                      {a.isDefault ? " (Mặc định)" : ""}
                    </option>
                  ))}
                </select>
              </Field>
              <p className="mt-2 text-xs text-[#7A6658]">
                Chọn một địa chỉ đã lưu để điền nhanh, hoặc chọn “Nhập địa chỉ mới” và sửa trực
                tiếp bên dưới.
              </p>
            </CheckoutSection>
          ) : null}

          <CheckoutSection number="01" title="Giao hàng" current>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Họ tên người nhận" required error={errors.recipientName}>
                <Input
                  id={`${formId}-recipientName`}
                  name="recipientName"
                  autoComplete="name"
                  placeholder="Ví dụ: Nguyễn Minh Anh"
                  value={values.recipientName}
                  onChange={updateField("recipientName")}
                />
              </Field>

              <Field label="Số điện thoại" required error={errors.phone}>
                <Input
                  id={`${formId}-phone`}
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="09xx xxx xxx"
                  value={values.phone}
                  onChange={updateField("phone")}
                />
              </Field>

              <div className="sm:col-span-2">
                <Field
                  label={isGuest ? "Email (để tra cứu đơn hàng)" : "Email"}
                  required={isGuest}
                  hint={
                    isGuest
                      ? "Email này dùng để tra cứu đơn hàng ở mục Tra cứu đơn."
                      : undefined
                  }
                  error={errors.email}
                >
                  <Input
                    id={`${formId}-email`}
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="ban@email.com"
                    value={values.email}
                    onChange={updateField("email")}
                  />
                </Field>
              </div>

              <div className="sm:col-span-2">
                <Field label="Địa chỉ cụ thể" required error={errors.streetLine}>
                  <Input
                    id={`${formId}-streetLine`}
                    name="streetLine"
                    autoComplete="street-address"
                    placeholder="Số nhà, tên đường…"
                    value={values.streetLine}
                    onChange={updateField("streetLine")}
                  />
                </Field>
              </div>

              <Field label="Phường / Xã" required error={errors.ward}>
                <Input
                  id={`${formId}-ward`}
                  placeholder="Ví dụ: Phường Bến Nghé"
                  value={values.ward}
                  onChange={updateField("ward")}
                />
              </Field>

              <Field label="Quận / Huyện" error={errors.district}>
                <Input
                  id={`${formId}-district`}
                  placeholder="Ví dụ: Quận 1"
                  value={values.district}
                  onChange={updateField("district")}
                />
              </Field>

              <Field
                label="Tỉnh / Thành phố"
                required
                error={errors.province}
                className="sm:col-span-2"
              >
                <Input
                  id={`${formId}-province`}
                  autoComplete="address-level1"
                  placeholder="Ví dụ: TP. Hồ Chí Minh"
                  value={values.province}
                  onChange={updateField("province")}
                />
              </Field>

              <div className="sm:col-span-2">
                <Field label="Ghi chú đơn hàng (không bắt buộc)">
                  <Input
                    id={`${formId}-note`}
                    placeholder="Thời gian giao phù hợp, hướng dẫn giao hàng…"
                    value={values.note}
                    onChange={updateField("note")}
                  />
                </Field>
              </div>
            </div>

            {!isGuest ? (
              <p className="mt-3 text-xs text-[#7A6658]">
                Bạn đã đăng nhập — địa chỉ mặc định đã được điền sẵn. Bạn vẫn có thể sửa trước khi
                đặt hàng.
              </p>
            ) : (
              <p className="mt-3 text-xs text-[#7A6658]">
                Bạn đang đặt hàng với tư cách khách. Không cần đăng nhập để hoàn tất đơn hàng.
              </p>
            )}
          </CheckoutSection>

          <CheckoutSection number="02" title="Vận chuyển">
            <ShippingOptions value={shippingMethod} onChange={setShippingMethod} />
          </CheckoutSection>

          <CheckoutSection number="03" title="Thanh toán">
            <PaymentOptions
              value={paymentMethod}
              onChange={setPaymentMethod}
              preorderOnly={hasPreorder}
            />
            {hasPreorder ? (
              <p
                role="status"
                className="mt-3 rounded-sm border border-[#D4C9BC] bg-[#F3EDE4] px-3.5 py-2.5 text-xs leading-relaxed text-[#7A6658]"
              >
                Đơn đặt trước yêu cầu đặt cọc qua SePay
                {preorderDepositPercent != null
                  ? ` (${preorderDepositPercent}% giá trị sản phẩm đặt trước).`
                  : "."}{" "}
                Phần còn lại sẽ được thông báo thanh toán khi hàng về.
              </p>
            ) : null}
          </CheckoutSection>

          <CheckoutSection number="—" title="Mã giảm giá" current={false}>
            <VoucherSection
              subtotal={cart.subtotal}
              appliedCode={appliedVoucherCode}
              preview={appliedVoucherPreview}
              isChecking={voucherPreviewQuery.isFetching && Boolean(appliedVoucherCode)}
              previewError={voucherPreviewError}
              submitError={voucherSubmitError}
              onApply={handleApplyVoucher}
              onClear={handleClearVoucher}
            />
          </CheckoutSection>

          <div className="hidden lg:block">
            <Button type="submit" variant="primary" fullWidth loading={isSubmitting}>
              Đặt hàng · {cart.totalQuantity} sản phẩm
            </Button>
            <p className="mt-2 text-center text-xs text-[#7A6658]">
              Bằng việc đặt hàng, bạn đồng ý với điều khoản mua sắm của cửa hàng.
            </p>
          </div>
        </form>

        <div className="hidden min-w-0 lg:sticky lg:top-28 lg:block">
          <CheckoutSummary
            items={cart.items}
            subtotal={cart.subtotal}
            shippingFee={shippingQuote.shippingFee}
            estimatedDays={shippingQuote.estimatedDays}
            voucherPreview={appliedVoucherPreview}
            preorderDepositPercent={hasPreorder ? (preorderDepositPercent ?? 30) : null}
          />
          <Button
            type="submit"
            form={`${formId}-form`}
            variant="primary"
            fullWidth
            loading={isSubmitting}
            className="mt-4"
          >
            Đặt hàng
          </Button>
        </div>
      </div>

      {/* Mobile sticky CTA */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#D4C9BC] bg-[#FAF7F2]/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] tracking-[0.06em] text-[#7A6658] uppercase">Tạm tính</p>
            <p className="truncate text-base font-semibold tabular-nums">
              {formatVnd(cart.subtotal)}
            </p>
          </div>
          <Button
            type="submit"
            form={`${formId}-form`}
            variant="primary"
            loading={isSubmitting}
            className="shrink-0"
          >
            Đặt hàng
          </Button>
        </div>
      </div>
    </div>
  );
}
