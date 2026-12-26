"use client";

import { Link } from "@/lib/router-compat";
import { Scale, X } from "lucide-react";
import { Badge, Button, EditorialDialog } from "@/components/ui";
import { formatEditDisplay, resolveProductImage, useProductDetailQuery } from "@/features/catalog";
import { MAX_COMPARE_ITEMS, useCompareStore } from "@/features/compare";
import { formatDateVN, formatVnd } from "@/lib/format";

function CompareColumn({ slug, onRemove, onNavigate }: { slug: string; onRemove: () => void; onNavigate: () => void }) {
  const query = useProductDetailQuery(slug);

  if (query.isLoading) {
    return (
      <div className="flex min-w-[210px] flex-col gap-3 border-r border-[#D4C9BC]/60 p-4 last:border-r-0" aria-busy="true">
        <div className="skeleton-shimmer aspect-[3/4] w-full rounded-sm bg-[#EAE1D5]" />
        <div className="skeleton-shimmer h-4 w-3/4 rounded-sm bg-[#EAE1D5]" />
        <div className="skeleton-shimmer h-4 w-1/2 rounded-sm bg-[#EAE1D5]" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="flex min-w-[210px] flex-col items-start gap-2 border-r border-[#D4C9BC]/60 p-4 last:border-r-0">
        <p className="text-sm text-[#9F2D37]">Không tải được thiết kế ({slug}).</p>
        <button
          type="button"
          onClick={onRemove}
          className="cursor-pointer text-xs text-[#7A6658] underline underline-offset-4 hover:text-[#1F1B1A]"
        >
          Gỡ khỏi bảng
        </button>
      </div>
    );
  }

  const product = query.data;
  const activeVariants = product.variants.filter((v) => v.status === "ACTIVE");
  const colors = Array.from(new Set(activeVariants.map((v) => v.colorName).filter(Boolean)));
  const sizes = Array.from(new Set(activeVariants.map((v) => v.size).filter(Boolean)));
  const totalStock = activeVariants.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
  const imageSrc = resolveProductImage(
    product.slug,
    product.images[0]?.imageUrl,
    product.editionCode,
  );
  const editionTag = formatEditDisplay(product.editionCode, product.editLabel);

  return (
    <article className="flex min-w-[215px] flex-1 flex-col border-r border-[#D4C9BC]/60 p-4 last:border-r-0">
      <div className="relative">
        <Link
          to={`/products/${product.slug}`}
          onClick={onNavigate}
          className="block aspect-[3/4] w-full overflow-hidden rounded-sm bg-[#F3EDE4]"
        >
          <img src={imageSrc} alt={product.name} loading="lazy" className="h-full w-full object-cover" />
        </Link>
        <button
          type="button"
          aria-label={`Bỏ ${product.name} khỏi so sánh`}
          onClick={onRemove}
          className="absolute top-2 right-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#FAF7F2]/90 text-[#1F1B1A] shadow-sm hover:bg-[#1F1B1A] hover:text-[#FAF7F2]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 flex flex-1 flex-col gap-3">
        <div>
          {editionTag ? (
            <p className="text-[10px] font-medium tracking-[0.14em] text-[#7A6658] uppercase">
              {editionTag}
            </p>
          ) : null}
          <Link
            to={`/products/${product.slug}`}
            onClick={onNavigate}
            className="mt-0.5 line-clamp-2 text-sm font-medium text-[#1F1B1A] hover:underline underline-offset-4"
          >
            {product.name}
          </Link>
          <p className="mt-1 text-base font-semibold text-[#1F1B1A] tabular-nums">
            {formatVnd(product.basePrice)}
          </p>
        </div>

        <dl className="divide-y divide-[#D4C9BC]/50 text-xs">
          <div className="py-2">
            <dt className="text-[10px] font-semibold tracking-[0.12em] text-[#7A6658] uppercase">Danh mục</dt>
            <dd className="mt-0.5 text-[#1F1B1A]">{product.category?.name ?? "—"}</dd>
          </div>
          <div className="py-2">
            <dt className="text-[10px] font-semibold tracking-[0.12em] text-[#7A6658] uppercase">Tình trạng</dt>
            <dd className="mt-1">
              {product.isPreorder ? (
                <Badge
                  label={
                    product.preorderReleaseAt
                      ? `Đặt trước · ${formatDateVN(product.preorderReleaseAt)}`
                      : "Đặt trước"
                  }
                  tone="charcoal"
                />
              ) : totalStock > 0 ? (
                <Badge label={`Còn ${totalStock} sp`} tone="mint" />
              ) : (
                <Badge label="Hết hàng" tone="cream" />
              )}
            </dd>
          </div>
          <div className="py-2">
            <dt className="text-[10px] font-semibold tracking-[0.12em] text-[#7A6658] uppercase">Màu sắc</dt>
            <dd className="mt-0.5 text-[#1F1B1A]">{colors.length > 0 ? colors.join(", ") : "—"}</dd>
          </div>
          <div className="py-2">
            <dt className="text-[10px] font-semibold tracking-[0.12em] text-[#7A6658] uppercase">Size</dt>
            <dd className="mt-0.5 text-[#1F1B1A]">{sizes.length > 0 ? sizes.join(" · ") : "—"}</dd>
          </div>
          <div className="py-2">
            <dt className="text-[10px] font-semibold tracking-[0.12em] text-[#7A6658] uppercase">Ghi chú phối đồ</dt>
            <dd className="mt-0.5 line-clamp-3 leading-relaxed text-[#7A6658]">
              {product.stylingNote || product.description || "—"}
            </dd>
          </div>
        </dl>

        <Link
          to={`/products/${product.slug}`}
          onClick={onNavigate}
          className="mt-auto inline-flex items-center justify-center rounded-sm border border-[#1F1B1A] px-3 py-2 text-xs font-medium tracking-[0.08em] text-[#1F1B1A] uppercase transition-colors hover:bg-[#1F1B1A] hover:text-[#FAF7F2]"
        >
          Xem chi tiết
        </Link>
      </div>
    </article>
  );
}

