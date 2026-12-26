"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useSearchParams } from "@/lib/router-compat";
import {
  AlertCircle,
  Check,
  Download,
  ImagePlus,
  Info,
  Sparkles,
  Wand2,
} from "lucide-react";
import { Badge, Button, StateView } from "@/components/ui";
import { resolveProductImage, useProductsQuery } from "@/features/catalog";
import {
  buildPassportUrl,
  resolveEdition,
  type EditionMeta,
} from "@/features/passport/passportMeta";
import { encodeQrMatrix } from "@/features/passport/qrEncoder";
import { apiClient } from "@/lib/apiClient";
import { formatVnd } from "@/lib/format";
import { showToast } from "@/lib/toastStore";
import { isApiError } from "@/types/problemDetail";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const COVER_WIDTH = 1080;
const COVER_HEIGHT = 1350;
const COVER_IVORY = "#FAF7F2";
const COVER_CREAM = "#F3EDE4";
const COVER_GREIGE = "#D4C9BC";
const COVER_MOCHA = "#7A6658";
const COVER_CHARCOAL = "#1F1B1A";
const SERIF_STACK = "'Cormorant Garamond', Georgia, serif";
const SANS_STACK = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif";

type TryOnPhase = "idle" | "submitting" | "done" | "fallback";

interface Notice {
  kind: "info" | "error";
  title: string;
  message: string;
}

interface TryOnResponse {
  status?: "GENERATED" | "FALLBACK_EDITORIAL" | string;
  resultImageDataUrl?: string | null;
  stylingCaption?: string | null;
  productName?: string | null;
  editionCode?: string | null;
  resultImageUrl?: string | null;
  imageUrl?: string | null;
  imageBase64?: string | null;
}

