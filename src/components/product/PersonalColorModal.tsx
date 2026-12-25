"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type RefObject } from "react";
import {
  Camera,
  Columns2,
  Download,
  ImagePlus,
  Lock,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { Button, EditorialDialog } from "@/components/ui";
import {
  SEASONAL_PRESET_SWATCHES,
  classifyPersonalColor,
  getVariantColorSwatches,
  hexToRgba,
  type ColorSwatch,
} from "@/features/catalog/personalColor";
import type { ProductDetail } from "@/types/api";

type InputMode = "camera" | "upload";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export interface PersonalColorModalProps {
  product: ProductDetail;
  selectedColorName?: string | null;
}

export function PersonalColorModal({ product, selectedColorName }: PersonalColorModalProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="group inline-flex items-center gap-1.5 text-[12px] font-medium tracking-[0.08em] text-[#1F1B1A] underline decoration-[#D4C9BC] underline-offset-4 transition-colors hover:text-[#9E5A69] hover:decoration-[#9E5A69] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
      >
        <Sparkles
          className="h-3.5 w-3.5 shrink-0 text-[#7A6658] transition-colors group-hover:text-[#9E5A69]"
          aria-hidden="true"
        />
        <span>Ướm màu hợp da</span>
      </button>
      <EditorialDialog
        open={open}
        onClose={() => setOpen(false)}
        triggerRef={triggerRef}
        variant="modal-center"
        label="Ướm màu hợp da"
        className="max-w-4xl!"
      >
        {open ? (
          <PersonalColorContent
            product={product}
            selectedColorName={selectedColorName}
            onClose={() => setOpen(false)}
          />
        ) : null}
      </EditorialDialog>
    </>
  );
}

function swatchKey(swatch: ColorSwatch): string {
  return `${swatch.colorName.toLocaleLowerCase("vi")}|${swatch.colorHex}`;
}

function fabricStyle(hex: string, sheenOn: boolean) {
  return {
    background: `linear-gradient(145deg, ${hexToRgba(hex, 0.5)} 0%, ${hexToRgba(hex, 0.16)} 46%, #F3EDE4 100%)`,
    boxShadow: `0 24px 48px -32px ${hexToRgba(hex, 0.72)}, inset 0 0 0 1px ${hexToRgba(hex, 0.4)}`,
    ...(sheenOn
      ? {
          backgroundImage: `linear-gradient(118deg, ${hexToRgba(hex, 0.42)} 0%, rgba(255,255,255,0.42) 48%, ${hexToRgba(hex, 0.2)} 100%), linear-gradient(145deg, ${hexToRgba(hex, 0.5)}, #F3EDE4)`,
        }
      : {}),
  };
}

interface DrapeArchProps {
  swatch: ColorSwatch;
  inputMode: InputMode;
  uploadUrl: string | null;
  cameraStream: MediaStream | null;
  sheenOn: boolean;
  caption?: string;
  videoRef?: RefObject<HTMLVideoElement | null>;
  onCameraFrameReady?: () => void;
}

