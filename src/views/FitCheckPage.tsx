"use client";

import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "@/lib/router-compat";
import { Check, Copy, Heart, Loader2, Users } from "lucide-react";
import { useProductsQuery } from "@/features/catalog";
import {
  FIT_CHECK_REACTIONS,
  useCastFitCheckVoteMutation,
  useCreateFitCheckRoomMutation,
  useFitCheckRoomQuery,
  type FitCheckProduct,
  type FitCheckReaction,
} from "@/features/fitcheck";
import { formatVnd } from "@/lib/format";
import { showToast } from "@/lib/toastStore";

const REACTION_LABELS: Record<FitCheckReaction, string> = {
  LOVE: "Yêu",
  BEST_PICK: "Chốt đơn",
  MAYBE: "Cân nhắc",
  PASS: "Bỏ qua",
};

const REACTION_STYLES: Record<FitCheckReaction, string> = {
  LOVE: "hover:border-[#9E5A69] hover:text-[#9E5A69]",
  BEST_PICK: "hover:border-[#3E6B4F] hover:text-[#3E6B4F]",
  MAYBE: "hover:border-[#B98A3C] hover:text-[#B98A3C]",
  PASS: "hover:border-[#7A6658] hover:text-[#7A6658]",
};

const fieldClass =
  "w-full border border-[#D4C9BC] bg-[#FAF7F2] px-4 py-3 text-sm text-[#1F1B1A] placeholder:text-[#A79A8C] focus:border-[#9E5A69] focus:outline-none";

function LivePill() {
  return (
    <span
      className="inline-flex items-center gap-2 border border-[#D4C9BC]/80 bg-[#FAF7F2] px-3 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#3E6B4F] uppercase"
      role="status"
    >
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#3E6B4F] opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#3E6B4F]" />
      </span>
      Đang cập nhật mỗi 5s
    </span>
  );
}

