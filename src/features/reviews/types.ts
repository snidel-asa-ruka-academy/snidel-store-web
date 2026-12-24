export type FitFeedback = "RUNS_SMALL" | "TRUE_TO_SIZE" | "RUNS_LARGE";

export interface ProductReview {
  id: number;
  reviewerName: string;
  rating: number;
  fitFeedback: FitFeedback;
  purchasedSize: string | null;
  heightCm: number | null;
  weightKg: number | null;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface ProductReviewsSummary {
  averageRating: number;
  totalCount: number;
  ratingCounts: Record<"1" | "2" | "3" | "4" | "5", number>;
  fitCounts: Record<FitFeedback, number>;
  reviews: ProductReview[];
}

export interface ReviewEligibility {
  eligible: boolean;
  alreadyReviewed: boolean;
  purchasedSize: string | null;
  reason: string | null;
}

export interface CreateReviewPayload {
  rating: number;
  fitFeedback: FitFeedback;
  heightCm?: number;
  weightKg?: number;
  comment: string;
}
