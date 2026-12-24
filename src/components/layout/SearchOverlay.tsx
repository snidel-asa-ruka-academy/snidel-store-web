import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router";
import { Search, X } from "lucide-react";
import { EditorialDialog } from "@/components/ui/EditorialDialog";
import { catalogApi } from "@/features/catalog";
import { resolveProductImage } from "@/features/catalog/media";
import { formatVnd } from "@/lib/format";
import type { ProductSummary } from "@/types/api";

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

const COLLECTION_SUGGESTIONS = [
  { label: "1023 · MY SELECT", q: "", editionCode: "1023" as const },
  { label: "1201 · HOLIDAY EDITION", q: "", editionCode: "1201" as const },
  { label: "ASA EDIT", q: "", editLabel: "ASA_EDIT" as const },
  { label: "RUKA EDIT", q: "", editLabel: "RUKA_EDIT" as const },
  { label: "DUO EDIT", q: "", editLabel: "DUO_EDIT" as const },
];

export function SearchOverlay({ open, onClose, triggerRef }: SearchOverlayProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [results, setResults] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(-1);
      setResults([]);
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      void catalogApi
        .listProducts({ q: trimmed, page: 0, size: 8 })
        .then((page) => {
          if (!cancelled) setResults(page.items);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, open]);

  const totalOptions = COLLECTION_SUGGESTIONS.length + results.length;

  const flatOptions = useMemo(() => {
    const items: { kind: "collection" | "product"; label: string; slug?: string }[] = [
      ...COLLECTION_SUGGESTIONS.map((c) => ({ kind: "collection" as const, label: c.label })),
      ...results.map((p) => ({ kind: "product" as const, label: p.name, slug: p.slug })),
    ];
    return items;
  }, [results]);

  const goToCollection = (index: number) => {
    const suggestion = COLLECTION_SUGGESTIONS[index];
    const params = new URLSearchParams();
    if (suggestion.editionCode) params.set("editionCode", suggestion.editionCode);
    if (suggestion.editLabel) params.set("editLabel", suggestion.editLabel);
    onClose();
    navigate(`/shop${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const goToProduct = (slug: string) => {
    onClose();
    navigate(`/products/${slug}`);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (totalOptions === 0 ? -1 : Math.min(prev + 1, totalOptions - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < COLLECTION_SUGGESTIONS.length) {
        goToCollection(activeIndex);
      } else if (activeIndex >= COLLECTION_SUGGESTIONS.length) {
        const product = results[activeIndex - COLLECTION_SUGGESTIONS.length];
        if (product) goToProduct(product.slug);
      } else if (query.trim()) {
        onClose();
        navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <EditorialDialog
      open={open}
      onClose={onClose}
      triggerRef={triggerRef}
      variant="fullscreen"
      label="Tìm kiếm sản phẩm"
    >
      <div className="mx-auto flex h-full w-full max-w-3xl flex-col px-6 pt-20 pb-10 md:pt-28">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#7A6658] uppercase">
            Tìm kiếm
          </p>
          <button
            type="button"
            aria-label="Đóng tìm kiếm"
            onClick={onClose}
            className="cursor-pointer rounded-full border border-[#D4C9BC] p-2 text-[#1F1B1A] transition-colors hover:border-[#1F1B1A] hover:bg-[#1F1B1A] hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 flex items-center gap-3 border-b border-[#1F1B1A] pb-3">
          <Search className="h-5 w-5 shrink-0 text-[#7A6658]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Tìm váy, áo tweed, bộ sưu tập…"
            aria-label="Nhập từ khóa tìm kiếm"
            role="combobox"
            aria-expanded={totalOptions > 0}
            aria-controls="search-listbox"
            aria-activedescendant={
              activeIndex >= 0 ? `search-option-${activeIndex}` : undefined
            }
            className="w-full bg-transparent font-display text-2xl text-[#1F1B1A] italic outline-none placeholder:text-[#7A6658]/60 md:text-3xl"
          />
          <kbd className="hidden shrink-0 rounded-sm border border-[#D4C9BC] px-1.5 py-0.5 text-[10px] text-[#7A6658] md:block">
            ESC
          </kbd>
        </div>

        <div className="mt-8 flex-1 overflow-y-auto">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
            Bộ sưu tập
          </p>
          <ul id="search-listbox" role="listbox" aria-label="Gợi ý tìm kiếm" className="mt-3">
            {COLLECTION_SUGGESTIONS.map((suggestion, idx) => (
              <li
                key={suggestion.label}
                id={`search-option-${idx}`}
                role="option"
                aria-selected={activeIndex === idx}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => goToCollection(idx)}
                className={`cursor-pointer px-3 py-3 font-display text-xl italic transition-colors ${
                  activeIndex === idx ? "bg-[#F3EDE4] text-[#1F1B1A]" : "text-[#1F1B1A]"
                }`}
              >
                {suggestion.label}
              </li>
            ))}

            {results.length > 0 ? (
              <>
                <li aria-hidden="true" className="mt-6 mb-2 px-3 text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
                  Sản phẩm
                </li>
                {results.map((product, idx) => {
                  const flatIdx = COLLECTION_SUGGESTIONS.length + idx;
                  return (
                    <li
                      key={product.id}
                      id={`search-option-${flatIdx}`}
                      role="option"
                      aria-selected={activeIndex === flatIdx}
                      onMouseEnter={() => setActiveIndex(flatIdx)}
                      onClick={() => goToProduct(product.slug)}
                      className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors ${
                        activeIndex === flatIdx ? "bg-[#F3EDE4]" : ""
                      }`}
                    >
                      <img
                        src={resolveProductImage(product.slug, product.primaryImageUrl, product.editionCode)}
                        alt=""
                        aria-hidden="true"
                        className="h-12 w-10 shrink-0 rounded-sm object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-[#1F1B1A]">{product.name}</span>
                        <span className="block text-xs text-[#7A6658]">
                          {product.categoryName} · {formatVnd(product.basePrice)}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </>
            ) : null}
            {flatOptions.length === 0 && !loading ? null : null}
          </ul>

          {loading ? (
            <p role="status" className="mt-6 px-3 text-sm text-[#7A6658]">
              Đang tìm sản phẩm…
            </p>
          ) : query.trim().length >= 2 && results.length === 0 ? (
            <p role="status" className="mt-6 px-3 text-sm text-[#7A6658]">
              Không tìm thấy sản phẩm cho “{query.trim()}”. Thử từ khóa khác hoặc xem bộ sưu tập bên trên.
            </p>
          ) : null}
        </div>

        <p className="mt-6 text-xs text-[#7A6658]">
          Dùng ↑ ↓ để di chuyển, Enter để mở, Esc để đóng. Mở nhanh bằng ⌘K / Ctrl+K.
        </p>
      </div>
    </EditorialDialog>
  );
}
