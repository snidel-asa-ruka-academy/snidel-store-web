"use client";

import { useCallback, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { showUndoToast } from "@/lib/toastStore";
import type {
  AddCartItemRequest,
  Cart,
  CartItem,
  UpdateCartItemRequest,
} from "@/types/api";
import { useAuthStore } from "@/features/auth/authStore";
import { cartApi } from "./cartApi";
import { useGuestCartStore, type GuestCartItem } from "./guestCartStore";

export const CART_QUERY_KEYS = {
  cart: ["cart"] as const,
};

export const FREE_SHIPPING_THRESHOLD = 2_000_000;

const EMPTY_CART: Cart = {
  items: [],
  totalQuantity: 0,
  subtotal: 0,
};

export interface UnifiedCartItem {
  key: string;
  /** Server cart item id for members, undefined for guests. */
  serverId?: number;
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
  lineTotal: number;
  isPreorder?: boolean;
  preorderDepositPercent?: number | null;
}

export interface UnifiedCart {
  items: UnifiedCartItem[];
  totalQuantity: number;
  subtotal: number;
  isGuest: boolean;
}

function mapServerItem(item: CartItem): UnifiedCartItem {
  return {
    key: `srv-${item.id}`,
    serverId: item.id,
    variantId: item.variantId,
    productId: item.productId,
    productName: item.productName,
    productSlug: item.productSlug,
    sku: item.sku,
    colorName: item.colorName,
    size: item.size,
    imageUrl: item.imageUrl,
    unitPrice: item.unitPrice,
    quantity: item.quantity,
    availableStock: item.availableStock,
    lineTotal: item.lineTotal,
    isPreorder: item.isPreorder,
    preorderDepositPercent: item.preorderDepositPercent,
  };
}

function mapGuestItem(item: GuestCartItem): UnifiedCartItem {
  return {
    key: `guest-${item.variantId}`,
    variantId: item.variantId,
    productId: item.productId,
    productName: item.productName,
    productSlug: item.productSlug,
    sku: item.sku,
    colorName: item.colorName,
    colorHex: item.colorHex,
    size: item.size,
    imageUrl: item.imageUrl,
    unitPrice: item.unitPrice,
    quantity: item.quantity,
    availableStock: item.availableStock,
    lineTotal: item.unitPrice * item.quantity,
    isPreorder: item.isPreorder,
    preorderDepositPercent: item.preorderDepositPercent,
  };
}

export function useCartQuery(enabled: boolean) {
  return useQuery({
    queryKey: CART_QUERY_KEYS.cart,
    queryFn: () => cartApi.getCart(),
    enabled,
  });
}

export function useAddCartItemMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AddCartItemRequest) => cartApi.addCartItem(body),
    onSuccess: (cart) => {
      qc.setQueryData(CART_QUERY_KEYS.cart, cart);
    },
  });
}

export function useUpdateCartItemMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, body }: { itemId: number; body: UpdateCartItemRequest }) =>
      cartApi.updateCartItem(itemId, body),
    onSuccess: (cart) => {
      qc.setQueryData(CART_QUERY_KEYS.cart, cart);
    },
  });
}

export function useRemoveCartItemMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: number) => cartApi.removeCartItem(itemId),
    onSuccess: (cart) => {
      qc.setQueryData(CART_QUERY_KEYS.cart, cart);
    },
  });
}

export function useClearCartMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => cartApi.clearCart(),
    onSuccess: () => {
      qc.setQueryData(CART_QUERY_KEYS.cart, EMPTY_CART);
    },
  });
}

export async function syncGuestCartToServer(): Promise<void> {
  const guestItems = useGuestCartStore.getState().items;
  if (guestItems.length === 0) {
    return;
  }

  for (const item of guestItems) {
    try {
      await cartApi.addCartItem({
        variantId: item.variantId,
        quantity: item.quantity,
      });
    } catch {
      // Bỏ qua item hết hàng / vượt tồn kho để không chặn quá trình đăng nhập.
    }
  }

  useGuestCartStore.getState().clear();
  await queryClient.invalidateQueries({ queryKey: CART_QUERY_KEYS.cart });
}

/**
 * Unified cart hook: members use /api/v1/cart/**, guests use localStorage.
 * Remove shows an undo toast (5s) via showUndoToast; callers should invoke
 * removeWithUndo(item) instead of raw mutations where possible.
 */
