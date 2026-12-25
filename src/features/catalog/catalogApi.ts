import { apiClient } from "@/lib/apiClient";
import type {
  Category,
  EditLabel,
  ProductDetail,
  ProductSummary,
} from "@/types/api";
import type { PageResponse } from "@/types/pagination";

export interface ProductQueryParams {
  q?: string;
  categorySlug?: string;
  editionCode?: "1023" | "1201";
  editLabel?: EditLabel;
  minPrice?: number;
  maxPrice?: number;
  variantSize?: string;
  page?: number;
  size?: number;
  sort?: "createdAt,desc" | "basePrice,asc" | "basePrice,desc";
}

export function buildProductsQueryString(params?: ProductQueryParams): string {
  if (!params) {
    return "";
  }
  const searchParams = new URLSearchParams();
  if (params.q && params.q.trim().length > 0) {
    searchParams.set("q", params.q.trim());
  }
  if (params.categorySlug && params.categorySlug.trim().length > 0) {
    searchParams.set("categorySlug", params.categorySlug.trim());
  }
  if (params.editionCode) {
    searchParams.set("editionCode", params.editionCode);
  }
  if (params.editLabel) {
    searchParams.set("editLabel", params.editLabel);
  }
  if (params.minPrice !== undefined && params.minPrice >= 0) {
    searchParams.set("minPrice", String(params.minPrice));
  }
  if (params.maxPrice !== undefined && params.maxPrice >= 0) {
    searchParams.set("maxPrice", String(params.maxPrice));
  }
  if (params.variantSize && params.variantSize.trim().length > 0) {
    searchParams.set("variantSize", params.variantSize.trim());
  }
  if (params.page !== undefined) {
    searchParams.set("page", String(params.page));
  }
  if (params.size !== undefined) {
    searchParams.set("size", String(params.size));
  }
  if (params.sort) {
    searchParams.set("sort", params.sort);
  }
  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
}

export const catalogApi = {
  listCategories: () =>
    apiClient.get<Category[]>("/api/v1/categories", { skipAuth: true }),

  listProducts: (params?: ProductQueryParams) =>
    apiClient.get<PageResponse<ProductSummary>>(
      `/api/v1/products${buildProductsQueryString(params)}`,
      { skipAuth: true },
    ),

  getProductBySlug: (slug: string) =>
    apiClient.get<ProductDetail>(
      `/api/v1/products/${encodeURIComponent(slug)}`,
      { skipAuth: true },
    ),
};
