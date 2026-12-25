"use client";

import { useMemo, useState, type FormEvent, type RefObject } from "react";
import { Link } from "@/lib/router-compat";
import { Check, Copy, Link2 } from "lucide-react";
import { Button, EditorialDialog, Field, Input, StateView } from "@/components/ui";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import { EDITIONS } from "@/data/capsule";
import { resolveProductImage, useProductsQuery } from "@/features/catalog";
import {
  useCreateLookbookMutation,
  type LookbookEditionCode,
  type LookbookResponse,
} from "@/features/lookbook";
import { formatVnd } from "@/lib/format";
import { showToast } from "@/lib/toastStore";
import { isApiError } from "@/types/problemDetail";

const EDITION_CODES: LookbookEditionCode[] = ["1023", "1201"];
const MIN_PRODUCTS = 2;
const MAX_PRODUCTS = 6;
const MIN_TITLE = 3;
const MAX_TITLE = 120;
const MAX_DESCRIPTION = 500;

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy copy path.
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export interface CreateLookbookModalProps {
  open: boolean;
  onClose: () => void;
  triggerRef?: RefObject<HTMLElement | null>;
}

/**
 * Editorial modal for authenticated members to curate a "My Select" lookbook
 * from real catalog products and copy its shareable link.
 */
export function CreateLookbookModal({ open, onClose, triggerRef }: CreateLookbookModalProps) {
  return (
    <EditorialDialog
      open={open}
      onClose={onClose}
      triggerRef={triggerRef}
      variant="modal-center"
      label="Tạo My Select của bạn"
    >
      {open ? <CreateLookbookForm onClose={onClose} /> : null}
    </EditorialDialog>
  );
}

interface FormErrors {
  title?: string;
  description?: string;
  products?: string;
}