export function CompareDrawer() {
  const slugs = useCompareStore((s) => s.slugs);
  const drawerOpen = useCompareStore((s) => s.drawerOpen);
  const remove = useCompareStore((s) => s.remove);
  const clear = useCompareStore((s) => s.clear);
  const openDrawer = useCompareStore((s) => s.openDrawer);
  const closeDrawer = useCompareStore((s) => s.closeDrawer);

  if (slugs.length === 0) return null;

  return (
    <>
      <div
        role="region"
        aria-label="Thanh so sánh sản phẩm"
        className="fixed bottom-4 left-4 z-30 flex items-center gap-2 rounded-full border border-[#D4C9BC] bg-[#FAF7F2]/95 px-3.5 py-2 shadow-[0_8px_24px_rgba(31,27,26,0.14)] backdrop-blur-sm sm:bottom-6 sm:left-6"
      >
        <Scale className="h-4 w-4 text-[#7A6658]" aria-hidden="true" />
        <span className="text-xs font-medium text-[#1F1B1A] tabular-nums">
          So sánh ({slugs.length}/{MAX_COMPARE_ITEMS})
        </span>
        <button
          type="button"
          onClick={openDrawer}
          className="ml-1 cursor-pointer rounded-full bg-[#1F1B1A] px-3 py-1 text-[11px] font-medium tracking-[0.08em] text-[#FAF7F2] uppercase hover:opacity-90"
        >
          Xem bảng
        </button>
        <button
          type="button"
          aria-label="Xóa danh sách so sánh"
          onClick={clear}
          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#7A6658] hover:bg-[#EAE1D5] hover:text-[#1F1B1A]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <EditorialDialog
        open={drawerOpen}
        onClose={closeDrawer}
        variant="modal-center"
        label="So sánh sản phẩm"
        className="max-w-5xl"
      >
        <div className="flex max-h-[88dvh] flex-col bg-[#FAF7F2]">
          <header className="flex items-center justify-between border-b border-[#D4C9BC] px-5 py-4">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
                Đối chiếu thiết kế
              </p>
              <h2 className="mt-0.5 font-display text-2xl text-[#1F1B1A] italic">
                So sánh {slugs.length} sản phẩm
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" onClick={clear}>
                Xóa tất cả
              </Button>
              <button
                type="button"
                aria-label="Đóng bảng so sánh"
                onClick={closeDrawer}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-xl text-[#1F1B1A] hover:bg-[#F3EDE4]"
              >
                ×
              </button>
            </div>
          </header>

          <div className="overflow-x-auto overflow-y-auto">
            <div className="flex min-w-max items-stretch divide-x divide-[#D4C9BC]/60">
              {slugs.map((slug) => (
                <CompareColumn
                  key={slug}
                  slug={slug}
                  onRemove={() => remove(slug)}
                  onNavigate={closeDrawer}
                />
              ))}
            </div>
          </div>
        </div>
      </EditorialDialog>
    </>
  );
}
