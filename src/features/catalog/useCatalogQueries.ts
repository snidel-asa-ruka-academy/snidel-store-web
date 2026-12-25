"use client";

import { useQuery } from "@tanstack/react-query";
import { catalogApi, type ProductQueryParams } from "./catalogApi";

export const CATALOG_QUERY_KEYS = {
  categories: ["catalog", "categories"] as const,
  products: (params: ProductQueryParams) => ["catalog", "products", params] as const,
  productDetail: (slug: string) => ["catalog", "product", slug] as const,
};

export function useCategoriesQuery() {
  return useQuery({
    queryKey: CATALOG_QUERY_KEYS.categories,
    queryFn: () => catalogApi.listCategories(),
  });
}

export function useProductsQuery(params: ProductQueryParams) {
  return useQuery({
    queryKey: CATALOG_QUERY_KEYS.products(params),
    queryFn: () => catalogApi.listProducts(params),
  });
}

export function useProductDetailQuery(slug: string | undefined) {
  return useQuery({
    queryKey: CATALOG_QUERY_KEYS.productDetail(slug ?? ""),
    queryFn: () => catalogApi.getProductBySlug(slug ?? ""),
    enabled: Boolean(slug),
  });
}
