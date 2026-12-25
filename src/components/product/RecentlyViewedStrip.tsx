"use client";

import { useMemo } from "react";
import { Link } from "@/lib/router-compat";
import { useQueries } from "@tanstack/react-query";
import {
  CATALOG_QUERY_KEYS,
  catalogApi,
  getRecentViewedSlugs,
  resolveProductImage,
} from "@/features/catalog";
import { formatVnd } from "@/lib/format";

const MAX_ITEMS = 4;

export function RecentlyViewedStrip({ currentSlug }: { currentSlug: string }) {
  const slugs = useMemo(
    () =>
      getRecentViewedSlugs()
        .filter((slug) => slug !== currentSlug)
        .slice(0, MAX_ITEMS),
    [currentSlug],
  );

  const queries = useQueries({
    queries: slugs.map((slug) => ({
      queryKey: CATALOG_QUERY_KEYS.productDetail(slug),
      queryFn: () => catalogApi.getProductBySlug(slug),
    })),
  });

  const products = queries
    .map((query) => query.data)
    .filter((product): product is NonNullable<typeof product> => Boolean(product))
    .slice(0, MAX_ITEMS);

  if (products.length === 0) return null;

  return (
    <section
      aria-labelledby="recently-viewed-title"
      className="mt-14 rounded-sm border border-[#D4C9BC] bg-[#FAF7F2] p-6 md:p-8"
    >
      <p className="text-[10px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
        Khám phá tiếp
      </p>
      <h2
        id="recently-viewed-title"
        className="mt-1.5 font-display text-3xl leading-snug text-[#1F1B1A] italic"
      >
        Bạn vừa xem gần đây
      </h2>

      <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {products.map((product) => {
          const primaryImage =
            product.images.find((image) => image.isPrimary)?.imageUrl ??
            product.images[0]?.imageUrl ??
            null;
          return (
            <li key={product.slug}>
              <Link
                to={`/products/${product.slug}`}
                aria-label={`Xem sản phẩm ${product.name}`}
                className="group block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                <span className="block aspect-[3/4] w-full overflow-hidden rounded-sm bg-[#F3EDE4]">
                  <img
                    src={resolveProductImage(product.slug, primaryImage, product.editionCode)}
                    alt={product.name}
                    loading="lazy"
                    decoding="async"
                    className="editorial-img is-loaded h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </span>
                <span className="mt-2 line-clamp-2 block text-sm leading-snug text-[#1F1B1A]">
                  {product.name}
                </span>
                <span className="mt-0.5 block text-sm font-semibold text-[#1F1B1A] tabular-nums">
                  {formatVnd(product.basePrice)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
