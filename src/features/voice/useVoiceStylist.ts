import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ApiError } from "@/types/problemDetail";
import { useCart } from "@/features/cart";
import { formatVnd } from "@/lib/format";
import type {
  VoiceAddToCartAction,
  VoiceActionFeedback,
  VoiceFilterCatalogAction,
  VoiceHistoryMessage,
  VoiceMessage,
  VoiceOpenProductAction,
  VoiceOutfitCard,
  VoiceStatusResponse,
  VoiceStylistState,
} from "./types";
import {
  getVoiceStatus,
  sendVoiceAudio,
  sendVoiceImageStylist,
  sendVoiceText,
  streamVoiceChat,
  trimVoiceHistory,
} from "./voiceApi";

interface SpeechRecognitionResultLike {
  [index: number]: { transcript: string };
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const VAD_SPEECH_THRESHOLD = 0.018;
const VAD_SILENCE_MS = 1500;
const MAX_RECORDING_MS = 30_000;

function speechRecognitionErrorMessage(errorCode: string | undefined): string {
  switch (errorCode) {
    case "no-speech":
      return "Chưa nghe rõ nội dung. Bạn thử nói lại gần micro hơn nhé, hoặc nhập câu hỏi bên dưới.";
    case "not-allowed":
    case "service-not-allowed":
      return "Trình duyệt chưa được phép dùng micro. Hãy cho phép quyền micro rồi thử lại, hoặc nhập câu hỏi bên dưới.";
    case "network":
      return "Nhận diện giọng nói đang lỗi kết nối mạng. Bạn kiểm tra mạng rồi thử lại, hoặc nhập câu hỏi bên dưới.";
    case "audio-capture":
      return "Không thu được tiếng từ micro. Hãy kiểm tra micro rồi thử lại, hoặc nhập câu hỏi bên dưới.";
    case "aborted":
      return "Đã dừng nhận diện giọng nói. Bạn có thể thử nói lại hoặc nhập câu hỏi bên dưới.";
    default:
      return "Không nhận diện được giọng nói. Bạn thử nói lại hoặc nhập câu hỏi bên dưới.";
  }
}

function sttUnavailableMessage(caught: unknown): string {
  const detail = caught instanceof ApiError && caught.detail.trim() ? caught.detail.trim() : null;
  return detail
    ? `Máy chủ chưa nhận diện được giọng nói (${detail}). Bạn thử gửi lại bản ghi âm mới, hoặc nhập câu hỏi bên dưới.`
    : "Máy chủ chưa nhận diện được giọng nói. Bạn thử gửi lại bản ghi âm mới, hoặc nhập câu hỏi bên dưới.";
}

export interface UseVoiceStylistOptions {
  onOpenProduct?: (slug: string) => void;
  onAddToCart?: (action: VoiceAddToCartAction) => Promise<{ ok: boolean; message: string }>;
}

export interface VoiceOutfitCartResult {
  ok: boolean;
  addedCount: number;
  totalCount: number;
  message: string;
}

function normalizeShopSort(raw: string | null | undefined): string | undefined {
  if (typeof raw !== "string") return undefined;
  switch (raw.trim().toLowerCase()) {
    case "createdat,desc":
    case "created_at,desc":
    case "newest":
    case "latest":
      return "createdAt,desc";
    case "baseprice,asc":
    case "base_price,asc":
    case "price,asc":
    case "price-asc":
    case "price_asc":
      return "basePrice,asc";
    case "baseprice,desc":
    case "base_price,desc":
    case "price,desc":
    case "price-desc":
    case "price_desc":
      return "basePrice,desc";
    default:
      return undefined;
  }
}

/**
 * Maps FILTER_CATALOG fields onto the real /shop query param names
 * (editionCode, categorySlug, maxPrice, variantSize, sort, q), dropping values
 * the catalog page does not understand.
 */
export function buildShopFilterUrl(action: VoiceFilterCatalogAction): string {
  const params = new URLSearchParams();
  const editionCode = action.editionCode?.trim();
  if (editionCode === "1023" || editionCode === "1201") {
    params.set("editionCode", editionCode);
  }
  const categorySlug = action.categorySlug?.trim();
  if (categorySlug) params.set("categorySlug", categorySlug);
  if (
    typeof action.maxPrice === "number" &&
    Number.isFinite(action.maxPrice) &&
    action.maxPrice >= 0
  ) {
    params.set("maxPrice", String(action.maxPrice));
  }
  const size = action.size?.trim();
  if (size) params.set("variantSize", size);
  const sort = normalizeShopSort(action.sort);
  if (sort) params.set("sort", sort);
  const searchQuery = action.searchQuery?.trim();
  if (searchQuery) params.set("q", searchQuery);
  const queryString = params.toString();
  return queryString ? `/shop?${queryString}` : "/shop";
}

function filterCatalogFeedback(action: VoiceFilterCatalogAction): string {
  const parts: string[] = [];
  const editionCode = action.editionCode?.trim();
  if (editionCode === "1023") parts.push("bộ sưu tập 1023 · MY SELECT");
  if (editionCode === "1201") parts.push("bộ sưu tập 1201 · HOLIDAY");
  const categorySlug = action.categorySlug?.trim();
  if (categorySlug) parts.push(`danh mục ${categorySlug}`);
  if (
    typeof action.maxPrice === "number" &&
    Number.isFinite(action.maxPrice) &&
    action.maxPrice >= 0
  ) {
    parts.push(`giá tối đa ${formatVnd(action.maxPrice)}`);
  }
  const size = action.size?.trim();
  if (size) parts.push(`size ${size}`);
  const sort = normalizeShopSort(action.sort);
  if (sort === "basePrice,asc") parts.push("giá tăng dần");
  if (sort === "basePrice,desc") parts.push("giá giảm dần");
  if (sort === "createdAt,desc") parts.push("mới nhất");
  const searchQuery = action.searchQuery?.trim();
  if (searchQuery) parts.push(`từ khóa “${searchQuery}”`);
  if (parts.length === 0) {
    return "Mình đã mở cửa hàng để bạn xem thêm các gợi ý nhé.";
  }
  return `Mình đã mở cửa hàng với bộ lọc phù hợp: ${parts.join(", ")}. Bạn đóng cửa sổ trợ lý để xem kết quả nhé.`;
}

export function useVoiceStylist(editionCode?: string, options?: UseVoiceStylistOptions) {
  const navigate = useNavigate();
  const { addItem: addCartItem } = useCart();
  const [status, setStatus] = useState<VoiceStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [state, setState] = useState<VoiceStylistState>("idle");
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pendingOpenAction, setPendingOpenAction] = useState<VoiceOpenProductAction | null>(null);
  const pendingOpenActionRef = useRef<VoiceOpenProductAction | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [actionFeedback, setActionFeedback] = useState<VoiceActionFeedback | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const onOpenProductRef = useRef(options?.onOpenProduct);
  const onAddToCartRef = useRef(options?.onAddToCart);
  onOpenProductRef.current = options?.onOpenProduct;
  onAddToCartRef.current = options?.onAddToCart;
  const abortRef = useRef<AbortController | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const silenceRef = useRef<number | null>(null);
  const speechRef = useRef<SpeechRecognitionLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const streamAudioMapRef = useRef<Map<number, { mimeType: string; base64: string }>>(new Map());
  const streamNextAudioIndexRef = useRef<number | null>(null);
  const streamAudioPlayingRef = useRef(false);
  const streamAudioRef = useRef<HTMLAudioElement | null>(null);
  const streamObjectUrlsRef = useRef<Set<string>>(new Set());
  const streamFinishedRef = useRef(false);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedSpeakingRef = useRef(false);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const maxRecordingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelRecordingRef = useRef(false);

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    setStatusError(null);
    try {
      setStatus(await getVoiceStatus());
    } catch (caught) {
      setStatusError(caught instanceof Error ? caught.message : "Không lấy được trạng thái dịch vụ.");
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const clearStreamAudio = useCallback(() => {
    streamAudioMapRef.current.clear();
    streamNextAudioIndexRef.current = null;
    streamAudioPlayingRef.current = false;
    streamFinishedRef.current = false;
    const active = streamAudioRef.current;
    if (active) {
      streamAudioRef.current = null;
      active.onended = null;
      active.onerror = null;
      active.pause();
      active.removeAttribute("src");
      active.load();
    }
    for (const url of streamObjectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    streamObjectUrlsRef.current.clear();
  }, []);

  const cleanupMedia = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    clearStreamAudio();
    if (audioRef.current) {
      const activeAudio = audioRef.current;
      audioRef.current = null;
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.removeAttribute("src");
      activeAudio.load();
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.onstop = null;
      recorderRef.current.stop();
    }
    recorderRef.current = null;
    speechRef.current?.stop();
    speechRef.current = null;
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    if (silenceRef.current !== null) clearTimeout(silenceRef.current);
    silenceRef.current = null;
    if (recordingTimerRef.current !== null) clearInterval(recordingTimerRef.current);
    recordingTimerRef.current = null;
    if (maxRecordingTimerRef.current !== null) clearTimeout(maxRecordingTimerRef.current);
    maxRecordingTimerRef.current = null;
    setRecordingSeconds(0);
    setAudioLevel(0);
    sourceRef.current?.disconnect();
    sourceRef.current = null;
    analyserRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    const context = contextRef.current;
    contextRef.current = null;
    if (context && context.state !== "closed") void context.close().catch(() => undefined);
    setState((current) => (current === "idle" ? current : "idle"));
  }, [clearStreamAudio]);

