"use client";

import { useState, type FormEvent } from "react";
import { Sparkles, Star } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { useAuthModalStore, useAuthStore } from "@/features/auth";
import {
  useCreateReviewMutation,
  useProductReviewSummaryQuery,
  useProductReviewsQuery,
  useReviewEligibilityQuery,
  type CreateReviewPayload,
  type FitFeedback,
  type ProductReview,
  type ProductReviewAiSummary,
} from "@/features/reviews";
import { formatDateVN } from "@/lib/format";
import { showToast } from "@/lib/toastStore";
import { isApiError } from "@/types/problemDetail";

const FIT_LABELS: Record<FitFeedback, string> = {
  RUNS_SMALL: "Hơi nhỏ",
  TRUE_TO_SIZE: "Chuẩn size",
  RUNS_LARGE: "Hơi rộng",
};

const FIT_ORDER: FitFeedback[] = ["RUNS_SMALL", "TRUE_TO_SIZE", "RUNS_LARGE"];

const FIT_BAR_COLORS: Record<FitFeedback, string> = {
  RUNS_SMALL: "bg-[#C7929B]",
  TRUE_TO_SIZE: "bg-[#5B7A67]",
  RUNS_LARGE: "bg-[#7A6658]",
};

function StarRow({ value, size = "h-4 w-4" }: { value: number; size?: string }) {
  const rounded = Math.round(value);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${size} ${n <= rounded ? "fill-[#C7929B] text-[#C7929B]" : "text-[#D4C9BC]"}`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function FitBadge({ fit }: { fit: FitFeedback }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.06em] uppercase ${
        fit === "TRUE_TO_SIZE"
          ? "bg-[#5B7A67]/15 text-[#3F5A4A]"
          : fit === "RUNS_SMALL"
            ? "bg-[#C7929B]/20 text-[#8A5560]"
            : "bg-[#7A6658]/15 text-[#5C4A3E]"
      }`}
    >
      {FIT_LABELS[fit]}
    </span>
  );
}