export function useCart() {
  const profile = useAuthStore((s) => s.profile);
  const isGuest = !profile;
  const guestItems = useGuestCartStore((s) => s.items);
  const guestAddItem = useGuestCartStore((s) => s.addItem);
  const guestUpdateQuantity = useGuestCartStore((s) => s.updateQuantity);
  const guestRemoveItem = useGuestCartStore((s) => s.removeItem);
  const guestRestoreItem = useGuestCartStore((s) => s.restoreItem);
  const guestClear = useGuestCartStore((s) => s.clear);

  const cartQuery = useCartQuery(!isGuest);
  const addMutation = useAddCartItemMutation();
  const updateMutation = useUpdateCartItemMutation();
  const removeMutation = useRemoveCartItemMutation();
  const clearMutation = useClearCartMutation();
  const qc = useQueryClient();

  const cart: UnifiedCart = useMemo(() => {
    if (isGuest) {
      const items = guestItems.map(mapGuestItem);
      return {
        items,
        totalQuantity: items.reduce((sum, i) => sum + i.quantity, 0),
        subtotal: items.reduce((sum, i) => sum + i.lineTotal, 0),
        isGuest: true,
      };
    }
    const serverCart = cartQuery.data ?? EMPTY_CART;
    return {
      items: serverCart.items.map(mapServerItem),
      totalQuantity: serverCart.totalQuantity,
      subtotal: serverCart.subtotal,
      isGuest: false,
    };
  }, [isGuest, guestItems, cartQuery.data]);

  const addItem = useCallback(
    async (item: GuestCartItem) => {
      if (isGuest) {
        guestAddItem(item);
        return;
      }
      const updated = await cartApi.addCartItem({
        variantId: item.variantId,
        quantity: item.quantity,
      });
      qc.setQueryData(CART_QUERY_KEYS.cart, updated);
    },
    [isGuest, guestAddItem, qc],
  );

  const updateQuantity = useCallback(
    async (key: string, quantity: number) => {
      if (isGuest) {
        const guest = guestItems.find((i) => `guest-${i.variantId}` === key);
        if (guest) guestUpdateQuantity(guest.variantId, quantity);
        return;
      }
      const serverItem = cart.items.find((i) => i.key === key);
      if (!serverItem?.serverId) return;
      const updated = await cartApi.updateCartItem(serverItem.serverId, { quantity });
      qc.setQueryData(CART_QUERY_KEYS.cart, updated);
    },
    [isGuest, guestItems, guestUpdateQuantity, cart.items, qc],
  );

  const removeItem = useCallback(
    async (key: string) => {
      if (isGuest) {
        const guest = guestItems.find((i) => `guest-${i.variantId}` === key);
        if (guest) guestRemoveItem(guest.variantId);
        return;
      }
      const serverItem = cart.items.find((i) => i.key === key);
      if (!serverItem?.serverId) return;
      const updated = await cartApi.removeCartItem(serverItem.serverId);
      qc.setQueryData(CART_QUERY_KEYS.cart, updated);
    },
    [isGuest, guestItems, guestRemoveItem, cart.items, qc],
  );

  /**
   * Remove + undo toast helper (5s). Optimistically removes, then offers
   * restore. For members, undo re-adds the variant via the cart API.
   */
  const removeWithUndo = useCallback(
    (item: UnifiedCartItem) => {
      const snapshotGuest = isGuest
        ? guestItems.find((g) => g.variantId === item.variantId)
        : undefined;
      const previousServerCart = isGuest ? undefined : qc.getQueryData<Cart>(CART_QUERY_KEYS.cart);

      if (isGuest) {
        guestRemoveItem(item.variantId);
      } else if (item.serverId) {
        qc.setQueryData<Cart>(CART_QUERY_KEYS.cart, (prev) => {
          if (!prev) return prev;
          const items = prev.items.filter((i) => i.id !== item.serverId);
          return {
            items,
            totalQuantity: items.reduce((s, i) => s + i.quantity, 0),
            subtotal: items.reduce((s, i) => s + i.lineTotal, 0),
          };
        });
        void cartApi.removeCartItem(item.serverId).catch(() => {
          if (previousServerCart) qc.setQueryData(CART_QUERY_KEYS.cart, previousServerCart);
        });
      }

      showUndoToast({
        title: "Đã xóa khỏi giỏ hàng",
        onUndo: () => {
          if (isGuest && snapshotGuest) {
            guestRestoreItem(snapshotGuest);
          } else if (!isGuest && previousServerCart) {
            qc.setQueryData(CART_QUERY_KEYS.cart, previousServerCart);
            void cartApi
              .addCartItem({ variantId: item.variantId, quantity: item.quantity })
              .then((updated) => qc.setQueryData(CART_QUERY_KEYS.cart, updated))
              .catch(() => undefined);
          }
        },
      });
    },
    [isGuest, guestItems, guestRemoveItem, guestRestoreItem, qc],
  );

  const clearCart = useCallback(async () => {
    if (isGuest) {
      guestClear();
      return;
    }
    await clearMutation.mutateAsync();
  }, [isGuest, guestClear, clearMutation]);

  return {
    cart,
    items: cart.items,
    totalQuantity: cart.totalQuantity,
    subtotal: cart.subtotal,
    isGuest,
    isLoading: !isGuest && cartQuery.isLoading,
    isError: !isGuest && cartQuery.isError,
    error: !isGuest ? cartQuery.error : null,
    refetch: cartQuery.refetch,
    addItem,
    updateQuantity,
    removeItem,
    removeWithUndo,
    clearCart,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    remainingForFreeShipping: Math.max(0, FREE_SHIPPING_THRESHOLD - cart.subtotal),
    qualifiesForFreeShipping: cart.subtotal >= FREE_SHIPPING_THRESHOLD,
  };
}