function DrapeArch({
  swatch,
  inputMode,
  uploadUrl,
  cameraStream,
  sheenOn,
  caption,
  videoRef,
  onCameraFrameReady,
}: DrapeArchProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const activeVideoRef = videoRef ?? localVideoRef;

  useEffect(() => {
    const video = activeVideoRef.current;
    if (!video) return;
    if (inputMode === "camera" && cameraStream) {
      video.srcObject = cameraStream;
      void video.play().catch(() => undefined);
    }
    return () => {
      video.srcObject = null;
    };
  }, [activeVideoRef, cameraStream, inputMode]);

  const hasFrame = inputMode === "camera" ? Boolean(cameraStream) : Boolean(uploadUrl);

  return (
    <div className="min-w-0">
      <div
        className="relative rounded-[26px] p-2.5 transition-all duration-300 sm:p-3.5"
        style={fabricStyle(swatch.colorHex, sheenOn)}
      >
        <div
          className="relative aspect-[3/4] w-full overflow-hidden rounded-t-[999px] rounded-b-[18px] border-[5px] border-[#FAF7F2] bg-[#F3EDE4]"
          style={{
            boxShadow: `0 0 0 1.5px ${hexToRgba(swatch.colorHex, 0.6)}, inset 0 0 36px ${hexToRgba(swatch.colorHex, 0.32)}`,
          }}
        >
          {inputMode === "camera" ? (
            <video
              ref={activeVideoRef}
              autoPlay
              playsInline
              muted
              onLoadedData={onCameraFrameReady}
              aria-label="Xem trước qua camera"
              className={`h-full w-full scale-x-[-1] object-cover ${hasFrame ? "block" : "hidden"}`}
            />
          ) : uploadUrl ? (
            <img
              src={uploadUrl}
              alt="Ảnh chân dung để ướm màu"
              className="h-full w-full scale-x-[-1] object-cover"
            />
          ) : null}
          {!hasFrame ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-full border border-[#D4C9BC] bg-[#FAF7F2]/80 text-[#7A6658]"
                aria-hidden="true"
              >
                <Sparkles className="h-5 w-5" />
              </div>
              <p className="font-display text-xl italic text-[#1F1B1A]">
                Chưa có ảnh ướm màu
              </p>
              <p className="text-[12px] leading-relaxed text-[#7A6658]">
                Bật camera hoặc tải ảnh chân dung để nhìn sắc màu vải trên làn da của bạn.
              </p>
            </div>
          ) : null}
          {sheenOn ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(118deg,transparent_34%,rgba(255,255,255,0.26)_50%,transparent_66%)]"
            />
          ) : null}
        </div>
        {sheenOn ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[26px] bg-[linear-gradient(118deg,transparent_30%,rgba(255,255,255,0.24)_48%,transparent_66%)]"
          />
        ) : null}
      </div>
      {caption ? (
        <p className="mt-2.5 text-center text-[11px] font-medium tracking-[0.12em] text-[#7A6658] uppercase">
          {caption}
        </p>
      ) : null}
    </div>
  );
}

interface PersonalColorContentProps {
  product: ProductDetail;
  selectedColorName?: string | null;
  onClose: () => void;
}