  const finishStreamIfIdle = useCallback(() => {
    if (!streamFinishedRef.current) return;
    if (streamAudioPlayingRef.current) return;
    if (streamAudioMapRef.current.size > 0) return;
    streamFinishedRef.current = false;
    cleanupMedia();
  }, [cleanupMedia]);

  const pumpStreamAudioRef = useRef<() => void>(() => undefined);
  const pumpStreamAudio = useCallback(() => {
    if (streamAudioPlayingRef.current) return;
    const map = streamAudioMapRef.current;
    while (map.size > 0) {
      let nextIndex = streamNextAudioIndexRef.current;
      if (nextIndex === null) {
        nextIndex = Math.min(...map.keys());
        streamNextAudioIndexRef.current = nextIndex;
      }
      let chunk = map.get(nextIndex);
      if (!chunk) {
        if (!streamFinishedRef.current) return;
        nextIndex = Math.min(...map.keys());
        streamNextAudioIndexRef.current = nextIndex;
        chunk = map.get(nextIndex);
        if (!chunk) break;
      }
      map.delete(nextIndex);
      streamNextAudioIndexRef.current = nextIndex + 1;
      let url: string;
      try {
        const binary = atob(chunk.base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
        const blob = new Blob([bytes], { type: chunk.mimeType || "audio/mpeg" });
        url = URL.createObjectURL(blob);
      } catch {
        continue;
      }
      streamObjectUrlsRef.current.add(url);
      const audio = new Audio(url);
      streamAudioRef.current = audio;
      streamAudioPlayingRef.current = true;
      setState("speaking");
      const release = () => {
        if (streamAudioRef.current === audio) streamAudioRef.current = null;
        audio.onended = null;
        audio.onerror = null;
        audio.removeAttribute("src");
        audio.load();
        if (streamObjectUrlsRef.current.delete(url)) URL.revokeObjectURL(url);
        streamAudioPlayingRef.current = false;
        pumpStreamAudioRef.current();
      };
      audio.onended = release;
      audio.onerror = release;
      void audio.play().catch(() => {
        if (streamAudioRef.current === audio) release();
      });
      return;
    }
    finishStreamIfIdle();
  }, [finishStreamIfIdle]);
  pumpStreamAudioRef.current = pumpStreamAudio;

  const cancelPendingAction = useCallback(() => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    openTimerRef.current = null;
    pendingOpenActionRef.current = null;
    setPendingOpenAction(null);
  }, []);

