"use client";

import { memo, useState, type ReactNode } from "react";
import { Link } from "@/lib/router-compat";
import { Plus, Scale } from "lucide-react";
import { useCompareStore } from "@/features/compare";
import { formatDateVN, formatVnd } from "@/lib/format";
import { formatEditDisplay, resolveProductModeImage } from "@/features/catalog";
import type { ProductSummary } from "@/types/api";
import { Badge } from "./Badge";

export type ProductCardViewMode = "model" | "product";

export interface ProductCardProps {
  product: ProductSummary;
  /** "model" shows the verified model-worn photo; "product" shows the verified product photo. */
  viewMode?: ProductCardViewMode;
  quickAddSlot?: ReactNode;
  onQuickAdd?: () => void;
  className?: string;
}

function imageFitClass(src: string): string {
  if (src.startsWith("/images-1/models/")) return "object-contain object-bottom pt-2";
  if (src.startsWith("/images-1/products/")) return "object-cover";
  if (src.startsWith("/images/snidel-1201/product-only/")) return "object-contain";
  return "object-cover";
}

export const ProductCard = memo(function ProductCard({
  product,
  viewMode = "model",
  quickAddSlot,
  onQuickAdd,
  className = "",
}: ProductCardProps) {
  const [loaded, setLoaded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const inCompare = useCompareStore((s) => s.slugs.includes(product.slug));
  const toggleCompare = useCompareStore((s) => s.toggle);

  const modelSrc = resolveProductModeImage(
    product.slug,
    product.primaryImageUrl,
    product.editionCode,
    "model",
    product.secondaryImageUrl,
  );
  const productSrc = resolveProductModeImage(
    product.slug,
    product.primaryImageUrl,
    product.editionCode,
    "product",
    product.secondaryImageUrl,
  );
  const activeSrc = viewMode === "model" ? modelSrc : productSrc;
  const hoverSrc = viewMode === "model" ? productSrc : modelSrc;
  const showHover = hovered && hoverSrc !== activeSrc;
  const activeFit = imageFitClass(activeSrc);
  const hoverFit = imageFitClass(hoverSrc);
  const activeIsModel = activeSrc.startsWith("/images-1/models/");

  const editionTag = formatEditDisplay(product.editionCode, product.editLabel);
  const isPreorder = Boolean(product.isPreorder);
  const isSoldOut = !isPreorder && (!product.inStock || product.totalStock === 0);
  const lowStock =
    !isSoldOut && typeof product.totalStock === "number" && product.totalStock > 0 && product.totalStock <= 5
      ? product.totalStock
      : null;

  return (
    <article
      className={`group flex flex-col ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative overflow-hidden rounded-sm bg-[#F3EDE4]">
        <Link
          to={`/products/${product.slug}`}
          aria-label={`Xem sản phẩm ${product.name}`}
          className="block aspect-[3/4] w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
        >
          <img
            src={activeSrc}
            alt={product.name}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            className={`editorial-img h-full w-full transition-transform duration-300 ${activeFit} ${loaded && !showHover ? "is-loaded" : ""} ${activeIsModel ? "" : "group-hover:scale-[1.02]"}`}
          />
          {showHover ? (
            <img
              src={hoverSrc}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className={`editorial-img is-loaded absolute inset-0 h-full w-full bg-[#F3EDE4] ${hoverFit} transition-opacity duration-200`}
            />
          ) : null}
        </Link>

        {editionTag ? (
          <div className="absolute top-2.5 left-2.5">
            <Badge label={editionTag} tone={product.editionCode === "1201" ? "blush" : "sky"} />
          </div>
        ) : null}

        {isPreorder ? (
          <div className="absolute top-2.5 right-2.5">
            <Badge label="PRE-ORDER" tone="charcoal" />
          </div>
        ) : isSoldOut ? (
          <div className="absolute top-2.5 right-2.5">
            <Badge label="Hết hàng" tone="cream" />
          </div>
        ) : null}

        <button
          type="button"
          aria-pressed={inCompare}
          aria-label={
            inCompare
              ? `Bỏ ${product.name} khỏi bảng so sánh`
              : `Thêm ${product.name} vào bảng so sánh`
          }
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            toggleCompare(product.slug, product.name);
          }}
          className={`absolute bottom-2.5 left-2.5 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
            inCompare
              ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2] opacity-100"
              : "border-[#D4C9BC]/80 bg-[#FAF7F2]/90 text-[#1F1B1A] opacity-90 hover:border-[#1F1B1A] hover:bg-[#FAF7F2] md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
          }`}
          title={inCompare ? "Đã ghim so sánh" : "So sánh thiết kế"}
        >
          <Scale className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {quickAddSlot ? (
          <div className="absolute inset-x-0 bottom-0 translate-y-full transition-transform duration-250 ease-out group-hover:translate-y-0 group-focus-within:translate-y-0">
            {quickAddSlot}
          </div>
        ) : null}

        {onQuickAdd ? (
          <button
            type="button"
            aria-label={`Thêm nhanh ${product.name} vào giỏ`}
            onClick={onQuickAdd}
            className="absolute right-2.5 bottom-2.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#1F1B1A] text-[#FAF7F2] transition-opacity duration-200 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] md:hidden"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <Link
        to={`/products/${product.slug}`}
        className="flex flex-col gap-1 px-0.5 pt-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
      >
        {editionTag ? (
          <span className="text-[10px] font-medium tracking-[0.14em] text-[#7A6658] uppercase">
            {editionTag}
          </span>
        ) : null}
        <span className="line-clamp-2 text-sm leading-snug text-[#1F1B1A]">{product.name}</span>
        <span className="text-sm font-semibold text-[#1F1B1A] tabular-nums">
          {formatVnd(product.basePrice)}
        </span>
        {isPreorder ? (
          <span className="text-[11px] leading-relaxed text-[#7A6658]">
            Đặt trước
            {product.preorderReleaseAt
              ? ` · dự kiến về ${formatDateVN(product.preorderReleaseAt)}`
              : ""}
            {product.preorderDepositPercent != null
              ? ` · cọc ${product.preorderDepositPercent}%`
              : ""}
          </span>
        ) : lowStock !== null ? (
          <span className="text-[11px] tracking-[0.08em] text-[#9E5A69] italic">
            Chỉ còn {lowStock} chiếc
          </span>
        ) : null}
      </Link>
    </article>
  );
});
