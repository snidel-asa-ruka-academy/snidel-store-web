"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import {
  useSizeTwinQuery,
  type FitFeedback,
  type SizeTwinResponse,
} from "@/features/reviews";
import { isApiError } from "@/types/problemDetail";

const MIN_HEIGHT = 135;
const MAX_HEIGHT = 195;
const MIN_WEIGHT = 35;
const MAX_WEIGHT = 110;
const DEFAULT_HEIGHT = 158;
const DEFAULT_WEIGHT = 48;

const FIT_ROWS: { key: keyof SizeTwinResponse["fitBreakdown"]; label: string; bar: string }[] = [
  { key: "runsSmallCount", label: "Chạy nhỏ", bar: "bg-[#9F2D37]" },
  { key: "trueToSizeCount", label: "Chuẩn size", bar: "bg-[#2D6A4F]" },
  { key: "runsLargeCount", label: "Hơi rộng", bar: "bg-[#7A6658]" },
];

const FIT_LABELS: Record<FitFeedback, string> = {
  RUNS_SMALL: "Hơi nhỏ",
  TRUE_TO_SIZE: "Chuẩn size",
  RUNS_LARGE: "Hơi rộng",
};

const SIZE_ORDER = ["XS", "S", "M", "L"] as const;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? Math.round(value) : min));
}

