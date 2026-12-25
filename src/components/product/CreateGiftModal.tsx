import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Check, Copy, Gift, Link2, LogIn, X } from "lucide-react";
import { Button, EditorialDialog, Field, Input } from "@/components/ui";
import { useAuthModalStore, useAuthStore } from "@/features/auth";
import { resolveProductImage } from "@/features/catalog";
import { useCreateGiftMutation, type GiftCreated } from "@/features/gift";
import { showToast } from "@/lib/toastStore";
import { isApiError } from "@/types/problemDetail";
import type { ProductDetail } from "@/types/api";

const MAX_NAME = 120;
const MAX_MESSAGE = 500;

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

export interface CreateGiftModalProps {
  product: ProductDetail;
}

/**
 * Compact editorial trigger + dialog that lets an authenticated member send
 * a gift concierge link for the current product. Recipient picks color & size.
 */
export function CreateGiftModal({ product }: CreateGiftModalProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="group inline-flex items-center gap-1.5 text-[12px] font-medium tracking-[0.08em] text-[#1F1B1A] underline decoration-[#D4C9BC] underline-offset-4 transition-colors hover:text-[#9E5A69] hover:decoration-[#9E5A69] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
      >
        <Gift
          className="h-3.5 w-3.5 shrink-0 text-[#7A6658] transition-colors group-hover:text-[#9E5A69]"
          aria-hidden="true"
        />
        <span>Tặng quà (người nhận tự chọn size)</span>
      </button>
      <EditorialDialog
        open={open}
        onClose={() => setOpen(false)}
        triggerRef={triggerRef}
        variant="modal-center"
        label="Tặng quà SNIDEL"
      >
        {open ? <CreateGiftContent product={product} onClose={() => setOpen(false)} /> : null}
      </EditorialDialog>
    </>
  );
}

interface FormErrors {
  senderName?: string;
  recipientName?: string;
  giftMessage?: string;
}

