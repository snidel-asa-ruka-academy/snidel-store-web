"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "@/lib/router-compat";
import { FilterDrawer, type CatalogFilters } from "@/components/catalog/FilterDrawer";
import { QuickAdd } from "@/components/catalog/QuickAdd";
import { ProductCard } from "@/components/ui/ProductCard";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { StateView } from "@/components/ui/StateView";
import { useCategoriesQuery, useProductsQuery, type EditionCode } from "@/features/catalog";
import type { EditLabel } from "@/types/api";

const SORTS = ["createdAt,desc", "basePrice,asc", "basePrice,desc"] as const;
type Sort = (typeof SORTS)[number];

export default function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const [filterOpen, setFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"model" | "product">("model");
  const navigate = useNavigate();
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const filters: CatalogFilters = {
    editionCode: params.get("editionCode") === "1023" || params.get("editionCode") === "1201" ? params.get("editionCode") as EditionCode : undefined,
    editLabel: (["ASA_EDIT", "RUKA_EDIT", "DUO_EDIT"] as string[]).includes(params.get("editLabel") ?? "") ? params.get("editLabel") as EditLabel : undefined,
    minPrice: params.has("minPrice") ? Number(params.get("minPrice")) : undefined,
    maxPrice: params.has("maxPrice") ? Number(params.get("maxPrice")) : undefined,
    inStockOnly: params.get("inStockOnly") === "true",
    variantSize: params.get("variantSize") || undefined,
  };
  const update = (values: Record<string, string | number | boolean | undefined>, resetPage = true) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(values)) value === undefined || value === "" || value === false ? next.delete(key) : next.set(key, String(value));
    if (resetPage) next.delete("page");
    setParams(next);
  };
  const page = Math.max(0, (Number(params.get("page")) || 1) - 1);
  const rawSort = params.get("sort");
  const sortValue = rawSort === "price,asc" ? "basePrice,asc" : rawSort === "price,desc" ? "basePrice,desc" : rawSort;
  useEffect(() => {
    if (!sortValue || sortValue === rawSort) return;
    const normalized = new URLSearchParams(params);
    normalized.set("sort", sortValue);
    setParams(normalized, { replace: true });
  }, [params, rawSort, setParams, sortValue]);
  const sort: Sort = SORTS.includes(sortValue as Sort) ? sortValue as Sort : "createdAt,desc";
  const query = useProductsQuery({ q: params.get("q") || undefined, categorySlug: params.get("categorySlug") || undefined, editionCode: filters.editionCode, editLabel: filters.editLabel, minPrice: filters.minPrice, maxPrice: filters.maxPrice, variantSize: filters.variantSize, sort, page, size: 24 });
  const categories = useCategoriesQuery();
  const products = useMemo(() => (query.data?.items ?? []).filter((p) => !filters.inStockOnly || p.inStock), [query.data?.items, filters.inStockOnly]);
  const total = query.data?.meta.totalElements ?? 0;
  const totalPages = Math.max(1, query.data?.meta.totalPages ?? 1);
  const clear = () => setParams(new URLSearchParams());
  const categoryItems = categories.data ?? [];
  const chips = [
    filters.editionCode && { key: "editionCode", label: filters.editionCode === "1023" ? "1023 · MY SELECT" : "1201 · HOLIDAY" },
    filters.editLabel && { key: "editLabel", label: filters.editLabel.replace("_", " ") },
    filters.minPrice !== undefined && { key: "minPrice", label: `Từ ${filters.minPrice.toLocaleString("vi-VN")}₫` },
    filters.maxPrice !== undefined && { key: "maxPrice", label: `Đến ${filters.maxPrice.toLocaleString("vi-VN")}₫` },
    filters.inStockOnly && { key: "inStockOnly", label: "Còn hàng" },
    filters.variantSize && { key: "variantSize", label: `Size: ${filters.variantSize}` },
    params.get("q") && { key: "q", label: `“${params.get("q")!}”` },
    params.get("categorySlug") && { key: "categorySlug", label: categoryItems.find((c) => c.slug === params.get("categorySlug"))?.name ?? params.get("categorySlug")! },
  ].filter(Boolean) as { key: string; label: string }[];

  return <div className="mx-auto min-h-[70vh] max-w-7xl px-6 py-10 text-[#1F1B1A] md:px-10 lg:px-14">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] tracking-[.2em] text-[#7A6658]">CỬA HÀNG{filters.editionCode ? ` · ${filters.editionCode} · ${filters.editionCode === "1023" ? "MY SELECT" : "HOLIDAY EDITION"}` : ""}</p><h1 className="mt-2 font-display text-5xl italic">Tất cả sản phẩm</h1>{filters.editionCode && <p className="mt-2 flex items-center gap-2 text-sm text-[#7A6658]"><span className="h-2 w-2 rounded-full bg-[var(--edition-tint)]" />{filters.editionCode === "1023" ? "MY SELECT · Bộ sưu tập 1023" : "HOLIDAY EDITION · Bộ sưu tập 1201"}</p>}{params.get("q") && <p className="mt-2 text-sm text-[#7A6658]">Kết quả cho “{params.get("q")}"</p>}</div><div className="flex items-center gap-4 text-xs"><span>{filters.inStockOnly ? products.length : total} sản phẩm</span><label className="flex items-center gap-2">Sắp xếp<select aria-label="Sắp xếp sản phẩm" value={sort} onChange={(e) => update({ sort: e.target.value })} className="border-b border-[#D4C9BC] bg-transparent py-2"><option value="createdAt,desc">Mới nhất</option><option value="basePrice,asc">Giá tăng dần</option><option value="basePrice,desc">Giá giảm dần</option></select></label></div></div>
    <nav aria-label="Danh mục sản phẩm" className="mt-8 flex gap-5 overflow-x-auto border-b border-[#D4C9BC]/70 pb-3 text-xs">{categories.isError ? <span className="text-[#7A6658]">Không lấy được danh mục.</span> : <><button onClick={() => update({ categorySlug: undefined })} className={!params.get("categorySlug") ? "text-[#1F1B1A] underline underline-offset-4" : "text-[#7A6658]"}>Tất cả</button>{categoryItems.map((cat) => <button key={cat.id} onClick={() => update({ categorySlug: cat.slug })} className={params.get("categorySlug") === cat.slug ? "whitespace-nowrap bg-[#1F1B1A] px-3 py-1 text-[#FAF7F2]" : "whitespace-nowrap text-[#7A6658]"}>{cat.name}</button>)}</>}</nav>
    <div className="flex flex-wrap items-center justify-between gap-4 py-5"><div className="flex items-center gap-4"><button ref={filterButtonRef} type="button" onClick={() => setFilterOpen(true)} className="border border-[#1F1B1A] px-4 py-2 text-xs">Bộ lọc</button><div className="flex gap-3 text-xs"><button type="button" aria-pressed={viewMode === "model"} onClick={() => setViewMode("model")} className={`cursor-pointer transition-colors ${viewMode === "model" ? "font-medium text-[#1F1B1A] underline decoration-[#1F1B1A] underline-offset-4" : "text-[#7A6658] hover:text-[#1F1B1A]"}`}>Mặc trên người</button><span aria-hidden="true" className="text-[#D4C9BC]">|</span><button type="button" aria-pressed={viewMode === "product"} onClick={() => setViewMode("product")} className={`cursor-pointer transition-colors ${viewMode === "product" ? "font-medium text-[#1F1B1A] underline decoration-[#1F1B1A] underline-offset-4" : "text-[#7A6658] hover:text-[#1F1B1A]"}`}>Sản phẩm</button></div></div>{chips.length > 0 && <button type="button" onClick={clear} className="text-xs underline underline-offset-4">Xóa tất cả</button>}</div>
    {chips.length > 0 && <div className="mb-5 flex flex-wrap gap-2">{chips.map((chip) => <button type="button" key={chip.key} onClick={() => update({ [chip.key]: undefined })} className="border border-[#D4C9BC] px-3 py-2 text-xs">{chip.label} <span aria-hidden="true">×</span><span className="sr-only"> Xóa bộ lọc</span></button>)}</div>}
    {query.isPending ? <ProductGridSkeleton count={8} /> : query.isError ? <StateView kind="error" title="Không lấy được danh sách sản phẩm" actionLabel="Thử lại" onAction={() => void query.refetch()} /> : products.length === 0 ? <div className="py-20 text-center"><h2 className="font-display text-3xl italic">0 sản phẩm</h2><p className="mt-2 text-sm text-[#7A6658]">Không tìm thấy sản phẩm phù hợp.</p><button onClick={clear} className="mt-5 text-sm underline underline-offset-4">Xóa bộ lọc</button></div> : <><div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">{products.map((product) => <ProductCard key={product.id} product={product} viewMode={viewMode} quickAddSlot={<QuickAdd product={product} />} onQuickAdd={() => navigate(`/products/${product.slug}`)} />)}</div>{!filters.inStockOnly && totalPages > 1 && <nav aria-label="Phân trang" className="mt-14 flex items-center justify-center gap-5 text-sm"><button disabled={page === 0} onClick={() => update({ page }, false)} className="md:hidden disabled:opacity-40">Trước</button>{Array.from({ length: totalPages }, (_, i) => <button key={i} aria-current={page === i ? "page" : undefined} onClick={() => update({ page: i + 1 }, false)} className={`${page === i ? "underline underline-offset-4" : "text-[#7A6658]"} hidden md:inline`}>{i + 1}</button>)}<span className="md:hidden">Trang {page + 1}/{totalPages}</span><button disabled={page + 1 >= totalPages} onClick={() => update({ page: page + 2 }, false)} className="disabled:opacity-40">Tiếp</button></nav>}</>}
    <FilterDrawer open={filterOpen} onClose={() => setFilterOpen(false)} filters={filters} onChange={(next) => update({ ...next })} onClear={clear} resultCount={filters.inStockOnly ? products.length : total} />
  </div>;
}