function HemSilhouette({ guide }: { guide: SizeTwinResponse["hemGuide"] }) {
  const pct = Math.min(100, Math.max(0, guide.relativePositionPct));
  // Shoulder y=30 → ankle y=270 (240 units body length).
  const hemY = 30 + 240 * (pct / 100);
  const garmentTop = 34;
  const garmentBaseHeight = 220;
  const scaleY = Math.max(0.05, (hemY - garmentTop) / garmentBaseHeight);

  return (
    <svg
      viewBox="0 0 160 300"
      role="img"
      aria-label={`Mô phỏng độ dài gấu: ${guide.label}`}
      className="h-64 w-full max-w-[160px] shrink-0"
    >
      {/* Body silhouette */}
      <g fill="none" stroke="#D4C9BC" strokeWidth="2" strokeLinecap="round">
        <circle cx="80" cy="18" r="12" />
        <path d="M80 30 V150" />
        <path d="M62 42 Q80 36 98 42 L102 140 Q80 146 58 140 Z" />
        <path d="M72 150 L68 270" />
        <path d="M88 150 L92 270" />
        <path d="M64 270 H72 M88 270 H96" />
      </g>

      {/* Garment overlay, scaled vertically so the hem lands at hemY */}
      <g transform={`translate(0 ${garmentTop})`}>
        <g
          style={{
            transform: `scaleY(${scaleY})`,
            transformOrigin: "80px 0px",
            transition: "transform 450ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <path
            d="M56 4 Q80 -4 104 4 L116 220 Q80 230 44 220 Z"
            fill="var(--edition-tint, #EBC8CF)"
            fillOpacity="0.55"
            stroke="#7A6658"
            strokeWidth="2"
          />
        </g>
      </g>

      {/* Hem marker line */}
      <g
        style={{
          transform: `translateY(${hemY}px)`,
          transition: "transform 450ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <line x1="30" y1="0" x2="130" y2="0" stroke="#1F1B1A" strokeWidth="1.5" strokeDasharray="4 3" />
        <circle cx="80" cy="0" r="3" fill="#1F1B1A" />
      </g>
    </svg>
  );
}

function TwinList({ twins }: { twins: SizeTwinResponse["twins"] }) {
  if (twins.length === 0) return null;
  return (
    <ul className="mt-5 divide-y divide-[#D4C9BC]/70 border-t border-[#D4C9BC]/70">
      {twins.slice(0, 5).map((twin, index) => (
        <li key={`${twin.reviewerName}-${index}`} className="py-3.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-sm font-semibold text-[#1F1B1A]">{twin.reviewerName}</span>
            {twin.heightCm != null && twin.weightKg != null ? (
              <span className="text-[12px] text-[#7A6658]">
                {twin.heightCm} cm · {twin.weightKg} kg
              </span>
            ) : null}
            {twin.purchasedSize ? (
              <span className="rounded-full border border-[#D4C9BC] px-2 py-0.5 text-[11px] font-medium tracking-[0.06em] text-[#1F1B1A] uppercase">
                Size {twin.purchasedSize}
              </span>
            ) : null}
            <span className="text-[11px] font-medium tracking-[0.08em] text-[#7A6658] uppercase">
              {FIT_LABELS[twin.fitFeedback]}
            </span>
          </div>
          {twin.comment ? (
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#1F1B1A]">{twin.comment}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function SizeTwinCard({ slug }: { slug: string }) {
  const [heightDraft, setHeightDraft] = useState(DEFAULT_HEIGHT);
  const [weightDraft, setWeightDraft] = useState(DEFAULT_WEIGHT);
  const [submitted, setSubmitted] = useState<{ heightCm: number; weightKg: number } | null>(null);

  const query = useSizeTwinQuery(
    slug,
    submitted?.heightCm ?? DEFAULT_HEIGHT,
    submitted?.weightKg ?? DEFAULT_WEIGHT,
    submitted !== null,
  );
  const data = query.data;

  const submit = () => {
    const heightCm = clamp(heightDraft, MIN_HEIGHT, MAX_HEIGHT);
    const weightKg = clamp(weightDraft, MIN_WEIGHT, MAX_WEIGHT);
    setHeightDraft(heightCm);
    setWeightDraft(weightKg);
    setSubmitted({ heightCm, weightKg });
  };

  const fitTotal = data
    ? data.fitBreakdown.runsSmallCount + data.fitBreakdown.trueToSizeCount + data.fitBreakdown.runsLargeCount
    : 0;

  return (
    <section
      aria-labelledby="size-twin-title"
      className="mt-14 rounded-sm border border-[#D4C9BC] bg-[#FAF7F2] p-6 md:p-8"
    >
      <p className="text-[10px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
        Size Twin Finder
      </p>
      <h2
        id="size-twin-title"
        className="mt-1.5 font-display text-3xl leading-snug text-[#1F1B1A] italic"
      >
        Tìm size theo vóc dáng &amp; độ dài dự kiến
      </h2>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="flex items-baseline justify-between text-[13px] font-medium text-[#1F1B1A]">
            Chiều cao
            <span className="text-[12px] text-[#7A6658] tabular-nums">{heightDraft} cm</span>
          </span>
          <input
            type="range"
            min={MIN_HEIGHT}
            max={MAX_HEIGHT}
            step={1}
            value={heightDraft}
            onChange={(e) => setHeightDraft(Number(e.target.value))}
            aria-label="Chiều cao (cm)"
            className="mt-2 w-full accent-[#1F1B1A]"
          />
          <input
            type="number"
            min={MIN_HEIGHT}
            max={MAX_HEIGHT}
            value={heightDraft}
            onChange={(e) => setHeightDraft(clamp(Number(e.target.value), MIN_HEIGHT, MAX_HEIGHT))}
            aria-label="Nhập chiều cao (cm)"
            className="mt-2 w-full rounded-sm border border-[#D4C9BC] bg-white px-3 py-2 text-sm text-[#1F1B1A] tabular-nums focus:border-[#1F1B1A] focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="flex items-baseline justify-between text-[13px] font-medium text-[#1F1B1A]">
            Cân nặng
            <span className="text-[12px] text-[#7A6658] tabular-nums">{weightDraft} kg</span>
          </span>
          <input
            type="range"
            min={MIN_WEIGHT}
            max={MAX_WEIGHT}
            step={1}
            value={weightDraft}
            onChange={(e) => setWeightDraft(Number(e.target.value))}
            aria-label="Cân nặng (kg)"
            className="mt-2 w-full accent-[#1F1B1A]"
          />
          <input
            type="number"
            min={MIN_WEIGHT}
            max={MAX_WEIGHT}
            value={weightDraft}
            onChange={(e) => setWeightDraft(clamp(Number(e.target.value), MIN_WEIGHT, MAX_WEIGHT))}
            aria-label="Nhập cân nặng (kg)"
            className="mt-2 w-full rounded-sm border border-[#D4C9BC] bg-white px-3 py-2 text-sm text-[#1F1B1A] tabular-nums focus:border-[#1F1B1A] focus:outline-none"
          />
        </label>
      </div>

      <Button className="mt-5" loading={query.isFetching} onClick={submit}>
        Xem gợi ý
      </Button>

      {!submitted ? (
        <p className="mt-6 text-[14px] leading-relaxed text-[#7A6658]">
          Nhập chiều cao và cân nặng để so sánh với khách hàng có vóc dáng tương đồng và xem độ dài dự kiến.
        </p>
      ) : query.isLoading ? (
        <div aria-busy="true" aria-label="Đang tải gợi ý size" className="mt-6 space-y-3">
          <div className="skeleton-shimmer h-6 w-48 rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer h-40 w-full rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer h-16 w-full rounded-sm bg-[#EAE1D5]" />
        </div>
      ) : query.isError ? (
        <div role="alert" className="mt-6 rounded-sm border border-[#9F2D37]/30 bg-[#9F2D37]/5 px-5 py-4">
          <p className="text-[14px] text-[#1F1B1A]">Không lấy được gợi ý size...</p>
          <p className="mt-1 text-[13px] text-[#7A6658]">
            {isApiError(query.error)
              ? query.error.detail
              : "Vui lòng kiểm tra kết nối và thử lại."}
          </p>
          <Button variant="secondary" className="mt-3" onClick={() => void query.refetch()}>
            Thử lại
          </Button>
        </div>
      ) : data ? (
        <div className="mt-6 grid gap-6 md:grid-cols-[160px_1fr] md:items-start">
          <div className="flex flex-col items-center rounded-sm border border-[#D4C9BC] bg-[#F3EDE4]/60 p-4">
            <HemSilhouette guide={data.hemGuide} />
            <p className="mt-3 text-center text-[12px] leading-snug font-medium text-[#1F1B1A]">
              {data.hemGuide.label}
            </p>
            <p className="mt-1 text-center text-[11px] text-[#7A6658] tabular-nums">
              {data.heightCm} cm · {data.weightKg} kg
            </p>
          </div>

          <div className="min-w-0">
            {data.confidenceSource === "REVIEWS" && data.matchedCount > 0 ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center rounded-full bg-[#1F1B1A] px-4 py-1.5 text-sm font-semibold tracking-[0.08em] text-[#FAF7F2] uppercase">
                    Size {data.recommendedSize ?? "—"}
                  </span>
                  <span className="text-[13px] text-[#7A6658]">
                    <span className="font-semibold text-[#1F1B1A] tabular-nums">
                      {data.recommendedSizeSharePct}%
                    </span>{" "}
                    trong {data.matchedCount} khách tương đồng (±{data.toleranceHeightCm} cm, ±
                    {data.toleranceWeightKg} kg)
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {FIT_ROWS.map((row) => {
                    const count = data.fitBreakdown[row.key];
                    const pct = fitTotal > 0 ? Math.round((count / fitTotal) * 100) : 0;
                    return (
                      <div key={row.key} className="flex items-center gap-3 text-[12px]">
                        <span className="w-24 shrink-0 text-[#7A6658]">{row.label}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EAE1D5]">
                          <div
                            className={`h-full rounded-full transition-[width] duration-500 ${row.bar}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-14 shrink-0 text-right text-[#1F1B1A] tabular-nums">
                          {count} · {pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {SIZE_ORDER.map((size) => {
                    const count = data.sizeCounts?.[size] ?? 0;
                    const active = size === data.recommendedSize;
                    return (
                      <span
                        key={size}
                        className={`rounded-full border px-3 py-1 text-[12px] tabular-nums ${
                          active
                            ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                            : "border-[#D4C9BC] text-[#7A6658]"
                        }`}
                      >
                        {size} · {count}
                      </span>
                    );
                  })}
                </div>

                <TwinList twins={data.twins} />
              </>
            ) : (
              <div className="rounded-sm border border-[#D4C9BC] bg-[#F3EDE4]/60 px-5 py-4">
                <p className="text-[14px] font-medium text-[#1F1B1A]">
                  Chưa có đánh giá từ khách có vóc dáng tương đồng (±{data.toleranceHeightCm} cm, ±
                  {data.toleranceWeightKg} kg)
                </p>
                {data.recommendedSize ? (
                  <p className="mt-2 text-[13px] leading-relaxed text-[#7A6658]">
                    Gợi ý tham khảo theo bảng size SNIDEL:{" "}
                    <span className="font-semibold text-[#1F1B1A]">Size {data.recommendedSize}</span>
                  </p>
                ) : (
                  <p className="mt-2 text-[13px] leading-relaxed text-[#7A6658]">
                    Chưa có size gợi ý cho vóc dáng này. Vui lòng tham khảo bảng size SNIDEL hoặc liên hệ tư vấn.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