  const stopAll = useCallback(() => {
    cleanupMedia();
    cancelPendingAction();
  }, [cleanupMedia, cancelPendingAction]);

  const confirmPendingActionNow = useCallback(() => {
    const action = pendingOpenActionRef.current;
    stopAll();
    if (action) onOpenProductRef.current?.(action.slug);
  }, [stopAll]);

  const dismissActionFeedback = useCallback(() => setActionFeedback(null), []);

  const addOutfitToCart = useCallback(
    async (
      outfit: VoiceOutfitCard,
      selectedVariantIds?: Record<number, number>,
    ): Promise<VoiceOutfitCartResult> => {
      const totalCount = outfit.items.length;
      const addedNames: string[] = [];
      const failures: string[] = [];
      for (const item of outfit.items) {
        const requestedVariantId = selectedVariantIds?.[item.productId] ?? item.selectedVariantId;
        const variant =
          item.variants.find((candidate) => candidate.variantId === requestedVariantId) ??
          item.variants.find((candidate) => candidate.variantId === item.selectedVariantId) ??
          item.variants[0];
        if (!variant) {
          failures.push(`${item.productName} chưa có biến thể phù hợp`);
          continue;
        }
        if (variant.stock <= 0) {
          failures.push(`${item.productName} (${variant.colorName} · ${variant.size}) đã hết hàng`);
          continue;
        }
        try {
          await addCartItem({
            variantId: variant.variantId,
            productId: item.productId,
            productName: item.productName,
            productSlug: item.slug,
            sku: variant.sku,
            colorName: variant.colorName,
            colorHex: variant.colorHex ?? null,
            size: variant.size,
            imageUrl: item.imageUrl ?? null,
            unitPrice: variant.price,
            quantity: 1,
            availableStock: variant.stock,
          });
          addedNames.push(item.productName);
        } catch {
          failures.push(`${item.productName} (${variant.colorName} · ${variant.size})`);
        }
      }

      const addedCount = addedNames.length;
      if (totalCount > 0 && addedCount === totalCount && failures.length === 0) {
        const message = `Đã thêm cả set "${outfit.title}" (${addedCount} món) vào giỏ hàng.`;
        setActionFeedback({ kind: "success", text: message, canViewCart: true });
        return { ok: true, addedCount, totalCount, message };
      }
      if (addedCount > 0) {
        const message = `Đã thêm ${addedCount}/${totalCount} món của set "${outfit.title}" vào giỏ hàng. Chưa thêm được: ${failures.join("; ")}.`;
        setActionFeedback({ kind: "error", text: message, canViewCart: true });
        return { ok: false, addedCount, totalCount, message };
      }
      const message =
        failures.length > 0
          ? `Chưa thể thêm cả set vào giỏ: ${failures.join("; ")}.`
          : "Set này chưa có món nào để thêm vào giỏ.";
      setActionFeedback({ kind: "error", text: message });
      return { ok: false, addedCount, totalCount, message };
    },
    [addCartItem],
  );

