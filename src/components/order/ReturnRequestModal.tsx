import { useEffect, useId, useState } from "react";
import { Button, EditorialDialog, Field } from "@/components/ui";
import {
  getReturnTypeLabel,
  useCreateReturnMutation,
  type ReturnRequest,
  type ReturnRequestType,
} from "@/features/aftersales";
import { formatVnd } from "@/lib/format";
import { isApiError } from "@/types/problemDetail";
import type { Order, OrderItem } from "@/types/api";

const RETURN_TYPES: ReturnRequestType[] = ["EXCHANGE_SIZE", "RETURN_REFUND", "DEFECT_REPORT"];
const SIZES = ["XS", "S", "M", "L"] as const;
const MIN_REASON = 10;
const MAX_EVIDENCE_URL = 500;

function isHttpsUrl(value: string): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname);
  } catch {
    return false;
  }
}

export interface ReturnRequestModalProps {
  open: boolean;
  onClose: () => void;
  order: Order;
  /** Contact used to verify guest ownership; omitted for logged-in members. */
  contactEmail?: string;
  contactPhone?: string;
}

interface FormState {
  orderItemId: number;
  type: ReturnRequestType;
  requestedSize: string;
  reason: string;
  evidenceImageUrl: string;
}

function initialForm(order: Order): FormState {
  return {
    orderItemId: order.items[0]?.id ?? 0,
    type: "EXCHANGE_SIZE",
    requestedSize: "",
    reason: "",
    evidenceImageUrl: "",
  };
}

