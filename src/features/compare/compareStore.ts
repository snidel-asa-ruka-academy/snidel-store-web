import { create } from "zustand";
import { persist } from "zustand/middleware";
import { showToast } from "@/lib/toastStore";

export const MAX_COMPARE_ITEMS = 4;

interface CompareState {
  slugs: string[];
  drawerOpen: boolean;
  toggle: (slug: string, name?: string) => void;
  remove: (slug: string) => void;
  clear: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      slugs: [],
      drawerOpen: false,
      toggle: (slug, name) => {
        const current = get().slugs;
        if (current.includes(slug)) {
          set({ slugs: current.filter((item) => item !== slug) });
          return;
        }
        if (current.length >= MAX_COMPARE_ITEMS) {
          showToast({
            message: `Chỉ có thể so sánh tối đa ${MAX_COMPARE_ITEMS} thiết kế cùng lúc.`,
            tone: "error",
          });
          return;
        }
        set({ slugs: [...current, slug] });
        if (name) {
          showToast({ message: `Đã ghim "${name}" vào bảng so sánh.`, tone: "success" });
        }
      },
      remove: (slug) => {
        const next = get().slugs.filter((item) => item !== slug);
        set({ slugs: next, drawerOpen: next.length === 0 ? false : get().drawerOpen });
      },
      clear: () => set({ slugs: [], drawerOpen: false }),
      openDrawer: () => set({ drawerOpen: true }),
      closeDrawer: () => set({ drawerOpen: false }),
    }),
    {
      name: "snidel-compare-v1",
      partialize: (state) => ({ slugs: state.slugs }),
    },
  ),
);
