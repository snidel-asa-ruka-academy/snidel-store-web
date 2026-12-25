"use client";

import { useMemo } from "react";
import { Link } from "@/lib/router-compat";
import { Accordion, Button } from "@/components/ui";
import { formatDateVN, formatVnd } from "@/lib/format";
import type { ProductDetail, ProductVariant } from "@/types/api";

export interface SelectedVariant {
  variant: ProductVariant;
  colorName: string;
  size: string;
}

export interface PdpBuyColumnProps {
  product: ProductDetail;
  selectedVariant: ProductVariant | null;
  onSelectVariant: (variant: ProductVariant) => void;
  onAddToCart: () => void;
  onBuyNow: () => void;
  isAdding: boolean;
}

export function groupVariantsByColor(variants: ProductVariant[]): {
  colorName: string;
  colorHex?: string | null;
  variants: ProductVariant[];
}[] {
  const map = new Map<string, ProductVariant[]>();
  for (const v of variants) {
    const list = map.get(v.colorName) ?? [];
    list.push(v);
    map.set(v.colorName, list);
  }
  return Array.from(map.entries()).map(([colorName, list]) => ({
    colorName,
    colorHex: list.find((v) => v.colorHex)?.colorHex ?? null,
    variants: list,
  }));
}

export function PdpBuyColumn({
  product,
  selectedVariant,
  onSelectVariant,
  onAddToCart,
  onBuyNow,
  isAdding,
}: PdpBuyColumnProps) {
  const colors = useMemo(() => groupVariantsByColor(product.variants), [product.variants]);

  const selectedColor = selectedVariant?.colorName ?? colors[0]?.colorName;
  const colorVariants =
    colors.find((c) => c.colorName === selectedColor)?.variants ?? colors[0]?.variants ?? [];

  const sizes = useMemo(() => {
    const seen = new Map<string, ProductVariant[]>();
    for (const v of colorVariants) {
      const list = seen.get(v.size) ?? [];
      list.push(v);
      seen.set(v.size, list);
    }
    return Array.from(seen.entries()).map(([size, list]) => ({ size, variants: list }));
  }, [colorVariants]);

  const displayPrice = selectedVariant?.price ?? product.basePrice;
  const displayCompareAt = selectedVariant?.compareAtPrice ?? null;
  const stock = selectedVariant?.stock ?? null;
  const allOutOfStock = product.variants.every((v) => v.stock <= 0 || v.status !== "ACTIVE");

  return (
    <div className="flex flex-col">
      <nav aria-label="Đường dẫn" className="text-xs text-[#7A6658]">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link to="/" className="hover:text-[#1F1B1A] hover:underline hover:underline-offset-4">
              Trang chủ
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              to="/shop"
              className="hover:text-[#1F1B1A] hover:underline hover:underline-offset-4"
            >
              Bộ sưu tập
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="max-w-[14rem] truncate text-[#1F1B1A]">
            {product.name}
          </li>
        </ol>
      </nav>

      {product.isPreorder ? (
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center rounded-full border border-[#1F1B1A] bg-[#1F1B1A] px-3 py-1 text-[10px] font-semibold tracking-[0.18em] text-[#FAF7F2] uppercase">
            Pre-order
          </span>
          <span className="text-[12px] leading-relaxed text-[#7A6658]">
            {product.preorderReleaseAt
              ? `Dự kiến về hàng ${formatDateVN(product.preorderReleaseAt)}`
              : "Dự kiến về hàng theo lịch nhà cung cấp"}
            {product.preorderDepositPercent != null
              ? ` · Đặt cọc ${product.preorderDepositPercent}% qua SePay`
              : " · Đặt cọc qua SePay khi thanh toán"}
          </span>
        </div>
      ) : null}

      <h1 className="mt-4 font-display text-[28px] leading-tight font-medium text-[#1F1B1A] md:text-[32px]">
        {product.name}
      </h1>

      {product.editionCode ? (
        <p className="mt-2 text-[11px] font-medium tracking-[0.18em] text-[#7A6658] uppercase">
          {product.editionCode}
          {product.editLabel ? ` · ${product.editLabel.replace(/_/g, " ")}` : ""}
        </p>
      ) : null}

      <p className="mt-3 flex items-baseline gap-2.5">
        <span className="text-lg font-semibold text-[#1F1B1A] tabular-nums">
          {formatVnd(displayPrice)}
        </span>
        {displayCompareAt && displayCompareAt > displayPrice ? (
          <span className="text-sm text-[#7A6658] tabular-nums line-through">
            {formatVnd(displayCompareAt)}
          </span>
        ) : null}
      </p>

      {product.description ? (
        <p className="mt-4 text-sm leading-relaxed text-[#7A6658]">{product.description}</p>
      ) : null}

      {/* Color */}
      {colors.length > 0 ? (
        <fieldset className="mt-6">
          <legend className="text-sm text-[#1F1B1A]">
            <span className="font-medium">Màu sắc:</span>{" "}
            <span className="text-[#7A6658]">{selectedColor}</span>
          </legend>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            {colors.map((color) => {
              const firstVariant = color.variants[0];
              const isSelected = color.colorName === selectedColor;
              const swatchBg = color.colorHex ?? undefined;
              return (
                <label
                  key={color.colorName}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full border py-1.5 pr-3 pl-1.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#1F1B1A] ${
                    isSelected
                      ? "border-[#1F1B1A] bg-white"
                      : "border-[#D4C9BC] bg-white hover:border-[#1F1B1A]"
                  }`}
                >
                  <input
                    type="radio"
                    name="pdp-color"
                    value={color.colorName}
                    checked={isSelected}
                    onChange={() => {
                      if (firstVariant) onSelectVariant(firstVariant);
                    }}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="h-6 w-6 shrink-0 rounded-full border border-[#D4C9BC] ring-1 ring-[#FAF7F2] ring-offset-0"
                    style={{ backgroundColor: swatchBg ?? "#EAE1D5" }}
                  />
                  <span className="text-[13px] text-[#1F1B1A]">{color.colorName}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {/* Size */}
      {sizes.length > 0 ? (
        <fieldset className="mt-6">
          <legend className="flex w-full items-center justify-between text-sm text-[#1F1B1A]">
            <span>
              <span className="font-medium">Kích cỡ:</span>{" "}
              <span className="text-[#7A6658]">
                {selectedVariant ? selectedVariant.size : "Chọn kích cỡ"}
              </span>
            </span>
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2" role="radiogroup" aria-label="Kích cỡ">
            {sizes.map(({ size, variants }) => {
              const variantForSize =
                variants.find((v) => v.status === "ACTIVE" && v.stock > 0) ?? variants[0];
              const soldOut = !variantForSize || variantForSize.stock <= 0 || variantForSize.status !== "ACTIVE";
              const isSelected = selectedVariant?.id === variantForSize?.id;
              return (
                <label
                  key={size}
                  className={`relative inline-flex min-w-12 cursor-pointer items-center justify-center overflow-hidden rounded-full border px-4 py-2 text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#1F1B1A] ${
                    soldOut
                      ? "cursor-not-allowed border-[#D4C9BC] bg-[#F3EDE4] text-[#7A6658]/70"
                      : isSelected
                        ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                        : "border-[#D4C9BC] bg-white text-[#1F1B1A] hover:border-[#1F1B1A]"
                  }`}
                >
                  <input
                    type="radio"
                    name="pdp-size"
                    value={size}
                    checked={isSelected}
                    disabled={soldOut}
                    onChange={() => {
                      if (variantForSize) onSelectVariant(variantForSize);
                    }}
                    className="sr-only"
                  />
                  <span className={soldOut ? "line-through decoration-[#7A6658]/50" : undefined}>
                    {size}
                  </span>
                  {soldOut ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top_right,transparent_calc(50%-0.5px),rgba(122,102,88,0.45)_calc(50%-0.5px),rgba(122,102,88,0.45)_calc(50%+0.5px),transparent_calc(50%+0.5px))]"
                    />
                  ) : null}
                </label>
              );
            })}
          </div>
          {stock !== null ? (
            <p className="mt-2.5 text-[13px] text-[#7A6658]" role="status">
              {stock > 0
                ? stock <= 5
                  ? `Chỉ còn ${stock} chiếc`
                  : "Còn hàng — sẵn sàng giao ngay"
                : "Tạm hết hàng cho lựa chọn này"}
            </p>
          ) : null}
        </fieldset>
      ) : null}

      {allOutOfStock ? (
        <p role="status" className="mt-6 text-sm text-[#7A6658]">
          Sản phẩm tạm hết hàng. Vui lòng quay lại sau hoặc khám phá bộ sưu tập khác.
        </p>
      ) : null}

      <div className="mt-7 flex flex-col gap-2.5">
        <Button
          type="button"
          variant="primary"
          fullWidth
          loading={isAdding}
          disabled={allOutOfStock || !selectedVariant}
          onClick={onAddToCart}
        >
          Thêm vào giỏ
        </Button>
        <Button
          type="button"
          variant="secondary"
          fullWidth
          disabled={allOutOfStock || !selectedVariant}
          onClick={onBuyNow}
        >
          Mua ngay
        </Button>
        {!selectedVariant && !allOutOfStock ? (
          <p className="text-center text-xs text-[#7A6658]">Vui lòng chọn kích cỡ để tiếp tục.</p>
        ) : null}
      </div>

      <div className="mt-8 border-t border-[#D4C9BC]/70">
        <Accordion title="Size & Fit" defaultOpen>
          <p>
            Sản phẩm thuộc bộ sưu tập SNIDEL × ASA &amp; RUKA. Vui lòng đối chiếu số đo thực tế
            trong bảng size của thương hiệu trước khi đặt hàng. Nếu đang giữa hai cỡ, ưu tiên chọn
            cỡ lớn hơn để giữ phom dáng mềm mại đặc trưng của bộ sưu tập.
          </p>
          <p className="mt-2">
            Mã sản phẩm: <span className="tabular-nums">{product.slug}</span>
            {product.editionCode ? ` · Edition ${product.editionCode}` : ""}
          </p>
        </Accordion>
        <Accordion title="Chất liệu & Bảo quản">
          <p>
            {product.stylingNote
              ? product.stylingNote
              : "Chi tiết chất liệu được cung cấp kèm nhãn sản phẩm. Khuyến nghị giặt khô hoặc giặt tay nhẹ, phơi nơi thoáng mát tránh ánh nắng trực tiếp để giữ màu và phom vải."}
          </p>
        </Accordion>
        <Accordion title="Vận chuyển & Đổi trả">
          <p>
            Giao hàng toàn quốc trong 3–5 ngày làm việc (tiết kiệm) hoặc 1–2 ngày (nhanh). Miễn
            phí vận chuyển cho đơn từ 1.500.000đ. Đổi trả trong 7 ngày nếu sản phẩm còn nguyên
            nhãn mác, chưa qua sử dụng — vui lòng liên hệ hỗ trợ để được hướng dẫn.
          </p>
        </Accordion>
      </div>
    </div>
  );
}
