"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Search, Sparkles, X } from "lucide-react";
import { EditorialDialog } from "@/components/ui/EditorialDialog";
import { catalogApi } from "@/features/catalog";
import { resolveProductImage } from "@/features/catalog/media";
import {
  searchByVibe,
  type VibeSearchResponse,
} from "@/features/catalog/vibeSearchApi";
import { formatVnd } from "@/lib/format";
import type { ProductSummary } from "@/types/api";

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

type SearchMode = "keyword" | "vibe";

const COLLECTION_SUGGESTIONS = [
  { label: "1023 · MY SELECT", q: "", editionCode: "1023" as const },
  { label: "1201 · HOLIDAY EDITION", q: "", editionCode: "1201" as const },
  { label: "ASA EDIT", q: "", editLabel: "ASA_EDIT" as const },
  { label: "RUKA EDIT", q: "", editLabel: "RUKA_EDIT" as const },
  { label: "DUO EDIT", q: "", editLabel: "DUO_EDIT" as const },
];

const VIBE_PROMPTS = [
  "Váy đi tiệc tối Đà Lạt trời lạnh",
  "Set công sở thanh lịch tối giản",
  "Phong cách ngọt ngào pastel đi hẹn hò",
  "Dạo phố cuối tuần năng động",
];

const VIBE_MIN_CHARS = 3;

