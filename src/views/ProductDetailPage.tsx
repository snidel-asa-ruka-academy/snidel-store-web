"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "@/lib/router-compat";
import { ArrowUpRight, BellRing, Check, Heart } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { PdpBuyColumn, groupVariantsByColor } from "@/components/pdp/PdpBuyColumn";
import { PdpCompleteLook } from "@/components/pdp/PdpCompleteLook";
import { PdpGallery } from "@/components/pdp/PdpGallery";
import { CreateGiftModal } from "@/components/product/CreateGiftModal";
import { PersonalColorModal } from "@/components/product/PersonalColorModal";
import { ProductReviewsSection } from "@/components/product/ProductReviewsSection";
import { RecentlyViewedStrip } from "@/components/product/RecentlyViewedStrip";
import { ClosetMatchCard } from "@/components/product/ClosetMatchCard";
import { SizeTwinCard } from "@/components/product/SizeTwinCard";
import {
  subscribeRestockAlert,
  trackRecentViewedSlug,
  useDemandSignalsQuery,
  useProductDetailQuery,
  resolveProductGallery,
} from "@/features/catalog";
import { useCart, useCartDrawerStore } from "@/features/cart";
import { useWishlist } from "@/features/wishlist";
import { formatVnd } from "@/lib/format";
import { showToast } from "@/lib/toastStore";
import { trackEvent } from "@/lib/analytics";
import { isApiError } from "@/types/problemDetail";
import type { ProductVariant } from "@/types/api";

