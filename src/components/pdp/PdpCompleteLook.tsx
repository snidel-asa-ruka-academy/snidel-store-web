"use client";

import { Link } from "@/lib/router-compat";
import { ProductCard } from "@/components/ui";
import { useProductsQuery } from "@/features/catalog";
import { useActivePromotionsQuery } from "@/features/promotions";
import type { ProductDetail } from "@/types/api";

export interface PdpCompleteLookProps {
  product: ProductDetail;
}

export function PdpCompleteLook({ product }: PdpCompleteLookProps) {
  const edition = product.editionCode === "1023" || product.editionCode === "1201"
    ? product.editionCode
    : undefined;

  const query = useProductsQuery({
    editionCode: edition,
    size: 5,
    page: 0,
    sort: "createdAt,desc",
  });
  const promoQuery = useActivePromotionsQuery();
  const activeBundle = promoQuery.data?.find(
    (rule) => rule.active && (rule.ruleType === "BUNDLE_PERCENT" || rule.ruleType === "BUNDLE_FIXED"),
  );

  if (query.isLoading) {
    return (
      <section aria-busy="true" aria-label="Hoàn thiện bộ trang phục" className="mt-16 md:mt-20">
        <h2 className="font-display text-2xl text-[#1F1B1A] italic md:text-[28px]">
          Hoàn thiện bộ trang phục
        </h2>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-3" aria-hidden="true">
              <div className="skeleton-shimmer aspect-[3/4] w-full rounded-sm bg-[#EAE1D5]" />
              <div className="skeleton-shimmer h-3 w-3/4 rounded-sm bg-[#EAE1D5]" />
              <div className="skeleton-shimmer h-3 w-1/2 rounded-sm bg-[#EAE1D5]" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (query.isError || !query.data) {
    return null;
  }

  const items = query.data.items
    .filter((p) => p.id !== product.id && p.slug !== product.slug)
    .slice(0, 4);

  if (items.length === 0) return null;

  return (
    <section aria-label="Hoàn thiện bộ trang phục" className="mt-16 md:mt-20">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl text-[#1F1B1A] italic md:text-[28px]">
            Hoàn thiện bộ trang phục
          </h2>
          {activeBundle ? (
            <p className="mt-1.5 text-xs tracking-[0.04em] text-[#7A6658]">
              <span className="font-semibold text-[#1F1B1A]">{activeBundle.name}</span>
              {activeBundle.description ? ` · ${activeBundle.description}` : ""}
            </p>
          ) : null}
        </div>
        <Link
          to="/shop"
          className="shrink-0 text-[13px] font-medium text-[#1F1B1A] underline underline-offset-4 hover:text-[#7A6658]"
        >
          Xem tất cả
        </Link>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