function CreateLookbookForm({ onClose }: { onClose: () => void }) {
  const productsQuery = useProductsQuery({ size: 24 });
  const mutation = useCreateLookbookMutation();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [editionCode, setEditionCode] = useState<LookbookEditionCode>("1023");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [created, setCreated] = useState<LookbookResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const products = productsQuery.data?.items ?? [];
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  function toggleProduct(productId: number) {
    setSelectedIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= MAX_PRODUCTS) {
        return prev;
      }
      return [...prev, productId];
    });
    setErrors((prev) => (prev.products ? { ...prev, products: undefined } : prev));
  }

  function validate(): boolean {
    const next: FormErrors = {};
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < MIN_TITLE) {
      next.title = `Tiêu đề cần ít nhất ${MIN_TITLE} ký tự.`;
    } else if (trimmedTitle.length > MAX_TITLE) {
      next.title = `Tiêu đề tối đa ${MAX_TITLE} ký tự.`;
    }
    if (description.trim().length > MAX_DESCRIPTION) {
      next.description = `Mô tả tối đa ${MAX_DESCRIPTION} ký tự.`;
    }
    if (selectedIds.length < MIN_PRODUCTS) {
      next.products = `Chọn ít nhất ${MIN_PRODUCTS} sản phẩm.`;
    } else if (selectedIds.length > MAX_PRODUCTS) {
      next.products = `Chỉ chọn tối đa ${MAX_PRODUCTS} sản phẩm.`;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    if (!validate()) return;
    try {
      const result = await mutation.mutateAsync({
        title: title.trim(),
        description: description.trim() || undefined,
        editionCode,
        productIds: selectedIds,
      });
      setCreated(result);
    } catch (caught) {
      setSubmitError(
        isApiError(caught)
          ? caught.detail
          : "Không tạo được My Select lúc này. Vui lòng thử lại sau ít phút.",
      );
    }
  }

  const shareUrl = created
    ? `${window.location.origin}/my-select/${encodeURIComponent(created.shareSlug)}`
    : "";

  async function handleCopy() {
    if (!shareUrl) return;
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      showToast({ kind: "success", title: "Đã sao chép link chia sẻ" });
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      showToast({
        kind: "error",
        title: "Không thể sao chép link",
        description: "Bạn hãy bôi đen và sao chép link thủ công.",
      });
    }
  }

  if (created) {
    return (
      <div className="max-h-[88dvh] overflow-y-auto p-6 sm:p-8">
        <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
          My Select đã xuất bản
        </p>
        <h2 className="mt-2 font-display text-3xl text-[#1F1B1A] italic">{created.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#7A6658]">
          Bộ tuyển chọn của bạn đã sẵn sàng để chia sẻ. Bất kỳ ai có link đều có thể xem.
        </p>

        <div className="mt-5 flex flex-col gap-2 border border-[#D4C9BC] bg-[#F3EDE4] p-4">
          <span className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            Link chia sẻ
          </span>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={shareUrl}
              aria-label="Link chia sẻ My Select"
              onFocus={(event) => event.currentTarget.select()}
              className="min-w-0 flex-1 rounded-sm border border-[#D4C9BC] bg-white px-3 py-2 text-xs text-[#1F1B1A] focus:border-[#1F1B1A] focus:outline-none"
            />
            <Button type="button" variant="primary" onClick={() => void handleCopy()}>
              {copied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              {copied ? "Đã chép" : "Sao chép"}
            </Button>
          </div>
          <span className="text-xs text-[#7A6658]">/my-select/{created.shareSlug}</span>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose}>
            Đóng
          </Button>
          <Link
            to={`/my-select/${encodeURIComponent(created.shareSlug)}`}
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#1F1B1A] uppercase transition-colors duration-200 hover:bg-[#1F1B1A] hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
          >
            Xem trang My Select
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-h-[88dvh] overflow-y-auto p-6 sm:p-8">
      <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
        My Select · Tuyển chọn cá nhân
      </p>
      <h2 className="mt-2 font-display text-3xl text-[#1F1B1A] italic">
        Tạo My Select của bạn
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[#7A6658]">
        Chọn từ {MIN_PRODUCTS} đến {MAX_PRODUCTS} sản phẩm yêu thích, đặt tên cho bộ sưu tập và
        chia sẻ với mọi người.
      </p>

      <form
        className="mt-6 flex flex-col gap-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit(event);
        }}
      >
        <Field
          label="Tiêu đề"
          required
          error={errors.title}
          hint={`${title.trim().length}/${MAX_TITLE} ký tự`}
        >
          <Input
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setErrors((prev) => (prev.title ? { ...prev, title: undefined } : prev));
            }}
            maxLength={MAX_TITLE}
            placeholder="Ví dụ: Street Meets Formal"
            disabled={mutation.isPending}
          />
        </Field>

        <Field
          label="Mô tả"
          error={errors.description}
          hint={`Không bắt buộc · tối đa ${MAX_DESCRIPTION} ký tự`}
        >
          <textarea
            rows={3}
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              setErrors((prev) =>
                prev.description ? { ...prev, description: undefined } : prev,
              );
            }}
            maxLength={MAX_DESCRIPTION}
            placeholder="Cảm hứng phối đồ cho bộ tuyển chọn này..."
            disabled={mutation.isPending}
            className="w-full rounded-sm border border-[#D4C9BC] bg-white px-3.5 py-2.5 text-sm text-[#1F1B1A] placeholder:text-[#7A6658]/70 transition-colors duration-200 focus:border-[#1F1B1A] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[#9F2D37]"
          />
        </Field>

        <fieldset>
          <legend className="text-[13px] font-medium text-[#1F1B1A]">
            Phiên bản <span aria-hidden="true" className="text-[#9F2D37]">*</span>
          </legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {EDITION_CODES.map((code) => {
              const active = editionCode === code;
              return (
                <label
                  key={code}
                  className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border px-4 text-center text-[13px] font-medium transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1F1B1A] ${
                    active
                      ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                      : "border-[#D4C9BC] bg-white text-[#1F1B1A] hover:border-[#1F1B1A]"
                  }`}
                >
                  <input
                    type="radio"
                    name="lookbook-edition"
                    value={code}
                    checked={active}
                    onChange={() => setEditionCode(code)}
                    disabled={mutation.isPending}
                    className="sr-only"
                  />
                  {EDITIONS[code].shortLabel}
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <div className="flex items-baseline justify-between gap-3">
            <legend className="text-[13px] font-medium text-[#1F1B1A]">
              Sản phẩm <span aria-hidden="true" className="text-[#9F2D37]">*</span>
            </legend>
            <span className="text-xs text-[#7A6658] tabular-nums">
              {selectedIds.length}/{MAX_PRODUCTS}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#7A6658]">
            Chọn từ {MIN_PRODUCTS} đến {MAX_PRODUCTS} sản phẩm.
          </p>

          {productsQuery.isPending ? (
            <div
              aria-busy="true"
              aria-label="Đang tải sản phẩm"
              className="mt-3 grid grid-cols-3 gap-2"
            >
              {Array.from({ length: 6 }).map((_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          ) : productsQuery.isError ? (
            <StateView
              kind="error"
              className="mt-3"
              title="Không lấy được sản phẩm"
              message={
                isApiError(productsQuery.error)
                  ? productsQuery.error.detail
                  : "Vui lòng thử lại sau giây lát."
              }
              actionLabel="Thử lại"
              onAction={() => void productsQuery.refetch()}
            />
          ) : products.length === 0 ? (
            <StateView
              kind="empty"
              className="mt-3"
              title="Chưa có sản phẩm"
              message="Hiện chưa có sản phẩm nào để bạn chọn."
            />
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {products.map((product) => {
                const selected = selectedSet.has(product.id);
                const order = selectedIds.indexOf(product.id);
                const disabled =
                  mutation.isPending || (!selected && selectedIds.length >= MAX_PRODUCTS);
                return (
                  <button
                    key={product.id}
                    type="button"
                    aria-pressed={selected}
                    disabled={disabled}
                    onClick={() => toggleProduct(product.id)}
                    className={`relative flex cursor-pointer flex-col overflow-hidden rounded-sm border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] disabled:cursor-not-allowed disabled:opacity-50 ${
                      selected
                        ? "border-[#1F1B1A] bg-[#F3EDE4]"
                        : "border-[#D4C9BC] bg-white hover:border-[#1F1B1A]"
                    }`}
                  >
                    <img
                      src={resolveProductImage(
                        product.slug,
                        product.primaryImageUrl,
                        product.editionCode,
                      )}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="aspect-[3/4] w-full object-cover"
                    />
                    {selected ? (
                      <span className="absolute top-1.5 left-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#1F1B1A] text-xs font-semibold text-[#FAF7F2]">
                        {order + 1}
                      </span>
                    ) : null}
                    <span className="flex flex-col gap-0.5 p-2">
                      <span className="line-clamp-2 text-xs leading-snug text-[#1F1B1A]">
                        {product.name}
                      </span>
                      <span className="text-xs font-semibold text-[#1F1B1A] tabular-nums">
                        {formatVnd(product.basePrice)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {errors.products ? (
            <p role="alert" className="mt-1.5 text-xs text-[#9F2D37]">
              {errors.products}
            </p>
          ) : null}
        </fieldset>

        {submitError ? (
          <p role="alert" className="text-sm leading-relaxed text-[#9F2D37]">
            {submitError}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={mutation.isPending}
            disabled={productsQuery.isPending || productsQuery.isError || products.length === 0}
          >
            Xuất bản My Select
          </Button>
        </div>
      </form>
    </div>
  );
}
