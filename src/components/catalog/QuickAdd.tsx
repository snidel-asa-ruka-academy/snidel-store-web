"use client";

import { useState } from "react";
import { catalogApi } from "@/features/catalog";
import { useCart } from "@/features/cart/useCart";
import { useCartDrawerStore } from "@/features/cart/cartDrawerStore";
import type { ProductSummary } from "@/types/api";

export function QuickAdd({ product }: { product: ProductSummary }) {
  const [sizes, setSizes] = useState<{ id: number; label: string; stock: number; price: number; sku: string; color: string; hex?: string | null; isPreorder?: boolean; preorderDepositPercent?: number | null }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cart = useCart();
  const openCart = useCartDrawerStore((s) => s.open);
  const open = async () => {
    setError(""); setBusy(true);
    try {
      const detail = await catalogApi.getProductBySlug(product.slug);
      setSizes(detail.variants.filter((v) => v.status === "ACTIVE" && v.stock > 0).map((v) => ({ id: v.id, label: v.size, stock: v.stock, price: v.price, sku: v.sku, color: v.colorName, hex: v.colorHex, isPreorder: detail.isPreorder, preorderDepositPercent: detail.preorderDepositPercent })));
      if (!detail.variants.some((v) => v.status === "ACTIVE" && v.stock > 0)) setError("Sản phẩm hiện đã hết hàng.");
    } catch { setError("Không lấy được lựa chọn sản phẩm."); }
    finally { setBusy(false); }
  };
  const add = async (size: NonNullable<typeof sizes>[number]) => {
    setBusy(true);
    try {
      await cart.addItem({ variantId: size.id, productId: product.id, productName: product.name, productSlug: product.slug, sku: size.sku, colorName: size.color, colorHex: size.hex, size: size.label, imageUrl: product.primaryImageUrl, unitPrice: size.price, quantity: 1, availableStock: size.stock, isPreorder: size.isPreorder, preorderDepositPercent: size.preorderDepositPercent ?? null });
      setSizes(null); openCart();
    } catch { setError("Không thêm được sản phẩm vào giỏ. Vui lòng thử lại."); }
    finally { setBusy(false); }
  };
  return <div className="bg-[#FAF7F2] p-2">
    {sizes ? <div className="flex flex-wrap items-center gap-2">{sizes.map((size) => <button disabled={busy} key={size.id} onClick={() => void add(size)} type="button" className="border border-[#D4C9BC] px-3 py-2 text-xs hover:border-[#1F1B1A]">{size.label}</button>)}<button type="button" aria-label="Đóng chọn size" onClick={() => setSizes(null)} className="ml-auto px-2 text-xs">×</button></div> : <button type="button" disabled={busy} onClick={() => void open()} className="w-full border border-[#1F1B1A] py-2 text-xs">{busy ? "Đang tải…" : "Chọn size · Thêm vào giỏ"}</button>}
    {error && <p role="alert" className="mt-2 text-xs text-[#9F2D37]">{error}</p>}
  </div>;
}