function RoomBuilder() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [creatorName, setCreatorName] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const { data, isLoading } = useProductsQuery({ size: 24 });
  const createRoom = useCreateFitCheckRoomMutation();

  const products = data?.items ?? [];
  const canSubmit =
    title.trim().length >= 3 &&
    creatorName.trim().length >= 1 &&
    selected.length >= 2 &&
    selected.length <= 4 &&
    !createRoom.isPending;

  const toggleProduct = (slug: string) => {
    setSelected((prev) =>
      prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : prev.length >= 4
          ? prev
          : [...prev, slug],
    );
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    createRoom.mutate(
      {
        title: title.trim(),
        creatorName: creatorName.trim(),
        productSlugs: selected,
      },
      {
        onSuccess: (room) => {
          showToast({ kind: "success", title: "Đã tạo phòng Fit-Check" });
          navigate(`/fit-check/${room.roomCode}`);
        },
        onError: () => {
          showToast({ kind: "error", title: "Không tạo được phòng", description: "Vui lòng thử lại sau." });
        },
      },
    );
  };

  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-16 md:px-10 md:py-24">
      <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
        Co-shopping
      </p>
      <h1 className="mt-3 font-display text-4xl font-medium tracking-[0.04em] text-[#1F1B1A] md:text-5xl">
        Hỏi bạn thân — Fit-Check
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#7A6658]">
        Tạo một phòng thử đồ chung, mời bạn thân vào bình chọn và cùng chọn set đồ
        hoàn hảo. Chọn 2–4 sản phẩm, đặt tên phòng rồi gửi link cho bạn bè.
      </p>

      <div className="mt-10 grid gap-8 md:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <h2 className="font-display text-2xl text-[#1F1B1A]">Chọn sản phẩm</h2>
          {isLoading ? (
            <p className="mt-6 flex items-center gap-2 text-sm text-[#7A6658]">
              <Loader2 className="h-4 w-4 animate-spin" /> Đang tải sản phẩm…
            </p>
          ) : (
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {products.map((p) => {
                const isSelected = selected.includes(p.slug);
                return (
                  <li key={p.slug}>
                    <button
                      type="button"
                      onClick={() => toggleProduct(p.slug)}
                      aria-pressed={isSelected}
                      className={`group block w-full border p-3 text-left transition-colors ${
                        isSelected
                          ? "border-[#9E5A69] bg-[#9E5A69]/5"
                          : "border-[#D4C9BC]/70 bg-[#FAF7F2] hover:border-[#9E5A69]/50"
                      }`}
                    >
                      <span className="block aspect-[3/4] w-full overflow-hidden bg-[#EAE1D5]">
                        {p.primaryImageUrl ? (
                          <img
                            src={p.primaryImageUrl}
                            alt={p.name}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </span>
                      <span className="mt-3 flex items-start justify-between gap-2">
                        <span className="text-xs leading-snug text-[#1F1B1A]">{p.name}</span>
                        {isSelected ? (
                          <Check className="h-4 w-4 shrink-0 text-[#9E5A69]" aria-hidden />
                        ) : null}
                      </span>
                      <span className="mt-1 block text-xs text-[#7A6658]">
                        {formatVnd(p.basePrice)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <aside className="h-fit border border-[#D4C9BC]/70 bg-[#FAF7F2] p-6 md:sticky md:top-24">
          <h2 className="font-display text-xl text-[#1F1B1A]">Thông tin phòng</h2>
          <label className="mt-5 block text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
            Tên phòng
            <input
              className={`mt-2 ${fieldClass}`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Set đồ đi đám cưới"
              maxLength={120}
            />
          </label>
          <label className="mt-4 block text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
            Tên của bạn
            <input
              className={`mt-2 ${fieldClass}`}
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              placeholder="Minh Anh"
              maxLength={80}
            />
          </label>

          <p className="mt-5 flex items-center gap-2 text-xs text-[#7A6658]">
            <Users className="h-3.5 w-3.5" aria-hidden />
            Đã chọn{" "}
            <span className="font-semibold text-[#1F1B1A]">{selected.length}/4</span>{" "}
            sản phẩm (tối thiểu 2)
          </p>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="mt-6 w-full border border-[#1F1B1A] bg-[#1F1B1A] px-6 py-3 text-[11px] font-semibold tracking-[0.22em] text-[#FAF7F2] uppercase transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {createRoom.isPending ? "Đang tạo…" : "Tạo phòng Fit-Check"}
          </button>
        </aside>
      </div>
    </section>
  );
}

function ProductVoteCard({
  product,
  roomCode,
}: {
  product: FitCheckProduct;
  roomCode: string;
}) {
  const [reaction, setReaction] = useState<FitCheckReaction>("LOVE");
  const [comment, setComment] = useState("");
  const [voterName, setVoterName] = useState("");
  const [expanded, setExpanded] = useState(false);
  const castVote = useCastFitCheckVoteMutation(roomCode);

  const canVote =
    voterName.trim().length >= 1 && comment.length <= 300 && !castVote.isPending;

  const submitVote = () => {
    if (!canVote) return;
    castVote.mutate(
      {
        productSlug: product.slug,
        voterName: voterName.trim(),
        reaction,
        comment: comment.trim() ? comment.trim() : undefined,
      },
      {
        onSuccess: () => {
          setComment("");
          setExpanded(false);
          showToast({ kind: "success", title: "Đã gửi bình chọn" });
        },
        onError: () => {
          showToast({ kind: "error", title: "Không gửi được bình chọn", description: "Vui lòng thử lại." });
        },
      },
    );
  };

  return (
    <article className="flex flex-col border border-[#D4C9BC]/70 bg-[#FAF7F2]">
      <Link to={`/products/${product.slug}`} className="block overflow-hidden bg-[#EAE1D5]">
        {product.primaryImageUrl ? (
          <img
            src={product.primaryImageUrl}
            alt={product.name}
            loading="lazy"
            className="aspect-[3/4] w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
          />
        ) : (
          <span className="block aspect-[3/4] w-full" />
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <Link
            to={`/products/${product.slug}`}
            className="text-sm leading-snug text-[#1F1B1A] underline-offset-4 hover:underline"
          >
            {product.name}
          </Link>
          <span className="inline-flex shrink-0 items-center gap-1 border border-[#D4C9BC] px-2 py-1 text-xs font-semibold text-[#9E5A69]">
            <Heart className="h-3 w-3" aria-hidden />
            {product.voteCount}
          </span>
        </div>
        <p className="mt-1 text-xs text-[#7A6658]">{formatVnd(product.basePrice)}</p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {FIT_CHECK_REACTIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReaction(r)}
              aria-pressed={reaction === r}
              className={`border px-2 py-2 text-[10px] font-semibold tracking-[0.14em] uppercase transition-colors ${
                reaction === r
                  ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                  : `border-[#D4C9BC] text-[#7A6658] ${REACTION_STYLES[r]}`
              }`}
            >
              {REACTION_LABELS[r]}
            </button>
          ))}
        </div>

        {expanded ? (
          <div className="mt-3 space-y-3">
            <input
              className={fieldClass}
              value={voterName}
              onChange={(e) => setVoterName(e.target.value)}
              placeholder="Tên của bạn"
              maxLength={60}
            />
            <textarea
              className={`${fieldClass} resize-none`}
              value={comment}
              onChange={(e) => setComment(e.target.value.slice(0, 300))}
              placeholder="Nhận xét (tùy chọn)"
              rows={2}
              maxLength={300}
            />
            <p className="text-right text-[10px] text-[#A79A8C]">{comment.length}/300</p>
          </div>
        ) : null}

        {expanded ? (
          <button
            type="button"
            onClick={submitVote}
            disabled={!canVote}
            className="mt-3 w-full border border-[#1F1B1A] bg-[#1F1B1A] px-4 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-[#FAF7F2] uppercase transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {castVote.isPending ? "Đang gửi…" : "Gửi bình chọn"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="mt-3 w-full border border-[#D4C9BC] px-4 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-[#1F1B1A] uppercase transition-colors hover:border-[#9E5A69]"
          >
            Bình chọn
          </button>
        )}
      </div>
    </article>
  );
}

function RoomView({ roomCode }: { roomCode: string }) {
  const [copied, setCopied] = useState(false);
  const { data: room, isLoading, isError } = useFitCheckRoomQuery(roomCode);
  const roomLink = useMemo(
    () => `${window.location.origin}/fit-check/${roomCode}`,
    [roomCode],
  );

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(roomLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast({ kind: "error", title: "Không sao chép được link" });
    }
  };

  if (isLoading) {
    return (
      <section className="mx-auto w-full max-w-5xl px-6 py-24 text-center text-sm text-[#7A6658]">
        Đang tải phòng…
      </section>
    );
  }

  if (isError || !room) {
    return (
      <section className="mx-auto w-full max-w-3xl px-6 py-24 text-center">
        <h1 className="font-display text-3xl text-[#1F1B1A]">Không tìm thấy phòng</h1>
        <p className="mt-3 text-sm text-[#7A6658]">
          Phòng <span className="font-mono">{roomCode}</span> không tồn tại hoặc đã bị xóa.
        </p>
        <Link
          to="/fit-check"
          className="mt-8 inline-block border border-[#1F1B1A] px-6 py-3 text-[11px] font-semibold tracking-[0.22em] text-[#1F1B1A] uppercase transition-colors hover:bg-[#1F1B1A] hover:text-[#FAF7F2]"
        >
          Tạo phòng mới
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-16 md:px-10 md:py-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
            Phòng Fit-Check · {room.creatorName}
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium tracking-[0.04em] text-[#1F1B1A] md:text-5xl">
            {room.title}
          </h1>
        </div>
        <LivePill />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <span className="border border-[#D4C9BC]/80 bg-[#FAF7F2] px-3 py-1.5 font-mono text-xs text-[#7A6658]">
          {room.roomCode}
        </span>
        <button
          type="button"
          onClick={copyLink}
          className="inline-flex items-center gap-2 border border-[#D4C9BC] px-3 py-1.5 text-[10px] font-semibold tracking-[0.18em] text-[#1F1B1A] uppercase transition-colors hover:border-[#9E5A69]"
        >
          {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
          {copied ? "Đã sao chép" : "Sao chép link mời bạn"}
        </button>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {room.products.map((p) => (
          <ProductVoteCard key={p.slug} product={p} roomCode={roomCode} />
        ))}
      </div>

      <h2 className="mt-16 font-display text-2xl text-[#1F1B1A]">Bình chọn gần đây</h2>
      {room.votes.length === 0 ? (
        <p className="mt-4 text-sm text-[#7A6658]">
          Chưa có bình chọn nào — hãy là người đầu tiên!
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-[#D4C9BC]/60 border-y border-[#D4C9BC]/60">
          {room.votes.map((vote, idx) => (
            <li key={`${vote.createdAt}-${idx}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3 text-sm">
              <span className="font-medium text-[#1F1B1A]">{vote.voterName}</span>
              <span
                className="border border-[#D4C9BC] px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase"
              >
                {REACTION_LABELS[vote.reaction]}
              </span>
              <Link
                to={`/products/${vote.productSlug}`}
                className="text-xs text-[#9E5A69] underline-offset-4 hover:underline"
              >
                {vote.productSlug}
              </Link>
              {vote.comment ? (
                <span className="w-full text-xs text-[#7A6658] italic">“{vote.comment}”</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function FitCheckPage() {
  const { roomCode } = useParams<{ roomCode?: string }>();
  return roomCode ? <RoomView roomCode={roomCode} /> : <RoomBuilder />;
}
