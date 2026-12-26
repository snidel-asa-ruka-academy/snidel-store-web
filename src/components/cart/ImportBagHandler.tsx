"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "@/lib/router-compat";
import { catalogApi } from "@/features/catalog/catalogApi";
import { useCart } from "@/features/cart/useCart";
import { useCartDrawerStore } from "@/features/cart/cartDrawerStore";
import { showToast } from "@/lib/toastStore";
import type { ProductDetail, ProductVariant } from "@/types/api";

const MAX_IMPORT_ITEMS = 12;
const SLUG_RE = /^[a-z0-9-]+$/;
const SIZE_RE = /^[A-Z0-9 .\-()]{1,16}$/;

interface ImportSpec {
  slug: string;
  size: string | null;
  quantity: number;
}

function normalizeSizeToken(raw: string | null | undefined): string {
  const s = (raw ?? "").trim().toUpperCase().replace(/\s+/g, " ");
  if (s === "F" || s === "OS" || s === "ONE SIZE" || s === "ONESIZE" || s === "FREE SIZE" || s === "F(ONE SIZE)") {
    return "FREE";
  }
  return s;
}

function parseImportBag(raw: string): ImportSpec[] {
  const seen = new Map<string, ImportSpec>();
  for (const chunk of raw.split(",")) {
    if (seen.size >= MAX_IMPORT_ITEMS) break;
    const trimmed = chunk.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(":");
    const slug = (parts[0] ?? "").trim().toLowerCase();
    if (!SLUG_RE.test(slug)) continue;

    let size: string | null = null;
    if (parts[1]) {
      const candidate = normalizeSizeToken(parts[1]);
      if (SIZE_RE.test(candidate)) {
        size = candidate;
      }
    }

    let quantity = 1;
    if (parts[2]) {
      const parsedQty = Number.parseInt(parts[2], 10);
      if (Number.isInteger(parsedQty) && parsedQty >= 1 && parsedQty <= 20) {
        quantity = parsedQty;
      }
    }

    const key = `${slug}:${size ?? "*"}`;
    const prev = seen.get(key);
    if (prev) {
      prev.quantity = Math.min(20, prev.quantity + quantity);
    } else {
      seen.set(key, { slug, size, quantity });
    }
  }
  return [...seen.values()];
}

function pickVariant(product: ProductDetail, requestedSize: string | null): ProductVariant | null {
  const active = product.variants.filter((v) => v.status === "ACTIVE" && v.stock > 0);
  if (active.length === 0) return null;
  if (requestedSize) {
    const target = normalizeSizeToken(requestedSize);
    const exact = active.find((v) => normalizeSizeToken(v.size) === target);
    if (exact) return exact;
  }
  return active[0];
}

export function ImportBagHandler() {
  const [searchParams, setSearchParams] = useSearchParams();
  const cart = useCart();
  const openCartDrawer = useCartDrawerStore((s) => s.open);
  const runningRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const addItemRef = useRef(cart.addItem);
  addItemRef.current = cart.addItem;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const importParam = searchParams.get("importBag");

  useEffect(() => {
    if (!importParam || runningRef.current === importParam) return;
    runningRef.current = importParam;

    const specs = parseImportBag(importParam);

    // Strip query param immediately so refreshes never double-add items.
    const next = new URLSearchParams(searchParams);
    next.delete("importBag");
    setSearchParams(next, { replace: true });

    if (specs.length === 0) {
      runningRef.current = null;
      return;
    }

    (async () => {
      let added = 0;
      let skipped = 0;

      for (const spec of specs) {
        try {
          const product = await catalogApi.getProductBySlug(spec.slug);
          const variant = pickVariant(product, spec.size);
          if (!variant) {
            skipped += 1;
            continue;
          }
          const primaryImage =
            product.images.find((img) => img.isPrimary)?.imageUrl ??
            product.images[0]?.imageUrl ??
            null;
          await addItemRef.current({
            variantId: variant.id,
            productId: product.id,
            productName: product.name,
            productSlug: product.slug,
            sku: variant.sku,
            colorName: variant.colorName,
            colorHex: variant.colorHex ?? null,
            size: variant.size,
            imageUrl: primaryImage,
            unitPrice: variant.price,
            quantity: Math.min(spec.quantity, Math.max(1, variant.stock)),
            availableStock: variant.stock,
          });
          added += 1;
        } catch {
          skipped += 1;
        }
      }

      runningRef.current = null;
      if (!mountedRef.current) return;

      if (added > 0) {
        openCartDrawer();
        showToast({
          kind: "success",
          title: `Đã thêm ${added} sản phẩm từ Lookbook vào giỏ`,
          description:
            skipped > 0
              ? `${skipped} món tạm hết hàng hoặc không khả dụng đã được bỏ qua.`
              : "Bạn có thể kiểm tra size, áp mã giảm giá và thanh toán ngay.",
        });
      } else {
        showToast({
          kind: "error",
          title: "Không thêm được sản phẩm từ Lookbook",
          description: "Các món đã chọn hiện tạm hết hàng hoặc không tìm thấy.",
        });
      }
    })();
  }, [importParam, searchParams, setSearchParams, openCartDrawer]);

  return null;
}
