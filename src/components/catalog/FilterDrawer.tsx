"use client";

import { useRef } from "react";
import { Accordion } from "@/components/ui/Accordion";
import { EditorialDialog } from "@/components/ui/EditorialDialog";
import type { EditLabel } from "@/types/api";
import type { EditionCode } from "@/features/catalog";

export interface CatalogFilters {
  editionCode?: EditionCode;
  editLabel?: EditLabel;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly: boolean;
  variantSize?: string;
}

export function FilterDrawer({ open, onClose, filters, onChange, onClear, resultCount }: { open: boolean; onClose: () => void; filters: CatalogFilters; onChange: (next: CatalogFilters) => void; onClear: () => void; resultCount?: number }) {
  const triggerRef = useRef<HTMLElement>(null);
  return <EditorialDialog open={open} onClose={onClose} triggerRef={triggerRef} variant="sheet-right" label="Bộ lọc sản phẩm">
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-[#D4C9BC] px-6 py-5"><h2 className="text-xs tracking-[.18em]">BỘ LỌC</h2><button type="button" onClick={onClear} className="text-xs underline underline-offset-4">Xóa tất cả</button></header>
      <div className="overflow-y-auto px-6">
        <Accordion title="Edition" defaultOpen><div className="flex gap-2">{(["1023", "1201"] as const).map((code) => <button key={code} type="button" aria-pressed={filters.editionCode === code} onClick={() => onChange({ ...filters, editionCode: filters.editionCode === code ? undefined : code })} className={`border px-3 py-2 text-xs ${filters.editionCode === code ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]" : "border-[#D4C9BC]"}`}>{code}</button>)}</div></Accordion>
        <Accordion title="Size" defaultOpen><div className="flex flex-wrap gap-2">{(["XS", "S", "M", "L", "FREE"] as const).map((size) => <button key={size} type="button" aria-pressed={filters.variantSize === size} onClick={() => onChange({ ...filters, variantSize: filters.variantSize === size ? undefined : size })} className={`border px-3 py-2 text-xs ${filters.variantSize === size ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]" : "border-[#D4C9BC]"}`}>{size}</button>)}</div></Accordion>
        <Accordion title="Dòng sản phẩm"><div className="flex flex-col gap-3">{(["ASA_EDIT", "RUKA_EDIT", "DUO_EDIT"] as const).map((label) => <label key={label} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={filters.editLabel === label} onChange={() => onChange({ ...filters, editLabel: filters.editLabel === label ? undefined : label })} className="accent-[#1F1B1A]" />{label.replace("_", " ")}</label>)}</div></Accordion>
        <Accordion title="Khoảng giá"><div className="grid grid-cols-2 gap-3"><label className="text-xs text-[#7A6658]">Từ<input aria-label="Giá thấp nhất" type="number" min="0" value={filters.minPrice ?? ""} onChange={(e) => onChange({ ...filters, minPrice: e.target.value ? Number(e.target.value) : undefined })} className="mt-2 w-full border-b border-[#D4C9BC] bg-transparent py-2 text-sm text-[#1F1B1A] outline-none focus:border-[#1F1B1A]" /></label><label className="text-xs text-[#7A6658]">Đến<input aria-label="Giá cao nhất" type="number" min="0" value={filters.maxPrice ?? ""} onChange={(e) => onChange({ ...filters, maxPrice: e.target.value ? Number(e.target.value) : undefined })} className="mt-2 w-full border-b border-[#D4C9BC] bg-transparent py-2 text-sm text-[#1F1B1A] outline-none focus:border-[#1F1B1A]" /></label></div></Accordion>
        <Accordion title="Tình trạng"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={filters.inStockOnly} onChange={(e) => onChange({ ...filters, inStockOnly: e.target.checked })} className="accent-[#1F1B1A]" />Chỉ xem hàng còn</label><p className="mt-2 text-xs text-[#7A6658]">Tình trạng hàng được lọc trên kết quả hiện có.</p></Accordion>
      </div>
      <div className="mt-auto border-t border-[#D4C9BC] p-5"><button onClick={onClose} type="button" className="w-full bg-[#1F1B1A] py-3 text-xs tracking-[.12em] text-[#FAF7F2]">Xem kết quả{resultCount !== undefined ? ` (${resultCount})` : ""}</button></div>
    </div>
  </EditorialDialog>;
}
