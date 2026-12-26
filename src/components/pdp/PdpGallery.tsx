"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { EditorialDialog } from "@/components/ui/EditorialDialog";
import type { ResolvedGalleryItem } from "@/features/catalog/media";

export interface PdpGalleryProps {
  images: ResolvedGalleryItem[];
  productName: string;
}

function padIndex(n: number): string {
  return String(n).padStart(2, "0");
}

export function PdpGallery({ images, productName }: PdpGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [loadedSrcs, setLoadedSrcs] = useState<Set<string>>(new Set());
  const mobileTrackRef = useRef<HTMLDivElement>(null);
  const desktopMainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveIndex(0);
    setZoomed(false);
  }, [images]);

  const markLoaded = (src: string) => {
    setLoadedSrcs((prev) => {
      if (prev.has(src)) return prev;
      const next = new Set(prev);
      next.add(src);
      return next;
    });
  };

  const scrollMobileTo = (index: number) => {
    const track = mobileTrackRef.current;
    if (!track) return;
    const child = track.children[index] as HTMLElement | undefined;
    if (child) {
      track.scrollTo({ left: child.offsetLeft, behavior: "smooth" });
    }
  };

  const goTo = (index: number) => {
    const clamped = Math.max(0, Math.min(images.length - 1, index));
    setActiveIndex(clamped);
    scrollMobileTo(clamped);
    const rail = desktopMainRef.current;
    if (rail) {
      const el = rail.querySelector<HTMLElement>(`[data-gallery-index="${clamped}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const handleMobileScroll = () => {
    const track = mobileTrackRef.current;
    if (!track || track.clientWidth === 0) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    const clamped = Math.max(0, Math.min(images.length - 1, index));
    if (clamped !== activeIndex) setActiveIndex(clamped);
  };

  if (images.length === 0) {
    return (
      <div className="flex aspect-[3/4] w-full items-center justify-center rounded-sm bg-[#F3EDE4] text-sm text-[#7A6658]">
        Chưa có ảnh sản phẩm
      </div>
    );
  }

  const active = images[activeIndex] ?? images[0];

  return (
    <div>
      {/* Desktop gallery: vertical rail + stack */}
      <div className="hidden gap-4 md:flex">
        <div
          className="flex max-h-[720px] flex-col gap-3 overflow-y-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="Ảnh sản phẩm"
        >
          {images.map((img, idx) => (
            <button
              key={`${img.src}-${idx}`}
              type="button"
              role="tab"
              aria-selected={idx === activeIndex}
              aria-label={`Xem ảnh ${padIndex(idx + 1)}`}
              onClick={() => goTo(idx)}
              className={`relative h-20 w-16 shrink-0 cursor-pointer overflow-hidden rounded-sm bg-[#F3EDE4] transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                idx === activeIndex
                  ? "ring-1 ring-[#1F1B1A] ring-offset-2 ring-offset-[#FAF7F2]"
                  : "opacity-70 hover:opacity-100"
              }`}
            >
              <img
                src={img.src}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>

        <div ref={desktopMainRef} className="min-w-0 flex-1 space-y-4">
          {images.map((img, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`${img.src}-${idx}`}
                type="button"
                data-gallery-index={idx}
                onClick={() => {
                  setActiveIndex(idx);
                  setLightboxOpen(true);
                  setZoomed(false);
                }}
                aria-label={`Phóng to ảnh ${padIndex(idx + 1)} của ${productName}`}
                className="group relative block aspect-[3/4] w-full cursor-zoom-in overflow-hidden rounded-sm bg-[#F3EDE4] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out"
              >
                <span
                  key={isActive ? `active-${activeIndex}` : `idle-${idx}`}
                  className="block h-full w-full motion-safe:animate-none"
                >
                  <img
                    src={img.src}
                    alt={img.altText ?? productName}
                    loading={idx === 0 ? undefined : "lazy"}
                    fetchPriority={idx === 0 ? "high" : undefined}
                    decoding="async"
                    onLoad={() => markLoaded(img.src)}
                    className={`editorial-img h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
                      loadedSrcs.has(img.src) ? "is-loaded" : ""
                    } ${isActive ? "motion-safe:[animation:pdpSettle_0.35s_cubic-bezier(.2,.8,.2,1)]" : ""}`}
                  />
                </span>
                <span className="absolute right-3 bottom-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF7F2]/90 text-[#1F1B1A] opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100">
                  <Expand className="h-4 w-4" aria-hidden="true" />
                </span>
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-3 left-3 rounded-full bg-[#1F1B1A]/80 px-2.5 py-1 text-[11px] font-medium tracking-[0.08em] text-[#FAF7F2] tabular-nums"
                  >
                    {padIndex(idx + 1)} / {padIndex(images.length)}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile gallery: scroll-snap carousel */}
      <div className="md:hidden">
        <div className="relative">
          <div
            ref={mobileTrackRef}
            onScroll={handleMobileScroll}
            className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label={`Ảnh sản phẩm ${productName}`}
          >
            {images.map((img, idx) => (
              <button
                key={`${img.src}-${idx}`}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setLightboxOpen(true);
                  setZoomed(false);
                }}
                aria-label={`Phóng to ảnh ${padIndex(idx + 1)}`}
                className="relative aspect-[3/4] w-full shrink-0 cursor-zoom-in snap-start overflow-hidden bg-[#F3EDE4] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F1B1A]"
              >
                <img
                  src={img.src}
                  alt={img.altText ?? productName}
                  loading={idx === 0 ? undefined : "lazy"}
                  fetchPriority={idx === 0 ? "high" : undefined}
                  decoding="async"
                  onLoad={() => markLoaded(img.src)}
                  className={`editorial-img h-full w-full object-cover ${
                    loadedSrcs.has(img.src) ? "is-loaded" : ""
                  }`}
                />
              </button>
            ))}
          </div>

          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-[#1F1B1A]/80 px-2.5 py-1 text-[11px] font-medium tracking-[0.08em] text-[#FAF7F2] tabular-nums"
          >
            {padIndex(activeIndex + 1)} / {padIndex(images.length)}
          </span>

          {images.length > 1 ? (
            <>
              <button
                type="button"
                aria-label="Ảnh trước"
                disabled={activeIndex === 0}
                onClick={() => goTo(activeIndex - 1)}
                className="absolute top-1/2 left-2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#FAF7F2]/90 text-[#1F1B1A] shadow-sm disabled:opacity-40"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Ảnh tiếp theo"
                disabled={activeIndex === images.length - 1}
                onClick={() => goTo(activeIndex + 1)}
                className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#FAF7F2]/90 text-[#1F1B1A] shadow-sm disabled:opacity-40"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>

        {images.length > 1 ? (
          <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
            {images.map((img, idx) => (
              <span
                key={`${img.src}-${idx}`}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  idx === activeIndex ? "w-6 bg-[#1F1B1A]" : "w-1.5 bg-[#D4C9BC]"
                }`}
              />
            ))}
          </div>
        ) : null}
        <p className="sr-only" role="status">
          Ảnh {activeIndex + 1} trên {images.length}
        </p>
      </div>

      {/* Lightbox */}
      <EditorialDialog
        open={lightboxOpen}
        onClose={() => {
          setLightboxOpen(false);
          setZoomed(false);
        }}
        variant="fullscreen"
        label={`Ảnh sản phẩm ${productName}`}
        className="bg-[#1F1B1A] text-[#FAF7F2]"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-4 py-3 md:px-6">
            <p className="text-xs font-medium tracking-[0.12em] text-[#FAF7F2]/70 uppercase tabular-nums">
              {padIndex(activeIndex + 1)} / {padIndex(images.length)}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-pressed={zoomed}
                className="cursor-pointer rounded-full border border-[#FAF7F2]/30 px-3 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/10 focus-visible:outline-2 focus-visible:outline-[#FAF7F2]"
              >
                {zoomed ? "Thu nhỏ" : "Phóng to"}
              </button>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setLightboxOpen(false)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#FAF7F2]/30 text-lg leading-none text-[#FAF7F2] hover:bg-[#FAF7F2]/10 focus-visible:outline-2 focus-visible:outline-[#FAF7F2]"
              >
                ×
              </button>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6">
            <div
              className={`max-h-full overflow-hidden ${zoomed ? "cursor-zoom-out" : "cursor-zoom-in"}`}
              onClick={() => setZoomed((z) => !z)}
              role="button"
              tabIndex={0}
              aria-label={zoomed ? "Thu nhỏ ảnh" : "Phóng to ảnh"}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setZoomed((z) => !z);
                }
              }}
            >
              <img
                src={active.src}
                alt={active.altText ?? productName}
                className={`max-h-[calc(100dvh-8rem)] w-auto object-contain transition-transform duration-300 ${
                  zoomed ? "scale-[1.8]" : "scale-100"
                }`}
              />
            </div>

            {images.length > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="Ảnh trước"
                  disabled={activeIndex === 0}
                  onClick={() => {
                    setActiveIndex((i) => Math.max(0, i - 1));
                    setZoomed(false);
                  }}
                  className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#FAF7F2]/30 text-[#FAF7F2] disabled:opacity-30"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Ảnh tiếp theo"
                  disabled={activeIndex === images.length - 1}
                  onClick={() => {
                    setActiveIndex((i) => Math.min(images.length - 1, i + 1));
                    setZoomed(false);
                  }}
                  className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#FAF7F2]/30 text-[#FAF7F2] disabled:opacity-30"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>

          {images.length > 1 ? (
            <div className="flex justify-center gap-2 px-4 pb-5">
              {images.map((img, idx) => (
                <button
                  key={`${img.src}-${idx}`}
                  type="button"
                  aria-label={`Ảnh ${padIndex(idx + 1)}`}
                  aria-current={idx === activeIndex || undefined}
                  onClick={() => {
                    setActiveIndex(idx);
                    setZoomed(false);
                  }}
                  className={`h-14 w-11 cursor-pointer overflow-hidden rounded-sm bg-[#FAF7F2]/10 transition-opacity ${
                    idx === activeIndex ? "ring-1 ring-[#FAF7F2]" : "opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={img.src} alt="" aria-hidden="true" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </EditorialDialog>
    </div>
  );
}
