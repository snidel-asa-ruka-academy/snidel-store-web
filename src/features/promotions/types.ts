export interface PromotionEvaluateItem {
  variantId: number;
  quantity: number;
}

export interface AppliedBundle {
  code: string;
  name: string;
  discountAmount: number;
}

export interface GwpGift {
  ruleCode: string;
  ruleName: string;
  variantId: number;
  productName: string;
  quantity: number;
}

export interface UpcomingGwp {
  ruleName: string;
  minOrderAmount: number;
  remainingAmount: number;
}

export interface PromotionRule {
  id: number;
  code: string;
  name: string;
  description: string | null;
  ruleType: string;
  minOrderAmount: number;
  minItems: number;
  discountPercent: number | null;
  discountAmount: number | null;
  active: boolean;
}

export interface PromotionEvaluateResponse {
  appliedBundles: AppliedBundle[];
  gwpGifts: GwpGift[];
  totalBundleDiscount: number;
  upcomingGwp: UpcomingGwp | null;
  warnings: string[];
}
