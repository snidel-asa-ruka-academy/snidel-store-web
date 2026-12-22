import { ApiError, type ProblemDetail } from "@/types/problemDetail";
import { getFirebaseIdToken } from "@/lib/firebase";
import type {
  VoiceAction,
  VoiceHistoryMessage,
  VoiceProductCard,
  VoiceStatusResponse,
  VoiceTurnResult,
} from "./types";

const baseUrl = (
  import.meta.env.VITE_API_BASE_URL ?? "https://snidel-store-api.onrender.com"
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
  if (typeof a !== "object" || a === null) return undefined;
  const v = a as Record<string, unknown>;
  if (typeof v.slug !== "string" || !v.slug || typeof v.productName !== "string" || !v.productName)
    return undefined;
  if (v.type === "OPEN_PRODUCT")
    return { type: "OPEN_PRODUCT", slug: v.slug, productName: v.productName };
  if (v.type !== "ADD_TO_CART") return undefined;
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
  return {
    audioBlob: await response.blob(),
    userText,
    replyText,
    sttProvider,
    products,
    action,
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
    }),
    signal,
  });
  return readVoiceTurn(response);
}
