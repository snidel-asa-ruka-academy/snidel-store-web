"use client";

import { create } from "zustand";
import { flushSync } from "react-dom";
import type { LiquidRippleEvent, DropOrigin } from "@/components/ui/LiquidDropOverlay";
import { useEditionStore } from "@/features/catalog/editionStore";

interface EditionRippleState {
  event: LiquidRippleEvent | null;
  triggerRipple: (editionCode: "1023" | "1201", origin?: DropOrigin) => void;
}

type EditionCode = "1023" | "1201";
type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { ready: Promise<void> };
};

let clearTimer: ReturnType<typeof setTimeout> | null = null;

export const useEditionRippleStore = create<EditionRippleState>((set) => ({
  event: null,
  triggerRipple: (editionCode, origin) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const radius = Math.hypot(window.innerWidth, window.innerHeight);
    if (clearTimer) clearTimeout(clearTimer);

    const event = { id: Date.now(), x: origin?.x ?? window.innerWidth / 2, y: origin?.y ?? 80, radius, tintHex: editionCode === "1201" ? "#EBC8CF" : "#CBDCE8", fallbackWash: !document.startViewTransition };
    set({ event });
    clearTimer = setTimeout(() => {
      set((state) => (state.event?.id === event.id ? { event: null } : state));
      clearTimer = null;
    }, 950);
  },
}));

export function switchEditionWithWaterDrop(
  nextId: EditionCode,
  origin?: DropOrigin,
  onCommit?: () => void,
) {
  const currentId = useEditionStore.getState().editionCode;
  if (nextId === currentId) {
    onCommit?.();
    return;
  }

  const setEditionCode = useEditionStore.getState().setEditionCode;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setEditionCode(nextId);
    document.documentElement.dataset.edition = nextId;
    onCommit?.();
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? 36;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const tintHex = nextId === "1201" ? "#EBC8CF" : "#CBDCE8";
  const event: LiquidRippleEvent = { id: Date.now(), x, y, radius, tintHex };
  if (clearTimer) clearTimeout(clearTimer);
  const clearEvent = () => {
    useEditionRippleStore.setState((state) => (state.event?.id === event.id ? { event: null } : state));
    clearTimer = null;
  };
  const scheduleClear = () => {
    clearTimer = setTimeout(clearEvent, 950);
  };

  const doc = document as ViewTransitionDocument;
  if (typeof doc.startViewTransition === "function") {
    scheduleClear();
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        setEditionCode(nextId);
        document.documentElement.dataset.edition = nextId;
        onCommit?.();
        useEditionRippleStore.setState({ event });
      });
    });
    void transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 780, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    }).catch(() => undefined);
    return;
  }

  useEditionRippleStore.setState({ event: { ...event, fallbackWash: true } });
  setEditionCode(nextId);
  document.documentElement.dataset.edition = nextId;
  onCommit?.();
  scheduleClear();
}
