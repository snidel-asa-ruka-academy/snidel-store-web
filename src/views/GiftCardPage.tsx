"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "@/lib/router-compat";
import { AnimatePresence, motion } from "motion/react";
import { Check, Clock, Gift, HeartHandshake, MailQuestion } from "lucide-react";
import { Button, Field, Input, StateView } from "@/components/ui";
import { resolveProductImage } from "@/features/catalog";
import {
  useClaimGiftMutation,
  useGiftCardQuery,
  type GiftCard,
  type GiftVariant,
} from "@/features/gift";
import { formatDateTimeVN } from "@/lib/format";
import { EDITORIAL_TRANSITION, prefersReducedMotion } from "@/lib/motion";
import { isApiError } from "@/types/problemDetail";

const secondaryLinkClass =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#1F1B1A] uppercase transition-colors duration-200 hover:bg-[#1F1B1A] hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]";

type EnvelopePhase = "closed" | "opening" | "open";

interface GiftThemePalette {
  envelopeBack: string;
  envelopeFront: string;
  envelopeFlap: string;
  innerCardClass: string;
  sealClass: string;
  sealTextClass: string;
  accentBorderClass: string;
  accentTextClass: string;
}

const THEME_PALETTES: Record<"1023" | "1201", GiftThemePalette> = {
  "1023": {
    envelopeBack:
      "linear-gradient(160deg,#F7EAEC 0%,#EEDADD 55%,#E3CAD0 100%)",
    envelopeFront:
      "linear-gradient(170deg,#F3E1E4 0%,#EAD3D8 60%,#E1C6CC 100%)",
    envelopeFlap: "linear-gradient(175deg,#F9EFF1 0%,#EBD7DC 70%,#DFC4CB 100%)",
    innerCardClass: "border-[#D4C9BC] bg-[#FAF7F2] text-[#1F1B1A]",
    sealClass: "border-[#8C4A58]/40 bg-[#9E5A69] text-[#FAF7F2]",
    sealTextClass: "text-[#7A6658]",
    accentBorderClass: "border-[#D4C9BC]",
    accentTextClass: "text-[#7A6658]",
  },
  "1201": {
    envelopeBack:
      "linear-gradient(160deg,#7A3143 0%,#5E2232 55%,#40141F 100%)",
    envelopeFront:
      "linear-gradient(170deg,#8C4A58 0%,#6E2A3A 60%,#4A1A26 100%)",
    envelopeFlap: "linear-gradient(175deg,#9A5464 0%,#733042 70%,#521B29 100%)",
    innerCardClass: "border-[#D4C9BC]/70 bg-[#FAF7F2] text-[#1F1B1A]",
    sealClass: "border-[#E7D6B8]/50 bg-[#D4C9BC] text-[#4A1A26]",
    sealTextClass: "text-[#D4C9BC]",
    accentBorderClass: "border-[#8C4A58]/50",
    accentTextClass: "text-[#6E2A3A]",
  },
};

function paletteFor(card: GiftCard): GiftThemePalette {
  return card.cardTheme === "1201" ? THEME_PALETTES["1201"] : THEME_PALETTES["1023"];
}

