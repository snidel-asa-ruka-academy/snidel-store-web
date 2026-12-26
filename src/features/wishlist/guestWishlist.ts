"use client";

import { create } from "zustand";
import type { WishlistItem } from "./types";

const STORAGE_KEY = "snidel_guest_wishlist";

function isWishlistItem(value: unknown): value is WishlistItem {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.productId === "number" &&
    typeof v.slug === "string" &&
    typeof v.name === "string" &&
    typeof v.basePrice === "number"
  );
}

function readStored(): WishlistItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isWishlistItem) : [];
  } catch {
    return [];
  }
}

function writeStored(items: WishlistItem[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // private mode / quota — keep the in-memory list only
  }
}

interface GuestWishlistState {
  items: WishlistItem[];
  toggle: (item: WishlistItem) => void;
  clear: () => void;
}

export const useGuestWishlistStore = create<GuestWishlistState>((set, get) => ({
  items: readStored(),
  toggle: (item) => {
    const current = get().items;
    const items = current.some((i) => i.productId === item.productId)
      ? current.filter((i) => i.productId !== item.productId)
      : [item, ...current];
    writeStored(items);
    set({ items });
  },
  clear: () => {
    writeStored([]);
    set({ items: [] });
  },
}));
