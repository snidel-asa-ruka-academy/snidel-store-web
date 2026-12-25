import type { ReactNode } from "react";
import type { PaymentMethod } from "@/types/api";

export type ShippingMethod = "standard" | "express";

export interface CheckoutStepperProps {
  currentStep?: 1 | 2 | 3;
}

export function CheckoutStepper({ currentStep = 1 }: CheckoutStepperProps) {
  const steps: { number: string; label: string; step: number }[] = [
    { number: "01", label: "Giao hàng", step: 1 },
    { number: "02", label: "Vận chuyển", step: 2 },
    { number: "03", label: "Thanh toán", step: 3 },
  ];

  return (
    <ol
      aria-label="Tiến trình thanh toán"
      className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm"
    >
      {steps.map((s, idx) => {
        const isCurrent = s.step === currentStep;
        return (
          <li key={s.number} className="flex items-center gap-5">
            <span
              aria-current={isCurrent ? "step" : undefined}
              className={
                isCurrent
                  ? "font-semibold text-[#1F1B1A]"
                  : "text-[#7A6658]"
              }
            >
              <span className="mr-1.5 tabular-nums">{s.number}</span>
              {s.label}
            </span>
            {idx < steps.length - 1 ? (
              <span aria-hidden="true" className="h-px w-6 bg-[#D4C9BC]" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function CheckoutSection({
  number,
  title,
  children,
  current = false,
}: {
  number: string;
  title: string;
  children: ReactNode;
  current?: boolean;
}) {
  return (
    <section
      aria-current={current ? "step" : undefined}
      className="rounded-sm border border-[#D4C9BC] bg-white/60 p-5 md:p-6"
    >
      <h2 className="flex items-baseline gap-2.5">
        <span className="text-xs font-semibold tracking-[0.08em] text-[#7A6658] tabular-nums">
          {number}
        </span>
        <span className="text-[15px] font-semibold text-[#1F1B1A]">{title}</span>
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export interface ShippingOptionsProps {
  value: ShippingMethod;
  onChange: (value: ShippingMethod) => void;
}

export function ShippingOptions({ value, onChange }: ShippingOptionsProps) {
  const options: { id: ShippingMethod; title: string; description: string }[] = [
    {
      id: "standard",
      title: "Tiết kiệm",
      description: "Nội thành 25.000₫ / Ngoại tỉnh 35.000₫ · Freeship từ 2.000.000₫",
    },
    {
      id: "express",
      title: "Nhanh",
      description: "Hỏa tốc 55.000₫ (1–2 ngày)",
    },
  ];

  return (
    <fieldset>
      <legend className="sr-only">Phương thức vận chuyển</legend>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {options.map((opt) => {
          const selected = value === opt.id;
          return (
            <label
              key={opt.id}
              className={`cursor-pointer rounded-sm border p-3.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#1F1B1A] ${
                selected
                  ? "border-[#1F1B1A] bg-[#FAF7F2]"
                  : "border-[#D4C9BC] bg-white hover:border-[#1F1B1A]"
              }`}
            >
              <span className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name="shipping-method"
                  value={opt.id}
                  checked={selected}
                  onChange={() => onChange(opt.id)}
                  className="mt-0.5 h-4 w-4 accent-[#1F1B1A]"
                />
                <span>
                  <span className="block text-sm font-semibold text-[#1F1B1A]">{opt.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#7A6658]">
                    {opt.description}
                  </span>
                </span>
              </span>
            </label>
          );
        })}
      </div>
      <p className="mt-2.5 text-xs text-[#7A6658]">
        Phí vận chuyển ước tính theo tỉnh/thành phố và được xác nhận khi tạo đơn.
      </p>
    </fieldset>
  );
}

export interface PaymentOptionsProps {
  value: PaymentMethod;
  onChange: (value: PaymentMethod) => void;
  /** Pre-order items require a SePay deposit; COD is unavailable. */
  preorderOnly?: boolean;
}

export function PaymentOptions({ value, onChange, preorderOnly = false }: PaymentOptionsProps) {
  const options: { id: PaymentMethod; title: string; description: string }[] = [
    {
      id: "COD",
      title: "Thanh toán khi nhận hàng (COD)",
      description: preorderOnly
        ? "Không áp dụng cho đơn đặt trước — đơn đặt trước yêu cầu đặt cọc qua SePay."
        : "Thanh toán tiền mặt hoặc thẻ khi đơn hàng được giao tới bạn.",
    },
    {
      id: "SEPAY",
      title: preorderOnly
        ? "Đặt cọc qua SePay QR"
        : "Chuyển khoản ngân hàng (SePay QR)",
      description: preorderOnly
        ? "Quét mã QR / chuyển khoản tiền cọc theo thông tin trong trang xác nhận đơn. Phần còn lại thanh toán khi hàng về."
        : "Quét mã QR / chuyển khoản theo thông tin trong trang xác nhận đơn. Trạng thái thanh toán được cập nhật tự động.",
    },
  ];

  return (
    <fieldset>
      <legend className="sr-only">Phương thức thanh toán</legend>
      <div className="grid gap-2.5">
        {options.map((opt) => {
          const selected = value === opt.id;
          const disabled = preorderOnly && opt.id === "COD";
          return (
            <label
              key={opt.id}
              aria-disabled={disabled || undefined}
              className={`rounded-sm border p-3.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#1F1B1A] ${
                disabled
                  ? "cursor-not-allowed border-[#D4C9BC] bg-[#F3EDE4] opacity-60"
                  : selected
                    ? "cursor-pointer border-[#1F1B1A] bg-[#FAF7F2]"
                    : "cursor-pointer border-[#D4C9BC] bg-white hover:border-[#1F1B1A]"
              }`}
            >
              <span className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name="payment-method"
                  value={opt.id}
                  checked={selected}
                  disabled={disabled}
                  onChange={() => onChange(opt.id)}
                  className="mt-0.5 h-4 w-4 accent-[#1F1B1A] disabled:cursor-not-allowed"
                />
                <span>
                  <span className="block text-sm font-semibold text-[#1F1B1A]">{opt.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#7A6658]">
                    {opt.description}
                  </span>
                </span>
              </span>
            </label>
          );
        })}
      </div>
      {value === "SEPAY" ? (
        <p role="status" className="mt-2.5 text-xs text-[#7A6658]">
          Sau khi đặt hàng, bạn sẽ thấy mã QR và thông tin chuyển khoản trên trang xác nhận đơn.
        </p>
      ) : null}
    </fieldset>
  );
}
