import { create } from "zustand";
import type { UserProfile } from "@/types/api";

export interface AuthFirebaseUserSnapshot {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
}

interface AuthState {
  firebaseUser: AuthFirebaseUserSnapshot | null;
  profile: UserProfile | null;
  initialized: boolean;
  syncing: boolean;
  lockedMessage: string | null;
  setFirebaseUser: (user: AuthFirebaseUserSnapshot | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setInitialized: (initialized: boolean) => void;
  setSyncing: (syncing: boolean) => void;
  setLockedMessage: (message: string | null) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  firebaseUser: null,
  profile: null,
  initialized: false,
  syncing: false,
  lockedMessage: null,
  setFirebaseUser: (firebaseUser) => set({ firebaseUser }),
  setProfile: (profile) => set({ profile }),
  setInitialized: (initialized) => set({ initialized }),
  setSyncing: (syncing) => set({ syncing }),
  setLockedMessage: (lockedMessage) => set({ lockedMessage }),
  clearSession: () =>
    set({
      firebaseUser: null,
      profile: null,
      syncing: false,
    }),
}));
