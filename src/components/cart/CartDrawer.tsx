"use client";

import { useMemo } from "react";
import { Link, useNavigate } from "@/lib/router-compat";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button, EditorialDialog } from "@/components/ui";
import { ToastHost } from "@/components/ui/ToastHost";
import { useProductsQuery, resolveProductImage } from "@/features/catalog";
import {
  FREE_SHIPPING_THRESHOLD,
  useCart,
  useCartDrawerStore,
  type UnifiedCartItem,
} from "@/features/cart";
import { usePromotionEvaluateQuery, type PromotionEvaluateItem } from "@/features/promotions";
import { VoucherTeaser } from "@/features/voucher";
import { formatVnd } from "@/lib/format";

function CartItemRow({ item }: { item: UnifiedCartItem }) {
  const cart = useCart();
  const navigate = useNavigate();
  const close = useCartDrawerStore((s) => s.close);

  const imageSrc = resolveProductImage(item.productSlug, item.imageUrl ?? undefined);
  const canIncrease = item.quantity < Math.min(20, Math.max(1, item.availableStock));
  const canDecrease = item.quantity > 1;

  const handleQuantity = (next: number) => {
    const clamped = Math.max(1, Math.min(Math.min(20, Math.max(1, item.availableStock)), next));
    void cart.updateQuantity(item.key, clamped).catch(() => undefined);
  };

  const goToProduct = () => {
    close();
    navigate(`/products/${item.productSlug}`);
  };

  return (
    <li className="flex gap-3.5 border-b border-[#D4C9BC]/60 py-4">
      <button
        type="button"
        onClick={goToProduct}
        aria-label={`Xem ${item.productName}`}
        className="h-[100px] w-[76px] shrink-0 cursor-pointer overflow-hidden rounded-sm bg-[#F3EDE4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
      >
        <img
          src={imageSrc}
          alt={item.productName}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </button>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={goToProduct}
            className="cursor-pointer text-left text-sm leading-snug font-medium text-[#1F1B1A] hover:underline hover:underline-offset-4"
          >
            {item.productName}
          </button>
          <p className="shrink-0 text-sm font-semibold text-[#1F1B1A] tabular-nums">
            {formatVnd(item.lineTotal)}
          </p>
        </div>

        <p className="mt-0.5 text-xs text-[#7A6658]">
          {item.colorName} · {item.size}
        </p>

        <div className="mt-auto flex items-center justify-between pt-2">
          <div
            className="inline-flex items-center rounded-full border border-[#D4C9BC] bg-white"
            role="group"
            aria-label={`Số lượng ${item.productName}`}
          >
            <button
              type="button"
              aria-label="Giảm số lượng"
              disabled={!canDecrease}
              onClick={() => handleQuantity(item.quantity - 1)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#1F1B1A] disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-[#1F1B1A]"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="min-w-8 text-center text-sm tabular-nums" aria-live="polite">
              {item.quantity}
            </span>
            <button
              type="button"
              aria-label="Tăng số lượng"
              disabled={!canIncrease}
              onClick={() => handleQuantity(item.quantity + 1)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#1F1B1A] disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-[#1F1B1A]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => cart.removeWithUndo(item)}
            className="inline-flex cursor-pointer items-center gap-1 text-xs text-[#7A6658] underline-offset-4 hover:text-[#1F1B1A] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
            aria-label={`Xóa ${item.productName} khỏi giỏ hàng`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Xóa
          </button>
        </div>
      </div>
    </li>
  );
}

function CrossSellRow() {
  const cart = useCart();
  const close = useCartDrawerStore((s) => s.close);
  const query = useProductsQuery({ size: 4, page: 0, sort: "createdAt,desc" });

  const inCartSlugs = useMemo(
    () => new Set(cart.items.map((i) => i.productSlug)),
    [cart.items],
  );
  const inCartIds = useMemo(() => new Set(cart.items.map((i) => i.productId)), [cart.items]);

  const suggestions = useMemo(() => {
    if (!query.data) return [];
    return query.data.items
      .filter((p) => !inCartSlugs.has(p.slug) && !inCartIds.has(p.id))
      .slice(0, 4);
  }, [query.data, inCartIds, inCartSlugs]);

  if (query.isLoading) {
    return (
      <section aria-busy="true" aria-label="Hoàn thiện bộ trang phục" className="px-5 py-5">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
          Hoàn thiện bộ trang phục
        </p>
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="w-28 shrink-0" aria-hidden="true">
              <div className="skeleton-shimmer aspect-[3/4] w-full rounded-sm bg-[#EAE1D5]" />
              <div className="skeleton-shimmer mt-2 h-3 w-full rounded-sm bg-[#EAE1D5]" />
              <div className="skeleton-shimmer mt-1.5 h-3 w-2/3 rounded-sm bg-[#EAE1D5]" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (query.isError || suggestions.length === 0) return null;

  return (
    <section aria-label="Hoàn thiện bộ trang phục" className="border-t border-[#D4C9BC]/60 px-5 py-5">
      <h3 className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
        Hoàn thiện bộ trang phục
      </h3>
      <ul className="mt-3 flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {suggestions.map((p) => (
          <li key={p.id} className="w-28 shrink-0">
            <Link
              to={`/products/${p.slug}`}
              onClick={close}
              className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
            >
              <span className="block aspect-[3/4] w-full overflow-hidden rounded-sm bg-[#F3EDE4]">
                <img
                  src={resolveProductImage(p.slug, p.primaryImageUrl, p.editionCode)}
                  alt={p.name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="mt-2 line-clamp-2 block text-xs leading-snug text-[#1F1B1A]">
                {p.name}
              </span>
              <span className="mt-0.5 block text-xs font-semibold text-[#1F1B1A] tabular-nums">
                {formatVnd(p.basePrice)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CartDrawer() {
  const isOpen = useCartDrawerStore((s) => s.isOpen);
  const close = useCartDrawerStore((s) => s.close);
  const navigate = useNavigate();
  const cart = useCart();

  const progress = Math.min(100, (cart.subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - cart.subtotal);

  const promotionItems = useMemo<PromotionEvaluateItem[]>(
    () => cart.items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
    [cart.items],
  );
  const promotionQuery = usePromotionEvaluateQuery(promotionItems, cart.items.length > 0);
  const promotion = promotionQuery.isSuccess ? promotionQuery.data : undefined;
  const gwpGifts = promotion?.gwpGifts ?? [];
  const upcomingGwp = promotion?.upcomingGwp ?? null;
  const totalBundleDiscount = promotion?.totalBundleDiscount ?? 0;
  const postBundleTotal = Math.max(0, cart.subtotal - totalBundleDiscount);
  const upcomingGwpProgress =
    upcomingGwp && upcomingGwp.minOrderAmount > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((upcomingGwp.minOrderAmount - upcomingGwp.remainingAmount) /
              upcomingGwp.minOrderAmount) *
              100,
          ),
        )
      : 0;

  const handleCheckout = () => {
    close();
    navigate("/checkout");
  };

  return (
    <EditorialDialog
      open={isOpen}
      onClose={close}
      variant="sheet-right"
      label="Giỏ hàng"
      className="w-full sm:max-w-[440px]"
    >
      <div className="flex h-full flex-col bg-[#FAF7F2]">
        <ToastHost embedded />
        <header className="flex items-center justify-between border-b border-[#D4C9BC]/70 px-5 py-4">
          <h2 className="font-display text-xl text-[#1F1B1A] italic">
            Giỏ hàng{" "}
            <span className="font-sans text-sm font-medium text-[#7A6658] not-italic tabular-nums">
              ({cart.totalQuantity})
            </span>
          </h2>
          <button
            type="button"
            aria-label="Đóng giỏ hàng"
            onClick={close}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-xl leading-none text-[#1F1B1A] hover:bg-[#F3EDE4] focus-visible:outline-2 focus-visible:outline-[#1F1B1A]"
          >
            ×
          </button>
        </header>

        {cart.isLoading ? (
          <div aria-busy="true" aria-label="Đang tải giỏ hàng" className="flex-1 space-y-4 px-5 py-5">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex gap-3.5" aria-hidden="true">
                <div className="skeleton-shimmer h-[100px] w-[76px] rounded-sm bg-[#EAE1D5]" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="skeleton-shimmer h-3.5 w-3/4 rounded-sm bg-[#EAE1D5]" />
                  <div className="skeleton-shimmer h-3 w-1/3 rounded-sm bg-[#EAE1D5]" />
                </div>
              </div>
            ))}
          </div>
        ) : cart.isError ? (
          <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <ShoppingBag className="h-8 w-8 text-[#7A6658]" aria-hidden="true" />
            <p className="font-display text-xl text-[#1F1B1A]">Chưa tải được giỏ hàng</p>
            <p className="max-w-xs text-sm text-[#7A6658]">
              Kết nối giỏ hàng đang gặp sự cố. Vui lòng thử lại để tiếp tục mua sắm.
            </p>
            <Button variant="secondary" onClick={() => void cart.refetch()} className="mt-3">
              Thử lại
            </Button>
          </div>
        ) : cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <ShoppingBag className="h-10 w-10 text-[#7A6658]" aria-hidden="true" />
            <p className="mt-2 font-display text-2xl text-[#1F1B1A]">Giỏ hàng đang trống</p>
            <p className="max-w-xs text-sm text-[#7A6658]">
              Khám phá bộ sưu tập SNIDEL × ASA &amp; RUKA và chọn món yêu thích của bạn.
            </p>
            <Button
              variant="primary"
              className="mt-4"
              onClick={() => {
                close();
                navigate("/shop");
              }}
            >
              Khám phá bộ sưu tập
            </Button>
          </div>
        ) : (
          <>
            <div className="border-b border-[#D4C9BC]/60 px-5 py-3.5">
              <div
                className="h-1 w-full overflow-hidden rounded-full bg-[#D4C9BC]"
                role="progressbar"
                aria-valuenow={Math.round(progress)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={
                  remaining > 0
                    ? `Còn ${formatVnd(remaining)} để miễn phí vận chuyển`
                    : "Bạn được miễn phí vận chuyển"
                }
              >
                <div
                  className="h-full rounded-full bg-[#EBC8CF] transition-[width] duration-500 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-[#7A6658]" role="status">
                {remaining > 0 ? (
                  <>
                    Còn{" "}
                    <span className="font-semibold text-[#1F1B1A] tabular-nums">
                      {formatVnd(remaining)}
                    </span>{" "}
                    để miễn phí vận chuyển
                  </>
                ) : (
                  <span className="font-medium text-[#1F1B1A]">Bạn được miễn phí vận chuyển</span>
                )}
              </p>

              {gwpGifts.length > 0 ? (
                <ul aria-label="Quà tặng đã mở khóa" className="mt-3 space-y-1">
                  {gwpGifts.map((gift) => (
                    <li
                      key={`${gift.ruleCode}-${gift.variantId}`}
                      className="flex items-start justify-between gap-2 text-xs text-[#7A6658]"
                    >
                      <span>
                        <span className="font-medium text-[#1F1B1A]">Quà tặng:</span>{" "}
                        {gift.ruleName} · {gift.productName}
                      </span>
                      <span className="shrink-0 font-semibold text-[#1F1B1A] tabular-nums">
                        ×{gift.quantity}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : upcomingGwp ? (
                <div className="mt-3">
                  <div
                    className="h-1 w-full overflow-hidden rounded-full bg-[#D4C9BC]"
                    role="progressbar"
                    aria-valuenow={Math.round(upcomingGwpProgress)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Còn ${formatVnd(upcomingGwp.remainingAmount)} để nhận quà tặng ${upcomingGwp.ruleName}`}
                  >
                    <div
                      className="h-full rounded-full bg-[#EBC8CF] transition-[width] duration-500 ease-out"
                      style={{ width: `${upcomingGwpProgress}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-[#7A6658]" role="status">
                    Còn{" "}
                    <span className="font-semibold text-[#1F1B1A] tabular-nums">
                      {formatVnd(upcomingGwp.remainingAmount)}
                    </span>{" "}
                    để nhận quà tặng {upcomingGwp.ruleName}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              <ul className="px-5">
                {cart.items.map((item) => (
                  <CartItemRow key={item.key} item={item} />
                ))}
              </ul>
              <CrossSellRow />
            </div>

            <footer className="border-t border-[#D4C9BC] px-5 pt-4 pb-5">
              <VoucherTeaser subtotal={cart.subtotal} className="mb-4" />
              {totalBundleDiscount > 0 ? (
                <div className="mb-4 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm text-[#1F1B1A]">Ưu đãi combo</p>
                    <p className="text-sm font-semibold text-[#1F1B1A] tabular-nums">
                      -{formatVnd(totalBundleDiscount)}
                    </p>
                  </div>
                  {(promotion?.appliedBundles ?? []).length > 0 ? (
                    <p className="text-xs text-[#7A6658]">
                      {(promotion?.appliedBundles ?? []).map((bundle) => bundle.name).join(", ")}
                    </p>
                  ) : null}
                  <div className="flex items-baseline justify-between gap-2 pt-1">
                    <p className="text-xs text-[#7A6658]">Tạm tính sau ưu đãi combo</p>
                    <p className="text-xs font-medium text-[#1F1B1A] tabular-nums">
                      {formatVnd(postBundleTotal)}
                    </p>
                  </div>
                </div>
              ) : null}
              <div className="flex items-baseline justify-between">
                <p className="text-sm text-[#1F1B1A]">Tạm tính</p>
                <p className="text-lg font-semibold text-[#1F1B1A] tabular-nums">
                  {formatVnd(cart.subtotal)}
                </p>
              </div>
              <p className="mt-1 text-xs text-[#7A6658]">
                {totalBundleDiscount > 0
                  ? "Ưu đãi combo được xác nhận ở bước thanh toán · Phí vận chuyển tính ở bước thanh toán"
                  : "Phí vận chuyển tính ở bước thanh toán"}
              </p>
              <Button variant="primary" fullWidth onClick={handleCheckout} className="mt-4">
                Thanh toán
              </Button>
              <button
                type="button"
                onClick={close}
                className="mt-3 w-full cursor-pointer text-center text-[13px] text-[#7A6658] underline-offset-4 hover:text-[#1F1B1A] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                ← Tiếp tục mua sắm
              </button>
            </footer>
          </>
        )}
      </div>
    </EditorialDialog>
  );
}
