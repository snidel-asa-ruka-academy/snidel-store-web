export type GiftStatus = "PENDING_CLAIM" | "CLAIMED" | string;

/**
 * Variant exposed to the gift recipient.
 * Backend contract guarantees ZERO price fields — never add or display price.
 */
export interface GiftVariant {
  id: number;
  colorName: string;
  colorHex?: string | null;
  size: string;
  stock: number;
}

/** Public gift card payload returned by GET /api/v1/gifts/{token}. */
export interface GiftCard {
  giftToken: string;
  senderName: string;
  recipientName: string;
  giftMessage?: string | null;
  productName: string;
  productSlug: string;
  primaryImageUrl?: string | null;
  editionCode?: string | null;
  status: GiftStatus;
  availableVariants: GiftVariant[];
  claimedAt?: string | null;
  createdAt: string;
}

/** Response returned by POST /api/v1/gifts. */
export interface GiftCreated {
  giftToken: string;
  status: GiftStatus;
  productName: string;
  recipientName: string;
  createdAt: string;
}

export interface CreateGiftRequest {
  senderName: string;
  recipientName: string;
  giftMessage?: string;
  productSlug: string;
  editionCode?: string | null;
}

export interface ClaimGiftRequest {
  variantId: number;
  recipientPhone: string;
  shippingAddress: string;
}

/** Summary row returned by GET /api/v1/gifts/me (gifts sent by the caller). */
export interface SentGift {
  giftToken: string;
  status: GiftStatus;
  senderName?: string;
  recipientName: string;
  giftMessage?: string | null;
  productName: string;
  productSlug?: string;
  primaryImageUrl?: string | null;
  editionCode?: string | null;
  claimedAt?: string | null;
  createdAt: string;
}
