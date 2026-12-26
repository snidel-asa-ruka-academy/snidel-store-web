"use client";

import { useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/authStore";
import { showToast } from "@/lib/toastStore";
import { isApiError } from "@/types/problemDetail";
import { useGuestWishlistStore } from "./guestWishlist";
import { addToWishlist, fetchWishlist, removeFromWishlist } from "./wishlistApi";
import type { WishlistItem, WishlistProductInput } from "./types";

export const WISHLIST_QUERY_KEY = ["wishlist"] as const;

const EMPTY: WishlistItem[] = [];

function snapshot(product: WishlistProductInput): WishlistItem {
  return {
    id: product.id,
    productId: product.id,
    slug: product.slug,
    name: product.name,
    basePrice: product.basePrice,
    primaryImageUrl: product.primaryImageUrl ?? null,
    editionCode: product.editionCode ?? null,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Unified wishlist hook: members use /api/v1/wishlist/**, guests use localStorage.
 */
export function useWishlist() {
  const profile = useAuthStore((s) => s.profile);
  const isGuest = !profile;
  const memberUid = profile ? (profile.firebaseUid || String(profile.id)) : null;
  const qc = useQueryClient();
  const guestItems = useGuestWishlistStore((s) => s.items);
  const guestToggle = useGuestWishlistStore((s) => s.toggle);
  const mergedUidRef = useRef<string | null>(null);

  // Merge guest wishlist into the member account once per sign-in session.
  useEffect(() => {
    if (!memberUid) {
      mergedUidRef.current = null;
      return;
    }
    if (mergedUidRef.current === memberUid) return;
    mergedUidRef.current = memberUid;

    const pending = [...useGuestWishlistStore.getState().items];
    if (pending.length === 0) return;

    void (async () => {
      for (const item of pending) {
        try {
          await addToWishlist(item.productId);
        } catch {
          // Keep merging remaining items even if one product is unavailable.
        }
      }
      useGuestWishlistStore.getState().clear();
      await qc.invalidateQueries({ queryKey: WISHLIST_QUERY_KEY });
    })();
  }, [memberUid, qc]);

  const query = useQuery({
    queryKey: WISHLIST_QUERY_KEY,
    queryFn: fetchWishlist,
    enabled: !isGuest,
  });

  const items = isGuest ? guestItems : (query.data ?? EMPTY);

  const isWishlisted = useCallback(
    (productId: number) => items.some((item) => item.productId === productId),
    [items],
  );

  const toggleWishlist = useCallback(
    async (product: WishlistProductInput) => {
      if (isGuest) {
        guestToggle(snapshot(product));
        return;
      }
      const exists = items.some((item) => item.productId === product.id);
      try {
        if (exists) {
          await removeFromWishlist(product.id);
          qc.setQueryData<WishlistItem[]>(WISHLIST_QUERY_KEY, (prev) =>
            (prev ?? EMPTY).filter((item) => item.productId !== product.id),
          );
        } else {
          const created = await addToWishlist(product.id);
          const item =
            created && typeof created === "object" && "productId" in created
              ? created
              : snapshot(product);
          qc.setQueryData<WishlistItem[]>(WISHLIST_QUERY_KEY, (prev) => {
            const list = prev ?? EMPTY;
            return list.some((i) => i.productId === product.id) ? list : [item, ...list];
          });
        }
      } catch (error) {
        showToast({
          kind: "error",
          title: exists ? "Không thể bỏ yêu thích" : "Không thể lưu yêu thích",
          description: isApiError(error) ? error.detail : "Vui lòng thử lại sau giây lát.",
        });
      }
    },
    [isGuest, items, guestToggle, qc],
  );

  return {
    items,
    isWishlisted,
    toggleWishlist,
    isLoading: !isGuest && query.isLoading,
    isError: !isGuest && query.isError,
    refetch: query.refetch,
  };
}