interface CoverRenderInput {
  personImage: HTMLImageElement;
  productImage: HTMLImageElement | null;
  productName: string;
  productCategory: string;
  productPrice: number;
  edition: EditionMeta;
  passportUrl: string;
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function extractTryOnImage(response: TryOnResponse | null | undefined): string | null {
  if (!response) return null;
  if (
    typeof response.resultImageDataUrl === "string" &&
    response.resultImageDataUrl.trim()
  ) {
    return response.resultImageDataUrl.trim();
  }
  if (typeof response.resultImageUrl === "string" && response.resultImageUrl.trim()) {
    return response.resultImageUrl.trim();
  }
  if (typeof response.imageUrl === "string" && response.imageUrl.trim()) {
    return response.imageUrl.trim();
  }
  if (typeof response.imageBase64 === "string" && response.imageBase64.trim()) {
    const raw = response.imageBase64.trim();
    return raw.startsWith("data:") ? raw : `data:image/png;base64,${raw}`;
  }
  return null;
}

function loadImage(src: string, crossOrigin?: "anonymous"): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (crossOrigin) image.crossOrigin = crossOrigin;
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image failed to load"));
    image.src = src;
  });
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  focusY = 0.5,
) {
  const naturalWidth = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;
  if (naturalWidth === 0 || naturalHeight === 0) return;
  const scale = Math.max(width / naturalWidth, height / naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (naturalWidth - sourceWidth) / 2;
  const sourceY = (naturalHeight - sourceHeight) * focusY;
  ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: "left" | "right" | "center" = "left",
) {
  const chars = [...text];
  const widths = chars.map((char) => ctx.measureText(char).width);
  const total =
    widths.reduce((sum, width) => sum + width, 0) + tracking * Math.max(chars.length - 1, 0);
  let cursor = align === "right" ? x - total : align === "center" ? x - total / 2 : x;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  chars.forEach((char, index) => {
    ctx.fillText(char, cursor, y);
    cursor += widths[index] + tracking;
  });
}

function fitWithEllipsis(ctx: CanvasRenderingContext2D, line: string, maxWidth: number): string {
  if (ctx.measureText(line).width <= maxWidth) return line;
  let trimmed = line;
  while (trimmed.length > 0 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function wrapWordLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  const visible = lines.slice(0, maxLines);
  visible[visible.length - 1] = fitWithEllipsis(ctx, visible[visible.length - 1], maxWidth);
  return visible;
}

function wrapCharLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  let current = "";
  for (const char of text) {
    if (current && ctx.measureText(current + char).width > maxWidth) {
      lines.push(current);
      current = char;
      if (lines.length === maxLines) break;
    } else {
      current += char;
    }
  }
  if (lines.length < maxLines && current) lines.push(current);
  if (lines.length === maxLines && lines.join("").length < text.length) {
    lines[lines.length - 1] = fitWithEllipsis(ctx, lines[lines.length - 1], maxWidth);
  }
  return lines;
}

function drawQrOnCanvas(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
) {
  const matrix = encodeQrMatrix(value);
  // 4-module quiet zone keeps the code scannable on the printed cover.
  const total = matrix.length + 8;
  const cell = size / total;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = COVER_CHARCOAL;
  matrix.forEach((row, rowIndex) => {
    row.forEach((on, colIndex) => {
      if (!on) return;
      ctx.fillRect(
        x + (colIndex + 4) * cell,
        y + (rowIndex + 4) * cell,
        cell + 0.25,
        cell + 0.25,
      );
    });
  });
}

function drawMagazineCover(canvas: HTMLCanvasElement, input: CoverRenderInput) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { edition } = input;
  ctx.save();
  ctx.clearRect(0, 0, COVER_WIDTH, COVER_HEIGHT);

  // Paper background + editorial frame
  ctx.fillStyle = COVER_IVORY;
  ctx.fillRect(0, 0, COVER_WIDTH, COVER_HEIGHT);
  ctx.strokeStyle = COVER_GREIGE;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(32.75, 32.75, COVER_WIDTH - 65.5, COVER_HEIGHT - 65.5);
  ctx.fillStyle = edition.accent;
  ctx.fillRect(32, 32, COVER_WIDTH - 64, 8);

  // Masthead meta line
  ctx.fillStyle = COVER_MOCHA;
  ctx.font = `600 21px ${SANS_STACK}`;
  drawTrackedText(ctx, edition.shortLabel, 72, 104, 4);
  ctx.font = `600 16px ${SANS_STACK}`;
  drawTrackedText(ctx, "SNIDEL × ASA & RUKA", COVER_WIDTH - 72, 104, 3.5, "right");

  // Serif masthead + issue title
  ctx.fillStyle = COVER_CHARCOAL;
  ctx.font = `500 116px ${SERIF_STACK}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("SNIDEL", 66, 222);

  ctx.fillStyle = COVER_MOCHA;
  ctx.font = `italic 500 44px ${SERIF_STACK}`;
  ctx.textAlign = "right";
  ctx.fillText(edition.issueTitle, COVER_WIDTH - 72, 190);

  ctx.font = `600 15px ${SANS_STACK}`;
  drawTrackedText(
    ctx,
    `ISSUE ${edition.code} · ${edition.season}`,
    COVER_WIDTH - 72,
    224,
    3.5,
    "right",
  );

  ctx.strokeStyle = COVER_GREIGE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(72, 250);
  ctx.lineTo(COVER_WIDTH - 72, 250);
  ctx.stroke();

  // Portrait photo panel
  const photoX = 72;
  const photoY = 276;
  const photoW = 612;
  const photoH = 780;
  ctx.save();
  ctx.beginPath();
  ctx.rect(photoX, photoY, photoW, photoH);
  ctx.clip();
  ctx.fillStyle = COVER_CREAM;
  ctx.fillRect(photoX, photoY, photoW, photoH);
  drawCoverImage(ctx, input.personImage, photoX, photoY, photoW, photoH, 0.5);
  ctx.restore();
  ctx.strokeStyle = COVER_GREIGE;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(photoX + 0.75, photoY + 0.75, photoW - 1.5, photoH - 1.5);

  // Right column: product card
  const colX = 712;
  const colW = 296;
  ctx.fillStyle = COVER_MOCHA;
  ctx.font = `600 14px ${SANS_STACK}`;
  drawTrackedText(ctx, "THE LOOK", colX, 292, 3.5);

  const cardY = 308;
  const cardH = 390;
  ctx.save();
  ctx.beginPath();
  ctx.rect(colX, cardY, colW, cardH);
  ctx.clip();
  ctx.fillStyle = COVER_CREAM;
  ctx.fillRect(colX, cardY, colW, cardH);
  if (input.productImage) {
    drawCoverImage(ctx, input.productImage, colX, cardY, colW, cardH, 0.5);
  } else {
    ctx.fillStyle = COVER_IVORY;
    ctx.fillRect(colX, cardY, colW, cardH);
    ctx.fillStyle = COVER_MOCHA;
    ctx.font = `italic 500 44px ${SERIF_STACK}`;
    ctx.textAlign = "center";
    ctx.fillText("SNIDEL", colX + colW / 2, cardY + 176);
    ctx.font = `600 12px ${SANS_STACK}`;
    drawTrackedText(ctx, "THE LOOK", colX + colW / 2, cardY + 210, 3, "center");
  }
  ctx.restore();
  ctx.strokeStyle = COVER_GREIGE;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(colX + 0.75, cardY + 0.75, colW - 1.5, cardH - 1.5);

  // Product name + price + category
  let cursorY = cardY + cardH + 46;
  ctx.fillStyle = COVER_CHARCOAL;
  ctx.font = `italic 500 29px ${SERIF_STACK}`;
  ctx.textAlign = "left";
  const nameLines = wrapWordLines(ctx, input.productName, colW, 3);
  for (const line of nameLines) {
    ctx.fillText(line, colX, cursorY);
    cursorY += 34;
  }

  ctx.font = `600 21px ${SANS_STACK}`;
  ctx.fillText(formatVnd(input.productPrice), colX, cursorY + 4);
  cursorY += 36;

  ctx.fillStyle = COVER_MOCHA;
  ctx.font = `600 13px ${SANS_STACK}`;
  drawTrackedText(ctx, input.productCategory.toUpperCase(), colX, cursorY, 2.5);

  const accentY = Math.max(cursorY + 42, 936);
  ctx.fillStyle = edition.accent;
  ctx.fillRect(colX, accentY, 44, 5);
  ctx.fillStyle = COVER_MOCHA;
  ctx.font = `500 15px ${SANS_STACK}`;
  ctx.textAlign = "left";
  const collectionLines = wrapWordLines(
    ctx,
    `Từ bộ sưu tập ${edition.name} · ${edition.season}`,
    colW,
    2,
  );
  collectionLines.forEach((line, index) => {
    ctx.fillText(line, colX, accentY + 32 + index * 22);
  });

  // Bottom rule
  ctx.strokeStyle = COVER_GREIGE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(72, 1088);
  ctx.lineTo(COVER_WIDTH - 72, 1088);
  ctx.stroke();

  // Passport footer block
  const bottomMaxWidth = COVER_WIDTH - 72 - 72 - 164;
  ctx.fillStyle = COVER_MOCHA;
  ctx.font = `600 14px ${SANS_STACK}`;
  drawTrackedText(ctx, "DIGITAL PRODUCT PASSPORT", 72, 1126, 3.5);

  ctx.fillStyle = COVER_CHARCOAL;
  ctx.font = `500 20px ${SANS_STACK}`;
  ctx.textAlign = "left";
  const urlLines = wrapCharLines(ctx, input.passportUrl, bottomMaxWidth, 2);
  urlLines.forEach((line, index) => {
    ctx.fillText(line, 72, 1162 + index * 28);
  });

  ctx.fillStyle = COVER_MOCHA;
  ctx.font = `italic 500 22px ${SERIF_STACK}`;
  ctx.fillText(
    fitWithEllipsis(ctx, `${input.productName} · ${edition.shortLabel}`, bottomMaxWidth),
    72,
    1238,
  );

  // QR visual
  const qrSize = 132;
  const qrX = COVER_WIDTH - 72 - qrSize;
  const qrY = 1104;
  drawQrOnCanvas(ctx, input.passportUrl, qrX, qrY, qrSize);
  ctx.fillStyle = COVER_MOCHA;
  ctx.font = `600 11px ${SANS_STACK}`;
  drawTrackedText(ctx, "SCAN · PASSPORT", qrX + qrSize / 2, qrY + qrSize + 22, 2, "center");

  // Bottom footer line
  ctx.fillStyle = COVER_MOCHA;
  ctx.font = `600 12px ${SANS_STACK}`;
  drawTrackedText(ctx, `SNIDEL × BABYMONSTER · ${edition.season}`, 72, 1296, 2.5);
  drawTrackedText(
    ctx,
    `ISSUE ${edition.code} · ${edition.name}`,
    COVER_WIDTH - 72,
    1296,
    2.5,
    "right",
  );

  ctx.restore();
}

function StepLabel({ step, title }: { step: string; title: string }) {
  return (
    <div className="flex items-baseline gap-3 border-b border-[#D4C9BC]/70 pb-2">
      <span className="font-display text-xl leading-none text-[#7A6658] italic tabular-nums">
        {step}
      </span>
      <h2 className="text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
        {title}
      </h2>
    </div>
  );
}

export default function TryOnStudioPage() {
  const [searchParams] = useSearchParams();
  const presetSlug = searchParams.get("product");

  const productsQuery = useProductsQuery({ size: 24 });
  const products = productsQuery.data?.items ?? [];

  const [personFile, setPersonFile] = useState<File | null>(null);
  const [personPreviewUrl, setPersonPreviewUrl] = useState<string | null>(null);
  const [selectedSlug, setSelectedSlug] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [phase, setPhase] = useState<TryOnPhase>("idle");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [tryOnImageUrl, setTryOnImageUrl] = useState<string | null>(null);
  const [stylingCaption, setStylingCaption] = useState<string | null>(null);
  const [coverReady, setCoverReady] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const selectedProduct = products.find((item) => item.slug === selectedSlug) ?? null;
  const selectedEdition = selectedProduct ? resolveEdition(selectedProduct) : null;
  const canRenderCover = Boolean(personPreviewUrl && selectedProduct);

  useEffect(() => {
    const items = productsQuery.data?.items;
    if (!items || items.length === 0) return;
    setSelectedSlug((current) => {
      if (current && items.some((item) => item.slug === current)) return current;
      if (presetSlug && items.some((item) => item.slug === presetSlug)) return presetSlug;
      return items[0].slug;
    });
  }, [productsQuery.data, presetSlug]);

  useEffect(() => {
    if (!personFile) {
      setPersonPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(personFile);
    setPersonPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [personFile]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !personPreviewUrl || !selectedProduct) {
      setCoverReady(false);
      setCoverError(null);
      return;
    }
    let cancelled = false;
    const previewUrl = personPreviewUrl;
    const product = selectedProduct;
    const edition = resolveEdition(product);
    const productImageSrc = resolveProductImage(
      product.slug,
      product.primaryImageUrl,
      edition.code,
    );
    const passportUrl = buildPassportUrl(product.slug);

    setCoverReady(false);
    setCoverError(null);

    async function renderCover() {
      try {
        const personImage = await loadImage(previewUrl);
        const productImage = await loadImage(productImageSrc, "anonymous").catch(() => null);
        if (document.fonts?.ready) {
          await document.fonts.ready.catch(() => undefined);
        }
        if (cancelled || !canvas) return;
        drawMagazineCover(canvas, {
          personImage,
          productImage,
          productName: product.name,
          productCategory: product.categoryName,
          productPrice: product.basePrice,
          edition,
          passportUrl,
        });
        setCoverReady(true);
      } catch {
        if (!cancelled) {
          setCoverReady(false);
          setCoverError(
            "Không đọc được ảnh đã chọn để dựng bìa tạp chí. Vui lòng thử ảnh JPG, PNG hoặc WEBP khác.",
          );
        }
      }
    }

    void renderCover();
    return () => {
      cancelled = true;
    };
  }, [personPreviewUrl, selectedProduct]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0] ?? null;
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setFileError("Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP.");
      input.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFileError("Ảnh vượt quá 5 MB. Vui lòng chọn ảnh nhỏ hơn.");
      input.value = "";
      return;
    }
    setFileError(null);
    setNotice(null);
    setTryOnImageUrl(null);
    setStylingCaption(null);
    setPhase("idle");
    setPersonFile(file);
  }

  function handleSelectProduct(slug: string) {
    setSelectedSlug(slug);
    setNotice(null);
    setTryOnImageUrl(null);
    setStylingCaption(null);
    setPhase("idle");
  }

  async function handleTryOn() {
    if (!personFile || !selectedProduct) return;
    setPhase("submitting");
    setNotice(null);
    setTryOnImageUrl(null);
    setStylingCaption(null);
    const edition = resolveEdition(selectedProduct);
    const formData = new FormData();
    formData.append("personImage", personFile);
    formData.append("productSlug", selectedProduct.slug);
    formData.append("editionCode", edition.code);
    try {
      const response = await apiClient.post<TryOnResponse>("/api/v1/try-on", formData, {
        skipAuth: true,
      });
      const resultUrl = extractTryOnImage(response);
      const caption =
        typeof response.stylingCaption === "string" && response.stylingCaption.trim()
          ? response.stylingCaption.trim()
          : null;
      if (resultUrl) {
        setTryOnImageUrl(resultUrl);
        setStylingCaption(caption);
        setPhase("done");
        showToast({ kind: "success", title: "Đã tạo ảnh thử đồ AI" });
      } else {
        setPhase("fallback");
        setNotice({
          kind: "info",
          title: "Phòng thử đồ AI chưa trả về ảnh kết quả",
          message:
            caption ??
            "Hệ thống đã nhận yêu cầu nhưng chưa có ảnh thử đồ. Bạn vẫn có thể tạo Bìa tạp chí cá nhân bên dưới với ảnh và sản phẩm đã chọn.",
        });
      }
    } catch (error) {
      const notConfigured =
        isApiError(error) &&
        (error.code === "TRYON_NOT_CONFIGURED" || error.status === 503);
      setPhase("fallback");
      setNotice(
        notConfigured
          ? {
              kind: "info",
              title: "Phòng thử đồ AI chưa được bật",
              message:
                "Tính năng thử đồ AI chưa được cấu hình trên hệ thống. Bạn vẫn có thể tự tạo Bìa tạp chí cá nhân bên dưới với ảnh và sản phẩm đã chọn.",
            }
          : {
              kind: "error",
              title: "Chưa thể tạo ảnh thử đồ AI",
              message: `${
                isApiError(error)
                  ? error.detail
                  : "Không thể kết nối máy chủ lúc này."
              } Bạn vẫn có thể tạo Bìa tạp chí cá nhân bên dưới với ảnh và sản phẩm đã chọn.`,
            },
      );
    }
  }

  async function handleDownloadCover() {
    const canvas = canvasRef.current;
    if (!canvas || !selectedProduct || !coverReady || exporting) return;
    setExporting(true);
    try {
      const blob = await canvasToPngBlob(canvas);
      if (!blob) throw new Error("Canvas export failed");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `snidel-bia-tap-chi-${selectedProduct.slug}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast({ kind: "success", title: "Đã tải bìa tạp chí PNG" });
    } catch {
      showToast({
        kind: "error",
        title: "Không thể xuất bìa tạp chí",
        description:
          "Trình duyệt chưa cho phép xuất ảnh. Vui lòng thử ảnh khác hoặc tải lại trang.",
      });
    } finally {
      setExporting(false);
    }
  }

  const downloadLabel = exporting
    ? "Đang xuất ảnh…"
    : canRenderCover && !coverReady && !coverError
      ? "Đang dựng bìa…"
      : "Tải bìa tạp chí PNG";

  return (
    <div className="bg-[#FAF7F2] text-[#1F1B1A]">
      <div className="mx-auto w-full max-w-7xl px-6 py-12 md:px-10 md:py-16 lg:px-14">
        <header className="max-w-3xl">
          <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
            Try-On Studio · SNIDEL × ASA &amp; RUKA
          </p>
          <h1 className="mt-4 font-display text-5xl leading-[1.04] text-[#1F1B1A] italic md:text-6xl">
            Phòng thử đồ &amp; Bìa tạp chí
          </h1>
          <p className="mt-4 text-sm leading-7 text-[#7A6658]">
            Tải ảnh toàn thân, chọn một thiết kế từ bộ sưu tập để thử đồ cùng AI — hoặc tự
            sáng tạo Bìa tạp chí cá nhân ngay trên trình duyệt.
          </p>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
          <div className="flex flex-col gap-9">
            <section aria-label="Tải ảnh toàn thân" className="flex flex-col gap-3">
              <StepLabel step="01" title="Ảnh toàn thân của bạn" />
              <label
                htmlFor="tryon-person-image"
                className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-sm border border-dashed border-[#D4C9BC] bg-[#F3EDE4]/50 px-5 py-8 text-center transition-colors hover:border-[#7A6658] hover:bg-[#F3EDE4] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1F1B1A]"
              >
                <ImagePlus className="h-6 w-6 text-[#7A6658]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#1F1B1A]">
                  {personFile ? "Chọn ảnh khác" : "Tải ảnh toàn thân lên"}
                </span>
                <span className="text-xs text-[#7A6658]">
                  JPG, PNG hoặc WEBP · tối đa 5 MB
                </span>
                <input
                  id="tryon-person-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={handleFileChange}
                />
              </label>
              {fileError ? (
                <p role="alert" className="text-sm leading-relaxed text-[#9F2D37]">
                  {fileError}
                </p>
              ) : null}
              {personPreviewUrl ? (
                <div className="flex items-center gap-4 rounded-sm border border-[#D4C9BC]/70 bg-[#FAF7F2] p-3">
                  <img
                    src={personPreviewUrl}
                    alt="Ảnh toàn thân đã tải lên"
                    className="h-20 w-16 rounded-sm bg-[#F3EDE4] object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#1F1B1A]">
                      {personFile?.name}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#7A6658]">
                      {formatFileSize(personFile?.size ?? 0)} · Ảnh chỉ được gửi lên máy chủ khi
                      bạn bấm “Thử đồ với AI”.
                    </p>
                  </div>
                </div>
              ) : null}
            </section>

            <section aria-label="Chọn sản phẩm runway" className="flex flex-col gap-3">
              <StepLabel step="02" title="Chọn thiết kế runway" />
              {productsQuery.isPending ? (
                <div
                  className="grid grid-cols-2 gap-3 sm:grid-cols-3"
                  aria-busy="true"
                  aria-label="Đang tải danh sách sản phẩm"
                >
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="flex flex-col gap-2" aria-hidden="true">
                      <div className="skeleton-shimmer aspect-[3/4] w-full rounded-sm bg-[#EAE1D5]" />
                      <div className="skeleton-shimmer h-3 w-3/4 rounded-sm bg-[#EAE1D5]" />
                    </div>
                  ))}
                </div>
              ) : productsQuery.isError ? (
                <StateView
                  kind="error"
                  title="Không tải được danh sách sản phẩm"
                  message={
                    isApiError(productsQuery.error)
                      ? productsQuery.error.detail
                      : "Đã xảy ra sự cố khi kết nối máy chủ. Bạn có thể thử lại."
                  }
                  actionLabel="Thử lại"
                  onAction={() => void productsQuery.refetch()}
                />
              ) : products.length === 0 ? (
                <StateView
                  kind="empty"
                  title="Chưa có sản phẩm"
                  message="Hiện chưa có thiết kế nào trên sàn diễn để thử đồ."
                />
              ) : (
                <div className="grid max-h-[430px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3">
                  {products.map((item) => {
                    const selected = item.slug === selectedSlug;
                    const edition = resolveEdition(item);
                    const imageSrc = resolveProductImage(
                      item.slug,
                      item.primaryImageUrl,
                      edition.code,
                    );
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectProduct(item.slug)}
                        aria-pressed={selected}
                        className={`group flex flex-col overflow-hidden rounded-sm border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                          selected
                            ? "border-[#1F1B1A] ring-1 ring-[#1F1B1A]"
                            : "border-[#D4C9BC]/70 hover:border-[#7A6658]"
                        }`}
                      >
                        <span className="relative block aspect-[3/4] w-full overflow-hidden bg-[#F3EDE4]">
                          <img
                            src={imageSrc}
                            alt={item.name}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                          {selected ? (
                            <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#1F1B1A] text-[#FAF7F2]">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          ) : null}
                        </span>
                        <span className="flex flex-1 flex-col gap-1 bg-[#FAF7F2] px-3 py-2.5">
                          <span className="line-clamp-2 text-xs leading-snug text-[#1F1B1A]">
                            {item.name}
                          </span>
                          <span className="mt-auto text-[10px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">
                            {item.categoryName}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <section aria-label="Thử đồ AI" className="flex flex-col gap-3">
              <StepLabel step="03" title="Thử đồ cùng AI" />
              <Button
                type="button"
                variant="primary"
                fullWidth
                loading={phase === "submitting"}
                disabled={!personFile || !selectedProduct}
                onClick={() => void handleTryOn()}
              >
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                {phase === "submitting" ? "Đang ghép trang phục…" : "Thử đồ với AI"}
              </Button>
              {!personFile || !selectedProduct ? (
                <p className="text-xs leading-relaxed text-[#7A6658]">
                  Vui lòng tải ảnh toàn thân và chọn một thiết kế để bắt đầu.
                </p>
              ) : null}

              {notice ? (
                <div
                  role={notice.kind === "error" ? "alert" : "status"}
                  className="flex gap-3 rounded-sm border border-[#D4C9BC] bg-[#F3EDE4]/70 px-4 py-3.5"
                >
                  {notice.kind === "error" ? (
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#9F2D37]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#7A6658]"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-[#1F1B1A]">{notice.title}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#7A6658]">
                      {notice.message}
                    </p>
                  </div>
                </div>
              ) : null}

              {tryOnImageUrl ? (
                <figure className="overflow-hidden rounded-sm border border-[#D4C9BC] bg-[#F3EDE4]">
                  <img
                    src={tryOnImageUrl}
                    alt={`Ảnh thử đồ AI với ${selectedProduct?.name ?? "sản phẩm đã chọn"}`}
                    className="aspect-[3/4] w-full object-cover"
                  />
                  <figcaption className="border-t border-[#D4C9BC]/70 bg-[#FAF7F2] px-4 py-2.5 text-xs text-[#7A6658]">
                    <p>Kết quả thử đồ AI · {selectedProduct?.name}</p>
                    {stylingCaption ? (
                      <p className="mt-1 font-display text-sm leading-relaxed text-[#1F1B1A] italic">
                        {stylingCaption}
                      </p>
                    ) : null}
                  </figcaption>
                </figure>
              ) : null}
            </section>
          </div>

          <div className="lg:sticky lg:top-28 lg:self-start">
            <section aria-label="Bìa tạp chí cá nhân" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
                    Bìa tạp chí cá nhân
                  </p>
                  <p className="mt-1 text-sm text-[#1F1B1A]">
                    {selectedProduct ? selectedProduct.name : "Chưa chọn thiết kế"}
                  </p>
                </div>
                {selectedEdition ? (
                  <Badge
                    label={selectedEdition.shortLabel}
                    tone={selectedEdition.code === "1201" ? "blush" : "sky"}
                  />
                ) : null}
              </div>

              <div className="snidel-card-shadow rounded-sm border border-[#D4C9BC] bg-white p-3">
                {personPreviewUrl && selectedProduct ? (
                  <canvas
                    ref={canvasRef}
                    width={COVER_WIDTH}
                    height={COVER_HEIGHT}
                    role="img"
                    aria-label={`Xem trước bìa tạp chí cá nhân với sản phẩm ${selectedProduct.name}`}
                    className="block aspect-[4/5] w-full rounded-sm bg-[#F3EDE4]"
                  />
                ) : (
                  <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-3 rounded-sm border border-dashed border-[#D4C9BC] bg-[#F3EDE4]/50 px-6 text-center">
                    <Sparkles className="h-6 w-6 text-[#7A6658]" aria-hidden="true" />
                    <p className="max-w-xs text-sm leading-relaxed text-[#7A6658]">
                      {personPreviewUrl
                        ? "Chọn một thiết kế từ bộ sưu tập để dựng bìa tạp chí."
                        : "Tải ảnh toàn thân và chọn thiết kế để xem trước Bìa tạp chí cá nhân."}
                    </p>
                  </div>
                )}
              </div>

              {coverError ? (
                <p role="alert" className="text-sm leading-relaxed text-[#9F2D37]">
                  {coverError}
                </p>
              ) : null}

              <Button
                type="button"
                variant="primary"
                fullWidth
                loading={exporting}
                disabled={!coverReady || exporting}
                onClick={() => void handleDownloadCover()}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {downloadLabel}
              </Button>
              <p className="text-xs leading-relaxed text-[#7A6658]">
                Bìa tạp chí 4:5 (1080 × 1350 px) được dựng hoàn toàn trên trình duyệt từ ảnh và
                sản phẩm bạn chọn.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
