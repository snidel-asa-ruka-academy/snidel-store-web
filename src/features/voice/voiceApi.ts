import { ApiError, type ProblemDetail } from "@/types/problemDetail";
import { getFirebaseIdToken } from "@/lib/firebase";
import { getRecentViewedSlugs } from "@/features/catalog/recentViewed";
import type {
  VoiceAction,
  VoiceComparisonCard,
  VoiceComparisonItem,
  VoiceFilterCatalogAction,
  VoiceHistoryMessage,
  VoiceOutfitCard,
  VoiceOutfitItem,
  VoiceOutfitItemVariant,
  VoiceProductCard,
  VoiceStatusResponse,
  VoiceStreamCallbacks,
  VoiceStreamResult,
  VoiceTurnResult,
} from "./types";

const baseUrl = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://snidel-store-api.onrender.com"
).replace(/\/+$/, "");

export function decodeVoiceHeader(raw: string | null): string {
  if (raw === null) return "";
  try {
    return decodeURIComponent(raw.replace(/\+/g, "%20"));
  } catch {
    return raw.replace(/\+/g, " ");
  }
}

export function trimVoiceHistory(
  messages: VoiceHistoryMessage[],
  maxItems = 6,
): VoiceHistoryMessage[] {
  return messages.slice(-Math.max(0, maxItems));
}

interface VoiceRequestOptions {
  history: VoiceHistoryMessage[];
  editionCode?: string;
  signal?: AbortSignal;
}

function fallbackProblem(status: number, retryAfterSeconds?: number): ProblemDetail {
  return {
    status,
    title: status === 503 ? "Dịch vụ chưa sẵn sàng" : "Yêu cầu không thành công",
    detail:
      status === 429
        ? `Bạn đã gửi hơi nhiều yêu cầu. Vui lòng thử lại sau${retryAfterSeconds ? ` ${retryAfterSeconds} giây` : ""}.`
        : status === 503
          ? "Trợ lý giọng nói hiện chưa được cấu hình đầy đủ."
          : "Không thể xử lý yêu cầu. Vui lòng thử lại.",
    retryAfterSeconds,
  };
}

async function throwVoiceError(response: Response): Promise<never> {
  let raw: unknown;
  try {
    raw = await response.json();
  } catch {
    raw = null;
  }
  const record =
    typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const retryHeader = Number(response.headers.get("Retry-After"));
  const retryAfterSeconds =
    typeof record.retryAfterSeconds === "number"
      ? record.retryAfterSeconds
      : Number.isFinite(retryHeader) && retryHeader > 0
        ? retryHeader
        : undefined;
  const fallback = fallbackProblem(response.status, retryAfterSeconds);
  const problem: ProblemDetail = {
    ...fallback,
    type: typeof record.type === "string" ? record.type : undefined,
    title: typeof record.title === "string" ? record.title : fallback.title,
    status: typeof record.status === "number" ? record.status : response.status,
    detail:
      typeof record.detail === "string" && record.detail.trim()
        ? record.detail
        : fallback.detail,
    code: typeof record.code === "string" ? record.code : undefined,
    retryAfterSeconds,
  };
  throw new ApiError(problem);
}

