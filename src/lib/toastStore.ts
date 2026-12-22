import { create } from "zustand";

export type ToastKind = "success" | "error" | "info" | "loading";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  kind: ToastKind;
  title: string;
  description?: string;
  action?: ToastAction;
  durationMs: number;
  createdAt: number;
}

interface ToastState {
  toasts: ToastItem[];
  push: (toast: Omit<ToastItem, "id" | "createdAt"> & { id?: string }) => string;
  update: (id: string, patch: Partial<Omit<ToastItem, "id" | "createdAt">>) => void;
  dismiss: (id: string) => void;
  clear: () => void;
}

const MAX_TOASTS = 3;

function nextId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (input) => {
    const id = input.id ?? nextId();
    const item: ToastItem = {
      id,
      kind: input.kind,
      title: input.title,
      description: input.description,
      action: input.action,
      durationMs: input.durationMs,
      createdAt: Date.now(),
    };
    set((state) => {
      const without = state.toasts.filter((t) => t.id !== id);
      return { toasts: [...without, item].slice(-MAX_TOASTS) };
    });
    return id;
  },
  update: (id, patch) =>
    set((state) => ({
      toasts: state.toasts.map((t) =>
        t.id === id ? { ...t, ...patch, createdAt: Date.now() } : t,
      ),
    })),
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  clear: () => set({ toasts: [] }),
}));

export function showToast(options: {
  kind?: ToastKind;
  title: string;
  description?: string;
  action?: ToastAction;
  durationMs?: number;
}): string {
  return useToastStore.getState().push({
    kind: options.kind ?? "info",
    title: options.title,
    description: options.description,
    action: options.action,
    durationMs: options.durationMs ?? 5000,
  });
}

export function showUndoToast(options: {
  title: string;
  undoLabel?: string;
  onUndo: () => void;
  durationMs?: number;
}): string {
  const durationMs = options.durationMs ?? 5000;
  let id = "";
  id = showToast({
    kind: "info",
    title: options.title,
    durationMs,
    action: {
      label: options.undoLabel ?? "Hoàn tác",
      onClick: () => {
        options.onUndo();
        useToastStore.getState().dismiss(id);
      },
    },
  });
  return id;
}

export async function toastPromise<T>(
  promise: Promise<T>,
  messages: {
    loading: string;
    success: string | ((data: T) => string);
    error: string | ((error: unknown) => string);
  },
): Promise<T> {
  const id = showToast({ kind: "loading", title: messages.loading, durationMs: 0 });
  try {
    const data = await promise;
    useToastStore.getState().update(id, {
      kind: "success",
      title: typeof messages.success === "function" ? messages.success(data) : messages.success,
      durationMs: 5000,
    });
    return data;
  } catch (error) {
    useToastStore.getState().update(id, {
      kind: "error",
      title: typeof messages.error === "function" ? messages.error(error) : messages.error,
      durationMs: 8000,
    });
    throw error;
  }
}
