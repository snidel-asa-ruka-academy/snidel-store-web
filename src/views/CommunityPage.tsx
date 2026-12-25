"use client";

import { useQuery } from "@tanstack/react-query";
import { Link } from "@/lib/router-compat";
import { Heart, Sparkles } from "lucide-react";
import { apiClient } from "@/lib/apiClient";
import { useState } from "react";

interface FeedLookbook {
  id: number;
  shareSlug: string;
  title: string;
  description?: string | null;
  editionCode?: string | null;
  occasionTag?: string | null;
  creatorHeightCm?: number | null;
  creatorWeightKg?: number | null;
  likeCount: number;
  viewCount: number;
  featured: boolean;
  creatorName: string;
}

const OCCASIONS = ["", "OFFICE", "DATE_NIGHT", "PARTY", "DAILY", "TRAVEL"] as const;

export default function CommunityPage() {
  const [occasion, setOccasion] = useState("");
  const [edition, setEdition] = useState("");

  const query = useQuery({
    queryKey: ["community-feed", occasion, edition],
    queryFn: () => {
      const p = new URLSearchParams();
      if (occasion) p.set("occasion", occasion);
      if (edition) p.set("editionCode", edition);
      return apiClient.get<FeedLookbook[]>(`/api/v1/lookbooks/feed?${p.toString()}`, {
        skipAuth: true,
      });
    },
  });

  return (
    <section className="mx-auto max-w-7xl px-6 py-12 md:px-10 lg:px-14">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4C9BC] pb-8">
        <div>
          <p className="text-[10px] tracking-[0.22em] text-[#7A6658] uppercase">
            SNIDEL × ASA &amp; RUKA · Community
          </p>
          <h1 className="mt-2 font-display text-4xl italic text-[#1F1B1A] md:text-5xl">
            My Select Cộng đồng
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#7A6658]">
            Khám phá các bộ phối công khai từ cộng đồng theo dịp mặc và ấn bản.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Lọc dịp mặc"
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            className="border border-[#D4C9BC] bg-[#FAF7F2] px-3 py-2 text-xs text-[#1F1B1A]"
          >
            {OCCASIONS.map((o) => (
              <option key={o || "all"} value={o}>
                {o ? o.replaceAll("_", " ") : "Mọi dịp mặc"}
              </option>
            ))}
          </select>
          <select
            aria-label="Lọc ấn bản"
            value={edition}
            onChange={(e) => setEdition(e.target.value)}
            className="border border-[#D4C9BC] bg-[#FAF7F2] px-3 py-2 text-xs text-[#1F1B1A]"
          >
            <option value="">Mọi ấn bản</option>
            <option value="1023">1023 · MY SELECT</option>
            <option value="1201">1201 · HOLIDAY</option>
          </select>
        </div>
      </header>

      {query.isPending ? (
        <p className="py-12 text-sm text-[#7A6658]">Đang tải bộ phối cộng đồng…</p>
      ) : query.isError ? (
        <p className="py-12 text-sm text-[#8F3A3A]">Không lấy được bảng tin cộng đồng.</p>
      ) : !query.data || query.data.length === 0 ? (
        <div className="py-16 text-center">
          <Sparkles className="mx-auto h-6 w-6 text-[#7A6658]" aria-hidden="true" />
          <p className="mt-3 font-display text-2xl italic text-[#1F1B1A]">
            Chưa có bộ phối phù hợp
          </p>
          <p className="mt-1 text-sm text-[#7A6658]">
            Hãy tạo bộ phối My Select đầu tiên của bạn tại trang Lookbook.
          </p>
          <Link
            to="/lookbook"
            className="mt-5 inline-block border border-[#1F1B1A] bg-[#1F1B1A] px-5 py-2.5 text-xs tracking-[0.16em] text-[#FAF7F2] uppercase"
          >
            Mở Lookbook
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {query.data.map((lb) => (
            <Link
              key={lb.id}
              to={`/my-select/${lb.shareSlug}`}
              className="group border border-[#D4C9BC] bg-[#FAF7F2] p-5 transition-colors hover:border-[#1F1B1A]"
            >
              <div className="flex items-center justify-between text-[10px] tracking-[0.18em] text-[#7A6658] uppercase">
                <span>{lb.editionCode ? `Edition ${lb.editionCode}` : "My Select"}</span>
                {lb.featured ? <span className="text-[#1F1B1A]">Nổi bật</span> : null}
              </div>
              <h2 className="mt-3 font-display text-2xl italic text-[#1F1B1A] group-hover:underline">
                {lb.title}
              </h2>
              {lb.description ? (
                <p className="mt-2 line-clamp-2 text-xs text-[#7A6658]">{lb.description}</p>
              ) : null}
              <div className="mt-4 flex items-center justify-between border-t border-[#D4C9BC]/70 pt-3 text-xs text-[#7A6658]">
                <span>{lb.creatorName}</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Heart className="h-3.5 w-3.5" aria-hidden="true" /> {lb.likeCount}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