export function SearchOverlay({ open, onClose, triggerRef }: SearchOverlayProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<SearchMode>("keyword");
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [results, setResults] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [vibeResult, setVibeResult] = useState<VibeSearchResponse | null>(null);
  const [vibeLoading, setVibeLoading] = useState(false);
  const [vibeError, setVibeError] = useState<string | null>(null);
  const [vibeRetryTick, setVibeRetryTick] = useState(0);

  useEffect(() => {
    if (open) {
      setMode("keyword");
      setQuery("");
      setActiveIndex(-1);
      setResults([]);
      setVibeResult(null);
      setVibeError(null);
      setVibeLoading(false);
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open || mode !== "keyword") return;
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
  }, [query, open, mode]);

  useEffect(() => {
    if (!open || mode !== "vibe") return;
    const trimmed = query.trim();
    if (trimmed.length < VIBE_MIN_CHARS) {
      setVibeResult(null);
      setVibeError(null);
      setVibeLoading(false);
      return;
    }
    const controller = new AbortController();
    setVibeLoading(true);
    setVibeError(null);
    const timer = window.setTimeout(() => {
      searchByVibe(trimmed, 6, controller.signal)
        .then((response) => {
          if (!controller.signal.aborted) setVibeResult(response);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setVibeResult(null);
          setVibeError("Không thể tìm theo vibe lúc này. Vui lòng thử lại.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setVibeLoading(false);
        });
    }, 300);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, open, mode, vibeRetryTick]);

  const vibeItems = vibeResult?.items ?? [];
  const totalOptions =
    mode === "vibe" ? vibeItems.length : COLLECTION_SUGGESTIONS.length + results.length;

  const switchMode = (next: SearchMode) => {
    if (next === mode) return;
    setMode(next);
    setActiveIndex(-1);
    setVibeError(null);
    inputRef.current?.focus();
  };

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
      if (mode === "vibe") {
        if (activeIndex >= 0 && activeIndex < vibeItems.length) {
          goToProduct(vibeItems[activeIndex].product.slug);
        } else if (query.trim().length >= VIBE_MIN_CHARS) {
          setVibeRetryTick((t) => t + 1);
        }
      } else if (activeIndex >= 0 && activeIndex < COLLECTION_SUGGESTIONS.length) {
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

  const trimmedQuery = query.trim();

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
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#7A6658] uppercase">
              Tìm kiếm
            </p>
            <div
              role="tablist"
              aria-label="Chế độ tìm kiếm"
              className="inline-flex rounded-full border border-[#D4C9BC] bg-[#FAF7F2] p-0.5"
            >
              {(
                [
                  { value: "keyword", label: "Từ khóa" },
                  { value: "vibe", label: "Tìm theo vibe" },
                ] as const
              ).map((option) => {
                const active = mode === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchMode(option.value)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                      active
                        ? "bg-[#1F1B1A] text-[#FAF7F2]"
                        : "text-[#7A6658] hover:text-[#1F1B1A]"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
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
          {mode === "vibe" ? (
            <Sparkles className="h-5 w-5 shrink-0 text-[#7A6658]" aria-hidden="true" />
          ) : (
            <Search className="h-5 w-5 shrink-0 text-[#7A6658]" aria-hidden="true" />
          )}
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === "vibe"
                ? "Mô tả dịp, thời tiết hoặc phong cách bạn muốn…"
                : "Tìm váy, áo tweed, bộ sưu tập…"
            }
            aria-label={
              mode === "vibe" ? "Mô tả phong cách tìm kiếm" : "Nhập từ khóa tìm kiếm"
            }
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

        {mode === "vibe" ? (
          <div className="mt-8 flex-1 overflow-y-auto">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
              Gợi ý phong cách
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {VIBE_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => {
                    setQuery(prompt);
                    setActiveIndex(-1);
                  }}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                    trimmedQuery === prompt
                      ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                      : "border-[#D4C9BC] bg-[#F3EDE4] text-[#1F1B1A] hover:border-[#1F1B1A]"
                  }`}
                >
                  {prompt}
                </button>
              ))}
            </div>

            {vibeLoading ? (
              <div role="status" aria-live="polite" className="mt-6 space-y-3 px-3">
                <span className="sr-only">Đang phân tích phong cách…</span>
                <div className="h-4 w-2/3 animate-pulse rounded-sm bg-[#F3EDE4]" />
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3 py-2.5">
                    <div className="h-12 w-10 shrink-0 animate-pulse rounded-sm bg-[#F3EDE4]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-1/2 animate-pulse rounded-sm bg-[#F3EDE4]" />
                      <div className="h-3 w-3/4 animate-pulse rounded-sm bg-[#F3EDE4]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : vibeError ? (
              <div
                role="alert"
                className="mt-6 rounded-sm border border-[#D4C9BC] bg-[#F3EDE4] px-4 py-4 text-sm text-[#1F1B1A]"
              >
                <p>{vibeError}</p>
                <button
                  type="button"
                  onClick={() => setVibeRetryTick((t) => t + 1)}
                  className="mt-3 cursor-pointer rounded-full border border-[#1F1B1A] px-3 py-1 text-xs font-medium text-[#1F1B1A] transition-colors hover:bg-[#1F1B1A] hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                >
                  Thử lại
                </button>
              </div>
            ) : vibeResult ? (
              <>
                <div className="mt-6 flex flex-wrap items-center gap-2 px-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase ${
                      vibeResult.mode === "AI_VIBE"
                        ? "bg-[#1F1B1A] text-[#FAF7F2]"
                        : "border border-[#D4C9BC] bg-[#F3EDE4] text-[#7A6658]"
                    }`}
                  >
                    {vibeResult.mode === "AI_VIBE" ? (
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                    ) : null}
                    {vibeResult.mode === "AI_VIBE"
                      ? "Gợi ý AI"
                      : "Gợi ý nhanh theo từ khóa"}
                  </span>
                </div>
                {vibeResult.summary ? (
                  <p className="mt-3 px-3 font-display text-lg text-[#1F1B1A] italic">
                    {vibeResult.summary}
                  </p>
                ) : null}

                {vibeItems.length > 0 ? (
                  <ul
                    id="search-listbox"
                    role="listbox"
                    aria-label="Gợi ý theo phong cách"
                    className="mt-4"
                  >
                    {vibeItems.map((item, idx) => (
                      <li
                        key={item.product.id}
                        id={`search-option-${idx}`}
                        role="option"
                        aria-selected={activeIndex === idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => goToProduct(item.product.slug)}
                        className={`flex cursor-pointer items-start gap-3 rounded-sm px-3 py-3 transition-colors ${
                          activeIndex === idx ? "bg-[#F3EDE4]" : ""
                        }`}
                      >
                        <img
                          src={resolveProductImage(
                            item.product.slug,
                            item.product.primaryImageUrl,
                            item.product.editionCode,
                          )}
                          alt=""
                          aria-hidden="true"
                          className="h-16 w-12 shrink-0 rounded-sm object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium text-[#1F1B1A]">
                                {item.product.name}
                              </span>
                              <span className="block text-xs text-[#7A6658]">
                                {item.product.categoryName} · {formatVnd(item.product.basePrice)}
                              </span>
                            </span>
                            <span className="shrink-0 rounded-full border border-[#D4C9BC] px-2 py-0.5 text-[11px] font-semibold text-[#7A6658]">
                              {Math.round(item.matchScore)}%
                            </span>
                          </div>
                          {item.matchReason ? (
                            <p className="mt-1.5 text-xs leading-relaxed text-[#1F1B1A]/80">
                              {item.matchReason}
                            </p>
                          ) : null}
                          {item.vibeTags.length > 0 ? (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {item.vibeTags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full bg-[#F3EDE4] px-2 py-0.5 text-[10px] tracking-wide text-[#7A6658]"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p role="status" className="mt-6 px-3 text-sm text-[#7A6658]">
                    Chưa tìm thấy trang phục phù hợp với “{vibeResult.query || trimmedQuery}”.
                    Thử mô tả khác hoặc chọn một gợi ý phong cách bên trên.
                  </p>
                )}
              </>
            ) : trimmedQuery.length >= VIBE_MIN_CHARS ? (
              <p role="status" className="mt-6 px-3 text-sm text-[#7A6658]">
                Đang phân tích phong cách…
              </p>
            ) : (
              <p className="mt-6 px-3 text-sm text-[#7A6658]">
                Nhập ít nhất {VIBE_MIN_CHARS} ký tự hoặc chọn một gợi ý phong cách để tìm trang phục
                hợp vibe của bạn.
              </p>
            )}
          </div>
        ) : (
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
        )}

        <p className="mt-6 text-xs text-[#7A6658]">
          Dùng ↑ ↓ để di chuyển, Enter để mở, Esc để đóng. Mở nhanh bằng ⌘K / Ctrl+K.
        </p>
      </div>
    </EditorialDialog>
  );
}