  useEffect(() => () => stopAll(), [stopAll]);

  const playTurn = useCallback(
    async (
      result: Awaited<ReturnType<typeof sendVoiceText>>,
      playOptions?: { userMessageAlreadyAdded?: boolean },
    ) => {
      setActionFeedback(null);
      cancelPendingAction();
      setMessages((current) => {
        const next: VoiceMessage[] = [];
        if (!playOptions?.userMessageAlreadyAdded) {
          next.push({
            id: `${Date.now()}-user`,
            role: "user",
            content: result.userText,
            sttProvider: result.sttProvider,
            createdAt: new Date().toISOString(),
          });
        }
        next.push({
          id: `${Date.now()}-assistant`,
          role: "assistant",
          content: result.replyText,
          products: result.products,
          action: result.action,
          outfit: result.outfit,
          comparison: result.comparison,
          createdAt: new Date().toISOString(),
        });
        return [...current, ...next];
      });

      if (result.action?.type === "ADD_TO_CART" && onAddToCartRef.current) {
        const action2 = result.action;
        void onAddToCartRef
          .current(action2)
          .then((res) =>
            setActionFeedback({
              kind: res.ok ? "success" : "error",
              text: res.message,
              slug: action2.slug,
              canViewCart: res.ok,
            }),
          )
          .catch(() =>
            setActionFeedback({
              kind: "error",
              text: "Không thể thêm vào giỏ hàng.",
              slug: action2.slug,
            }),
          );
      }

      if (result.action?.type === "FILTER_CATALOG") {
        const filterAction = result.action;
        setActionFeedback({
          kind: "success",
          text: filterCatalogFeedback(filterAction),
        });
        navigate(buildShopFilterUrl(filterAction));
      }

      if (result.action?.type === "OPEN_PRODUCT") {
        pendingOpenActionRef.current = result.action;
        setPendingOpenAction(result.action);
      }

      const completePlaybackAndTriggerPendingOpen = () => {
        cleanupMedia();
        const pending = pendingOpenActionRef.current;
        cancelPendingAction();
        if (pending) onOpenProductRef.current?.(pending.slug);
      };

      const scheduleFallbackOpen = () => {
        if (openTimerRef.current) clearTimeout(openTimerRef.current);
        openTimerRef.current = setTimeout(() => {
          const pending = pendingOpenActionRef.current;
          pendingOpenActionRef.current = null;
          openTimerRef.current = null;
          setPendingOpenAction(null);
          if (pending) onOpenProductRef.current?.(pending.slug);
        }, 1500);
      };

      if (!result.audioBlob || result.audioBlob.size === 0) {
        setState("idle");
        if (result.action?.type === "OPEN_PRODUCT") scheduleFallbackOpen();
        return;
      }

      try {
        const url = URL.createObjectURL(result.audioBlob);
        objectUrlRef.current = url;
        const audio = new Audio(url);
        audioRef.current = audio;
        setState("speaking");
        audio.onended = () => {
          completePlaybackAndTriggerPendingOpen();
        };
        audio.onerror = () => {
          cleanupMedia();
          setError("Không phát được phần trả lời âm thanh.");
          scheduleFallbackOpen();
        };
        await audio.play();
      } catch {
        cleanupMedia();
        setError("Không phát được phần trả lời âm thanh. Bạn vẫn có thể đọc nội dung bên trên.");
        scheduleFallbackOpen();
      }
    },
    [cancelPendingAction, cleanupMedia, navigate],
  );

