"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Info, Loader2, TriangleAlert, X } from "lucide-react";
import { useToastStore, type ToastItem } from "@/lib/toastStore";
import { useCartDrawerStore } from "@/features/cart";

function ToastIcon({ kind }: { kind: ToastItem["kind"] }) {
  switch (kind) {
    case "success":
      return <Check className="h-4 w-4 text-[#2D6A4F]" aria-hidden="true" />;
    case "error":
      return <TriangleAlert className="h-4 w-4 text-[#9F2D37]" aria-hidden="true" />;
    case "loading":
      return <Loader2 className="h-4 w-4 animate-spin text-[#7A6658]" aria-hidden="true" />;
    default:
      return <Info className="h-4 w-4 text-[#7A6658]" aria-hidden="true" />;
  }
}

function ToastCard({ toast }: { toast: ToastItem }) {
  const dismiss = useToastStore((s) => s.dismiss);

  useEffect(() => {
    if (toast.durationMs <= 0) return;
    const timer = window.setTimeout(() => dismiss(toast.id), toast.durationMs);
    return () => window.clearTimeout(timer);
  }, [toast.id, toast.durationMs, toast.createdAt, dismiss]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      role={toast.kind === "error" ? "alert" : "status"}
      className="pointer-events-auto flex items-start gap-3 rounded-sm border border-[#D4C9BC] bg-[#FAF7F2] px-4 py-3 shadow-[0_12px_32px_-16px_rgba(31,27,26,0.28)]"
    >
      <span className="mt-0.5 shrink-0">
        <ToastIcon kind={toast.kind} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[#1F1B1A]">{toast.title}</p>
        {toast.description ? (
          <p className="mt-0.5 text-xs text-[#7A6658]">{toast.description}</p>
        ) : null}
        {toast.action ? (
          <button
            type="button"
            onClick={toast.action.onClick}
            className="mt-1.5 cursor-pointer text-xs font-semibold tracking-[0.08em] text-[#1F1B1A] uppercase underline underline-offset-4 hover:text-[#7A6658] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
          >
            {toast.action.label}
          </button>
        ) : null}
      </div>
      <button
        type="button"
        aria-label="Đóng thông báo"
        onClick={() => dismiss(toast.id)}
        className="cursor-pointer rounded-full p-1 text-[#7A6658] transition-colors hover:text-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </motion.div>
  );
}

export function ToastHost({ embedded = false }: { embedded?: boolean }) {
  const toasts = useToastStore((s) => s.toasts);
  const cartOpen = useCartDrawerStore((s) => s.isOpen);
  if (embedded ? !cartOpen : cartOpen) return null;
  return (
    <div
      className={embedded ? "pointer-events-none absolute top-16 right-4 z-10 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" : "pointer-events-none fixed right-4 bottom-4 z-[130] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6"}
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </div>
  );
}