function parseJsonHeader(raw: string | null): unknown {
  if (!raw) return undefined;
  try {
    return JSON.parse(decodeVoiceHeader(raw));
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalTrimmedString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function parseVoiceProducts(raw: string | null): VoiceProductCard[] | undefined {
  const parsed = parseJsonHeader(raw);
  if (!Array.isArray(parsed)) return undefined;
  const valid = parsed.filter(
    (p): p is VoiceProductCard =>
      typeof p === "object" &&
      p !== null &&
      Number.isFinite((p as VoiceProductCard).id) &&
      typeof (p as VoiceProductCard).name === "string" &&
      !!(p as VoiceProductCard).name &&
      typeof (p as VoiceProductCard).slug === "string" &&
      !!(p as VoiceProductCard).slug &&
      Number.isFinite((p as VoiceProductCard).basePrice) &&
      typeof (p as VoiceProductCard).inStock === "boolean",
  );
  return valid.length ? valid : undefined;
}

export function parseVoiceAction(raw: string | null): VoiceAction | undefined {
  const a = parseJsonHeader(raw);
  if (!isRecord(a)) return undefined;
  const v = a;
  const actionType = optionalTrimmedString(v.type)?.toUpperCase();
  if (actionType === "FILTER_CATALOG") {
    const action: VoiceFilterCatalogAction = { type: "FILTER_CATALOG" };
    const editionCode = optionalTrimmedString(v.editionCode);
    const categorySlug = optionalTrimmedString(v.categorySlug);
    const maxPrice = finiteNumber(v.maxPrice);
    const size = optionalTrimmedString(v.size);
    const sort = optionalTrimmedString(v.sort);
    const searchQuery = optionalTrimmedString(v.searchQuery);
    if (editionCode) action.editionCode = editionCode;
    if (categorySlug) action.categorySlug = categorySlug;
    if (maxPrice !== undefined && maxPrice >= 0) action.maxPrice = maxPrice;
    if (size) action.size = size;
    if (sort) action.sort = sort;
    if (searchQuery) action.searchQuery = searchQuery;
    return action;
  }
  if (typeof v.slug !== "string" || !v.slug || typeof v.productName !== "string" || !v.productName)
    return undefined;
  if (actionType === "OPEN_PRODUCT")
    return { type: "OPEN_PRODUCT", slug: v.slug, productName: v.productName };
  if (actionType !== "ADD_TO_CART") return undefined;
  const unitPrice = v.unitPrice;
  const quantity = v.quantity;
  const availableStock = v.availableStock;
  const hasValidValueDomain =
    typeof unitPrice === "number" &&
    Number.isFinite(unitPrice) &&
    unitPrice > 0 &&
    typeof quantity === "number" &&
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= 20 &&
    typeof availableStock === "number" &&
    Number.isFinite(availableStock) &&
    availableStock >= quantity;
  if (
    !Number.isFinite(v.productId) ||
    !Number.isFinite(v.variantId) ||
    typeof v.sku !== "string" ||
    typeof v.colorName !== "string" ||
    typeof v.size !== "string" ||
    !hasValidValueDomain
  )
    return { type: "OPEN_PRODUCT", slug: v.slug, productName: v.productName };
  return v as unknown as VoiceAction;
}

function parseOutfitVariant(raw: unknown): VoiceOutfitItemVariant | undefined {
  if (!isRecord(raw)) return undefined;
  const variantId = finiteNumber(raw.variantId);
  const sku = optionalTrimmedString(raw.sku);
  const colorName = optionalTrimmedString(raw.colorName);
  const size = optionalTrimmedString(raw.size);
  const price = finiteNumber(raw.price);
  const stock = finiteNumber(raw.stock);
  if (
    variantId === undefined ||
    variantId <= 0 ||
    !sku ||
    !colorName ||
    !size ||
    price === undefined ||
    price < 0 ||
    stock === undefined ||
    stock < 0
  )
    return undefined;
  const variant: VoiceOutfitItemVariant = {
    variantId,
    sku,
    colorName,
    size,
    price,
    stock,
  };
  const colorHex = optionalTrimmedString(raw.colorHex);
  if (colorHex) variant.colorHex = colorHex;
  return variant;
}

function parseOutfitItem(raw: unknown): VoiceOutfitItem | undefined {
  if (!isRecord(raw)) return undefined;
  const productId = finiteNumber(raw.productId);
  const slug = optionalTrimmedString(raw.slug);
  const productName = optionalTrimmedString(raw.productName);
  const basePrice = finiteNumber(raw.basePrice);
  if (
    productId === undefined ||
    productId <= 0 ||
    !slug ||
    !productName ||
    basePrice === undefined ||
    basePrice < 0 ||
    !Array.isArray(raw.variants)
  )
    return undefined;
  const variants = raw.variants
    .map(parseOutfitVariant)
    .filter((variant): variant is VoiceOutfitItemVariant => Boolean(variant));
  if (variants.length === 0) return undefined;
  const requestedSelected = finiteNumber(raw.selectedVariantId);
  const selected =
    variants.find((variant) => variant.variantId === requestedSelected) ??
    variants.find((variant) => variant.stock > 0) ??
    variants[0];
  const item: VoiceOutfitItem = {
    productId,
    slug,
    productName,
    basePrice,
    selectedVariantId: selected.variantId,
    variants,
  };
  const imageUrl = optionalTrimmedString(raw.imageUrl);
  if (imageUrl) item.imageUrl = imageUrl;
  return item;
}

export function parseVoiceOutfit(raw: string | null): VoiceOutfitCard | undefined {
  const parsed = parseJsonHeader(raw);
  const root = Array.isArray(parsed) ? parsed[0] : parsed;
  if (!isRecord(root)) return undefined;
  const title = optionalTrimmedString(root.title);
  if (!title || !Array.isArray(root.items)) return undefined;
  const reason = optionalTrimmedString(root.reason) ?? "";
  const items = root.items
    .map(parseOutfitItem)
    .filter((item): item is VoiceOutfitItem => Boolean(item));
  if (items.length === 0) return undefined;
  return { title, reason, items };
}

function parseComparisonItem(raw: unknown): VoiceComparisonItem | undefined {
  if (!isRecord(raw)) return undefined;
  const slug = optionalTrimmedString(raw.slug);
  const name = optionalTrimmedString(raw.name) ?? optionalTrimmedString(raw.productName);
  const basePrice = finiteNumber(raw.basePrice) ?? finiteNumber(raw.price);
  if (!slug || !name || basePrice === undefined || basePrice < 0 || typeof raw.inStock !== "boolean")
    return undefined;
  const item: VoiceComparisonItem = { slug, name, basePrice, inStock: raw.inStock };
  const editionCode = optionalTrimmedString(raw.editionCode);
  const primaryImageUrl =
    optionalTrimmedString(raw.primaryImageUrl) ?? optionalTrimmedString(raw.imageUrl);
  const highlight = optionalTrimmedString(raw.highlight);
  if (editionCode) item.editionCode = editionCode;
  if (primaryImageUrl) item.primaryImageUrl = primaryImageUrl;
  if (highlight) item.highlight = highlight;
  return item;
}

export function parseVoiceComparison(raw: string | null): VoiceComparisonCard | undefined {
  const parsed = parseJsonHeader(raw);
  const root = Array.isArray(parsed) ? parsed[0] : parsed;
  if (!isRecord(root)) return undefined;
  const title = optionalTrimmedString(root.title);
  if (!title || !Array.isArray(root.items)) return undefined;
  const items = root.items
    .map(parseComparisonItem)
    .filter((item): item is VoiceComparisonItem => Boolean(item));
  if (items.length === 0) return undefined;
  return { title, items };
}

async function buildAuthHeaders(): Promise<Record<string, string>> {
  const token = await getFirebaseIdToken().catch(() => null);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function readVoiceTurn(response: Response): Promise<VoiceTurnResult> {
  if (!response.ok) return throwVoiceError(response);
  const userText = decodeVoiceHeader(response.headers.get("X-User-Text"));
  const replyText = decodeVoiceHeader(response.headers.get("X-Reply-Text"));
  const sttProvider = decodeVoiceHeader(response.headers.get("X-Voice-STT-Provider")) || undefined;
  const products = parseVoiceProducts(response.headers.get("X-Voice-Products"));
  const action = parseVoiceAction(response.headers.get("X-Voice-Action"));
  const outfit = parseVoiceOutfit(response.headers.get("X-Voice-Outfit"));
  const comparison = parseVoiceComparison(response.headers.get("X-Voice-Comparison"));
  return {
    audioBlob: await response.blob(),
    userText,
    replyText,
    sttProvider,
    products,
    action,
    outfit,
    comparison,
  };
}

export async function getVoiceStatus(signal?: AbortSignal): Promise<VoiceStatusResponse> {
  const headers = await buildAuthHeaders();
  const response = await fetch(`${baseUrl}/api/v1/voice/status`, { method: "GET", headers, signal });
  if (!response.ok) return throwVoiceError(response);
  return response.json() as Promise<VoiceStatusResponse>;
}

export async function sendVoiceAudio({
  audioBlob,
  fileName = "voice.webm",
  history,
  editionCode,
  signal,
}: VoiceRequestOptions & { audioBlob: Blob; fileName?: string }): Promise<VoiceTurnResult> {
  const form = new FormData();
  form.append("audio", audioBlob, fileName);
  form.append("history", JSON.stringify(trimVoiceHistory(history)));
  const recentSlugs = getRecentViewedSlugs();
  if (recentSlugs.length > 0) form.append("recentSlugs", JSON.stringify(recentSlugs));
  if (editionCode) form.append("editionCode", editionCode);
  const headers = await buildAuthHeaders();
  const response = await fetch(`${baseUrl}/api/v1/voice/stylist`, {
    method: "POST",
    headers,
    body: form,
    signal,
  });
  return readVoiceTurn(response);
}

export async function sendVoiceText({
  text,
  history,
  editionCode,
  signal,
}: VoiceRequestOptions & { text: string }): Promise<VoiceTurnResult> {
  const recentSlugs = getRecentViewedSlugs();
  const headers = await buildAuthHeaders();
  const response = await fetch(`${baseUrl}/api/v1/voice/chat-tts`, {
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": "application/json",
      Accept: "audio/mpeg, application/problem+json",
    },
    body: JSON.stringify({
      text,
      history: trimVoiceHistory(history),
      ...(editionCode ? { editionCode } : {}),
      ...(recentSlugs.length > 0 ? { recentSlugs } : {}),
    }),
    signal,
  });
  return readVoiceTurn(response);
}

export async function sendVoiceImageStylist({
  image,
  question,
  editionCode,
  signal,
}: {
  image: File;
  question?: string;
  editionCode?: string;
  signal?: AbortSignal;
}): Promise<VoiceTurnResult> {
  const form = new FormData();
  form.append("image", image, image.name || "stylist-image");
  const cleanQuestion = question?.trim();
  if (cleanQuestion) form.append("question", cleanQuestion);
  if (editionCode) form.append("editionCode", editionCode);
  const recentSlugs = getRecentViewedSlugs();
  if (recentSlugs.length > 0) form.append("recentSlugs", JSON.stringify(recentSlugs));
  const headers = await buildAuthHeaders();
  const response = await fetch(`${baseUrl}/api/v1/voice/image-stylist`, {
    method: "POST",
    headers,
    body: form,
    signal,
  });
  return readVoiceTurn(response);
}

interface SseFrame {
  event: string;
  data: string;
}

function createSseParser(onFrame: (frame: SseFrame) => void) {
  let line = "";
  let eventName = "";
  let dataLines: string[] = [];
  let sawCR = false;

  const dispatch = () => {
    if (dataLines.length > 0) {
      onFrame({ event: eventName || "message", data: dataLines.join("\n") });
    }
    eventName = "";
    dataLines = [];
  };

  const handleLine = (current: string) => {
    if (current === "") {
      dispatch();
      return;
    }
    if (current.startsWith(":")) return;
    const colon = current.indexOf(":");
    const field = colon === -1 ? current : current.slice(0, colon);
    let value = colon === -1 ? "" : current.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "event") eventName = value;
    else if (field === "data") dataLines.push(value);
  };

  return {
    push(chunk: string) {
      for (const char of chunk) {
        if (char === "\r") {
          handleLine(line);
          line = "";
          sawCR = true;
          continue;
        }
        if (char === "\n") {
          if (sawCR) {
            sawCR = false;
            continue;
          }
          handleLine(line);
          line = "";
          continue;
        }
        sawCR = false;
        line += char;
      }
    },
    flush() {
      if (line.length > 0) {
        handleLine(line);
        line = "";
      }
      dispatch();
    },
  };
}

function streamError(caught: unknown): ApiError {
  if (caught instanceof ApiError) return caught;
  const detail = caught instanceof Error && caught.message.trim() ? caught.message.trim() : undefined;
  return new ApiError({
    status: 500,
    title: "Không thể xử lý phản hồi",
    detail: detail ?? "Không thể xử lý yêu cầu. Vui lòng thử lại.",
  });
}

export async function streamVoiceChat({
  text,
  history,
  editionCode,
  includeAudio = true,
  signal,
  callbacks,
}: {
  text: string;
  history: VoiceHistoryMessage[];
  editionCode?: string;
  includeAudio?: boolean;
  signal?: AbortSignal;
  callbacks?: VoiceStreamCallbacks;
}): Promise<VoiceStreamResult> {
  const recentSlugs = getRecentViewedSlugs();
  const headers = await buildAuthHeaders();
  const response = await fetch(
    `${baseUrl}/api/v1/voice/chat-stream?includeAudio=${includeAudio ? "true" : "false"}`,
    {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({
        text,
        history: trimVoiceHistory(history),
        ...(editionCode ? { editionCode } : {}),
        ...(recentSlugs.length > 0 ? { recentSlugs } : {}),
      }),
      signal,
    },
  );
  if (!response.ok) return throwVoiceError(response);
  if (!response.body) {
    throw new Error("Trình duyệt không hỗ trợ đọc luồng phản hồi.");
  }

  let doneEvent: VoiceStreamResult | undefined;
  let sentenceText = "";
  let sentenceCount = 0;

  const handleFrame = ({ event, data }: SseFrame) => {
    if (data === "[DONE]") return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(data);
    } catch {
      return;
    }
    if (!isRecord(parsed)) return;
    const eventType = event !== "message" ? event : optionalTrimmedString(parsed.type) ?? "";
    switch (eventType) {
      case "transcript": {
        const transcript = optionalTrimmedString(parsed.text);
        if (transcript !== undefined) callbacks?.onTranscript?.({ text: transcript });
        return;
      }
      case "sentence": {
        const index = finiteNumber(parsed.index);
        const textValue = typeof parsed.text === "string" ? parsed.text : undefined;
        if (index === undefined || textValue === undefined) return;
        sentenceText += textValue;
        sentenceCount += 1;
        callbacks?.onSentence?.({ index, text: textValue });
        return;
      }
      case "audio": {
        const index = finiteNumber(parsed.index);
        const mimeType = optionalTrimmedString(parsed.mimeType);
        const base64 = typeof parsed.base64 === "string" ? parsed.base64 : undefined;
        if (index === undefined || !mimeType || base64 === undefined) return;
        callbacks?.onAudio?.({ index, mimeType, base64 });
        return;
      }
      case "done": {
        const fullText = typeof parsed.fullText === "string" ? parsed.fullText : sentenceText;
        const count = finiteNumber(parsed.sentenceCount) ?? sentenceCount;
        const firstChunkMs = finiteNumber(parsed.firstChunkMs);
        const result: VoiceStreamResult = {
          fullText,
          sentenceCount: count,
          ...(firstChunkMs !== undefined ? { firstChunkMs } : {}),
        };
        doneEvent = result;
        callbacks?.onDone?.(result);
        return;
      }
      case "error": {
        const code = optionalTrimmedString(parsed.code);
        const message = optionalTrimmedString(parsed.message);
        callbacks?.onError?.({ ...(code ? { code } : {}), ...(message ? { message } : {}) });
        throw new ApiError({
          status: 500,
          title: "Không thể xử lý yêu cầu",
          detail: message ?? "Không thể xử lý yêu cầu. Vui lòng thử lại.",
          ...(code ? { code } : {}),
        });
      }
      default:
        return;
    }
  };

  const parser = createSseParser(handleFrame);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) parser.push(decoder.decode(value, { stream: true }));
    }
    parser.push(decoder.decode());
    parser.flush();
  } catch (caught) {
    void reader.cancel().catch(() => undefined);
    throw streamError(caught);
  } finally {
    reader.releaseLock();
  }

  return (
    doneEvent ?? {
      fullText: sentenceText,
      sentenceCount,
    }
  );
}