  const submitText = useCallback(
    async (text: string) => {
      const cleanText = text.trim();
      if (!cleanText) return;
      stopAll();
      setError(null);
      setState("processing");
      const controller = new AbortController();
      abortRef.current = controller;
      const history = trimVoiceHistory(messages).map(
        ({ role, content }): VoiceHistoryMessage => ({ role, content }),
      );
      const userId = `${Date.now()}-user`;
      const assistantId = `${Date.now()}-assistant`;
      setMessages((current) => [
        ...current,
        {
          id: userId,
          role: "user",
          content: cleanText,
          createdAt: new Date().toISOString(),
        },
      ]);

      let streamedSentence = false;
      let assistantMessageCreated = false;
      const ensureAssistantMessage = () => {
        if (assistantMessageCreated) return;
        assistantMessageCreated = true;
        setMessages((current) => [
          ...current,
          {
            id: assistantId,
            role: "assistant",
            content: "",
            createdAt: new Date().toISOString(),
          },
        ]);
      };
      const setAssistantContent = (content: string) => {
        setMessages((current) =>
          current.map((message) =>
            message.id === assistantId ? { ...message, content } : message,
          ),
        );
      };

      try {
        try {
          const streamResult = await streamVoiceChat({
            text: cleanText,
            history,
            editionCode,
            includeAudio: true,
            signal: controller.signal,
            callbacks: {
              onSentence: ({ text: sentenceText }) => {
                if (controller.signal.aborted) return;
                streamedSentence = true;
                ensureAssistantMessage();
                setMessages((current) =>
                  current.map((message) =>
                    message.id === assistantId
                      ? { ...message, content: message.content + sentenceText }
                      : message,
                  ),
                );
              },
              onAudio: (chunk) => {
                if (controller.signal.aborted) return;
                streamAudioMapRef.current.set(chunk.index, {
                  mimeType: chunk.mimeType,
                  base64: chunk.base64,
                });
                pumpStreamAudio();
              },
              onDone: ({ fullText }) => {
                if (controller.signal.aborted || !fullText) return;
                ensureAssistantMessage();
                setAssistantContent(fullText);
              },
            },
          });
          if (controller.signal.aborted) return;
          if (streamResult.fullText) {
            ensureAssistantMessage();
            setAssistantContent(streamResult.fullText);
          }
          streamFinishedRef.current = true;
          pumpStreamAudio();
          finishStreamIfIdle();
        } catch (streamCaught) {
          if (controller.signal.aborted) return;
          if (streamedSentence) {
            clearStreamAudio();
            throw streamCaught;
          }
          clearStreamAudio();
          const fallbackResult = await sendVoiceText({
            text: cleanText,
            history,
            editionCode,
            signal: controller.signal,
          });
          await playTurn(fallbackResult, { userMessageAlreadyAdded: true });
        }
      } catch (caught) {
        if (controller.signal.aborted) return;
        setState("error");
        setError(caught instanceof Error ? caught.message : "Không gửi được tin nhắn.");
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [
      clearStreamAudio,
      editionCode,
      finishStreamIfIdle,
      messages,
      playTurn,
      pumpStreamAudio,
      stopAll,
    ],
  );

  const sendImage = useCallback(
    async (file: File, question?: string): Promise<boolean> => {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setError("Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP. Vui lòng chọn ảnh khác.");
        return false;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setError("Ảnh vượt quá dung lượng 5 MB. Vui lòng chọn ảnh nhỏ hơn.");
        return false;
      }
      if (file.size === 0) {
        setError("Ảnh không hợp lệ hoặc rỗng. Vui lòng chọn ảnh khác.");
        return false;
      }
      stopAll();
      setError(null);
      setState("processing");
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const result = await sendVoiceImageStylist({
          image: file,
          question,
          editionCode,
          signal: controller.signal,
        });
        await playTurn({
          ...result,
          userText: result.userText || question?.trim() || "Ảnh bạn vừa gửi",
        });
        return true;
      } catch (caught) {
        if (controller.signal.aborted) return false;
        setState("error");
        setError(caught instanceof Error ? caught.message : "Không gửi được ảnh.");
        return false;
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [editionCode, playTurn, stopAll],
  );

  const resetRecordingIndicators = useCallback(() => {
    if (recordingTimerRef.current !== null) clearInterval(recordingTimerRef.current);
    recordingTimerRef.current = null;
    if (maxRecordingTimerRef.current !== null) clearTimeout(maxRecordingTimerRef.current);
    maxRecordingTimerRef.current = null;
    setRecordingSeconds(0);
    setAudioLevel(0);
  }, []);

  const cancelRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (speechRef.current) {
      try {
        speechRef.current.stop();
      } catch {
        // Recognition may already be stopped.
      }
      speechRef.current = null;
    }
    if (recorder && recorder.state !== "inactive") {
      cancelRecordingRef.current = true;
      recorder.onstop = null;
      try {
        recorder.stop();
      } catch {
        // Recorder may already be stopped.
      }
    }
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    if (silenceRef.current !== null) clearTimeout(silenceRef.current);
    silenceRef.current = null;
    resetRecordingIndicators();
    sourceRef.current?.disconnect();
    sourceRef.current = null;
    analyserRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    const context = contextRef.current;
    contextRef.current = null;
    if (context && context.state !== "closed") void context.close().catch(() => undefined);
    setState("idle");
  }, [resetRecordingIndicators]);

