import { apiClient } from "@/lib/apiClient";

export interface LoyaltyOverview {
  tier: "SILVER" | "GOLD" | "MUSE_VIP" | string;
  tierDisplayName: string;
  lifetimeSpend: number;
  pointsBalance: number;
  storeCreditBalance: number;
  pointsMultiplier: number;
  earlyAccessHours: number;
  freeShipping: boolean;
  nextTier?: string | null;
  nextTierDisplayName?: string | null;
  amountToNextTier: number;
  pointsPerRedeemUnit: number;
  redeemUnitValueVnd: number;
  updatedAt?: string | null;
}

export interface LoyaltyTx {
  id: number;
  txType: string;
  delta: number;
  balanceAfter: number;
  referenceCode: string;
  note?: string | null;
  createdAt: string;
}

export interface LoyaltyTxPage {
  items: LoyaltyTx[];
  meta: {
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
  };
}

export const loyaltyApi = {
  getOverview: () => apiClient.get<LoyaltyOverview>("/api/v1/loyalty/me"),
  getTransactions: (type: "POINTS" | "CREDIT", page = 0, size = 15) =>
    apiClient.get<LoyaltyTxPage>(
      `/api/v1/loyalty/transactions?type=${type}&page=${page}&size=${size}`,
    ),
  redeemPoints: (points: number) =>
    apiClient.post<LoyaltyOverview>("/api/v1/loyalty/redeem-points", { points }),
};