function ReviewCard({ review }: { review: ProductReview }) {
  const measurements = [
    review.heightCm ? `${review.heightCm} cm` : null,
    review.weightKg ? `${review.weightKg} kg` : null,
  ].filter(Boolean);

  return (
    <li className="border-b border-[#D4C9BC]/70 py-5 last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="text-sm font-semibold text-[#1F1B1A]">{review.reviewerName}</span>
        {review.verifiedPurchase ? (
          <span className="text-[11px] font-medium tracking-[0.08em] text-[#5B7A67] uppercase">
            Đã mua hàng
          </span>
        ) : null}
        <span className="text-[12px] text-[#7A6658]">{formatDateVN(review.createdAt)}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <StarRow value={review.rating} />
        <FitBadge fit={review.fitFeedback} />
        {review.purchasedSize ? (
          <span className="text-[12px] text-[#7A6658]">
            Size đã mua: <span className="font-medium text-[#1F1B1A]">{review.purchasedSize}</span>
          </span>
        ) : null}
        {measurements.length > 0 ? (
          <span className="text-[12px] text-[#7A6658]">{measurements.join(" · ")}</span>
        ) : null}
      </div>
      <p className="mt-2.5 text-[14px] leading-relaxed whitespace-pre-line text-[#1F1B1A]">
        {review.comment}
      </p>
    </li>
  );
}

function ReviewForm({ slug, purchasedSize }: { slug: string; purchasedSize: string | null }) {
  const mutation = useCreateReviewMutation(slug);
  const [rating, setRating] = useState(5);
  const [fitFeedback, setFitFeedback] = useState<FitFeedback>("TRUE_TO_SIZE");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [comment, setComment] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.isPending) return;
    const trimmedComment = comment.trim();
    if (trimmedComment.length < 5) {
      setFormError("Vui lòng chia sẻ ít nhất 5 ký tự cảm nhận về sản phẩm.");
      return;
    }
    if (trimmedComment.length > 1000) {
      setFormError("Nội dung đánh giá tối đa 1000 ký tự.");
      return;
    }
    const payload: CreateReviewPayload = {
      rating,
      fitFeedback,
      comment: trimmedComment,
    };
    if (heightCm.trim()) {
      const h = Number(heightCm);
      if (!Number.isInteger(h) || h < 100 || h > 230) {
        setFormError("Chiều cao không hợp lệ (100–230 cm).");
        return;
      }
      payload.heightCm = h;
    }
    if (weightKg.trim()) {
      const w = Number(weightKg);
      if (!Number.isInteger(w) || w < 30 || w > 200) {
        setFormError("Cân nặng không hợp lệ (30–200 kg).");
        return;
      }
      payload.weightKg = w;
    }
    setFormError(null);
    try {
      await mutation.mutateAsync(payload);
      showToast({ kind: "success", title: "Cảm ơn bạn đã gửi đánh giá." });
    } catch (caught) {
      if (isApiError(caught)) {
        if (caught.status === 409) {
          setFormError("Bạn đã đánh giá sản phẩm này rồi.");
          return;
        }
        setFormError(caught.detail || "Không thể gửi đánh giá. Vui lòng thử lại.");
        return;
      }
      setFormError("Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.");
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className="mt-6 rounded-sm border border-[#D4C9BC] bg-white/60 p-5"
    >
      <h3 className="font-display text-xl text-[#1F1B1A] italic">Viết đánh giá của bạn</h3>
      {purchasedSize ? (
        <p className="mt-1 text-[13px] text-[#7A6658]">
          Size đã mua: <span className="font-medium text-[#1F1B1A]">{purchasedSize}</span>
        </p>
      ) : null}

      <fieldset className="mt-4">
        <legend className="text-[13px] font-medium text-[#1F1B1A]">Đánh giá sao</legend>
        <div className="mt-1.5 flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={`${n} sao`}
              aria-pressed={rating === n}
              className="cursor-pointer p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
            >
              <Star
                className={`h-6 w-6 ${n <= rating ? "fill-[#C7929B] text-[#C7929B]" : "text-[#D4C9BC]"}`}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="text-[13px] font-medium text-[#1F1B1A]">Form dáng</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {FIT_ORDER.map((fit) => (
            <label
              key={fit}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-[13px] transition-colors ${
                fitFeedback === fit
                  ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                  : "border-[#D4C9BC] bg-white text-[#1F1B1A] hover:border-[#7A6658]"
              }`}
            >
              <input
                type="radio"
                name="fitFeedback"
                value={fit}
                checked={fitFeedback === fit}
                onChange={() => setFitFeedback(fit)}
                className="sr-only"
              />
              {FIT_LABELS[fit]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Chiều cao (cm)" hint="Không bắt buộc">
          <Input
            type="number"
            inputMode="numeric"
            min={100}
            max={230}
            value={heightCm}
            onChange={(event) => setHeightCm(event.target.value)}
            placeholder="Ví dụ: 160"
            disabled={mutation.isPending}
          />
        </Field>
        <Field label="Cân nặng (kg)" hint="Không bắt buộc">
          <Input
            type="number"
            inputMode="numeric"
            min={30}
            max={200}
            value={weightKg}
            onChange={(event) => setWeightKg(event.target.value)}
            placeholder="Ví dụ: 48"
            disabled={mutation.isPending}
          />
        </Field>
      </div>

      <div className="mt-4">
        <Field label="Cảm nhận của bạn" required>
          <textarea
            value={comment}
            onChange={(event) => {
              setComment(event.target.value);
              if (formError) setFormError(null);
            }}
            rows={4}
            maxLength={1000}
            disabled={mutation.isPending}
            placeholder="Chất liệu, form dáng, cách phối đồ…"
            className="w-full rounded-sm border border-[#D4C9BC] bg-white px-3.5 py-2.5 text-sm text-[#1F1B1A] placeholder:text-[#7A6658]/70 transition-colors duration-200 focus:border-[#1F1B1A] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          />
        </Field>
      </div>

      {formError ? (
        <p role="alert" className="mt-3 text-[13px] leading-relaxed text-[#9F2D37]">
          {formError}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        loading={mutation.isPending}
        disabled={!comment.trim()}
        className="mt-4"
      >
        {mutation.isPending ? "Đang gửi…" : "Gửi đánh giá"}
      </Button>
    </form>
  );
}

function AiSummaryCard({ summary }: { summary: ProductReviewAiSummary }) {
  if (!summary.available) return null;
  return (
    <div className="mt-6 rounded-sm border border-[#D4C9BC] bg-white/70 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Sparkles className="h-4 w-4 text-[#C7929B]" aria-hidden="true" />
        <h3 className="font-display text-xl text-[#1F1B1A] italic">Tổng hợp nhanh từ đánh giá</h3>
      </div>
      <p className="mt-1 text-[12px] text-[#7A6658]">
        Dựa trên {summary.reviewCount} đánh giá đã công bố
      </p>
      <dl className="mt-4 space-y-3 text-[14px] leading-relaxed">
        {summary.prosSummary ? (
          <div>
            <dt className="text-[11px] font-semibold tracking-[0.14em] text-[#5B7A67] uppercase">
              Điểm được khen
            </dt>
            <dd className="mt-0.5 text-[#1F1B1A]">{summary.prosSummary}</dd>
          </div>
        ) : null}
        {summary.cautionSummary ? (
          <div>
            <dt className="text-[11px] font-semibold tracking-[0.14em] text-[#8A5560] uppercase">
              Lưu ý
            </dt>
            <dd className="mt-0.5 text-[#1F1B1A]">{summary.cautionSummary}</dd>
          </div>
        ) : null}
        {summary.fitVerdict ? (
          <div>
            <dt className="text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">
              Gợi ý form dáng
            </dt>
            <dd className="mt-0.5 text-[#1F1B1A]">{summary.fitVerdict}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}

function SubmissionNotice({ text }: { text: string }) {
  return (
    <div className="mt-6 rounded-sm border border-[#D4C9BC] bg-white/60 px-5 py-4">
      <p className="text-[13px] leading-relaxed text-[#7A6658]">{text}</p>
    </div>
  );
}

export function ProductReviewsSection({ slug }: { slug: string }) {
  const firebaseUser = useAuthStore((s) => s.firebaseUser);
  const openAuthModal = useAuthModalStore((s) => s.open);
  const isLoggedIn = Boolean(firebaseUser);

  const summaryQuery = useProductReviewsQuery(slug);
  const aiSummaryQuery = useProductReviewSummaryQuery(slug);
  const eligibilityQuery = useReviewEligibilityQuery(slug, isLoggedIn);
  const eligibility = eligibilityQuery.data;

  const summary = summaryQuery.data;
  const totalFit = summary
    ? FIT_ORDER.reduce((sum, fit) => sum + (summary.fitCounts?.[fit] ?? 0), 0)
    : 0;

  return (
    <section
      aria-labelledby="product-reviews-title"
      className="mt-14 rounded-sm border border-[#D4C9BC] bg-[#FAF7F2] p-6 md:p-8"
    >
      <p className="text-[10px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
        Đánh giá &amp; Form dáng
      </p>
      <h2
        id="product-reviews-title"
        className="mt-1.5 font-display text-3xl leading-snug text-[#1F1B1A] italic"
      >
        Trải nghiệm thật từ khách hàng
      </h2>

      {aiSummaryQuery.data?.available === true ? (
        <AiSummaryCard summary={aiSummaryQuery.data} />
      ) : null}

      {summaryQuery.isLoading ? (
        <div aria-busy="true" aria-label="Đang tải đánh giá" className="mt-6 space-y-3">
          <div className="skeleton-shimmer h-6 w-48 rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer h-20 w-full rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer h-16 w-full rounded-sm bg-[#EAE1D5]" />
        </div>
      ) : summaryQuery.isError ? (
        <div role="alert" className="mt-6 rounded-sm border border-[#9F2D37]/30 bg-[#9F2D37]/5 px-5 py-4">
          <p className="text-[14px] text-[#1F1B1A]">Không tải được đánh giá sản phẩm.</p>
          <p className="mt-1 text-[13px] text-[#7A6658]">
            {isApiError(summaryQuery.error)
              ? summaryQuery.error.detail
              : "Vui lòng kiểm tra kết nối và thử lại."}
          </p>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => void summaryQuery.refetch()}
          >
            Thử lại
          </Button>
        </div>
      ) : !summary || summary.totalCount === 0 ? (
        <p className="mt-6 text-[14px] leading-relaxed text-[#7A6658]">
          Chưa có đánh giá nào cho sản phẩm này.
        </p>
      ) : (
        <>
          <div className="mt-6 grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
            <div className="flex items-center gap-4">
              <span className="font-display text-5xl leading-none text-[#1F1B1A] tabular-nums">
                {summary.averageRating.toFixed(1)}
              </span>
              <div>
                <StarRow value={summary.averageRating} size="h-5 w-5" />
                <p className="mt-1 text-[12px] text-[#7A6658]">
                  {summary.totalCount} đánh giá
                </p>
              </div>
            </div>

            <div>
              <p className="text-[12px] font-semibold tracking-[0.1em] text-[#7A6658] uppercase">
                Phân bố form dáng
              </p>
              <div className="mt-2 space-y-2">
                {FIT_ORDER.map((fit) => {
                  const count = summary.fitCounts?.[fit] ?? 0;
                  const pct = totalFit > 0 ? Math.round((count / totalFit) * 100) : 0;
                  return (
                    <div key={fit} className="flex items-center gap-3">
                      <span className="w-20 shrink-0 text-[12px] text-[#1F1B1A]">
                        {FIT_LABELS[fit]}
                      </span>
                      <div
                        className="h-2 flex-1 overflow-hidden rounded-full bg-[#EAE1D5]"
                        role="progressbar"
                        aria-label={`${FIT_LABELS[fit]}: ${pct}%`}
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className={`h-full rounded-full ${FIT_BAR_COLORS[fit]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-14 shrink-0 text-right text-[12px] text-[#7A6658] tabular-nums">
                        {count} · {pct}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <ul className="mt-8">
            {summary.reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </ul>
        </>
      )}

      {!isLoggedIn ? (
        <div className="mt-6 rounded-sm border border-[#D4C9BC] bg-white/60 px-5 py-4">
          <p className="text-[13px] leading-relaxed text-[#7A6658]">
            Đăng nhập để gửi đánh giá cho sản phẩm bạn đã mua.
          </p>
          <Button variant="secondary" className="mt-3" onClick={openAuthModal}>
            Đăng nhập
          </Button>
        </div>
      ) : eligibilityQuery.isLoading ? (
        <div aria-busy="true" className="skeleton-shimmer mt-6 h-16 w-full rounded-sm bg-[#EAE1D5]" />
      ) : eligibilityQuery.isError ? (
        <SubmissionNotice text="Không kiểm tra được điều kiện đánh giá. Vui lòng thử lại sau." />
      ) : eligibility?.alreadyReviewed ? (
        <SubmissionNotice text="Bạn đã đánh giá sản phẩm này rồi. Cảm ơn bạn đã chia sẻ trải nghiệm." />
      ) : eligibility?.eligible === true ? (
        <ReviewForm slug={slug} purchasedSize={eligibility.purchasedSize} />
      ) : (
        <SubmissionNotice
          text={
            eligibility?.reason ||
            "Bạn cần mua sản phẩm này (đơn hoàn tất hoặc đã thanh toán) để gửi đánh giá."
          }
        />
      )}
    </section>
  );
}
