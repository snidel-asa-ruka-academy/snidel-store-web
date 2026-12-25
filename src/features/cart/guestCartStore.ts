import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface GuestCartItem {
  variantId: number;
  productId: number;
  productName: string;
  productSlug: string;
  sku: string;
  colorName: string;
  colorHex?: string | null;
  size: string;
  imageUrl?: string | null;
  unitPrice: number;
  quantity: number;
  availableStock: number;
  isPreorder?: boolean;
  preorderDepositPercent?: number | null;
}

interface GuestCartState {
  items: GuestCartItem[];
  addItem: (item: GuestCartItem) => void;
  updateQuantity: (variantId: number, quantity: number) => void;
  removeItem: (variantId: number) => void;
  restoreItem: (item: GuestCartItem) => void;
  clear: () => void;
}

function clampQuantity(quantity: number, availableStock: number): number {
  const maxAllowed = Math.min(20, Math.max(1, availableStock));
  return Math.max(1, Math.min(maxAllowed, quantity));
}

export const useGuestCartStore = create<GuestCartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (incoming) =>
        set((state) => {
          const existing = state.items.find((i) => i.variantId === incoming.variantId);
          if (existing) {
            const nextQty = clampQuantity(
              existing.quantity + incoming.quantity,
              incoming.availableStock,
            );
            return {
              items: state.items.map((i) =>
                i.variantId === incoming.variantId
                  ? { ...incoming, quantity: nextQty }
                  : i,
              ),
            };
          }
          return {
            items: [
              ...state.items,
              {
                ...incoming,
                quantity: clampQuantity(incoming.quantity, incoming.availableStock),
              },
            ],
          };
        }),
      updateQuantity: (variantId, quantity) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.variantId === variantId
              ? {
                  ...item,
                  quantity: clampQuantity(quantity, item.availableStock),
                }
              : item,
          ),
        })),
      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((item) => item.variantId !== variantId),
        })),
      restoreItem: (item) =>
        set((state) => ({
          items: [...state.items.filter((i) => i.variantId !== item.variantId), item],
        })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "snidel-guest-cart",
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
