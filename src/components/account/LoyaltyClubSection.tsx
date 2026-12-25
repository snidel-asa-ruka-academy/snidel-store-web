"use client";

import { useState } from "react";
import { Award, Coins, Sparkles, Wallet } from "lucide-react";
import { formatVnd } from "@/lib/format";
import {
  useLoyaltyOverviewQuery,
  useLoyaltyTransactionsQuery,
  useRedeemPointsMutation,
} from "@/features/loyalty";
import { useToastStore } from "@/lib/toastStore";

const TX_TYPE_LABELS: Record<string, string> = {
  ORDER_EARN: "Tích điểm đơn hàng",
  ORDER_REVERSAL: "Hoàn điểm",
  POINT_REDEEM: "Quy đổi điểm",
  RETURN_REFUND: "Hoàn tiền đổi/trả",
  REFERRAL_REWARD: "Thưởng giới thiệu Lookbook",
  GIFT_REFUND: "Hoàn tiền quà hết hạn",
  CHECKOUT_SPEND: "Thanh toán đơn hàng",
  CHECKOUT_REFUND: "Hoàn từ đơn đã hủy",
  ADMIN_ADJUST: "Điều chỉnh thủ công",
};

export function LoyaltyClubSection() {
  const push = useToastStore((s) => s.push);
  const [txTab, setTxTab] = useState<"CREDIT" | "POINTS">("CREDIT");
  const overview = useLoyaltyOverviewQuery(true);
  const txQuery = useLoyaltyTransactionsQuery(txTab, true);
  const redeemMutation = useRedeemPointsMutation();

  const handleRedeem = (points: number) => {
    redeemMutation.mutate(points, {
      onSuccess: () => {
        push({
          kind: "success",
          title: "Quy đổi thành công",
          description: `Đã quy đổi ${points} điểm sang ví Store Credit.`,
          durationMs: 4000,
        });
      },
      onError: (err) => {
        push({
          kind: "error",
          title: "Không thể quy đổi điểm",
          description: err instanceof Error ? err.message : "Vui lòng thử lại.",
          durationMs: 5000,
        });
      },
    });
  };

  if (overview.isPending) {
    return <p className="py-8 text-sm text-[#7A6658]">Đang tải thông tin SNIDEL Club…</p>;
  }
  if (overview.isError || !overview.data) {
    return (
      <div className="border border-[#D4C9BC] bg-[#FAF7F2] p-6 text-sm text-[#7A6658]">
        Không lấy được thông tin SNIDEL Club.{" "}
        <button
          type="button"
          className="underline underline-offset-4 text-[#1F1B1A]"
          onClick={() => void overview.refetch()}
        >
          Thử lại
        </button>
      </div>
    );
  }

  const data = overview.data;
  const canRedeem100 = data.pointsBalance >= data.pointsPerRedeemUnit;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="border border-[#D4C9BC] bg-[#FAF7F2] p-5">
          <p className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[#7A6658] uppercase">
            <Award className="h-3.5 w-3.5" aria-hidden="true" /> Hạng thành viên
          </p>
          <p className="mt-2 font-display text-3xl italic text-[#1F1B1A]">
            {data.tierDisplayName}
          </p>
          <p className="mt-1 text-xs text-[#7A6658]">
            Hệ số tích điểm {data.pointsMultiplier}x
            {data.earlyAccessHours > 0 ? ` · Early Access ${data.earlyAccessHours}h` : ""}
            {data.freeShipping ? " · Freeship mọi đơn" : ""}
          </p>
        </div>

        <div className="border border-[#D4C9BC] bg-[#FAF7F2] p-5">
          <p className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[#7A6658] uppercase">
            <Coins className="h-3.5 w-3.5" aria-hidden="true" /> Điểm tích lũy
          </p>
          <p className="mt-2 font-display text-3xl text-[#1F1B1A] tabular-nums">
            {data.pointsBalance.toLocaleString("vi-VN")}
          </p>
          <p className="mt-1 text-xs text-[#7A6658]">
            {data.pointsPerRedeemUnit} điểm = {formatVnd(data.redeemUnitValueVnd)} Store Credit
          </p>
        </div>

        <div className="border border-[#D4C9BC] bg-[#FAF7F2] p-5">
          <p className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[#7A6658] uppercase">
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" /> Ví Store Credit
          </p>
          <p className="mt-2 font-display text-3xl text-[#1F1B1A] tabular-nums">
            {formatVnd(data.storeCreditBalance)}
          </p>
          <p className="mt-1 text-xs text-[#7A6658]">
            Dùng trực tiếp khi thanh toán đơn hàng
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#D4C9BC] bg-white p-5">
        <div className="text-sm text-[#1F1B1A]">
          <p className="flex items-center gap-1.5 font-medium">
            <Sparkles className="h-4 w-4 text-[#7A6658]" aria-hidden="true" />
            Tổng chi tiêu tích lũy: {formatVnd(data.lifetimeSpend)}
          </p>
          {data.nextTierDisplayName ? (
            <p className="mt-1 text-xs text-[#7A6658]">
              Còn {formatVnd(data.amountToNextTier)} để nâng hạng lên{" "}
              <span className="font-medium text-[#1F1B1A]">{data.nextTierDisplayName}</span>.
            </p>
          ) : (
            <p className="mt-1 text-xs text-[#7A6658]">
              Bạn đang ở hạng thành viên cao nhất của SNIDEL Club.
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={!canRedeem100 || redeemMutation.isPending}
          onClick={() => handleRedeem(data.pointsPerRedeemUnit)}
          className="border border-[#1F1B1A] bg-[#1F1B1A] px-4 py-2 text-xs tracking-[0.14em] text-[#FAF7F2] uppercase transition-colors hover:bg-[#FAF7F2] hover:text-[#1F1B1A] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {redeemMutation.isPending
            ? "Đang quy đổi…"
            : `Đổi ${data.pointsPerRedeemUnit} điểm → ${formatVnd(data.redeemUnitValueVnd)}`}
        </button>
      </div>

      <div className="border border-[#D4C9BC] bg-white">
        <div className="flex gap-6 border-b border-[#D4C9BC] px-5 pt-3">
          {(["CREDIT", "POINTS"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTxTab(t)}
              className={`border-b-2 pb-3 text-xs tracking-[0.14em] uppercase ${
                txTab === t
                  ? "border-[#1F1B1A] font-medium text-[#1F1B1A]"
                  : "border-transparent text-[#7A6658]"
              }`}
            >
              {t === "CREDIT" ? "Lịch sử Store Credit" : "Lịch sử Điểm"}
            </button>
          ))}
        </div>
        <div className="divide-y divide-[#D4C9BC]/60 px-5">
          {txQuery.isPending ? (
            <p className="py-6 text-sm text-[#7A6658]">Đang tải lịch sử…</p>
          ) : txQuery.isError ? (
            <p className="py-6 text-sm text-[#8F3A3A]">Không lấy được lịch sử giao dịch.</p>
          ) : !txQuery.data || txQuery.data.items.length === 0 ? (
            <p className="py-6 text-sm text-[#7A6658]">Chưa có giao dịch nào.</p>
          ) : (
            txQuery.data.items.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-4 py-3.5 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#1F1B1A]">
                    {TX_TYPE_LABELS[tx.txType] ?? tx.txType}
                  </p>
                  <p className="truncate text-xs text-[#7A6658]">
                    {tx.note || tx.referenceCode}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className={tx.delta >= 0 ? "font-medium text-[#2E5E42]" : "font-medium text-[#8F3A3A]"}>
                    {tx.delta >= 0 ? "+" : ""}
                    {txTab === "CREDIT" ? formatVnd(tx.delta) : `${tx.delta} điểm`}
                  </p>
                  <p className="text-[11px] text-[#7A6658]">
                    Còn lại:{" "}
                    {txTab === "CREDIT"
                      ? formatVnd(tx.balanceAfter)
                      : `${tx.balanceAfter} điểm`}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
