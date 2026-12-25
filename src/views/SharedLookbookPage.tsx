"use client";

import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "@/lib/router-compat";
import { Check, Copy, Eye, Plus, ShoppingBag } from "lucide-react";
import { Badge, Button, StateView } from "@/components/ui";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { CreateLookbookModal } from "@/components/lookbook/CreateLookbookModal";
import { EDITIONS } from "@/data/capsule";
import { useAuthModalStore, useAuthStore } from "@/features/auth";
import { catalogApi, resolveProductImage } from "@/features/catalog";
import { useCart, useCartDrawerStore } from "@/features/cart";
import { saveLookbookRef, useSharedLookbookQuery } from "@/features/lookbook";
import { formatVnd } from "@/lib/format";
import { showToast } from "@/lib/toastStore";
import { isApiError } from "@/types/problemDetail";

const secondaryLinkClass =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#1F1B1A] uppercase transition-colors duration-200 hover:bg-[#1F1B1A] hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]";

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

export default function SharedLookbookPage() {
  const { shareSlug } = useParams<{ shareSlug: string }>();
  const query = useSharedLookbookQuery(shareSlug);
  const profile = useAuthStore((s) => s.profile);
  const openAuth = useAuthModalStore((s) => s.open);
  const { addItem } = useCart();
  const openCartDrawer = useCartDrawerStore((s) => s.open);

  const [createOpen, setCreateOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [addingAll, setAddingAll] = useState(false);
  const createTriggerRef = useRef<HTMLButtonElement>(null);

  const lookbookTitle = query.data?.title;
  const lookbookShareSlug = query.data?.shareSlug;
  useEffect(() => {
    if (lookbookShareSlug) saveLookbookRef(lookbookShareSlug);
  }, [lookbookShareSlug]);

  useEffect(() => {
    if (!lookbookTitle) return;
    const previousTitle = document.title;
    document.title = `${lookbookTitle} — SNIDEL × ASA & RUKA`;
    return () => {
      document.title = previousTitle;
    };
  }, [lookbookTitle]);

  async function handleAddAllToCart() {
    const current = query.data;
    if (!current || current.items.length === 0 || addingAll) return;
    setAddingAll(true);
    const addedCount = { value: 0 };
    const failures: string[] = [];
    try {
      for (const item of current.items) {
        try {
          const detail = await catalogApi.getProductBySlug(item.slug);
          const variant = detail.variants.find(
            (candidate) => candidate.status === "ACTIVE" && candidate.stock > 0,
          );
          if (!variant) {
            failures.push(`${item.name} đã hết hàng`);
            continue;
          }
          await addItem({
            variantId: variant.id,
            productId: detail.id,
            productName: detail.name,
            productSlug: detail.slug,
            sku: variant.sku,
            colorName: variant.colorName,
            colorHex: variant.colorHex ?? null,
            size: variant.size,
            imageUrl: item.primaryImageUrl ?? null,
            unitPrice: variant.price,
            quantity: 1,
            availableStock: variant.stock,
          });
          addedCount.value += 1;
        } catch {
          failures.push(`${item.name} không lấy được thông tin`);
        }
      }
      const total = current.items.length;
      if (addedCount.value > 0) {
        openCartDrawer();
        if (failures.length === 0) {
          showToast({
            kind: "success",
            title: `Đã thêm cả bộ (${addedCount.value} sản phẩm) vào giỏ hàng`,
          });
        } else {
          showToast({
            kind: "info",
            title: `Đã thêm ${addedCount.value}/${total} sản phẩm vào giỏ hàng`,
            description: `Chưa thêm được: ${failures.join("; ")}.`,
          });
        }
      } else {
        showToast({
          kind: "error",
          title: "Không thể thêm sản phẩm nào vào giỏ hàng",
          description: failures.length > 0 ? failures.join("; ") : undefined,
        });
      }
    } finally {
      setAddingAll(false);
    }
  }

  const resolvedSlug = query.data?.shareSlug ?? shareSlug ?? "";
  const shareUrl = resolvedSlug
    ? `${window.location.origin}/my-select/${encodeURIComponent(resolvedSlug)}`
    : "";

  function handleCreateClick() {
    if (profile) {
      setCreateOpen(true);
    } else {
      openAuth();
    }
  }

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
        description: "Bạn hãy bôi đen và sao chép link trên thanh địa chỉ.",
      });
    }
  }

  if (query.isPending) {
    return (
      <div className="bg-[#FAF7F2] text-[#1F1B1A]">
        <div
          className="mx-auto w-full max-w-7xl px-6 py-14 md:px-10 lg:px-14"
          aria-busy="true"
          aria-label="Đang tải My Select"
        >
          <div className="skeleton-shimmer h-3 w-44 rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer mt-4 h-14 w-80 max-w-full rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer mt-4 h-4 w-56 rounded-sm bg-[#EAE1D5]" />
          <div className="mt-10">
            <ProductGridSkeleton count={4} />
          </div>
        </div>
      </div>
    );
  }

  if (query.isError) {
    const notFound = isApiError(query.error) && query.error.status === 404;
    return (
      <div className="bg-[#FAF7F2] text-[#1F1B1A]">
        <div className="mx-auto w-full max-w-2xl px-6 py-20 md:px-10">
          {notFound ? (
            <div
              role="status"
              className="flex flex-col items-center gap-3 rounded-sm border border-[#D4C9BC]/70 bg-[#FAF7F2] px-6 py-12 text-center"
            >
              <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
                My Select · 404
              </p>
              <h1 className="font-display text-4xl text-[#1F1B1A] italic">
                Không tìm thấy My Select
              </h1>
              <p className="max-w-sm text-sm leading-relaxed text-[#7A6658]">
                Bộ tuyển chọn này có thể đã bị xoá hoặc không còn công khai.
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-3">
                <Link to="/lookbook" className={secondaryLinkClass}>
                  Xem Lookbook
                </Link>
                <Link to="/shop" className={secondaryLinkClass}>
                  Khám phá sản phẩm
                </Link>
              </div>
            </div>
          ) : (
            <StateView
              kind="error"
              title="Không tải được My Select"
              message={
                isApiError(query.error)
                  ? query.error.detail
                  : "Đã xảy ra sự cố khi kết nối máy chủ. Bạn có thể thử lại."
              }
              actionLabel="Thử lại"
              onAction={() => void query.refetch()}
            />
          )}
        </div>
      </div>
    );
  }

  const lookbook = query.data;
  if (!lookbook) return null;

  const edition =
    lookbook.editionCode === "1023" || lookbook.editionCode === "1201"
      ? EDITIONS[lookbook.editionCode]
      : null;

  return (
    <div className="bg-[#FAF7F2] text-[#1F1B1A]">
      <header className="mx-auto w-full max-w-7xl px-6 pt-10 pb-8 md:px-10 md:pt-14 lg:px-14">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
            {edition?.eyebrow ?? "My Select · Editorial"}
          </p>
          {lookbook.editionCode ? (
            <Badge
              label={edition?.shortLabel ?? lookbook.editionCode}
              tone={lookbook.editionCode === "1201" ? "blush" : "sky"}
            />
          ) : null}
        </div>

        <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.02] text-[#1F1B1A] italic md:text-6xl">
          {lookbook.title}
        </h1>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#7A6658]">
          <span>
            Tuyển chọn bởi{" "}
            <span className="font-medium text-[#1F1B1A]">{lookbook.creatorName}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Eye className="h-4 w-4" aria-hidden="true" />
            {lookbook.viewCount.toLocaleString("vi-VN")} lượt xem
          </span>
          <span aria-hidden="true">·</span>
          <span>{lookbook.items.length} sản phẩm</span>
          {lookbook.referralCount && lookbook.referralCount > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center rounded-full border border-[#D4C9BC] bg-[#F3EDE4] px-3 py-0.5 text-[11px] font-medium tracking-[0.12em] text-[#7A6658] uppercase tabular-nums">
                {lookbook.referralCount} đơn qua link
              </span>
            </>
          ) : null}
        </div>

        {lookbook.description ? (
          <p className="mt-5 max-w-2xl text-[15px] leading-7 text-[#7A6658]">
            {lookbook.description}
          </p>
        ) : null}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button type="button" variant="primary" onClick={() => void handleCopy()}>
            {copied ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {copied ? "Đã sao chép link" : "Sao chép link chia sẻ"}
          </Button>
          <Button
            ref={createTriggerRef}
            type="button"
            variant="secondary"
            onClick={handleCreateClick}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tạo My Select của bạn
          </Button>
        </div>
      </header>

      <section
        aria-label="Sản phẩm trong My Select"
        className="mx-auto w-full max-w-7xl px-6 pb-6 md:px-10 lg:px-14"
      >
        <div className="flex items-baseline justify-between border-t border-[#D4C9BC] pt-4 text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
          <span>The Selection</span>
          <span>{String(lookbook.items.length).padStart(2, "0")} món</span>
        </div>

        {lookbook.items.length === 0 ? (
          <StateView
            kind="empty"
            className="mt-6"
            title="Chưa có sản phẩm"
            message="Bộ tuyển chọn này hiện chưa có sản phẩm nào."
          />
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
            {lookbook.items.map((item, index) => (
              <article key={item.productId} className="group flex flex-col">
                <Link
                  to={`/products/${item.slug}`}
                  aria-label={`Xem sản phẩm ${item.name}`}
                  className="block overflow-hidden rounded-sm bg-[#F3EDE4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                >
                  <img
                    src={resolveProductImage(
                      item.slug,
                      item.primaryImageUrl,
                      item.editionCode ?? lookbook.editionCode,
                    )}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[3/4] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </Link>
                <div className="mt-3 flex flex-col gap-1 border-t border-[#D4C9BC]/70 pt-3">
                  <span className="text-[10px] font-medium tracking-[0.16em] text-[#7A6658] uppercase">
                    No. {String(index + 1).padStart(2, "0")}
                  </span>
                  <Link
                    to={`/products/${item.slug}`}
                    className="line-clamp-2 text-sm leading-snug text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                  >
                    {item.name}
                  </Link>
                  <span className="text-sm font-semibold text-[#1F1B1A] tabular-nums">
                    {formatVnd(item.basePrice)}
                  </span>
                  {item.note ? (
                    <p className="mt-1 text-xs leading-relaxed text-[#7A6658] italic">
                      “{item.note}”
                    </p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 pb-16 md:px-10 lg:px-14">
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#D4C9BC] pt-5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
              Tổng giá trị tuyển chọn
            </p>
            <p className="mt-1 font-display text-3xl text-[#1F1B1A] italic">
              {formatVnd(lookbook.totalPrice)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="primary"
              disabled={addingAll || lookbook.items.length === 0}
              onClick={() => void handleAddAllToCart()}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {addingAll ? "Đang thêm…" : "Thêm cả bộ vào giỏ"}
            </Button>
            <Button type="button" variant="secondary" onClick={handleCreateClick}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tạo My Select của bạn
            </Button>
          </div>
        </div>
      </section>

      <CreateLookbookModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        triggerRef={createTriggerRef}
      />
    </div>
  );
}