  const startSpeechFallback = useCallback(() => {
    if (typeof window === "undefined") return false;
    const speechWindow = window as SpeechWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setState("error");
      setError("Trình duyệt này chưa hỗ trợ nhận diện giọng nói. Bạn có thể nhập nội dung bên dưới.");
      return false;
    }
    const recognition = new Recognition();
    speechRef.current = recognition;
    recognition.lang = "vi-VN";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript?.trim();
      speechRef.current = null;
      if (text) void submitText(text);
      else {
        setState("idle");
        setError("Chưa nghe rõ nội dung. Bạn thử nói lại nhé.");
      }
    };
    recognition.onerror = (event) => {
      speechRef.current = null;
      setState("error");
      setError(speechRecognitionErrorMessage(event?.error));
    };
    recognition.onend = () => {
      if (speechRef.current === recognition) {
        speechRef.current = null;
        setState("idle");
      }
    };
    try {
      recognition.start();
      setState("recording");
      return true;
    } catch {
      setState("error");
      setError("Không thể bật nhận diện giọng nói trong trình duyệt này.");
      return false;
    }
  }, [submitText]);

  const startRecording = useCallback(async () => {
    stopAll();
    setError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      if (!startSpeechFallback())
        setError("Trình duyệt không hỗ trợ thu âm. Bạn có thể nhập nội dung bên dưới.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferred = "audio/webm;codecs=opus";
      const recorder = MediaRecorder.isTypeSupported(preferred)
        ? new MediaRecorder(stream, { mimeType: preferred })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
        if (silenceRef.current !== null) clearTimeout(silenceRef.current);
        silenceRef.current = null;
        resetRecordingIndicators();
        const cancelled = cancelRecordingRef.current;
        cancelRecordingRef.current = false;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        stream.getTracks().forEach((track) => track.stop());
        if (streamRef.current === stream) streamRef.current = null;
        if (cancelled) {
          setState("idle");
          return;
        }
        if (!blob.size) {
          setState("idle");
          return;
        }
        setState("processing");
        const controller = new AbortController();
        abortRef.current = controller;
        const history = trimVoiceHistory(messages).map(
          ({ role, content }): VoiceHistoryMessage => ({ role, content }),
        );
        try {
          await playTurn(
            await sendVoiceAudio({
              audioBlob: blob,
              history,
              editionCode,
              signal: controller.signal,
            }),
          );
        } catch (caught) {
          if (controller.signal.aborted) return;
          setState("error");
          setError(
            caught instanceof ApiError && caught.code === "STT_UNAVAILABLE"
              ? sttUnavailableMessage(caught)
              : caught instanceof Error
                ? caught.message
                : "Không xử lý được bản ghi âm.",
          );
        } finally {
          if (abortRef.current === controller) abortRef.current = null;
        }
      };
      cancelRecordingRef.current = false;
      recorder.start();
      setState("recording");
      resetRecordingIndicators();
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((current) => current + 1);
      }, 1000);
      maxRecordingTimerRef.current = window.setTimeout(() => {
        if (recorder.state !== "inactive") recorder.stop();
      }, MAX_RECORDING_MS);
      startedSpeakingRef.current = false;
      try {
        const Context =
          window.AudioContext ??
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Context) {
          const context = new Context();
          contextRef.current = context;
          const source = context.createMediaStreamSource(stream);
          const analyser = context.createAnalyser();
          analyser.fftSize = 1024;
          source.connect(analyser);
          sourceRef.current = source;
          analyserRef.current = analyser;
          const samples = new Uint8Array(analyser.fftSize);
          const sample = () => {
            if (recorderRef.current !== recorder || recorder.state === "inactive") return;
            analyser.getByteTimeDomainData(samples);
            let sum = 0;
            for (const value of samples) {
              const normalized = (value - 128) / 128;
              sum += normalized * normalized;
            }
            const rms = Math.sqrt(sum / samples.length);
            setAudioLevel(Math.min(1, Math.max(0, rms * 4)));
            if (rms > VAD_SPEECH_THRESHOLD) {
              startedSpeakingRef.current = true;
              if (silenceRef.current !== null) clearTimeout(silenceRef.current);
              silenceRef.current = null;
            } else if (startedSpeakingRef.current && silenceRef.current === null) {
              silenceRef.current = window.setTimeout(() => {
                if (recorder.state !== "inactive") recorder.stop();
              }, VAD_SILENCE_MS);
            }
            animationRef.current = requestAnimationFrame(sample);
          };
          animationRef.current = requestAnimationFrame(sample);
        }
      } catch {
        // Recording remains available when AudioContext is blocked; VAD is optional.
      }
    } catch {
      if (!startSpeechFallback()) {
        setState("error");
        setError("Không truy cập được micro. Hãy kiểm tra quyền micro hoặc nhập nội dung bên dưới.");
      }
    }
  }, [editionCode, messages, playTurn, resetRecordingIndicators, startSpeechFallback, stopAll]);

  const stopAndSendRecording = useCallback(async () => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }, []);

  return {
    status,
    loadingStatus,
    statusError,
    state,
    messages,
    error,
    setError,
    loadStatus,
    recordingSeconds,
    audioLevel,
    cancelRecording,
    startRecording,
    stopAndSendRecording,
    startSpeechFallback,
    submitText,
    sendImage,
    stopAll,
    pendingOpenAction,
    actionFeedback,
    addOutfitToCart,
    dismissActionFeedback,
    cancelPendingAction,
    confirmPendingActionNow,
  };
}