function CreateGiftContent({
  product,
  onClose,
}: {
  product: ProductDetail;
  onClose: () => void;
}) {
  const profile = useAuthStore((s) => s.profile);
  const firebaseUser = useAuthStore((s) => s.firebaseUser);
  const openAuth = useAuthModalStore((s) => s.open);
  const mutation = useCreateGiftMutation();

  const [senderName, setSenderName] = useState(
    () => profile?.fullName ?? firebaseUser?.displayName ?? "",
  );
  const [recipientName, setRecipientName] = useState("");
  const [giftMessage, setGiftMessage] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [created, setCreated] = useState<GiftCreated | null>(null);
  const [copied, setCopied] = useState(false);

  const isAuthenticated = Boolean(profile || firebaseUser);
  const primaryImage =
    product.images.find((image) => image.isPrimary)?.imageUrl ??
    product.images[0]?.imageUrl ??
    null;
  const productImage = resolveProductImage(product.slug, primaryImage, product.editionCode);

  function validate(): boolean {
    const next: FormErrors = {};
    const sender = senderName.trim();
    const recipient = recipientName.trim();
    if (!sender) {
      next.senderName = "Vui lòng nhập tên người gửi.";
    } else if (sender.length > MAX_NAME) {
      next.senderName = `Tên người gửi tối đa ${MAX_NAME} ký tự.`;
    }
    if (!recipient) {
      next.recipientName = "Vui lòng nhập tên người nhận.";
    } else if (recipient.length > MAX_NAME) {
      next.recipientName = `Tên người nhận tối đa ${MAX_NAME} ký tự.`;
    }
    if (giftMessage.trim().length > MAX_MESSAGE) {
      next.giftMessage = `Lời nhắn tối đa ${MAX_MESSAGE} ký tự.`;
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
        senderName: senderName.trim(),
        recipientName: recipientName.trim(),
        giftMessage: giftMessage.trim() || undefined,
        productSlug: product.slug,
        editionCode: product.editionCode ?? undefined,
      });
      setCreated(result);
    } catch (caught) {
      if (isApiError(caught)) {
        if (caught.errors) {
          setErrors({
            senderName: caught.errors.senderName,
            recipientName: caught.errors.recipientName,
            giftMessage: caught.errors.giftMessage,
          });
        }
        setSubmitError(caught.detail);
        return;
      }
      setSubmitError("Không thể tạo thiệp quà lúc này. Vui lòng thử lại sau ít phút.");
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="max-h-[88dvh] overflow-y-auto p-6 sm:p-8">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
              SNIDEL · Gift Concierge
            </p>
            <h2 className="mt-2 font-display text-3xl text-[#1F1B1A] italic">
              Tặng quà người thương
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ tặng quà"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D4C9BC] text-[#7A6658] transition-colors hover:border-[#1F1B1A] hover:text-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>
        <div className="mt-6 flex flex-col items-center gap-3 border border-[#D4C9BC] bg-[#F3EDE4] px-6 py-8 text-center">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-full border border-[#D4C9BC] bg-[#FAF7F2] text-[#7A6658]"
            aria-hidden="true"
          >
            <LogIn className="h-5 w-5" />
          </div>
          <p className="font-display text-2xl italic text-[#1F1B1A]">
            Đăng nhập để gửi thiệp quà
          </p>
          <p className="max-w-sm text-[13px] leading-relaxed text-[#7A6658]">
            Chúng tôi cần xác minh tài khoản của bạn trước khi tạo liên kết quà tặng cho{" "}
            <span className="font-medium text-[#1F1B1A]">{product.name}</span>.
          </p>
          <Button
            type="button"
            variant="primary"
            className="mt-2"
            onClick={() => {
              onClose();
              openAuth();
            }}
          >
            Đăng nhập
          </Button>
        </div>
      </div>
    );
  }

  if (created) {
    const giftUrl = `${window.location.origin}/gift/${encodeURIComponent(created.giftToken)}`;

    async function handleCopy() {
      const ok = await copyToClipboard(giftUrl);
      if (ok) {
        setCopied(true);
        showToast({ kind: "success", title: "Đã sao chép liên kết thiệp quà" });
        window.setTimeout(() => setCopied(false), 2000);
      } else {
        showToast({
          kind: "error",
          title: "Không thể sao chép liên kết",
          description: "Bạn hãy bôi đen và sao chép liên kết thủ công.",
        });
      }
    }

    return (
      <div className="max-h-[88dvh] overflow-y-auto p-6 sm:p-8">
        <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
          Thiệp quà đã sẵn sàng
        </p>
        <h2 className="mt-2 font-display text-3xl text-[#1F1B1A] italic">
          Gửi đến {created.recipientName}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#7A6658]">
          Chia sẻ liên kết này với người nhận. Họ sẽ tự chọn màu và size yêu thích mà không thấy
          giá sản phẩm.
        </p>

        <div className="mt-5 flex flex-col gap-2 border border-[#D4C9BC] bg-[#F3EDE4] p-4">
          <span className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            Liên kết thiệp quà
          </span>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={giftUrl}
              aria-label="Liên kết thiệp quà"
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
          <span className="text-xs text-[#7A6658]">/gift/{created.giftToken}</span>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose}>
            Đóng
          </Button>
          <Link
            to={`/gift/${encodeURIComponent(created.giftToken)}`}
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#1F1B1A] uppercase transition-colors duration-200 hover:bg-[#1F1B1A] hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
          >
            Xem thiệp quà
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-h-[88dvh] overflow-y-auto p-6 sm:p-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
            SNIDEL · Gift Concierge
          </p>
          <h2 className="mt-2 font-display text-3xl text-[#1F1B1A] italic">
            Tặng quà người thương
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#7A6658]">
            Người nhận sẽ mở thiệp, tự chọn màu và size phù hợp rồi xác nhận địa chỉ nhận hàng.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng cửa sổ tặng quà"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D4C9BC] text-[#7A6658] transition-colors hover:border-[#1F1B1A] hover:text-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      <div className="mt-5 flex items-center gap-4 border border-[#D4C9BC] bg-[#FAF7F2] p-3">
        <img
          src={productImage}
          alt=""
          className="h-20 w-16 shrink-0 rounded-sm object-cover"
          loading="lazy"
          decoding="async"
        />
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
            Món quà được chọn
          </p>
          <p className="mt-1 font-display text-xl leading-snug italic text-[#1F1B1A]">
            {product.name}
          </p>
          {product.editionCode ? (
            <p className="mt-0.5 text-[11px] tracking-[0.12em] text-[#7A6658]">
              Phiên bản {product.editionCode}
            </p>
          ) : null}
        </div>
      </div>

      <form
        className="mt-5 flex flex-col gap-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit(event);
        }}
      >
        <Field label="Tên người gửi" required error={errors.senderName}>
          <Input
            value={senderName}
            onChange={(event) => {
              setSenderName(event.target.value);
              setErrors((prev) => (prev.senderName ? { ...prev, senderName: undefined } : prev));
            }}
            maxLength={MAX_NAME}
            placeholder="Ví dụ: Linh"
            aria-invalid={errors.senderName ? true : undefined}
            disabled={mutation.isPending}
          />
        </Field>

        <Field label="Tên người nhận" required error={errors.recipientName}>
          <Input
            value={recipientName}
            onChange={(event) => {
              setRecipientName(event.target.value);
              setErrors((prev) =>
                prev.recipientName ? { ...prev, recipientName: undefined } : prev,
              );
            }}
            maxLength={MAX_NAME}
            placeholder="Ví dụ: Mai Anh"
            aria-invalid={errors.recipientName ? true : undefined}
            disabled={mutation.isPending}
          />
        </Field>

        <Field
          label="Lời nhắn"
          error={errors.giftMessage}
          hint={`Không bắt buộc · tối đa ${MAX_MESSAGE} ký tự`}
        >
          <textarea
            rows={3}
            value={giftMessage}
            onChange={(event) => {
              setGiftMessage(event.target.value);
              setErrors((prev) =>
                prev.giftMessage ? { ...prev, giftMessage: undefined } : prev,
              );
            }}
            maxLength={MAX_MESSAGE}
            placeholder="Một lời chúc dịp đặc biệt dành cho người nhận..."
            aria-invalid={errors.giftMessage ? true : undefined}
            disabled={mutation.isPending}
            className="w-full rounded-sm border border-[#D4C9BC] bg-white px-3.5 py-2.5 text-sm text-[#1F1B1A] placeholder:text-[#7A6658]/70 transition-colors duration-200 focus:border-[#1F1B1A] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[#9F2D37]"
          />
        </Field>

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
            Tạo thiệp quà
          </Button>
        </div>
      </form>
    </div>
  );
}
