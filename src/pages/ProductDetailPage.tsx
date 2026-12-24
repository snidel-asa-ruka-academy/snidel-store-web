import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui";
import { PdpBuyColumn, groupVariantsByColor } from "@/components/pdp/PdpBuyColumn";
import { PdpCompleteLook } from "@/components/pdp/PdpCompleteLook";
import { PdpGallery } from "@/components/pdp/PdpGallery";
import {
  trackRecentViewedSlug,
  useProductDetailQuery,
  resolveProductGallery,
} from "@/features/catalog";
import { useCart, useCartDrawerStore } from "@/features/cart";
import { formatVnd } from "@/lib/format";
import { showToast } from "@/lib/toastStore";
import type { ProductVariant } from "@/types/api";

function pickDefaultVariant(variants: ProductVariant[]): ProductVariant | null {
  const active = variants.filter((v) => v.status === "ACTIVE");
  const inStock = active.find((v) => v.stock > 0);
  if (inStock) return inStock;
  return active[0] ?? variants[0] ?? null;
}

function PdpSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải sản phẩm" className="mx-auto w-full max-w-7xl px-5 py-8 md:px-10 lg:px-14 lg:py-12">
      <div className="grid gap-10 lg:grid-cols-[60%_40%] lg:gap-12">
        <div className="flex gap-4">
          <div className="hidden flex-col gap-3 md:flex" aria-hidden="true">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton-shimmer h-20 w-16 rounded-sm bg-[#EAE1D5]" />
            ))}
          </div>
          <div className="skeleton-shimmer aspect-[3/4] w-full rounded-sm bg-[#EAE1D5]" aria-hidden="true" />
        </div>
        <div className="space-y-4" aria-hidden="true">
          <div className="skeleton-shimmer h-3 w-40 rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer h-10 w-3/4 rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer h-5 w-32 rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer h-16 w-full rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer h-11 w-full rounded-full bg-[#EAE1D5]" />
          <div className="skeleton-shimmer h-11 w-full rounded-full bg-[#EAE1D5]" />
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const productQuery = useProductDetailQuery(slug);
  const cart = useCart();
  const openCartDrawer = useCartDrawerStore((s) => s.open);

  const product = productQuery.data;

  useEffect(() => {
    if (product?.slug) trackRecentViewedSlug(product.slug);
  }, [product?.slug]);

  const gallery = useMemo(() => {
    if (!product) return [];
    return resolveProductGallery(product.slug, product.images, product.editionCode);
  }, [product]);

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);

  const selectedVariant = useMemo<ProductVariant | null>(() => {
    if (!product) return null;
    if (selectedVariantId !== null) {
      const found = product.variants.find((v) => v.id === selectedVariantId);
      if (found) return found;
    }
    return pickDefaultVariant(product.variants);
  }, [product, selectedVariantId]);

  // Keep color-first selection stable: when user picks a color swatch we set
  // that variant directly; size pills likewise. group helper is used to
  // validate color ordering without re-deriving state.
  useMemo(() => {
    if (!product) return null;
    return groupVariantsByColor(product.variants);
  }, [product]);

  const [isAdding, setIsAdding] = useState(false);

  const buildGuestItem = (variant: ProductVariant) => {
    if (!product) return null;
    const primaryImage =
      gallery.find((g) => g.isPrimary)?.src ?? gallery[0]?.src ?? null;
    return {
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
      quantity: 1,
      availableStock: variant.stock,
    };
  };

  const handleAddToCart = async () => {
    if (!selectedVariant || !product) return;
    const item = buildGuestItem(selectedVariant);
    if (!item) return;
    setIsAdding(true);
    try {
      await cart.addItem(item);
      openCartDrawer();
    } catch {
      showToast({
        kind: "error",
        title: "Không thể thêm vào giỏ hàng",
        description: "Vui lòng thử lại sau giây lát.",
      });
    } finally {
      setIsAdding(false);
    }
  };

  const handleBuyNow = async () => {
    if (!selectedVariant || !product) return;
    const item = buildGuestItem(selectedVariant);
    if (!item) return;
    setIsAdding(true);
    try {
      await cart.addItem(item);
      navigate("/checkout");
    } catch {
      showToast({
        kind: "error",
        title: "Không thể thêm vào giỏ hàng",
        description: "Vui lòng thử lại sau giây lát.",
      });
    } finally {
      setIsAdding(false);
    }
  };

  if (productQuery.isLoading) {
    return <PdpSkeleton />;
  }

  if (productQuery.isError || !product) {
    const status =
      productQuery.error && typeof productQuery.error === "object" && "status" in productQuery.error
        ? (productQuery.error as { status?: number }).status
        : undefined;
    const isNotFound = status === 404;
    return (
      <section className="mx-auto w-full max-w-3xl px-6 py-20 text-center md:px-10">
        <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
          Chi tiết sản phẩm
        </p>
        <h1 className="mt-3 font-display text-4xl text-[#1F1B1A] italic md:text-5xl">
          {isNotFound ? "Không tìm thấy sản phẩm" : "Chưa tải được sản phẩm"}
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#7A6658]">
          {isNotFound
            ? "Sản phẩm bạn đang tìm có thể đã hết hàng hoặc đã bị ẩn. Hãy quay lại bộ sưu tập để tiếp tục khám phá."
            : "Máy chủ đang gặp sự cố khi tải sản phẩm này. Bạn có thể thử lại hoặc quay về bộ sưu tập."}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" onClick={() => void productQuery.refetch()}>
            Thử lại
          </Button>
          <Link
            to="/shop"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#1F1B1A] uppercase transition-colors hover:bg-[#1F1B1A] hover:text-[#FAF7F2]"
          >
            Quay lại bộ sưu tập
          </Link>
        </div>
      </section>
    );
  }

  const displayPrice = selectedVariant?.price ?? product.basePrice;

  return (
    <div className="mx-auto w-full max-w-7xl px-5 pb-24 md:px-10 md:pb-16 lg:px-14 lg:py-10">
      <div className="grid gap-8 lg:grid-cols-[60%_40%] lg:gap-12">
        <div className="min-w-0">
          <PdpGallery images={gallery} productName={product.name} />
        </div>

        <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <PdpBuyColumn
            product={product}
            selectedVariant={selectedVariant}
            onSelectVariant={(v) => setSelectedVariantId(v.id)}
            onAddToCart={() => void handleAddToCart()}
            onBuyNow={() => void handleBuyNow()}
            isAdding={isAdding}
          />
        </div>
      </div>

      <PdpCompleteLook product={product} />

      {/* Mobile sticky bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#D4C9BC] bg-[#FAF7F2]/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] leading-tight text-[#1F1B1A]">{product.name}</p>
            <p className="text-sm font-semibold text-[#1F1B1A] tabular-nums">
              {formatVnd(displayPrice)}
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            loading={isAdding}
            disabled={!selectedVariant}
            onClick={() => void handleAddToCart()}
            className="shrink-0"
          >
            Thêm vào giỏ
          </Button>
        </div>
      </div>
    </div>
  );
}