function PersonalColorContent({
  product,
  selectedColorName,
  onClose,
}: PersonalColorContentProps) {
  const variantSwatches = useMemo(() => getVariantColorSwatches(product), [product]);
  const allSwatches = useMemo(() => {
    const seen = new Set<string>();
    const list: ColorSwatch[] = [];
    for (const swatch of [...variantSwatches, ...SEASONAL_PRESET_SWATCHES]) {
      const key = swatchKey(swatch);
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(swatch);
    }
    return list;
  }, [variantSwatches]);

  const [activeSwatch, setActiveSwatch] = useState<ColorSwatch>(() => {
    const matched = variantSwatches.find(
      (swatch) =>
        selectedColorName &&
        swatch.colorName.toLocaleLowerCase("vi") ===
          selectedColorName.toLocaleLowerCase("vi"),
    );
    return matched ?? variantSwatches[0] ?? SEASONAL_PRESET_SWATCHES[0];
  });
  const [secondarySwatch, setSecondarySwatch] = useState<ColorSwatch>(() => {
    const initial = variantSwatches.find(
      (swatch) =>
        selectedColorName &&
        swatch.colorName.toLocaleLowerCase("vi") ===
          selectedColorName.toLocaleLowerCase("vi"),
    );
    return (
      variantSwatches.find(
        (swatch) => swatchKey(swatch) !== swatchKey(initial ?? variantSwatches[0]),
      ) ?? SEASONAL_PRESET_SWATCHES.find(
        (swatch) => swatchKey(swatch) !== swatchKey(initial ?? variantSwatches[0]),
      ) ?? SEASONAL_PRESET_SWATCHES[0]
    );
  });

  const canCompare = variantSwatches.length >= 2;
  const [compareMode, setCompareMode] = useState(false);
  const [sheenOn, setSheenOn] = useState(true);
  const [inputMode, setInputMode] = useState<InputMode>("upload");
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraAttempt, setCameraAttempt] = useState(0);
  const [uploadUrl, setUploadUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const primaryVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (inputMode !== "camera") {
      setCameraStream(null);
      setCameraReady(false);
      return;
    }

    let cancelled = false;
    setCameraError(null);
    setCameraReady(false);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraStream(null);

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "Trình duyệt không hỗ trợ camera hoặc trang chưa được mở bằng HTTPS.",
        );
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        setCameraStream(stream);
      } catch (caught) {
        if (cancelled) return;
        const name = caught instanceof DOMException ? caught.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setCameraError(
            "Bạn đã từ chối quyền camera. Hãy bật quyền trong trình duyệt rồi nhấn «Thử lại».",
          );
        } else if (
          name === "NotFoundError" ||
          name === "DevicesNotFoundError" ||
          name === "OverconstrainedError"
        ) {
          setCameraError(
            "Không tìm thấy camera trên thiết bị này. Bạn có thể tải ảnh chân dung để ướm màu.",
          );
        } else {
          setCameraError("Không lấy được luồng camera. Vui lòng thử lại hoặc dùng ảnh chân dung.");
        }
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCameraStream(null);
    };
  }, [inputMode, cameraAttempt]);

  const hint = classifyPersonalColor(activeSwatch.colorHex);
  const secondaryHint = classifyPersonalColor(secondarySwatch.colorHex);
  const activePreset = SEASONAL_PRESET_SWATCHES.find(
    (preset) => swatchKey(preset) === swatchKey(activeSwatch),
  );
  const hasFrame = inputMode === "camera" ? cameraReady : Boolean(uploadUrl);

  function selectActiveSwatch(swatch: ColorSwatch) {
    setActiveSwatch(swatch);
    if (swatchKey(secondarySwatch) === swatchKey(swatch)) {
      const next = allSwatches.find((item) => swatchKey(item) !== swatchKey(swatch));
      if (next) setSecondarySwatch(next);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setUploadError("Chỉ hỗ trợ ảnh định dạng JPEG, PNG hoặc WEBP.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError("Ảnh vượt quá 5 MB. Vui lòng chọn ảnh nhỏ hơn.");
      return;
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const nextUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextUrl;
    setUploadUrl(nextUrl);
    setUploadError(null);
  }

  async function resolveExportSource(): Promise<HTMLImageElement | HTMLVideoElement | null> {
    if (inputMode === "camera") {
      const video = primaryVideoRef.current;
      return video && video.readyState >= 2 ? video : null;
    }
    if (!uploadUrl) return null;
    return await new Promise<HTMLImageElement | null>((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = uploadUrl;
    });
  }

  async function handleExportPng() {
    if (!hasFrame || exporting) return;
    setExportError(null);
    setExporting(true);
    try {
      const source = await resolveExportSource();
      if (!source) {
        setExportError("Chưa có khung hình để xuất ảnh. Vui lòng thử lại.");
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1080;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setExportError("Không thể xuất ảnh lúc này. Vui lòng thử lại.");
        return;
      }

      ctx.fillStyle = "#FAF7F2";
      ctx.fillRect(0, 0, 1080, 1080);
      const wash = ctx.createRadialGradient(540, 420, 40, 540, 420, 720);
      wash.addColorStop(0, hexToRgba(activeSwatch.colorHex, 0.26));
      wash.addColorStop(1, "rgba(250, 247, 242, 0)");
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, 1080, 1080);

      ctx.fillStyle = "#7A6658";
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("SNIDEL · PERSONAL COLOR", 72, 88);
      ctx.fillStyle = "#1F1B1A";
      ctx.font = 'italic 52px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(fitCanvasText(ctx, product.name, 936), 72, 152);

      const frames = compareMode
        ? [
            { swatch: activeSwatch, x: 96, y: 205, w: 432, h: 604 },
            { swatch: secondarySwatch, x: 552, y: 205, w: 432, h: 604 },
          ]
        : [{ swatch: activeSwatch, x: 265, y: 205, w: 550, h: 670 }];

      for (const frame of frames) {
        drawDrapeFrame(ctx, source, frame.swatch.colorHex, frame.x, frame.y, frame.w, frame.h, sheenOn);
        ctx.fillStyle = "#7A6658";
        ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(
          fitCanvasText(ctx, frame.swatch.colorName, frame.w),
          frame.x + frame.w / 2,
          frames.length > 1 ? 852 : 914,
        );
        ctx.textAlign = "left";
      }

      ctx.fillStyle = "#1F1B1A";
      ctx.font = 'italic 38px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(fitCanvasText(ctx, hint.labelVi, 680), 72, 976);
      ctx.fillStyle = "#7A6658";
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        `${hint.season} · ${activeSwatch.colorName}`,
        72,
        1010,
      );
      ctx.font = '400 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("Xử lý 100% trên thiết bị — ảnh không được gửi lên máy chủ.", 72, 1042);

      await new Promise<void>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error("Canvas export failed"));
            return;
          }
          const downloadUrl = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = downloadUrl;
          link.download = `${product.slug || "snidel"}-uom-mau.png`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
          resolve();
        }, "image/png");
      });
    } catch {
      setExportError("Không thể xuất ảnh lúc này. Vui lòng thử lại.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="max-h-[92dvh] overflow-y-auto p-5 sm:p-7">
      <header className="flex items-start justify-between gap-4 border-b border-[#D4C9BC] pb-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
            SNIDEL · Personal Color
          </p>
          <h2 className="mt-1.5 font-display text-3xl text-[#1F1B1A] italic sm:text-4xl">
            Ướm màu hợp da
          </h2>
          <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-[#7A6658]">
            Đặt sắc vải thật của {product.name} cạnh làn da bạn và khám phá nhóm màu hợp nhất.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng cửa sổ ướm màu"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D4C9BC] text-[#7A6658] transition-colors hover:border-[#1F1B1A] hover:text-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Nguồn ảnh">
            <button
              type="button"
              aria-pressed={inputMode === "camera"}
              onClick={() => setInputMode("camera")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                inputMode === "camera"
                  ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                  : "border-[#D4C9BC] bg-[#FAF7F2] text-[#1F1B1A] hover:border-[#1F1B1A]"
              }`}
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              Camera trực tiếp
            </button>
            <button
              type="button"
              aria-pressed={inputMode === "upload"}
              onClick={() => setInputMode("upload")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                inputMode === "upload"
                  ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                  : "border-[#D4C9BC] bg-[#FAF7F2] text-[#1F1B1A] hover:border-[#1F1B1A]"
              }`}
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              Tải ảnh chân dung
            </button>
          </div>

          {inputMode === "upload" ? (
            <div className="mt-3">
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[#D4C9BC] bg-[#F3EDE4] px-4 py-2 text-[12px] font-medium text-[#1F1B1A] transition-colors hover:border-[#7A6658] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1F1B1A]">
                <ImagePlus className="h-3.5 w-3.5 text-[#7A6658]" aria-hidden="true" />
                {uploadUrl ? "Đổi ảnh chân dung" : "Chọn ảnh từ thiết bị"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              <p className="mt-1.5 text-[11px] text-[#7A6658]">
                JPEG, PNG hoặc WEBP · tối đa 5 MB · ảnh chỉ xem trên trình duyệt của bạn.
              </p>
            </div>
          ) : cameraError ? (
            <div role="alert" className="mt-3 border border-[#D4C9BC] bg-[#F3EDE4] p-3.5">
              <p className="text-[12px] leading-relaxed text-[#1F1B1A]">{cameraError}</p>
              <button
                type="button"
                onClick={() => setCameraAttempt((attempt) => attempt + 1)}
                className="mt-2 cursor-pointer text-[12px] font-semibold text-[#7A6658] underline underline-offset-4 hover:text-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                Thử lại
              </button>
            </div>
          ) : null}

          {uploadError || exportError ? (
            <p role="alert" className="mt-2 text-[12px] leading-relaxed text-[#9F2D37]">
              {uploadError ?? exportError}
            </p>
          ) : null}

          <div className="mt-4 flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
              Khung vải ướm màu
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={sheenOn}
                onClick={() => setSheenOn((on) => !on)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                  sheenOn
                    ? "border-[#7A6658] bg-[#F3EDE4] text-[#1F1B1A]"
                    : "border-[#D4C9BC] bg-[#FAF7F2] text-[#7A6658] hover:border-[#7A6658]"
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                Ánh lụa
              </button>
              {canCompare ? (
                <button
                  type="button"
                  aria-pressed={compareMode}
                  onClick={() => setCompareMode((on) => !on)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                    compareMode
                      ? "border-[#7A6658] bg-[#F3EDE4] text-[#1F1B1A]"
                      : "border-[#D4C9BC] bg-[#FAF7F2] text-[#7A6658] hover:border-[#7A6658]"
                  }`}
                >
                  <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                  So sánh 2 màu
                </button>
              ) : null}
            </div>
          </div>

          <div className={`mt-3 ${compareMode ? "grid grid-cols-2 gap-2.5 sm:gap-3" : "mx-auto max-w-[340px]"}`}>
            <DrapeArch
              swatch={activeSwatch}
              inputMode={inputMode}
              uploadUrl={uploadUrl}
              cameraStream={cameraStream}
              sheenOn={sheenOn}
              caption={compareMode ? activeSwatch.colorName : undefined}
              videoRef={primaryVideoRef}
              onCameraFrameReady={() => setCameraReady(true)}
            />
            {compareMode ? (
              <DrapeArch
                swatch={secondarySwatch}
                inputMode={inputMode}
                uploadUrl={uploadUrl}
                cameraStream={cameraStream}
                sheenOn={sheenOn}
                caption={secondarySwatch.colorName}
              />
            ) : null}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <fieldset>
            <legend className="text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
              {variantSwatches.length >= 2
                ? "Màu vải của sản phẩm"
                : "Chọn tông màu để ướm"}
            </legend>
            {variantSwatches.length < 2 ? (
              <p className="mt-1 text-[11px] text-[#7A6658]">
                Sản phẩm chỉ có 1 màu — thêm 4 tông kinh điển để bạn đối chiếu.
              </p>
            ) : null}
            <div className="mt-2.5 flex flex-wrap gap-2">
              {(variantSwatches.length >= 2 ? variantSwatches : allSwatches).map((swatch) => {
                const selected = swatchKey(swatch) === swatchKey(activeSwatch);
                return (
                  <button
                    key={swatchKey(swatch)}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => selectActiveSwatch(swatch)}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                      selected
                        ? "border-[#1F1B1A] bg-[#F3EDE4] text-[#1F1B1A]"
                        : "border-[#D4C9BC] bg-[#FAF7F2] text-[#7A6658] hover:border-[#7A6658]"
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-[#D4C9BC]"
                      style={{ backgroundColor: swatch.colorHex }}
                      aria-hidden="true"
                    />
                    <span>{swatch.colorName}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {compareMode ? (
            <fieldset>
              <legend className="text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
                Màu đối chiếu
              </legend>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {allSwatches
                  .filter((swatch) => swatchKey(swatch) !== swatchKey(activeSwatch))
                  .map((swatch) => {
                    const selected = swatchKey(swatch) === swatchKey(secondarySwatch);
                    return (
                      <button
                        key={swatchKey(swatch)}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSecondarySwatch(swatch)}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                          selected
                            ? "border-[#1F1B1A] bg-[#F3EDE4] text-[#1F1B1A]"
                            : "border-[#D4C9BC] bg-[#FAF7F2] text-[#7A6658] hover:border-[#7A6658]"
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-[#D4C9BC]"
                          style={{ backgroundColor: swatch.colorHex }}
                          aria-hidden="true"
                        />
                        <span>{swatch.colorName}</span>
                      </button>
                    );
                  })}
              </div>
            </fieldset>
          ) : null}

          <section
            aria-labelledby="personal-color-season-title"
            className="border border-[#D4C9BC] bg-[#F3EDE4] p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
                Gợi ý Personal Color
              </p>
              <span
                className="h-5 w-5 shrink-0 rounded-full border border-[#D4C9BC]"
                style={{ backgroundColor: activeSwatch.colorHex }}
                aria-hidden="true"
              />
            </div>
            <h3
              id="personal-color-season-title"
              className="mt-1.5 font-display text-2xl italic text-[#1F1B1A]"
            >
              {hint.labelVi}
            </h3>
            <p className="mt-0.5 text-[11px] font-semibold tracking-[0.14em] text-[#7A6658] uppercase">
              {hint.season} · {activeSwatch.colorName}
            </p>
            <p className="mt-3 text-[12px] leading-relaxed text-[#1F1B1A]">
              {hint.undertoneNote}
            </p>
            <p className="mt-2 text-[12px] leading-relaxed text-[#7A6658]">{hint.bestForTip}</p>
            {activePreset ? (
              <p className="mt-2 border-t border-[#D4C9BC]/70 pt-2 text-[11px] italic leading-relaxed text-[#7A6658]">
                {activePreset.editorialNote}
              </p>
            ) : null}
            {compareMode ? (
              <p className="mt-3 border-t border-[#D4C9BC]/70 pt-2 text-[12px] leading-relaxed text-[#7A6658]">
                Đối chiếu: <span className="font-medium text-[#1F1B1A]">{secondarySwatch.colorName}</span>{" "}
                · {secondaryHint.season} — {secondaryHint.labelVi}
              </p>
            ) : null}
          </section>

          <fieldset>
            <legend className="text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
              Đối chiếu tông kinh điển SNIDEL
            </legend>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SEASONAL_PRESET_SWATCHES.map((preset) => {
                const selected = swatchKey(preset) === swatchKey(activeSwatch);
                return (
                  <button
                    key={preset.colorName}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => selectActiveSwatch(preset)}
                    className={`cursor-pointer rounded-sm border p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] ${
                      selected
                        ? "border-[#1F1B1A] bg-[#F3EDE4]"
                        : "border-[#D4C9BC] bg-[#FAF7F2] hover:border-[#7A6658]"
                    }`}
                  >
                    <span
                      className="block h-7 w-full rounded-sm border border-[#D4C9BC]/70"
                      style={{ backgroundColor: preset.colorHex }}
                      aria-hidden="true"
                    />
                    <span className="mt-1.5 block text-[11px] font-semibold text-[#1F1B1A]">
                      {preset.colorName}
                    </span>
                    <span className="block text-[10px] text-[#7A6658]">{preset.hint.season}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex items-start gap-2 border border-[#D4C9BC]/70 bg-[#FAF7F2] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#7A6658]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7A6658]" aria-hidden="true" />
            <span>Xử lý 100% trên thiết bị — ảnh không được gửi lên máy chủ.</span>
          </div>

          <Button
            type="button"
            variant="primary"
            fullWidth
            disabled={!hasFrame}
            loading={exporting}
            onClick={() => void handleExportPng()}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Tải ảnh ướm màu PNG
          </Button>
        </div>
      </div>
    </div>
  );
}

function fitCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}…`;
}

function drawDrapeFrame(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement,
  colorHex: string,
  x: number,
  y: number,
  w: number,
  h: number,
  sheenOn: boolean,
) {
  const fabric = ctx.createLinearGradient(x, y, x + w, y + h);
  fabric.addColorStop(0, hexToRgba(colorHex, 0.52));
  fabric.addColorStop(0.5, hexToRgba(colorHex, 0.18));
  fabric.addColorStop(1, "#F3EDE4");
  ctx.fillStyle = fabric;
  ctx.fillRect(x, y, w, h);

  const inset = 22;
  const archX = x + inset;
  const archY = y + inset;
  const archW = w - inset * 2;
  const archH = h - inset * 2;

  ctx.save();
  traceArch(ctx, archX, archY, archW, archH);
  ctx.clip();
  ctx.fillStyle = "#F3EDE4";
  ctx.fillRect(archX, archY, archW, archH);
  drawCoverMirrored(ctx, source, archX, archY, archW, archH);
  if (sheenOn) {
    const sheen = ctx.createLinearGradient(archX, archY, archX + archW, archY + archH);
    sheen.addColorStop(0.32, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(0.5, "rgba(255, 255, 255, 0.22)");
    sheen.addColorStop(0.68, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(archX, archY, archW, archH);
  }
  ctx.restore();

  traceArch(ctx, archX, archY, archW, archH);
  ctx.strokeStyle = "#FAF7F2";
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.strokeStyle = hexToRgba(colorHex, 0.7);
  ctx.lineWidth = 3;
  ctx.stroke();
}

function traceArch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const radius = Math.min(w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x, y + radius);
  ctx.arc(x + w / 2, y + radius, radius, Math.PI, 0);
  ctx.lineTo(x + w, y + h - 20);
  ctx.quadraticCurveTo(x + w, y + h, x + w - 20, y + h);
  ctx.lineTo(x + 20, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - 20);
  ctx.closePath();
}

function drawCoverMirrored(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const sourceWidth = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const sourceHeight = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!sourceWidth || !sourceHeight) return;
  const scale = Math.max(w / sourceWidth, h / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  const dx = x + (w - drawWidth) / 2;
  const dy = y + (h - drawHeight) / 2;
  ctx.save();
  ctx.translate(x + w / 2, 0);
  ctx.scale(-1, 1);
  ctx.translate(-(x + w / 2), 0);
  ctx.drawImage(source, dx, dy, drawWidth, drawHeight);
  ctx.restore();
}
