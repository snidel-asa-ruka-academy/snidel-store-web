export * from "./types";
export * from "./voiceApi";
export { useVoiceStylist, type UseVoiceStylistOptions } from "./useVoiceStylist";

import { create } from "zustand";

interface VoiceDrawerState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  setOpen: (open: boolean) => void;
}

export const useVoiceDrawerStore = create<VoiceDrawerState>((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  setOpen: (isOpen) => set({ isOpen }),
}));
