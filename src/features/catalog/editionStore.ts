import { create } from "zustand";
import { persist } from "zustand/middleware";

export type EditionCode = "1023" | "1201";

interface EditionState {
  editionCode: EditionCode;
  setEditionCode: (code: EditionCode) => void;
  toggleEdition: () => void;
}

export const useEditionStore = create<EditionState>()(
  persist(
    (set) => ({
      editionCode: "1023",
      setEditionCode: (editionCode) => set({ editionCode }),
      toggleEdition: () =>
        set((state) => ({
          editionCode: state.editionCode === "1023" ? "1201" : "1023",
        })),
    }),
    {
      name: "snidel-edition",
      partialize: (state) => ({ editionCode: state.editionCode }),
    },
  ),
);
