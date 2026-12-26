"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "@/lib/router-compat";
import {
  BadgeCheck,
  ImagePlus,
  Mic,
  MicOff,
  Send,
  ShoppingBag,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { Badge, Button, EditorialDialog, Input } from "@/components/ui";
import { useCart, useCartDrawerStore } from "@/features/cart";
import { resolveProductImage, useEditionStore } from "@/features/catalog";
import {
  useVoiceDrawerStore,
  useVoiceStylist,
  type VoiceAddToCartAction,
  type VoiceComparisonCard,
  type VoiceOutfitCard,
  type VoiceOutfitItem,
  type VoiceOutfitItemVariant,
  type VoiceProductCard,
} from "@/features/voice";
import { formatVnd } from "@/lib/format";
import { isApiError } from "@/types/problemDetail";

function voiceStatusMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.status === 429) {
      return "Bạn đã hỏi hơi nhanh. Vui lòng đợi một lát rồi thử lại.";
    }
    if (error.status === 503) {
      return "Trợ lý Stylist AI hiện chưa sẵn sàng. Bạn có thể nhập câu hỏi bên dưới, hoặc thử lại sau ít phút.";
    }
    return error.detail;
  }
  return "Chưa kết nối được trợ lý giọng nói. Bạn vẫn có thể nhập câu hỏi bên dưới.";
}

function resolveInitialVariantId(item: VoiceOutfitItem): number {
  const selected = item.variants.find((variant) => variant.variantId === item.selectedVariantId);
  if (selected) return selected.variantId;
  return (
    item.variants.find((variant) => variant.stock > 0)?.variantId ??
    item.variants[0]?.variantId ??
    item.selectedVariantId
  );
}

