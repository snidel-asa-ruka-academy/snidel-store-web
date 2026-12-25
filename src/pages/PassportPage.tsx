import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  Camera,
  Check,
  Copy,
  ShieldCheck,
  Shirt,
  Sparkles,
} from "lucide-react";
import { Badge, Button, StateView } from "@/components/ui";
import { getCareGuide } from "@/features/aftersales";
import { resolveProductGallery, resolveProductImage, useProductDetailQuery } from "@/features/catalog";
import {
  buildPassportUrl,
  buildQrMatrix,
  buildQrPath,
  copyToClipboard,
  resolveEdition,
} from "@/features/passport/passportMeta";
import { formatVnd } from "@/lib/format";
import { showToast } from "@/lib/toastStore";
import { isApiError } from "@/types/problemDetail";

const primaryLinkClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#FAF7F2] uppercase transition-colors duration-200 hover:bg-[#7A6658] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]";

const secondaryLinkClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#1F1B1A] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#1F1B1A] uppercase transition-colors duration-200 hover:bg-[#1F1B1A] hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]";

const QR_SIZE = 25;

export default function PassportPage() {
  const { slug } = useParams<{ slug: string }>();
  const query = useProductDetailQuery(slug);
  const product = query.data;

  const [activeImage, setActiveImage] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setActiveImage(0);
    setCopied(false);
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    const previousTitle = document.title;
    document.title = `${product.name} — Digital Product Passport — SNIDEL`;
    return () => {
      document.title = previousTitle;
    };
  }, [product]);

  if (query.isPending) {
    return (
      <div className="bg-[#FAF7F2] text-[#1F1B1A]">
        <div
          className="mx-auto w-full max-w-7xl px-6 py-12 md:px-10 md:py-16 lg:px-14"
          aria-busy="true"
          aria-label="Đang tải Digital Product Passport"
        >
          <div className="skeleton-shimmer h-3 w-48 rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer mt-4 h-14 w-96 max-w-full rounded-sm bg-[#EAE1D5]" />
          <div className="skeleton-shimmer mt-3 h-4 w-56 rounded-sm bg-[#EAE1D5]" />
          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
            <div className="skeleton-shimmer aspect-[3/4] w-full rounded-sm bg-[#EAE1D5]" />
            <div className="flex flex-col gap-4">
              <div className="skeleton-shimmer h-36 w-full rounded-sm bg-[#EAE1D5]" />
              <div className="skeleton-shimmer h-44 w-full rounded-sm bg-[#EAE1D5]" />
              <div className="skeleton-shimmer h-24 w-full rounded-sm bg-[#EAE1D5]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (query.isError) {
    const notFound = isApiError(query.error) && query.error.status === 404;
    return (
      <div className="bg-[#FAF7F2] text-[#1F1B1A]">
        <div className="mx-auto w-full max-w-2xl px-6 py-20 md:px-10">
          {notFound ? (
            <div
              role="status"
              className="flex flex-col items-center gap-3 rounded-sm border border-[#D4C9BC]/70 bg-[#FAF7F2] px-6 py-12 text-center"
            >
              <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
                Digital Product Passport · 404
              </p>
              <h1 className="font-display text-4xl text-[#1F1B1A] italic">
                Không tìm thấy hộ chiếu sản phẩm
              </h1>
              <p className="max-w-sm text-sm leading-relaxed text-[#7A6658]">
                Sản phẩm này có thể đã ngừng kinh doanh hoặc đường dẫn chưa đúng. Hãy thử tìm
                thiết kế khác trong bộ sưu tập.
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-3">
                <Link to="/shop" className={secondaryLinkClass}>
                  Khám phá sản phẩm
                </Link>
                <Link to="/lookup" className={secondaryLinkClass}>
                  Tra cứu đơn
                </Link>
              </div>
            </div>
          ) : (
            <StateView
              kind="error"
              title="Không tải được Digital Product Passport"
              message={
                isApiError(query.error)
                  ? query.error.detail
                  : "Đã xảy ra sự cố khi kết nối máy chủ. Bạn có thể thử lại."
              }
              actionLabel="Thử lại"
              onAction={() => void query.refetch()}
            />
          )}
        </div>
      </div>
    );
  }

  if (!product) return null;

  const edition = resolveEdition({
    editionCode: product.editionCode,
    slug: product.slug,
    name: product.name,
    primaryImageUrl: product.images[0]?.imageUrl,
  });
  const careGuide = getCareGuide(product.name);
  const passportUrl = buildPassportUrl(product.slug);
  const pairingNote = product.stylingNote?.trim() || edition.pairingNote;
  const gallery = resolveProductGallery(product.slug, product.images, edition.code);
  const activeIdx = Math.min(activeImage, Math.max(gallery.length - 1, 0));
  const activePhoto = gallery[activeIdx];
  const photoSrc =
    activePhoto?.src ??
    resolveProductImage(product.slug, product.images[0]?.imageUrl, edition.code);
  const photoAlt = activePhoto?.altText || product.name;
  const qrMatrix = buildQrMatrix(passportUrl, QR_SIZE);
  const qrPath = buildQrPath(qrMatrix);

  const passportRows = [
    { label: "Edition", value: edition.shortLabel },
    { label: "Danh mục", value: product.category.name },
    { label: "Chất liệu", value: careGuide.materialLabel },
    { label: "Mã sản phẩm", value: product.slug },
  ];

  async function handleCopy() {
    const ok = await copyToClipboard(passportUrl);
    if (ok) {
      setCopied(true);
      showToast({ kind: "success", title: "Đã sao chép link hộ chiếu sản phẩm" });
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      showToast({
        kind: "error",
        title: "Không thể sao chép link",
        description: "Bạn hãy bôi đen và sao chép đường dẫn hộ chiếu bên trên.",
      });
    }
  }

  return (
    <div className="bg-[#FAF7F2] text-[#1F1B1A]">
      <div className="mx-auto w-full max-w-7xl px-6 py-10 md:px-10 md:py-14 lg:px-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase transition-colors hover:text-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Cửa hàng
          </Link>
          <span className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
            Digital Product Passport
          </span>
        </div>

        <header className="mt-8 flex flex-wrap items-end justify-between gap-6 border-b border-[#D4C9BC] pb-6">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
              Hộ chiếu sản phẩm số · SNIDEL × ASA &amp; RUKA
            </p>
            <h1 className="mt-3 max-w-3xl font-display text-5xl leading-[1.04] text-[#1F1B1A] italic md:text-6xl">
              {product.name}
            </h1>
            <p className="mt-3 text-sm text-[#7A6658]">
              {product.category.name}
              <span aria-hidden="true"> · </span>
              {edition.issueTitle}
            </p>
            {product.description ? (
              <p className="mt-4 max-w-2xl text-sm leading-7 text-[#7A6658]">
                {product.description}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col items-start gap-2 md:items-end">
            <Badge
              label={edition.shortLabel}
              tone={edition.code === "1201" ? "blush" : "sky"}
            />
            <span className="text-sm font-semibold text-[#1F1B1A] tabular-nums">
              {formatVnd(product.basePrice)}
            </span>
          </div>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
          <section aria-label="Ảnh sản phẩm">
            <figure className="relative overflow-hidden rounded-sm border border-[#D4C9BC]/70 bg-[#F3EDE4]">
              <img
                src={photoSrc}
                alt={photoAlt}
                className="aspect-[3/4] w-full object-cover"
              />
              <figcaption className="absolute bottom-3 left-3 rounded-full bg-[#FAF7F2]/90 px-3 py-1 text-[10px] font-semibold tracking-[0.16em] text-[#7A6658] uppercase backdrop-blur-sm">
                Provenance · {edition.shortLabel}
              </figcaption>
            </figure>

            {gallery.length > 1 ? (
              <div className="mt-3 flex gap-2" role="group" aria-label="Chọn ảnh sản phẩm">
                {gallery.map((item, index) => {
                  const selected = index === activeIdx;
                  return (
                    <button
                      key={`${item.src}-${index}`}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      aria-label={`Xem ảnh ${index + 1} của ${product.name}`}
                      aria-pressed={selected}
                      className={`w-16 shrink-0 overflow-hidden rounded-sm border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                        selected
                          ? "border-[#1F1B1A] ring-1 ring-[#1F1B1A]"
                          : "border-[#D4C9BC]/70 hover:border-[#7A6658]"
                      }`}
                    >
                      <img
                        src={item.src}
                        alt=""
                        className="aspect-[3/4] w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            ) : null}
          </section>

          <div className="flex flex-col gap-8">
            <section
              aria-label="Thông tin hộ chiếu sản phẩm"
              className="border border-[#D4C9BC] bg-[#FAF7F2] p-5 md:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
                    Provenance
                  </p>
                  <p className="mt-2 font-display text-2xl text-[#1F1B1A] italic">
                    {edition.name}
                  </p>
                  <p className="mt-1 text-xs text-[#7A6658]">
                    {edition.issueTitle} · {edition.season}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-center gap-1.5">
                  <svg
                    viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
                    role="img"
                    aria-label={`Mã QR minh hoạ hộ chiếu sản phẩm ${product.slug}`}
                    className="h-20 w-20 rounded-sm border border-[#D4C9BC]/70 bg-white p-1"
                  >
                    <rect width={QR_SIZE} height={QR_SIZE} fill="#FFFFFF" />
                    <path d={qrPath} fill="#1F1B1A" />
                  </svg>
                  <span className="text-[9px] font-semibold tracking-[0.16em] text-[#7A6658] uppercase">
                    Passport QR
                  </span>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-[#D4C9BC]/70 pt-4 sm:grid-cols-2">
                {passportRows.map((row) => (
                  <div key={row.label}>
                    <dt className="text-[10px] font-semibold tracking-[0.16em] text-[#7A6658] uppercase">
                      {row.label}
                    </dt>
                    <dd className="mt-0.5 text-sm break-words text-[#1F1B1A]">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section
              aria-label="Hướng dẫn bảo quản"
              className="border border-[#D4C9BC] bg-[#F3EDE4]/60 p-5 md:p-6"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#7A6658]" aria-hidden="true" />
                <h2 className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
                  Hướng dẫn bảo quản
                </h2>
                <span className="ml-auto text-xs font-medium text-[#1F1B1A]">
                  {careGuide.materialLabel}
                </span>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-[#7A6658]">
                Gợi ý chăm sóc theo chất liệu để món đồ giữ phom và màu lâu hơn.
              </p>
              <ol className="mt-4 flex flex-col gap-3">
                {careGuide.steps.map((step, index) => (
                  <li
                    key={step}
                    className="flex gap-3 text-[13px] leading-relaxed text-[#1F1B1A]"
                  >
                    <span className="font-display text-lg leading-none text-[#7A6658] tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section
              aria-label="Gợi ý phối đồ"
              className="border-l-2 pl-5"
              style={{ borderColor: edition.accent }}
            >
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
                Quick pairing note
              </p>
              <p className="mt-2 font-display text-2xl leading-snug text-[#1F1B1A] italic">
                {pairingNote}
              </p>
              <Link
                to={`/shop?editionCode=${edition.code}`}
                className="mt-3 inline-block text-[12px] font-medium text-[#1F1B1A] underline underline-offset-4 transition-colors hover:text-[#7A6658] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                Khám phá thêm trong {edition.shortLabel}
              </Link>
            </section>

            <section aria-label="Chia sẻ hộ chiếu" className="flex flex-col gap-3">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
                Link hộ chiếu sản phẩm
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                <div className="flex min-h-11 min-w-0 flex-1 items-center rounded-sm border border-[#D4C9BC] bg-[#F3EDE4]/60 px-4 py-2.5 text-xs text-[#1F1B1A]">
                  <span className="truncate" title={passportUrl}>
                    {passportUrl}
                  </span>
                </div>
                <Button type="button" variant="primary" onClick={() => void handleCopy()}>
                  {copied ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                  {copied ? "Đã sao chép" : "Sao chép link"}
                </Button>
              </div>
            </section>

            <div className="flex flex-wrap gap-3 border-t border-[#D4C9BC] pt-6">
              <Link to={`/products/${product.slug}`} className={primaryLinkClass}>
                <Shirt className="h-4 w-4" aria-hidden="true" />
                Xem sản phẩm
              </Link>
              <Link to="/lookup" className={secondaryLinkClass}>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Đổi size / Bảo hành
              </Link>
              <Link
                to={`/try-on?product=${encodeURIComponent(product.slug)}`}
                className={secondaryLinkClass}
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                Tạo bìa tạp chí
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