function pickDefaultVariant(variants: ProductVariant[]): ProductVariant | null {
  const active = variants.filter((v) => v.status === "ACTIVE");
  const inStock = active.find((v) => v.stock > 0);
  if (inStock) return inStock;
  return active[0] ?? variants[0] ?? null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function RestockAlertCard({ variant }: { variant: ProductVariant }) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);

  // Variant change resets the form so the success copy never refers to a different size.
  useEffect(() => {
    setEmail("");
    setError(null);
    setSubscribedEmail(null);
  }, [variant.id]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("Vui lòng nhập địa chỉ email hợp lệ để nhận thông báo.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const subscription = await subscribeRestockAlert({ variantId: variant.id, email: trimmed });
      // Backend returns the existing row for duplicates, so this also covers re-subscribing.
      setSubscribedEmail(subscription.email || trimmed);
    } catch (caught) {
      if (isApiError(caught)) {
        if (caught.status === 429) {
          setError(
            caught.retryAfterSeconds
              ? `Bạn đã đăng ký quá nhiều lần. Vui lòng thử lại sau ${caught.retryAfterSeconds} giây.`
              : "Bạn đã đăng ký quá nhiều lần. Vui lòng thử lại sau ít phút.",
          );
          return;
        }
        if (caught.status === 404) {
          setError("Không tìm thấy biến thể này. Vui lòng tải lại trang và thử lại.");
          return;
        }
        if (caught.status === 400) {
          const fieldError = caught.errors?.email ?? caught.errors?.variantId;
          setError(fieldError ?? caught.detail);
          return;
        }
        setError(caught.detail || "Không thể đăng ký nhận thông báo. Vui lòng thử lại.");
        return;
      }
      setError("Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby={`restock-title-${variant.id}`}
      className="mt-6 rounded-sm border border-[#D4C9BC] bg-[#FAF7F2] p-5"
    >
      <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
        <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
        Có hàng trở lại
      </p>
      <h2
        id={`restock-title-${variant.id}`}
        className="mt-1.5 font-display text-2xl leading-snug text-[#1F1B1A] italic"
      >
        Nhận thông báo khi có hàng lại
      </h2>
      <p className="mt-1.5 text-[13px] leading-relaxed text-[#7A6658]">
        Size <span className="font-medium text-[#1F1B1A]">{variant.size}</span>
        {variant.colorName ? ` · ${variant.colorName}` : ""} hiện đã hết hàng. Để lại email, chúng
        tôi sẽ báo ngay khi sản phẩm về kho.
      </p>

      {subscribedEmail ? (
        <div role="status" className="mt-4 flex items-start gap-2.5 border border-[#2D6A4F]/30 bg-[#CDE0D5]/50 px-4 py-3">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2D6A4F]" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm leading-relaxed text-[#1F1B1A]">
              Đã đăng ký nhận thông báo khi size {variant.size} có hàng lại.
            </p>
            <p className="mt-0.5 text-[12px] text-[#7A6658]">
              Chúng tôi sẽ gửi email tới <span className="font-medium text-[#1F1B1A]">{subscribedEmail}</span>.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="mt-4">
          <label htmlFor={`restock-email-${variant.id}`} className="text-[13px] font-medium text-[#1F1B1A]">
            Email của bạn
          </label>
          <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row">
            <Input
              id={`restock-email-${variant.id}`}
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="ban@email.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError(null);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `restock-error-${variant.id}` : undefined}
              disabled={submitting}
              maxLength={255}
              required
            />
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              disabled={!email.trim()}
              className="shrink-0"
            >
              {submitting ? "Đang đăng ký…" : "Đăng ký nhận tin"}
            </Button>
          </div>
          {error ? (
            <p id={`restock-error-${variant.id}`} role="alert" className="mt-2 text-[13px] leading-relaxed text-[#9F2D37]">
              {error}
            </p>
          ) : null}
          <p className="mt-2 text-[12px] leading-relaxed text-[#7A6658]">
            Mỗi email chỉ đăng ký một lần cho size này — đăng ký lại sẽ không bị trùng.
          </p>
        </form>
      )}
    </section>
  );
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
  const demandQuery = useDemandSignalsQuery(slug);
  const cart = useCart();
  const wishlist = useWishlist();
  const openCartDrawer = useCartDrawerStore((s) => s.open);

  const product = productQuery.data;

  useEffect(() => {
    if (product?.slug) {
      trackRecentViewedSlug(product.slug);
      trackEvent("VIEW_PDP", { productId: product.id });
    }
  }, [product?.slug, product?.id]);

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
      isPreorder: product.isPreorder,
      preorderDepositPercent: product.preorderDepositPercent ?? null,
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
  const wishlisted = wishlist.isWishlisted(product.id);
  const demand = demandQuery.data;
  const demandParts = [
    demand && demand.waitingRestockCount > 0
      ? `${demand.waitingRestockCount} người đang chờ hàng về`
      : null,
    demand && demand.wishlistCount > 0 ? `${demand.wishlistCount} lượt yêu thích` : null,
  ].filter(Boolean);
  const primaryImage =
    gallery.find((g) => g.isPrimary)?.src ?? gallery[0]?.src ?? null;

  return (
    <div className="mx-auto w-full max-w-7xl px-5 pb-24 md:px-10 md:pb-16 lg:px-14 lg:py-10">
      <div className="grid gap-8 lg:grid-cols-[60%_40%] lg:gap-12">
        <div className="min-w-0">
          <PdpGallery images={gallery} productName={product.name} />
        </div>

        <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <div className="flex justify-end">
            {demandParts.length > 0 ? (
              <p
                className="mr-auto inline-flex items-center gap-2 self-center text-[11px] tracking-[0.12em] text-[#7A6658]"
                aria-live="polite"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C7929B]" aria-hidden="true" />
                {demandParts.join(" · ")}
              </p>
            ) : null}
            <button
              type="button"
              aria-pressed={wishlisted}
              onClick={() =>
                void wishlist.toggleWishlist({
                  id: product.id,
                  slug: product.slug,
                  name: product.name,
                  basePrice: product.basePrice,
                  primaryImageUrl: primaryImage,
                  editionCode: product.editionCode ?? null,
                })
              }
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-semibold tracking-[0.18em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                wishlisted
                  ? "border-[#C7929B] bg-[#C7929B]/15 text-[#1F1B1A]"
                  : "border-[#D4C9BC] bg-[#FAF7F2] text-[#1F1B1A] hover:border-[#C7929B]"
              }`}
            >
              <Heart
                className={`h-4 w-4 ${wishlisted ? "fill-[#C7929B] text-[#C7929B]" : "text-[#1F1B1A]"}`}
                aria-hidden="true"
              />
              {wishlisted ? "Đã yêu thích" : "Yêu thích"}
            </button>
          </div>
          <PdpBuyColumn
            product={product}
            selectedVariant={selectedVariant}
            onSelectVariant={(v) => setSelectedVariantId(v.id)}
            onAddToCart={() => void handleAddToCart()}
            onBuyNow={() => void handleBuyNow()}
            isAdding={isAdding}
          />
          {selectedVariant && selectedVariant.stock <= 0 ? (
            <RestockAlertCard variant={selectedVariant} />
          ) : null}

          <nav aria-label="Công cụ biên tập" className="mt-6 border-t border-[#D4C9BC]/70 pt-4">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
              Công cụ biên tập
            </p>
            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-x-6">
              <Link
                to={`/passport/${product.slug}`}
                className="group inline-flex items-center gap-1.5 text-[12px] font-medium tracking-[0.08em] text-[#1F1B1A] underline decoration-[#D4C9BC] underline-offset-4 transition-colors hover:text-[#9E5A69] hover:decoration-[#9E5A69] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                <span>Hộ chiếu sản phẩm (DPP)</span>
                <ArrowUpRight
                  className="h-3 w-3 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                to={`/try-on?product=${encodeURIComponent(product.slug)}`}
                className="group inline-flex items-center gap-1.5 text-[12px] font-medium tracking-[0.08em] text-[#1F1B1A] underline decoration-[#D4C9BC] underline-offset-4 transition-colors hover:text-[#9E5A69] hover:decoration-[#9E5A69] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                <span>Thử đồ &amp; Bìa tạp chí</span>
                <ArrowUpRight
                  className="h-3 w-3 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <PersonalColorModal
                product={product}
                selectedColorName={selectedVariant?.colorName}
              />
              <CreateGiftModal product={product} />
            </div>
          </nav>
        </div>
      </div>

      <PdpCompleteLook product={product} />

      <SizeTwinCard slug={product.slug} />

      <ClosetMatchCard productSlug={product.slug} />

      <ProductReviewsSection slug={product.slug} />

      <RecentlyViewedStrip currentSlug={product.slug} />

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