function OutfitLookbookCard({
  outfit,
  editionCode,
  onOpenProduct,
  onAddOutfitToCart,
}: {
  outfit: VoiceOutfitCard;
  editionCode?: string;
  onOpenProduct: (slug: string) => void;
  onAddOutfitToCart: (
    outfit: VoiceOutfitCard,
    selectedVariantIds?: Record<number, number>,
  ) => Promise<unknown>;
}) {
  const [selectedByProduct, setSelectedByProduct] = useState<Record<number, number>>(() =>
    Object.fromEntries(
      outfit.items.map((item) => [item.productId, resolveInitialVariantId(item)]),
    ),
  );
  const [adding, setAdding] = useState(false);

  const selectedRows = useMemo(
    () =>
      outfit.items.map((item) => {
        const selectedId = selectedByProduct[item.productId] ?? resolveInitialVariantId(item);
        const variant =
          item.variants.find((candidate) => candidate.variantId === selectedId) ??
          item.variants.find((candidate) => candidate.variantId === item.selectedVariantId) ??
          item.variants[0];
        const sizes = Array.from(new Set(item.variants.map((candidate) => candidate.size)));
        return { item, variant, sizes };
      }),
    [outfit.items, selectedByProduct],
  );

  const totalPrice = selectedRows.reduce(
    (sum, { item, variant }) => sum + (variant?.price ?? item.basePrice),
    0,
  );
  const allSelectedInStock =
    selectedRows.length > 0 &&
    selectedRows.every(({ variant }) => variant !== undefined && variant.stock > 0);

  function selectVariant(item: VoiceOutfitItem, variant: VoiceOutfitItemVariant) {
    if (variant.stock <= 0) return;
    setSelectedByProduct((current) => ({ ...current, [item.productId]: variant.variantId }));
  }

  function selectSize(item: VoiceOutfitItem, size: string, currentVariant?: VoiceOutfitItemVariant) {
    const matches = item.variants.filter((candidate) => candidate.size === size);
    if (matches.length === 0) return;
    const next =
      matches.find(
        (candidate) => candidate.stock > 0 && candidate.colorName === currentVariant?.colorName,
      ) ??
      matches.find((candidate) => candidate.stock > 0) ??
      matches.find((candidate) => candidate.colorName === currentVariant?.colorName) ??
      matches[0];
    if (next) selectVariant(item, next);
  }

  async function handleAddSet() {
    if (adding || !allSelectedInStock) return;
    setAdding(true);
    try {
      await onAddOutfitToCart(outfit, selectedByProduct);
    } finally {
      setAdding(false);
    }
  }

  return (
    <section
      aria-label={`Lookbook: ${outfit.title}`}
      className="w-full max-w-[92%] rounded-sm border border-[#D4C9BC] bg-[#FAF7F2] p-4 text-[#1F1B1A] shadow-[0_10px_28px_-22px_rgba(31,27,26,0.45)]"
    >
      <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        Lookbook
      </p>
      <h3 className="mt-1 font-display text-xl leading-snug italic">{outfit.title}</h3>
      {outfit.reason ? (
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#7A6658]">{outfit.reason}</p>
      ) : null}

      <ul className="mt-3 divide-y divide-[#D4C9BC]/70 border-t border-[#D4C9BC]/70">
        {selectedRows.map(({ item, variant, sizes }) => (
          <li key={item.productId} className="py-3">
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => onOpenProduct(item.slug)}
                aria-label={`Xem ${item.productName}`}
                className="h-20 w-16 shrink-0 cursor-pointer overflow-hidden rounded-sm bg-[#F3EDE4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                <img
                  src={resolveProductImage(item.slug, item.imageUrl, editionCode)}
                  alt={item.productName}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenProduct(item.slug)}
                    className="cursor-pointer text-left text-[13px] leading-snug font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                  >
                    {item.productName}
                  </button>
                  <p className="shrink-0 text-[13px] font-semibold text-[#1F1B1A] tabular-nums">
                    {formatVnd(variant?.price ?? item.basePrice)}
                  </p>
                </div>

                {variant ? (
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#7A6658]">
                    {variant.colorHex ? (
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#D4C9BC]"
                        style={{ backgroundColor: variant.colorHex }}
                      />
                    ) : null}
                    <span>{variant.colorName}</span>
                  </p>
                ) : null}

                <div
                  role="group"
                  aria-label={`Chọn size cho ${item.productName}`}
                  className="mt-2 flex flex-wrap items-center gap-1.5"
                >
                  {sizes.map((size) => {
                    const sizeVariants = item.variants.filter(
                      (candidate) => candidate.size === size,
                    );
                    const available = sizeVariants.some((candidate) => candidate.stock > 0);
                    const selected = variant?.size === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        aria-pressed={selected}
                        disabled={!available}
                        title={available ? undefined : "Size này đã hết hàng"}
                        onClick={() => selectSize(item, size, variant)}
                        className={`min-h-9 min-w-9 cursor-pointer rounded-full border px-3 text-[11px] font-semibold tracking-[0.04em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] disabled:cursor-not-allowed disabled:line-through disabled:opacity-45 ${
                          selected
                            ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                            : "border-[#D4C9BC] bg-transparent text-[#1F1B1A] hover:border-[#1F1B1A]"
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="border-t border-[#D4C9BC]/70 pt-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[10px] font-semibold tracking-[0.16em] text-[#7A6658] uppercase">
            Tổng set
          </span>
          <span
            aria-live="polite"
            className="text-base font-semibold text-[#1F1B1A] tabular-nums"
          >
            {formatVnd(totalPrice)}
          </span>
        </div>
        {!allSelectedInStock ? (
          <p className="mt-1.5 text-[12px] leading-relaxed text-[#9F2D37]">
            Một số món đã chọn đang hết hàng. Chọn size khác giúp mình nhé.
          </p>
        ) : null}
        <Button
          type="button"
          variant="primary"
          fullWidth
          loading={adding}
          disabled={!allSelectedInStock}
          onClick={() => void handleAddSet()}
          className="mt-3"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          Thêm cả set vào giỏ
        </Button>
      </div>
    </section>
  );
}

function ComparisonTableCard({
  comparison,
  editionCode,
  onOpenProduct,
}: {
  comparison: VoiceComparisonCard;
  editionCode?: string;
  onOpenProduct: (slug: string) => void;
}) {
  return (
    <section
      aria-label={`So sánh: ${comparison.title}`}
      className="w-full max-w-[92%] rounded-sm border border-[#D4C9BC] bg-[#FAF7F2] p-4 text-[#1F1B1A] shadow-[0_10px_28px_-22px_rgba(31,27,26,0.45)]"
    >
      <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        So sánh
      </p>
      <h3 className="mt-1 font-display text-xl leading-snug italic">{comparison.title}</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-left text-[12px]">
          <thead>
            <tr className="border-y border-[#D4C9BC] text-[10px] tracking-[0.14em] text-[#7A6658] uppercase">
              <th scope="col" className="py-2 pr-3 font-semibold">Sản phẩm</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Giá</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Edition</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Tình trạng</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Điểm nhấn</th>
              <th scope="col" className="py-2 font-semibold">Xem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4C9BC]/70">
            {comparison.items.map((item) => (
              <tr key={item.slug} className="align-top">
                <th scope="row" className="py-2.5 pr-3 font-medium">
                  <span className="flex items-center gap-2">
                    <img
                      src={resolveProductImage(item.slug, item.primaryImageUrl, item.editionCode ?? editionCode)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-12 w-9 shrink-0 rounded-sm bg-[#F3EDE4] object-cover"
                    />
                    <span className="leading-snug">{item.name}</span>
                  </span>
                </th>
                <td className="py-2.5 pr-3 whitespace-nowrap font-semibold tabular-nums">
                  {formatVnd(item.basePrice)}
                </td>
                <td className="py-2.5 pr-3 whitespace-nowrap text-[#7A6658]">
                  {item.editionCode ?? "—"}
                </td>
                <td className="py-2.5 pr-3 whitespace-nowrap">
                  <Badge label={item.inStock ? "Còn hàng" : "Hết hàng"} tone={item.inStock ? "mint" : "cream"} />
                </td>
                <td className="py-2.5 pr-3 leading-relaxed text-[#7A6658]">
                  {item.highlight ?? "—"}
                </td>
                <td className="py-2.5 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onOpenProduct(item.slug)}
                    className="cursor-pointer font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                  >
                    Xem sản phẩm
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function VoiceStylistDrawer() {
  const navigate = useNavigate();
  const editionCode = useEditionStore((s) => s.editionCode);
  const isOpen = useVoiceDrawerStore((s) => s.isOpen);
  const closeDrawer = useVoiceDrawerStore((s) => s.close);
  const openDrawer = useVoiceDrawerStore((s) => s.open);
  const openCart = useCartDrawerStore((s) => s.open);
  const { addItem } = useCart();

  const [draft, setDraft] = useState("");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [pendingImage, setPendingImage] = useState<File | null>(null);
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!pendingImage) {
      setPendingImageUrl(null);
      return;
    }
    const url = URL.createObjectURL(pendingImage);
    setPendingImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pendingImage]);

  const voice = useVoiceStylist(editionCode, {
    onOpenProduct: (slug) => {
      closeDrawer();
      navigate(`/products/${encodeURIComponent(slug)}`);
    },
    onAddToCart: async (action: VoiceAddToCartAction) => {
      if (!action.variantId || action.availableStock <= 0) {
        closeDrawer();
        navigate(`/products/${encodeURIComponent(action.slug)}`);
        return {
          ok: false,
          message:
            "Mẫu này vừa hết hàng hoặc chưa đủ thông tin để thêm thẳng vào giỏ. Mình đã mở trang sản phẩm để bạn chọn size phù hợp nhé.",
        };
      }
      try {
        await addItem({
          variantId: action.variantId,
          productId: action.productId,
          productName: action.productName,
          productSlug: action.slug,
          sku: action.sku,
          colorName: action.colorName,
          colorHex: action.colorHex ?? null,
          size: action.size,
          imageUrl: action.imageUrl ?? null,
          unitPrice: action.unitPrice,
          quantity: action.quantity,
          availableStock: action.availableStock,
        });
        return {
          ok: true,
          message: `Đã thêm ${action.productName} (${action.colorName} · ${action.size}) vào giỏ hàng.`,
        };
      } catch {
        closeDrawer();
        navigate(`/products/${encodeURIComponent(action.slug)}`);
        return {
          ok: false,
          message:
            "Không thêm trực tiếp vào giỏ được lúc này. Mình đã mở trang sản phẩm để bạn hoàn tất bước chọn size nhé.",
        };
      }
    },
  });

  const {
    status,
    loadingStatus,
    statusError,
    state,
    messages,
    error,
    recordingSeconds,
    audioLevel,
    cancelRecording,
    startRecording,
    stopAndSendRecording,
    submitText,
    sendImage,
    stopAll,
    pendingOpenAction,
    actionFeedback,
    addOutfitToCart,
    dismissActionFeedback,
    cancelPendingAction,
    confirmPendingActionNow,
    loadStatus,
  } = voice;

  useEffect(() => {
    if (!pendingOpenAction) {
      setCountdown(null);
      return;
    }
    setCountdown(3);
    const interval = window.setInterval(() => {
      setCountdown((current) => {
        if (current === null) return null;
        return current > 0 ? current - 1 : 0;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [pendingOpenAction]);

  useEffect(() => {
    const element = listRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 80);
      return () => window.clearTimeout(timer);
    }
    stopAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const isBusy = state === "processing";
  const isRecording = state === "recording";
  const isSpeaking = state === "speaking";
  const statusText = useMemo(() => {
    if (loadingStatus) return "Đang kiểm tra kết nối…";
    if (statusError) return voiceStatusMessage(statusError);
    if (!status) return "Chưa kết nối được trợ lý giọng nói.";
    if (!status.enabled) return "Trợ lý giọng nói hiện chưa được bật.";
    if (!status.llmConfigured || !status.ttsConfigured) {
      return "Trợ lý hiện chỉ hỗ trợ một phần. Bạn có thể nhập câu hỏi bên dưới.";
    }
    if (!status.sttConfigured) return "Sẵn sàng qua ô nhập chữ. Micro có thể không dùng được.";
    return "Sẵn sàng hỗ trợ bạn";
  }, [loadingStatus, status, statusError]);

  const showStatusAlert = Boolean(statusError && isApiError(statusError) && statusError.status === 429);

  async function handleTextSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy) return;
    if (pendingImage) {
      const image = pendingImage;
      const question = draft.trim();
      setDraft("");
      if (await sendImage(image, question || undefined)) setPendingImage(null);
      return;
    }
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    await submitText(text);
  }

  function handleImagePick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) setPendingImage(file);
  }

  async function handleMicToggle() {
    if (isBusy) return;
    if (isRecording) {
      await stopAndSendRecording();
      return;
    }
    if (isSpeaking) {
      stopAll();
      return;
    }
    await startRecording();
  }

  function handleOpenProduct(slug: string) {
    stopAll();
    closeDrawer();
    navigate(`/products/${encodeURIComponent(slug)}`);
  }

  function handleViewCart() {
    dismissActionFeedback();
    closeDrawer();
    openCart();
  }

  const micLabel = isRecording
    ? "Dừng thu và gửi"
    : isSpeaking
      ? "Ngắt trợ lý đang nói"
      : isBusy
        ? "Đang xử lý câu hỏi"
        : "Nói chuyện với trợ lý";

  const micDisabled = isBusy;

  if (!isOpen) {
    return (
      <div className="fixed right-5 bottom-24 z-40 md:bottom-5 flex flex-col items-end gap-2">
        <span role="status" className="sr-only">
          {state === "idle" ? "Trợ lý Stylist AI đang đóng" : `Trợ lý đang ${state}`}
        </span>
        <button
          type="button"
          onClick={openDrawer}
          aria-label="Mở trợ lý thời trang Stylist AI"
          aria-haspopup="dialog"
          className="flex h-12 cursor-pointer items-center gap-2 rounded-full border border-[#FAF7F2]/30 bg-[#1F1B1A] px-4 text-[#FAF7F2] shadow-[0_10px_28px_-12px_rgba(31,27,26,0.45)] transition-transform duration-200 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] motion-reduce:transform-none"
        >
          <Mic className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px] font-semibold tracking-[0.14em] uppercase">Stylist AI</span>
          {state !== "idle" ? (
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#EBC8CF]" />
          ) : null}
        </button>
      </div>
    );
  }

  return (
    <EditorialDialog open={isOpen} onClose={closeDrawer} variant="sheet-right" label="Trợ lý Stylist AI">
      <div className="flex h-full flex-col bg-[#FAF7F2] text-[#1F1B1A]">
        <div className="border-b border-[#D4C9BC] px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                AI Voice Stylist
              </p>
              <h2 className="mt-1 font-display text-3xl italic">Trợ lý Stylist AI</h2>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Đóng trợ lý"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D4C9BC] bg-white text-[#1F1B1A] transition-colors hover:border-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p role={showStatusAlert ? "alert" : "status"} className="mt-2 text-[13px] leading-relaxed text-[#7A6658]">
            {statusText}
            {statusError && !showStatusAlert ? (
              <>
                {" "}
                <button
                  type="button"
                  onClick={() => void loadStatus()}
                  className="cursor-pointer font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                >
                  Thử kết nối lại
                </button>
              </>
            ) : null}
            {showStatusAlert ? (
              <>
                {" "}
                <button
                  type="button"
                  onClick={() => void loadStatus()}
                  className="cursor-pointer font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                >
                  Thử lại sau ít phút
                </button>
              </>
            ) : null}
          </p>

          {loadingStatus ? (
            <div aria-busy="true" className="mt-3 h-3 w-40 rounded-full bg-[#EAE1D5]" />
          ) : null}
        </div>

        <div ref={listRef} className="flex-1 overflow-y-auto px-5 py-4" aria-label="Hội thoại với trợ lý">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-2 py-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1F1B1A] text-[#FAF7F2]">
                <Mic className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 font-display text-2xl italic">Mình giúp bạn chọn một bộ thật vừa ý nhé</p>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#7A6658]">
                Hãy nói điều bạn đang tìm, ví dụ “tìm váy tweed thanh lịch cho tiệc tối”, hoặc gõ câu hỏi ở ô bên dưới.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={
                    message.role === "user" ? "flex justify-end" : "flex flex-col items-start gap-2"
                  }
                >
                  <div
                    className={`max-w-[88%] ${
                      message.role === "user"
                        ? "bg-[#1F1B1A] text-[#FAF7F2]"
                        : "border border-[#D4C9BC] bg-white text-[#1F1B1A]"
                    } rounded-sm px-4 py-3`}
                  >
                    <p className="text-[11px] font-semibold tracking-[0.16em] uppercase opacity-70">
                      {message.role === "user" ? "Bạn" : "Stylist AI"}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>

                    {message.role === "assistant" && message.products && message.products.length > 0 ? (
                      <ul className="mt-3 flex flex-col gap-2" aria-label="Sản phẩm được gợi ý">
                        {message.products.map((product: VoiceProductCard) => (
                          <li key={product.id}>
                            <button
                              type="button"
                              onClick={() => handleOpenProduct(product.slug)}
                              className="flex w-full cursor-pointer items-center gap-3 border border-[#D4C9BC] bg-[#FAF7F2] px-3 py-2.5 text-left transition-colors hover:border-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                            >
                              <img
                                src={resolveProductImage(product.name, product.primaryImageUrl, product.editionCode)}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="h-14 w-11 shrink-0 rounded-sm bg-[#F3EDE4] object-cover"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-[#1F1B1A]">{product.name}</span>
                                <span className="mt-0.5 block text-[13px] text-[#7A6658]">{formatVnd(product.basePrice)}</span>
                                <span className="mt-1.5 block">
                                  <Badge label={product.inStock ? "Còn hàng" : "Hết hàng"} tone={product.inStock ? "mint" : "cream"} />
                                </span>
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>

                  {message.role === "assistant" &&
                  message.outfit &&
                  message.outfit.items.length > 0 ? (
                    <OutfitLookbookCard
                      outfit={message.outfit}
                      editionCode={editionCode}
                      onOpenProduct={handleOpenProduct}
                      onAddOutfitToCart={addOutfitToCart}
                    />
                  ) : null}

                  {message.role === "assistant" &&
                  message.comparison &&
                  message.comparison.items.length > 0 ? (
                    <ComparisonTableCard
                      comparison={message.comparison}
                      editionCode={editionCode}
                      onOpenProduct={handleOpenProduct}
                    />
                  ) : null}
                </div>
              ))}

              {state === "processing" ? (
                <p role="status" className="text-[13px] text-[#7A6658]">
                  Đang xử lý giọng nói của bạn…
                </p>
              ) : null}
              {state === "speaking" ? (
                <p role="status" className="text-[13px] text-[#7A6658]">
                  Stylist đang trả lời. Bạn có thể bấm micro để ngắt và nói tiếp.
                </p>
              ) : null}
            </div>
          )}
        </div>

        {pendingOpenAction ? (
          <div role="status" className="mx-5 mb-3 border border-[#D4C9BC] bg-[#F3EDE4] px-4 py-3">
            <p className="text-sm text-[#1F1B1A]">
              Mình sẽ mở <span className="font-semibold">{pendingOpenAction.productName}</span> cho bạn xem
              {countdown !== null ? ` sau ${countdown} giây` : ""}.
            </p>
            <div className="mt-3 flex gap-3">
              <Button type="button" variant="primary" onClick={confirmPendingActionNow}>
                Mở ngay
              </Button>
              <Button type="button" variant="ghost" onClick={cancelPendingAction}>
                Hủy
              </Button>
            </div>
          </div>
        ) : null}

        {actionFeedback ? (
          <div
            role="status"
            className={`mx-5 mb-3 flex items-start gap-3 border px-4 py-3 ${
              actionFeedback.kind === "success"
                ? "border-[#2D6A4F]/30 bg-[#CDE0D5]/50 text-[#1F1B1A]"
                : "border-[#9F2D37]/30 bg-[#EBC8CF]/40 text-[#1F1B1A]"
            }`}
          >
            {actionFeedback.kind === "success" ? (
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2D6A4F]" aria-hidden="true" />
            ) : (
              <MicOff className="mt-0.5 h-4 w-4 shrink-0 text-[#9F2D37]" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-relaxed">{actionFeedback.text}</p>
              <div className="mt-2 flex flex-wrap gap-3">
                {actionFeedback.canViewCart ? (
                  <button
                    type="button"
                    onClick={handleViewCart}
                    className="cursor-pointer text-[13px] font-semibold text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                  >
                    Xem giỏ hàng
                  </button>
                ) : null}
                {actionFeedback.slug ? (
                  <button
                    type="button"
                    onClick={() => handleOpenProduct(actionFeedback.slug!)}
                    className="cursor-pointer text-[13px] font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                  >
                    Xem sản phẩm
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={dismissActionFeedback}
                  className="cursor-pointer text-[13px] text-[#7A6658] underline-offset-4 hover:text-[#1F1B1A] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                >
                  Đóng thông báo
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {error ? (
          <div role="alert" className="mx-5 mb-3 border border-[#9F2D37]/30 bg-[#EBC8CF]/30 px-4 py-3">
            <p className="text-sm leading-relaxed text-[#9F2D37]">{error}</p>
          </div>
        ) : null}

        {isRecording ? (
          <div
            role="status"
            aria-live="polite"
            className="mx-5 mb-3 border border-[#9F2D37] bg-[#1F1B1A] px-4 py-3 text-[#FAF7F2] shadow-[0_10px_28px_-16px_rgba(31,27,26,0.55)]"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#9F2D37] motion-safe:animate-pulse motion-reduce:animate-none"
              />
              <p className="text-sm font-semibold">
                Đang nghe…{" "}
                <span className="font-mono tabular-nums" aria-label={`${recordingSeconds} giây`}>
                  {Math.floor(recordingSeconds / 60)}:{String(recordingSeconds % 60).padStart(2, "0")}
                </span>
              </p>
              <div
                className="flex items-end gap-1"
                role="meter"
                aria-label="Mức âm lượng"
                aria-valuemin={0}
                aria-valuemax={1}
                aria-valuenow={Number(audioLevel.toFixed(2))}
              >
                {[0, 1, 2, 3, 4].map((index) => {
                  const active = audioLevel * 5 > index;
                  const height = [8, 12, 16, 20, 24][index];
                  return (
                    <span
                      key={index}
                      aria-hidden="true"
                      style={{ height: `${height}px` }}
                      className={`w-1.5 rounded-full transition-colors duration-100 motion-reduce:transition-none ${
                        active ? "bg-[#9F2D37]" : "bg-[#D4C9BC]/40"
                      }`}
                    />
                  );
                })}
              </div>
              <div className="ml-auto flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={cancelRecording}
                  className="cursor-pointer rounded-full border border-[#D4C9BC] px-3 py-1.5 text-[13px] font-semibold text-[#FAF7F2] transition-colors hover:border-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF7F2]"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => void stopAndSendRecording()}
                  className="cursor-pointer rounded-full bg-[#9F2D37] px-3 py-1.5 text-[13px] font-semibold text-[#FAF7F2] transition hover:bg-[#7A6658] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF7F2]"
                >
                  Dừng &amp; Gửi
                </button>
              </div>
            </div>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[#D4C9BC]">
              Ngừng nói 1.5s để tự gửi, hoặc bấm Dừng &amp; Gửi.
            </p>
          </div>
        ) : null}

        {isBusy ? (
          <div
            role="status"
            aria-live="polite"
            className="mx-5 mb-3 border border-[#D4C9BC] bg-white px-4 py-3 text-[#1F1B1A]"
          >
            <p className="flex items-center gap-2 text-sm font-medium">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[#9F2D37] motion-safe:animate-pulse motion-reduce:animate-none"
              />
              Đang xử lý giọng nói của bạn…
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#7A6658]">
              Stylist đang nghe, chuyển lời và soạn câu trả lời. Vui lòng đợi một lát.
            </p>
          </div>
        ) : null}

        <form onSubmit={handleTextSubmit} className="border-t border-[#D4C9BC] px-5 py-4">
          {pendingImage ? (
            <div className="mb-3 flex items-center gap-3 border border-[#D4C9BC] bg-white px-3 py-2">
              {pendingImageUrl ? (
                <img
                  src={pendingImageUrl}
                  alt="Ảnh xem trước"
                  className="h-12 w-10 shrink-0 rounded-sm bg-[#F3EDE4] object-cover"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-[#1F1B1A]">{pendingImage.name}</p>
                <p className="text-[11px] text-[#7A6658]">
                  {Math.max(1, Math.round(pendingImage.size / 1024))} KB · sẵn sàng gửi cùng câu hỏi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingImage(null)}
                aria-label="Bỏ ảnh đã chọn"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D4C9BC] text-[#1F1B1A] transition-colors hover:border-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
          <div className="flex items-center gap-2">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={handleImagePick}
              aria-label="Chọn ảnh để Stylist tư vấn"
            />
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              disabled={isBusy}
              aria-label="Gửi ảnh cho Stylist"
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D4C9BC] bg-white text-[#1F1B1A] transition-colors hover:border-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void handleMicToggle()}
              disabled={micDisabled}
              aria-label={micLabel}
              aria-pressed={isRecording}
              className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] disabled:cursor-not-allowed disabled:opacity-50 ${
                isRecording
                  ? "border-[#9F2D37] bg-[#9F2D37] text-[#FAF7F2] motion-safe:animate-pulse motion-reduce:animate-none"
                  : isSpeaking
                    ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                    : "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2] hover:bg-[#7A6658]"
              }`}
            >
              {isRecording ? (
                <Square className="h-4 w-4" aria-hidden="true" />
              ) : isSpeaking ? (
                <Square className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
            <div className="min-w-0 flex-1">
              <Input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Nhập câu hỏi cho Stylist…"
                aria-label="Nhập câu hỏi cho trợ lý"
                disabled={isBusy}
              />
            </div>
            <Button type="submit" variant="primary" disabled={(!draft.trim() && !pendingImage) || isBusy} className="shrink-0 px-4" aria-label="Gửi câu hỏi">
              <Send className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Gửi</span>
            </Button>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-[#7A6658]">
            {isRecording
              ? "Ngừng nói 1.5s để tự gửi, hoặc bấm Dừng & Gửi ở thanh ghi âm phía trên."
              : isSpeaking
                ? "Bấm micro để ngắt trợ lý đang nói rồi nói tiếp (barge-in)."
                : isBusy
                  ? "Đang xử lý giọng nói của bạn…"
                  : "Không có micro vẫn dùng ô nhập chữ này để trò chuyện trọn vẹn."}
          </p>
        </form>
      </div>
    </EditorialDialog>
  );
}
