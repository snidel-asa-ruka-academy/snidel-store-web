import { memo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Plus } from "lucide-react";
import { formatVnd } from "@/lib/format";
import { formatEditDisplay, resolveProductImage, resolveProductModeImage } from "@/features/catalog";
import type { ProductSummary } from "@/types/api";
import { Badge } from "./Badge";

export type ProductCardViewMode = "model" | "product";

export interface ProductCardProps {
  product: ProductSummary;
  /** "model" shows the primary image; "product" shows the edition fallback product shot. */
  viewMode?: ProductCardViewMode;
  quickAddSlot?: ReactNode;
  onQuickAdd?: () => void;
  className?: string;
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

  const primarySrc = resolveProductImage(
    product.slug,
    product.primaryImageUrl,
    product.editionCode,
  );
  const secondarySrc = resolveProductModeImage(
    product.slug,
    product.primaryImageUrl,
    product.editionCode,
    "product",
  );
  const showSecondary = hovered && secondarySrc !== primarySrc;
  const displaySrc = viewMode === "product" ? secondarySrc : primarySrc;
  const studioCatalog = viewMode === "product" && secondarySrc === primarySrc;

  const editionTag = formatEditDisplay(product.editionCode, product.editLabel);
  const isSoldOut = !product.inStock || product.totalStock === 0;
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
            src={displaySrc}
            alt={product.name}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            className={`editorial-img h-full w-full transition-transform duration-300 ${studioCatalog ? "object-contain p-3" : "object-cover group-hover:scale-[1.02]"} ${loaded ? "is-loaded" : ""} ${showSecondary ? "opacity-0" : ""}`}
          />
          {studioCatalog ? (
            <>
              <span aria-hidden="true" className="pointer-events-none absolute inset-3 border border-[#1F1B1A]/10" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 text-[9px] tracking-[0.18em] text-[#7A6658]/70 uppercase transition-opacity duration-300">Studio</span>
            </>
          ) : null}
          {showSecondary ? (
            <img
              src={secondarySrc}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="editorial-img is-loaded absolute inset-0 h-full w-full object-cover transition-opacity duration-200"
            />
          ) : null}
        </Link>

        {editionTag ? (
          <div className="absolute top-2.5 left-2.5">
            <Badge label={editionTag} tone={product.editionCode === "1201" ? "blush" : "sky"} />
          </div>
        ) : null}

        {isSoldOut ? (
          <div className="absolute top-2.5 right-2.5">
            <Badge label="Hết hàng" tone="cream" />
          </div>
        ) : null}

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
        {lowStock !== null ? (
          <span className="text-[11px] tracking-[0.08em] text-[#9E5A69] italic">
            Chỉ còn {lowStock} chiếc
          </span>
        ) : null}
      </Link>
    </article>
  );
});
