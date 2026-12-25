"use client";

import { Link } from "@/lib/router-compat";
import { useAuthStore } from "@/features/auth";
import { useClosetMatchesQuery, type ClosetMatchItem } from "@/features/closet";
import { isApiError } from "@/types/problemDetail";

function MatchBadge({ source }: { source: ClosetMatchItem["source"] }) {
  const isPurchased = source === "PURCHASED";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border border-[#D4C9BC]/70 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.08em] uppercase ${
        isPurchased ? "bg-[#CDE0D5] text-[#2D6A4F]" : "bg-[#EBC8CF] text-[#1F1B1A]"
      }`}
    >
      {isPurchased ? "Đã mua" : "Tủ cá nhân"}
    </span>
  );
}

export function ClosetMatchCard({ productSlug }: { productSlug: string }) {
  const firebaseUser = useAuthStore((s) => s.firebaseUser);
  const query = useClosetMatchesQuery(productSlug, Boolean(firebaseUser));

  if (!firebaseUser) return null;

  if (query.isLoading) {
    return (
      <section
        aria-busy="true"
        aria-label="Đang tải gợi ý phối đồ từ tủ đồ"
        className="mt-14 rounded-sm border border-[#D4C9BC] bg-[#FAF7F2] p-6 md:p-8"
      >
        <div className="skeleton-shimmer h-4 w-40 rounded-sm bg-[#EAE1D5]" />
        <div className="skeleton-shimmer mt-3 h-8 w-72 max-w-full rounded-sm bg-[#EAE1D5]" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="skeleton-shimmer h-24 w-full rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer h-24 w-full rounded-sm bg-[#EAE1D5]" />
        </div>
      </section>
    );
  }

  if (query.isError) {
    return (
      <section
        role="alert"
        className="mt-14 rounded-sm border border-[#9F2D37]/30 bg-[#FAF7F2] p-6 md:p-8"
      >
        <p className="text-[10px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
          Phối với tủ đồ của bạn
        </p>
        <p className="mt-2 text-[14px] text-[#1F1B1A]">Không lấy được gợi ý phối đồ từ tủ của bạn.</p>
        <p className="mt-1 text-[13px] text-[#7A6658]">
          {isApiError(query.error) ? query.error.detail : "Vui lòng kiểm tra kết nối và thử lại."}
        </p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="mt-3 cursor-pointer text-[13px] font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
        >
          Thử lại
        </button>
      </section>
    );
  }

  const matches = query.data?.matches ?? [];

  if (matches.length === 0) {
    return (
      <section className="mt-14 rounded-sm border border-[#D4C9BC] bg-[#F3EDE4]/60 px-6 py-5 md:px-8">
        <p className="text-[10px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
          Phối với tủ đồ của bạn
        </p>
        <p className="mt-2 text-[13px] leading-relaxed text-[#7A6658]">
          Chưa có món nào trong tủ đồ hợp với chiếc này. Thêm những món bạn đang có tại{" "}
          <Link
            to="/account"
            className="font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
          >
            Tài khoản → Tủ đồ
          </Link>{" "}
          để xem gợi ý phối đồ.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="closet-match-title"
      className="mt-14 rounded-sm border border-[#D4C9BC] bg-[#FAF7F2] p-6 md:p-8"
    >
      <p className="text-[10px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
        Digital Closet
      </p>
      <h2
        id="closet-match-title"
        className="mt-1.5 font-display text-3xl leading-snug text-[#1F1B1A] italic"
      >
        Phối với tủ đồ của bạn
      </h2>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {matches.slice(0, 4).map((match, index) => (
          <li
            key={`${match.source}-${match.itemName}-${index}`}
            className="flex flex-col gap-2 border border-[#D4C9BC]/80 bg-white px-5 py-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <MatchBadge source={match.source} />
              {match.color ? (
                <span className="text-[12px] text-[#7A6658]">{match.color}</span>
              ) : null}
            </div>
            <p className="text-sm font-semibold text-[#1F1B1A]">{match.itemName}</p>
            <p className="text-[13px] leading-relaxed text-[#7A6658]">{match.reason}</p>
          </li>
        ))}
      </ul>

      <p className="mt-5 text-[13px] text-[#7A6658]">
        Quản lý tủ đồ tại{" "}
        <Link
          to="/account"
          className="font-medium text-[#1F1B1A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
        >
          Tài khoản → Tủ đồ
        </Link>
      </p>
    </section>
  );
}