export function ReturnRequestModal({
  open,
  onClose,
  order,
  contactEmail,
  contactPhone,
}: ReturnRequestModalProps) {
  const formId = useId().replace(/:/g, "");
  const mutation = useCreateReturnMutation();
  const [form, setForm] = useState<FormState>(() => initialForm(order));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [createdRequest, setCreatedRequest] = useState<ReturnRequest | null>(null);
  const [brokenPreviewUrl, setBrokenPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setForm(initialForm(order));
    setErrors({});
    setSubmitError(null);
    setSubmitted(false);
    setCreatedRequest(null);
    setBrokenPreviewUrl(null);
  }, [open, order]);

  const selectedItem: OrderItem | undefined = order.items.find(
    (item) => item.id === form.orderItemId,
  );
  const needsSize = form.type === "EXCHANGE_SIZE";
  const trimmedEvidenceUrl = form.evidenceImageUrl.trim();
  const showEvidencePreview =
    isHttpsUrl(trimmedEvidenceUrl) && brokenPreviewUrl !== trimmedEvidenceUrl;
  const requestedSizeOutOfStock = createdRequest?.requestedSizeInStock === false;

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function validate(): Record<string, string> {
    const next: Record<string, string> = {};
    if (!selectedItem) next.orderItemId = "Vui lòng chọn sản phẩm cần đổi / trả.";
    if (needsSize) {
      if (!form.requestedSize) next.requestedSize = "Vui lòng chọn size muốn đổi.";
      else if (selectedItem && form.requestedSize === selectedItem.size) {
        next.requestedSize = "Size muốn đổi phải khác size hiện tại của sản phẩm.";
      }
    }
    const reason = form.reason.trim();
    if (!reason) next.reason = "Vui lòng nhập lý do.";
    else if (reason.length < MIN_REASON) {
      next.reason = `Lý do cần ít nhất ${MIN_REASON} ký tự để shop xử lý nhanh hơn.`;
    } else if (reason.length > 1000) {
      next.reason = "Lý do tối đa 1000 ký tự.";
    }
    if (trimmedEvidenceUrl) {
      if (trimmedEvidenceUrl.length > MAX_EVIDENCE_URL) {
        next.evidenceImageUrl = `Link ảnh tối đa ${MAX_EVIDENCE_URL} ký tự.`;
      } else if (!isHttpsUrl(trimmedEvidenceUrl)) {
        next.evidenceImageUrl = "Link ảnh cần bắt đầu bằng https:// để đảm bảo an toàn.";
      }
    }
    return next;
  }

  async function handleSubmit() {
    setSubmitError(null);
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !selectedItem) return;

    try {
      const created = await mutation.mutateAsync({
        orderCode: order.orderCode,
        orderItemId: selectedItem.id,
        productName: selectedItem.productName,
        currentSize: selectedItem.size,
        requestedType: form.type,
        requestedSize: needsSize ? form.requestedSize : null,
        reason: form.reason.trim(),
        contactEmail: contactEmail || undefined,
        contactPhone: contactPhone || undefined,
        ...(trimmedEvidenceUrl ? { evidenceImageUrl: trimmedEvidenceUrl } : {}),
      });
      setCreatedRequest(created);
      setSubmitted(true);
    } catch (caught) {
      if (isApiError(caught)) {
        if (caught.field) {
          setErrors((prev) => ({ ...prev, [caught.field as string]: caught.detail }));
        }
        setSubmitError(caught.detail);
      } else {
        setSubmitError("Không gửi được yêu cầu lúc này. Vui lòng thử lại sau ít phút.");
      }
    }
  }

  return (
    <EditorialDialog open={open} onClose={onClose} variant="modal-center" label="Yêu cầu đổi size / trả hàng">
      <div className="max-h-[85dvh] overflow-y-auto p-6 sm:p-8">
        <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
          Đơn {order.orderCode}
        </p>
        <h2 className="mt-1 font-display text-3xl text-[#1F1B1A] italic">
          Yêu cầu đổi size / trả hàng
        </h2>

        {submitted ? (
          <div className="mt-6 flex flex-col gap-4">
            <div
              role="status"
              className="border border-[#CDE0D5] bg-[#F4F9F6] px-4 py-3 text-sm leading-relaxed text-[#2D6A4F]"
            >
              Đã gửi yêu cầu cho đơn {order.orderCode}. Shop sẽ phản hồi qua email / số điện thoại bạn
              đã cung cấp khi đặt hàng.
            </div>
            {requestedSizeOutOfStock ? (
              <div
                role="status"
                className="border border-[#E3D5C1] bg-[#FAF7F2] px-4 py-3 text-sm leading-relaxed text-[#5C4A3D]"
              >
                Size {createdRequest?.requestedSize ?? "bạn chọn"} hiện đang tạm hết hàng. Bạn có thể
                cân nhắc chọn size khác hoặc chờ shop bổ sung hàng — yêu cầu của bạn vẫn được ghi
                nhận và shop sẽ liên hệ để hỗ trợ.
              </div>
            ) : null}
            <div className="flex justify-end">
              <Button type="button" variant="primary" onClick={onClose}>
                Đóng
              </Button>
            </div>
          </div>
        ) : (
          <form
            className="mt-6 flex flex-col gap-5"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void handleSubmit();
            }}
          >
            <Field label="Sản phẩm" required error={errors.orderItemId}>
              <select
                value={form.orderItemId}
                onChange={(event) => update("orderItemId", Number(event.target.value))}
                disabled={mutation.isPending}
                className="w-full rounded-sm border border-[#D4C9BC] bg-white px-3.5 py-2.5 text-sm text-[#1F1B1A] focus:border-[#1F1B1A] focus:outline-none disabled:opacity-50 aria-[invalid=true]:border-[#9F2D37]"
              >
                {order.items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.productName} · {item.colorName} · Size {item.size} · {formatVnd(item.unitPrice)}
                  </option>
                ))}
              </select>
            </Field>

            <fieldset>
              <legend className="text-[13px] font-medium text-[#1F1B1A]">
                Loại yêu cầu <span aria-hidden="true" className="text-[#9F2D37]">*</span>
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {RETURN_TYPES.map((type) => {
                  const active = form.type === type;
                  return (
                    <label
                      key={type}
                      className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-[13px] font-medium transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1F1B1A] ${
                        active
                          ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                          : "border-[#D4C9BC] bg-white text-[#1F1B1A] hover:border-[#1F1B1A]"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`${formId}-type`}
                        value={type}
                        checked={active}
                        onChange={() => update("type", type)}
                        disabled={mutation.isPending}
                        className="sr-only"
                      />
                      {getReturnTypeLabel(type)}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {needsSize ? (
              <fieldset aria-describedby={errors.requestedSize ? `${formId}-size-error` : undefined}>
                <legend className="text-[13px] font-medium text-[#1F1B1A]">
                  Size muốn đổi <span aria-hidden="true" className="text-[#9F2D37]">*</span>
                </legend>
                {selectedItem ? (
                  <p className="mt-1 text-xs text-[#7A6658]">Size hiện tại: {selectedItem.size}</p>
                ) : null}
                <div className="mt-2 flex flex-wrap gap-2">
                  {SIZES.map((size) => {
                    const active = form.requestedSize === size;
                    const sameAsCurrent = selectedItem?.size === size;
                    return (
                      <label
                        key={size}
                        className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border px-4 text-[13px] font-semibold transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1F1B1A] ${
                          active
                            ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                            : "border-[#D4C9BC] bg-white text-[#1F1B1A] hover:border-[#1F1B1A]"
                        } ${sameAsCurrent ? "opacity-60" : ""}`}
                      >
                        <input
                          type="radio"
                          name={`${formId}-size`}
                          value={size}
                          checked={active}
                          onChange={() => update("requestedSize", size)}
                          disabled={mutation.isPending}
                          aria-invalid={errors.requestedSize ? true : undefined}
                          className="sr-only"
                        />
                        {size}
                      </label>
                    );
                  })}
                </div>
                {errors.requestedSize ? (
                  <p id={`${formId}-size-error`} className="mt-1.5 text-xs text-[#9F2D37]">
                    {errors.requestedSize}
                  </p>
                ) : null}
              </fieldset>
            ) : null}

            <Field
              label="Lý do"
              required
              error={errors.reason}
              hint={
                form.type === "DEFECT_REPORT"
                  ? "Mô tả rõ lỗi sản phẩm (vị trí, tình trạng) để shop hỗ trợ nhanh nhất."
                  : "Ví dụ: áo hơi chật vai, muốn đổi lên size M."
              }
            >
              <textarea
                rows={4}
                value={form.reason}
                onChange={(event) => update("reason", event.target.value)}
                disabled={mutation.isPending}
                maxLength={1000}
                placeholder="Nhập lý do đổi size / trả hàng..."
                className="w-full rounded-sm border border-[#D4C9BC] bg-white px-3.5 py-2.5 text-sm text-[#1F1B1A] placeholder:text-[#7A6658]/70 focus:border-[#1F1B1A] focus:outline-none disabled:opacity-50 aria-[invalid=true]:border-[#9F2D37]"
              />
            </Field>

            <Field
              label="Link ảnh minh chứng (https://)"
              error={errors.evidenceImageUrl}
              hint="Tùy chọn — dán link ảnh sản phẩm / lỗi để shop xử lý nhanh hơn."
            >
              <input
                type="url"
                inputMode="url"
                value={form.evidenceImageUrl}
                onChange={(event) => update("evidenceImageUrl", event.target.value)}
                disabled={mutation.isPending}
                maxLength={MAX_EVIDENCE_URL}
                placeholder="https://..."
                aria-invalid={errors.evidenceImageUrl ? true : undefined}
                className="w-full rounded-sm border border-[#D4C9BC] bg-white px-3.5 py-2.5 text-sm text-[#1F1B1A] placeholder:text-[#7A6658]/70 focus:border-[#1F1B1A] focus:outline-none disabled:opacity-50 aria-[invalid=true]:border-[#9F2D37]"
              />
            </Field>
            {showEvidencePreview ? (
              <img
                src={trimmedEvidenceUrl}
                alt="Ảnh minh chứng"
                onError={() => setBrokenPreviewUrl(trimmedEvidenceUrl)}
                className="-mt-3 h-20 w-20 rounded-sm border border-[#D4C9BC] bg-[#FAF7F2] object-cover"
              />
            ) : null}

            {submitError ? (
              <p role="alert" className="text-sm leading-relaxed text-[#9F2D37]">
                {submitError}
              </p>
            ) : null}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="ghost" onClick={onClose} disabled={mutation.isPending}>
                Hủy
              </Button>
              <Button type="submit" variant="primary" loading={mutation.isPending}>
                Gửi yêu cầu
              </Button>
            </div>
          </form>
        )}
      </div>
    </EditorialDialog>
  );
}