export default function GiftCardPage() {
  const { token } = useParams<{ token: string }>();
  const query = useGiftCardQuery(token);
  const [phase, setPhase] = useState<EnvelopePhase>("closed");

  const card = query.data;

  useEffect(() => {
    if (!card) return;
    const previousTitle = document.title;
    document.title = `Thiệp quà tặng ${card.recipientName} — SNIDEL`;
    return () => {
      document.title = previousTitle;
    };
  }, [card]);

  useEffect(() => {
    if (phase !== "opening") return;
    const timer = window.setTimeout(() => setPhase("open"), 820);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (query.isPending) {
    return <GiftLoading />;
  }

  if (query.isError || !card) {
    const error = query.error;
    if (isApiError(error) && error.status === 404) {
      return <GiftNotFound />;
    }
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-12 md:px-10 md:py-16">
        <StateView
          kind="error"
          title="Không lấy được thiệp quà"
          message={
            isApiError(error)
              ? error.detail
              : "Máy chủ đang gặp sự cố khi tải thiệp quà này. Bạn có thể thử lại."
          }
          actionLabel="Thử lại"
          onAction={() => void query.refetch()}
        />
      </div>
    );
  }

  function handleOpenEnvelope() {
    if (phase !== "closed") return;
    if (prefersReducedMotion()) {
      setPhase("open");
      return;
    }
    setPhase("opening");
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-10 md:px-10 md:py-14">
      <AnimatePresence mode="wait" initial={false}>
        {phase !== "open" ? (
          <motion.div
            key="envelope"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -10 }}
            transition={EDITORIAL_TRANSITION}
          >
            <EnvelopeCover card={card} opening={phase === "opening"} onOpen={handleOpenEnvelope} />
          </motion.div>
        ) : (
          <motion.div
            key="card"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={EDITORIAL_TRANSITION}
          >
            <GiftCardContent card={card} token={token ?? ""} onRefresh={() => void query.refetch()} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function GiftLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Đang tải thiệp quà"
      className="mx-auto w-full max-w-2xl px-5 py-12 md:px-10 md:py-16"
    >
      <div className="space-y-4 text-center" aria-hidden="true">
        <div className="skeleton-shimmer mx-auto h-3 w-40 rounded-sm bg-[#EAE1D5]" />
        <div className="skeleton-shimmer mx-auto h-10 w-72 max-w-full rounded-sm bg-[#EAE1D5]" />
        <div className="skeleton-shimmer mx-auto mt-8 h-[280px] w-full max-w-lg rounded-sm bg-[#EAE1D5]" />
        <div className="skeleton-shimmer mx-auto h-11 w-56 rounded-full bg-[#EAE1D5]" />
      </div>
    </div>
  );
}

function GiftNotFound() {
  return (
    <section className="mx-auto w-full max-w-2xl px-6 py-20 text-center md:px-10">
      <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
        SNIDEL · Gift Concierge
      </p>
      <h1 className="mt-3 font-display text-4xl text-[#1F1B1A] italic md:text-5xl">
        Không tìm thấy thiệp quà
      </h1>
      <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#7A6658]">
        Liên kết quà tặng này không tồn tại hoặc đã hết hiệu lực. Hãy kiểm tra lại đường dẫn được
        gửi cho bạn.
      </p>
      <div className="mt-8">
        <Link to="/shop" className={secondaryLinkClass}>
          Quay lại bộ sưu tập
        </Link>
      </div>
    </section>
  );
}

function EnvelopeCover({
  card,
  opening,
  onOpen,
}: {
  card: GiftCard;
  opening: boolean;
  onOpen: () => void;
}) {
  const envelopeEase = "cubic-bezier(0.22, 1, 0.36, 1)";
  const palette = paletteFor(card);
  const isHoliday = card.cardTheme === "1201";

  return (
    <section
      aria-labelledby="gift-envelope-title"
      className="mx-auto w-full max-w-2xl text-center"
    >
      <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
        SNIDEL · Gift Concierge
      </p>
      <h1
        id="gift-envelope-title"
        className="mt-2 font-display text-4xl text-[#1F1B1A] italic md:text-5xl"
      >
        Bạn có một món quà
      </h1>
      <p className="mt-2 text-[13px] leading-relaxed text-[#7A6658]">
        Dành riêng cho <span className="font-medium text-[#1F1B1A]">{card.recipientName}</span> ·
        Từ <span className="font-medium text-[#1F1B1A]">{card.senderName}</span>
      </p>
      <p
        className={`mt-1 text-[10px] font-semibold tracking-[0.2em] uppercase ${palette.accentTextClass}`}
      >
        {isHoliday ? "Thiệp mùa lễ hội · 1201 Holiday" : "Thiệp ngày thường · 1023 My Select"}
      </p>

      <div className="mx-auto mt-8 w-full max-w-lg" style={{ perspective: "1200px" }}>
        <div
          className="relative h-[280px] sm:h-[320px]"
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* Envelope back */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-sm border border-[#D4C9BC] shadow-[0_24px_60px_-32px_rgba(31,27,26,0.35)]"
            style={{ background: palette.envelopeBack }}
          />

          {/* Inner card peeking out when the flap opens */}
          <div
            aria-hidden="true"
            className={`absolute inset-x-6 top-6 bottom-14 z-10 flex flex-col items-center justify-center rounded-sm border px-5 text-center shadow-sm transition-transform duration-700 ${palette.innerCardClass}`}
            style={{
              transform: opening ? "translateY(-30px)" : "translateY(0px)",
              transitionTimingFunction: envelopeEase,
            }}
          >
            <p className="text-[10px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
              SNIDEL · Gift Concierge
            </p>
            <p className="mt-2 font-display text-2xl text-[#1F1B1A] italic sm:text-3xl">
              Gửi {card.recipientName}
            </p>
            <p className="mt-1 text-[11px] tracking-[0.14em] text-[#7A6658] uppercase">
              Từ {card.senderName}
            </p>
          </div>

          {/* Envelope front pocket with V-notch */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-20 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
            style={{
              background: palette.envelopeFront,
              clipPath: "polygon(0 0, 50% 38%, 100% 0, 100% 100%, 0 100%)",
            }}
          />

          {/* Envelope top flap */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 z-30 h-[52%] origin-top transition-transform duration-700"
            style={{
              transform: opening ? "rotateX(-168deg)" : "rotateX(0deg)",
              transitionTimingFunction: envelopeEase,
              clipPath: "polygon(0 0, 100% 0, 50% 100%)",
              background: palette.envelopeFlap,
            }}
          />

          {/* Wax seal */}
          <div
            aria-hidden="true"
            className={`absolute top-[38%] left-1/2 z-40 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border shadow-[0_8px_20px_-10px_rgba(31,27,26,0.5)] transition-opacity duration-300 ${palette.sealClass} ${
              opening ? "opacity-0" : "opacity-100"
            }`}
          >
            <span className="font-display text-2xl italic">S</span>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <Button
          type="button"
          variant="primary"
          onClick={onOpen}
          disabled={opening}
          className="min-w-56"
        >
          <Gift className="h-4 w-4" aria-hidden="true" />
          {opening ? "Đang mở thiệp…" : "Mở thiệp quà tặng"}
        </Button>
      </div>
      <p className={`mt-3 text-[11px] tracking-[0.12em] uppercase ${palette.sealTextClass}`}>
        {opening ? "Món quà đang hiện ra…" : "Nhấn để xem lời nhắn bên trong"}
      </p>
    </section>
  );
}

function GiftCardContent({
  card,
  token,
  onRefresh,
}: {
  card: GiftCard;
  token: string;
  onRefresh: () => void;
}) {
  const [justClaimed, setJustClaimed] = useState(false);
  const claimed = card.status === "CLAIMED" || justClaimed;
  const isPendingPayment = !claimed && card.status === "PENDING_PAYMENT";
  const isExpired = !claimed && card.status === "EXPIRED";
  const isNotReadyYet = !claimed && !isPendingPayment && !isExpired && Boolean(card.notReadyYet);
  const canClaim =
    !claimed &&
    !isPendingPayment &&
    !isExpired &&
    !isNotReadyYet &&
    (card.claimable ??
      (card.status === "PAID_PENDING_CLAIM" || card.status === "PENDING_CLAIM"));

  return (
    <div>
      <header className="text-center">
        <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
          SNIDEL · Gift Concierge
        </p>
        <h1 className="mt-3 font-display text-4xl text-[#1F1B1A] italic md:text-5xl">
          Gửi {card.recipientName},
        </h1>
        <p className="mt-2 text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
          Từ {card.senderName}
        </p>
      </header>

      {card.giftMessage ? (
        <blockquote className="mx-auto mt-7 max-w-2xl border-y border-[#D4C9BC] px-2 py-6 text-center">
          <p className="font-display text-2xl leading-relaxed text-[#1F1B1A] italic md:text-[28px]">
            “{card.giftMessage}”
          </p>
        </blockquote>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-8">
        <GiftProductPanel card={card} />
        <div>
          {claimed ? (
            <ThankYouPanel card={card} />
          ) : isPendingPayment ? (
            <GiftNoticePanel
              icon={<Clock className="h-5 w-5" aria-hidden="true" />}
              eyebrow="Thiệp quà đang chờ xác nhận"
              title="Thiệp quà đang chờ xác nhận thanh toán từ người tặng"
              body="Người gửi cần hoàn tất thanh toán SePay để thiệp quà được kích hoạt. Bạn có thể quay lại liên kết này sau ít phút — không cần làm gì thêm."
              actionLabel="Kiểm tra lại"
              onAction={onRefresh}
            />
          ) : isExpired ? (
            <GiftNoticePanel
              icon={<MailQuestion className="h-5 w-5" aria-hidden="true" />}
              eyebrow="Thiệp quà đã hết hạn"
              title="Thiệp quà đã hết hạn nhận"
              body="Thiệp quà này đã quá thời hạn nhận quà. Vui lòng liên hệ người gửi để biết thêm chi tiết."
            />
          ) : isNotReadyYet ? (
            <GiftNoticePanel
              icon={<Clock className="h-5 w-5" aria-hidden="true" />}
              eyebrow="Món quà đang được gói"
              title="Món quà sẽ mở vào thời điểm đã hẹn"
              body={
                card.expiresAt
                  ? `Người gửi đã hẹn thời điểm mở thiệp. Hãy quay lại liên kết này đúng thời gian để nhận quà trước ngày ${formatDateTimeVN(card.expiresAt)}.`
                  : "Người gửi đã hẹn thời điểm mở thiệp. Hãy quay lại liên kết này đúng thời gian để chọn màu, size và địa chỉ nhận hàng."
              }
              actionLabel="Kiểm tra lại"
              onAction={onRefresh}
            />
          ) : canClaim ? (
            <ClaimForm
              card={card}
              token={token}
              onClaimed={() => setJustClaimed(true)}
              onRefresh={onRefresh}
            />
          ) : (
            <GiftNoticePanel
              icon={<Gift className="h-5 w-5" aria-hidden="true" />}
              eyebrow="Trạng thái thiệp quà"
              title="Thiệp quà chưa thể xác nhận"
              body="Vui lòng thử lại sau hoặc liên hệ người gửi để biết thêm chi tiết."
              actionLabel="Kiểm tra lại"
              onAction={onRefresh}
            />
          )}
        </div>
      </div>

      <div className="mt-10 text-center">
        <Link
          to="/shop"
          className="text-[12px] font-medium tracking-[0.08em] text-[#1F1B1A] underline decoration-[#D4C9BC] underline-offset-4 transition-colors hover:text-[#9E5A69] hover:decoration-[#9E5A69] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
        >
          Khám phá bộ sưu tập SNIDEL
        </Link>
      </div>
    </div>
  );
}

function GiftProductPanel({ card }: { card: GiftCard }) {
  const image = resolveProductImage(card.productSlug, card.primaryImageUrl, card.editionCode);
  return (
    <section aria-label="Món quà" className="border border-[#D4C9BC] bg-[#FAF7F2] p-4">
      <div className="overflow-hidden rounded-sm border border-[#D4C9BC]/70 bg-[#F3EDE4]">
        <img
          src={image}
          alt={card.productName}
          loading="lazy"
          decoding="async"
          className="aspect-[3/4] w-full object-cover"
        />
      </div>
      <p className="mt-4 text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
        Món quà bạn nhận
      </p>
      <h2 className="mt-1 font-display text-2xl leading-snug text-[#1F1B1A] italic">
        {card.productName}
      </h2>
      {card.editionCode ? (
        <p className="mt-2 inline-flex items-center rounded-full border border-[#D4C9BC] bg-[#F3EDE4] px-3 py-1 text-[10px] font-semibold tracking-[0.16em] text-[#7A6658] uppercase">
          Phiên bản {card.editionCode}
        </p>
      ) : null}
      <p className="mt-3 text-[12px] leading-relaxed text-[#7A6658]">
        Bạn tự chọn màu và size yêu thích — món quà đã được người gửi chuẩn bị sẵn cho bạn.
      </p>
    </section>
  );
}

function GiftNoticePanel({
  icon,
  eyebrow,
  title,
  body,
  actionLabel,
  onAction,
}: {
  icon: ReactNode;
  eyebrow: string;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <section
      role="status"
      className="flex h-full flex-col justify-center border border-[#D4C9BC] bg-[#FAF7F2] p-6 sm:p-8"
    >
      <div
        className="flex h-12 w-12 items-center justify-center rounded-full border border-[#D4C9BC] bg-[#F3EDE4] text-[#7A6658]"
        aria-hidden="true"
      >
        {icon}
      </div>
      <p className="mt-4 text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
        {eyebrow}
      </p>
      <h2 className="mt-1.5 font-display text-2xl leading-snug text-[#1F1B1A] italic">
        {title}
      </h2>
      <p className="mt-3 text-[13px] leading-relaxed text-[#7A6658]">{body}</p>
      {actionLabel && onAction ? (
        <div className="mt-5">
          <Button type="button" variant="secondary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

function ThankYouPanel({ card }: { card: GiftCard }) {
  return (
    <section
      role="status"
      aria-labelledby="gift-thankyou-title"
      className="flex h-full flex-col justify-center border border-[#2D6A4F]/30 bg-[#CDE0D5]/50 p-6 sm:p-8"
    >
      <div
        className="flex h-12 w-12 items-center justify-center rounded-full border border-[#2D6A4F]/30 bg-[#FAF7F2] text-[#2D6A4F]"
        aria-hidden="true"
      >
        <Check className="h-5 w-5" />
      </div>
      <p className="mt-4 text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
        Đã xác nhận nhận quà
      </p>
      <h2
        id="gift-thankyou-title"
        className="mt-1.5 font-display text-3xl leading-snug text-[#1F1B1A] italic"
      >
        Cảm ơn {card.recipientName}
      </h2>
      <p className="mt-3 text-[13px] leading-relaxed text-[#1F1B1A]">
        Đơn quà tặng của bạn đã được xác nhận và chuyển sang chuẩn bị giao hàng cho{" "}
        <span className="font-medium">{card.productName}</span>. Chúng tôi sẽ liên hệ qua số điện
        thoại bạn cung cấp khi đơn được gửi đi.
      </p>
      {card.claimedAt ? (
        <p className="mt-3 text-[12px] text-[#7A6658]">
          Thời gian xác nhận: {formatDateTimeVN(card.claimedAt)}
        </p>
      ) : null}
      <div className="mt-6">
        <Link to="/shop" className={secondaryLinkClass}>
          Khám phá bộ sưu tập
        </Link>
      </div>
    </section>
  );
}

interface ColorGroup {
  key: string;
  colorName: string;
  colorHex?: string | null;
  variants: GiftVariant[];
}

function groupInStockVariants(variants: GiftVariant[]): ColorGroup[] {
  const map = new Map<string, ColorGroup>();
  for (const variant of variants) {
    if (variant.stock <= 0) continue;
    const key = `${variant.colorName.toLocaleLowerCase("vi")}|${variant.colorHex ?? ""}`;
    const existing = map.get(key);
    if (existing) {
      existing.variants.push(variant);
    } else {
      map.set(key, {
        key,
        colorName: variant.colorName,
        colorHex: variant.colorHex ?? null,
        variants: [variant],
      });
    }
  }
  return [...map.values()];
}

interface ClaimErrors {
  variantId?: string;
  recipientPhone?: string;
  shippingAddress?: string;
}

function ClaimForm({
  card,
  token,
  onClaimed,
  onRefresh,
}: {
  card: GiftCard;
  token: string;
  onClaimed: () => void;
  onRefresh: () => void;
}) {
  const mutation = useClaimGiftMutation(token);
  const groups = useMemo(
    () => groupInStockVariants(card.availableVariants),
    [card.availableVariants],
  );

  const [colorKey, setColorKey] = useState<string | null>(() => groups[0]?.key ?? null);
  const [variantId, setVariantId] = useState<number | null>(
    () => groups[0]?.variants[0]?.id ?? null,
  );
  const [recipientPhone, setRecipientPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [errors, setErrors] = useState<ClaimErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const activeGroup = groups.find((group) => group.key === colorKey) ?? groups[0] ?? null;
  const selectedVariant =
    activeGroup?.variants.find((variant) => variant.id === variantId) ??
    activeGroup?.variants[0] ??
    null;

  function selectColor(group: ColorGroup) {
    setColorKey(group.key);
    setVariantId(group.variants[0]?.id ?? null);
    setErrors((prev) => (prev.variantId ? { ...prev, variantId: undefined } : prev));
  }

  function selectVariant(variant: GiftVariant) {
    if (variant.stock <= 0) return;
    setVariantId(variant.id);
    setErrors((prev) => (prev.variantId ? { ...prev, variantId: undefined } : prev));
  }

  function validate(): boolean {
    const next: ClaimErrors = {};
    const phone = recipientPhone.trim();
    const normalizedPhone = phone.replace(/[\s.-]/g, "");
    const address = shippingAddress.trim();

    if (!selectedVariant) {
      next.variantId = "Vui lòng chọn màu và size.";
    }
    if (!normalizedPhone) {
      next.recipientPhone = "Vui lòng nhập số điện thoại nhận hàng.";
    } else if (!/^(0|\+84)\d{9}$/.test(normalizedPhone)) {
      next.recipientPhone = "Số điện thoại chưa hợp lệ. Ví dụ: 0912 345 678.";
    }
    if (!address) {
      next.shippingAddress = "Vui lòng nhập địa chỉ nhận hàng.";
    } else if (address.length < 10) {
      next.shippingAddress =
        "Vui lòng nhập địa chỉ chi tiết (số nhà, đường, phường/xã, quận/huyện, tỉnh/thành).";
    } else if (address.length > 500) {
      next.shippingAddress = "Địa chỉ tối đa 500 ký tự.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    if (!validate() || !selectedVariant) return;
    try {
      await mutation.mutateAsync({
        variantId: selectedVariant.id,
        recipientPhone: recipientPhone.trim(),
        shippingAddress: shippingAddress.trim(),
      });
      onClaimed();
    } catch (caught) {
      if (isApiError(caught)) {
        if (caught.status === 409) {
          if (caught.code === "GIFT_ALREADY_CLAIMED") {
            setSubmitError("Thiệp quà này đã được xác nhận trước đó.");
          } else if (caught.code === "GIFT_NOT_PAID") {
            setSubmitError("Thiệp quà đang chờ xác nhận thanh toán từ người tặng.");
          } else if (caught.code === "GIFT_NOT_READY_YET") {
            setSubmitError("Món quà chưa đến thời điểm mở thiệp. Vui lòng quay lại sau.");
          } else if (caught.code === "GIFT_EXPIRED") {
            setSubmitError("Thiệp quà đã hết hạn nhận.");
          } else if (caught.code === "VARIANT_OUT_OF_STOCK") {
            setSubmitError("Mẫu hoặc size bạn chọn vừa hết hàng. Vui lòng chọn lại.");
          } else {
            setSubmitError(caught.detail);
          }
          onRefresh();
          return;
        }
        if (caught.status === 400) {
          if (caught.errors) {
            setErrors({
              variantId: caught.errors.variantId,
              recipientPhone: caught.errors.recipientPhone,
              shippingAddress: caught.errors.shippingAddress,
            });
          }
          setSubmitError(caught.detail);
          return;
        }
        setSubmitError(caught.detail || "Không thể xác nhận nhận quà lúc này. Vui lòng thử lại.");
        return;
      }
      setSubmitError("Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.");
    }
  }

  return (
    <section
      aria-labelledby="gift-claim-title"
      className="border border-[#D4C9BC] bg-[#FAF7F2] p-5 sm:p-6"
    >
      <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
        <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
        Xác nhận nhận quà
      </p>
      <h2
        id="gift-claim-title"
        className="mt-1.5 font-display text-2xl leading-snug text-[#1F1B1A] italic"
      >
        Chọn màu, size và nơi nhận
      </h2>
      <p className="mt-1.5 text-[12px] leading-relaxed text-[#7A6658]">
        Màu và size bạn chọn sẽ được chuẩn bị riêng cho bạn.
      </p>

      {groups.length === 0 ? (
        <div
          role="status"
          className="mt-5 border border-[#D4C9BC] bg-[#F3EDE4] px-4 py-5 text-[13px] leading-relaxed text-[#1F1B1A]"
        >
          Hiện các mẫu của món quà này đã hết hàng. Vui lòng quay lại sau hoặc liên hệ người gửi.
        </div>
      ) : (
        <form
          className="mt-5 flex flex-col gap-5"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit(event);
          }}
        >
          <fieldset>
            <legend className="text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
              Màu sắc
            </legend>
            <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Chọn màu">
              {groups.map((group) => {
                const selected = activeGroup?.key === group.key;
                return (
                  <button
                    key={group.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => selectColor(group)}
                    disabled={mutation.isPending}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] disabled:cursor-not-allowed disabled:opacity-50 ${
                      selected
                        ? "border-[#1F1B1A] bg-[#F3EDE4] text-[#1F1B1A]"
                        : "border-[#D4C9BC] bg-white text-[#7A6658] hover:border-[#7A6658]"
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-[#D4C9BC]"
                      style={{ backgroundColor: group.colorHex ?? "#D4C9BC" }}
                      aria-hidden="true"
                    />
                    <span>{group.colorName}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <div className="flex items-baseline justify-between gap-3">
              <legend className="text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
                Size
              </legend>
              {selectedVariant ? (
                <span className="text-[11px] text-[#7A6658]">
                  {selectedVariant.stock <= 3
                    ? `Chỉ còn ${selectedVariant.stock} sản phẩm`
                    : `Còn ${selectedVariant.stock} sản phẩm`}
                </span>
              ) : null}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Chọn size">
              {(activeGroup?.variants ?? []).map((variant) => {
                const selected = selectedVariant?.id === variant.id;
                const outOfStock = variant.stock <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    aria-pressed={selected}
                    disabled={outOfStock || mutation.isPending}
                    onClick={() => selectVariant(variant)}
                    className={`inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full border px-4 text-[12px] font-semibold tracking-[0.08em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] disabled:cursor-not-allowed disabled:opacity-40 ${
                      selected
                        ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                        : "border-[#D4C9BC] bg-white text-[#1F1B1A] hover:border-[#1F1B1A]"
                    }`}
                  >
                    {variant.size}
                  </button>
                );
              })}
            </div>
            {errors.variantId ? (
              <p role="alert" className="mt-2 text-xs text-[#9F2D37]">
                {errors.variantId}
              </p>
            ) : null}
          </fieldset>

          <Field label="Số điện thoại nhận hàng" required error={errors.recipientPhone}>
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={recipientPhone}
              onChange={(event) => {
                setRecipientPhone(event.target.value);
                setErrors((prev) =>
                  prev.recipientPhone ? { ...prev, recipientPhone: undefined } : prev,
                );
              }}
              maxLength={20}
              placeholder="0912 345 678"
              disabled={mutation.isPending}
            />
          </Field>

          <Field label="Địa chỉ nhận hàng" required error={errors.shippingAddress}>
            <textarea
              rows={3}
              value={shippingAddress}
              onChange={(event) => {
                setShippingAddress(event.target.value);
                setErrors((prev) =>
                  prev.shippingAddress ? { ...prev, shippingAddress: undefined } : prev,
                );
              }}
              maxLength={500}
              placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
              disabled={mutation.isPending}
              className="w-full rounded-sm border border-[#D4C9BC] bg-white px-3.5 py-2.5 text-sm text-[#1F1B1A] placeholder:text-[#7A6658]/70 transition-colors duration-200 focus:border-[#1F1B1A] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[#9F2D37]"
            />
          </Field>

          {submitError ? (
            <p role="alert" className="text-sm leading-relaxed text-[#9F2D37]">
              {submitError}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={mutation.isPending}
            disabled={!selectedVariant}
          >
            Xác nhận nhận quà
          </Button>
          <p className="text-center text-[11px] leading-relaxed text-[#7A6658]">
            Thông tin giao hàng chỉ dùng để SNIDEL gửi món quà đến bạn.
          </p>
        </form>
      )}
    </section>
  );
}
