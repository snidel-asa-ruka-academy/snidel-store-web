import type { ProductImage } from "@/types/api";

export type EditionCode = "1023" | "1201";
export type ProductImageMode = "model" | "product";

export const NEUTRAL_PRODUCT_PLACEHOLDER = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="400" height="500">
  <rect x="0.5" y="0.5" width="399" height="499" fill="#F3EDE4" stroke="#D4C9BC" stroke-width="1"/>
  <text x="200" y="256" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="26" letter-spacing="6" fill="#7A6658">SNIDEL</text>
</svg>`,
)}`;

const FALLBACK_BY_EDITION: Record<EditionCode, string[]> = {
  "1023": [
    "/images/snidel-1023/pc-rail-01.webp",
    "/images/snidel-1023/pc-rail-02.webp",
    "/images/snidel-1023/meets-05.webp",
  ],
  "1201": [
    "/images/snidel-1201/photo-2447-pc.webp",
    "/images/snidel-1201/photo-2379-pc.webp",
    "/images/snidel-1201/photo-2763-pc.webp",
  ],
};

const FALLBACK_BY_KEYWORD: { keywords: string[]; edition: EditionCode; index: number }[] = [
  { keywords: ["napoleon", "gobelin"], edition: "1023", index: 0 },
  { keywords: ["fur", "16.5", "plush"], edition: "1023", index: 2 },
  { keywords: ["ribbon", "pinafore", "lace"], edition: "1023", index: 1 },
  { keywords: ["tweed", "sequin", "crystal"], edition: "1201", index: 0 },
  { keywords: ["down", "ivory", "coat"], edition: "1201", index: 2 },
  { keywords: ["tulle", "gown", "botanical"], edition: "1201", index: 1 },
  { keywords: ["cardigan", "knit", "velvet"], edition: "1201", index: 1 },
  { keywords: ["skirt", "satin"], edition: "1201", index: 0 },
];

const PRODUCT_ONLY_BY_EDITION: Record<EditionCode, string[]> = {
  "1023": ["/images/snidel-1023/product/stack-c-02.webp_a9cef670.png", "/images/snidel-1023/product/stack-b-01.webp_641e6565.png", "/images/snidel-1023/product/meets-05.webp_d32b3070.png", "/images/snidel-1023/product/meets-02.webp_f2caf24c.png"],
  "1201": ["/images/snidel-1201/official-products/SWFC265068_c_003_L.jpg", "/images/snidel-1201/official-products/SWNT265121_c_089_L.jpg", "/images/snidel-1201/official-products/SWGB265629_c_035_L.jpg", "/images/snidel-1201/product-only/SWGS265620_c_058_L.jpg"],
};

export function resolveProductModeImage(slug: string, primaryImageUrl: string | null | undefined, editionCode: string | null | undefined, mode: ProductImageMode): string {
  if (mode === "model" || !import.meta.env.DEV) {
    return resolveProductImage(slug, primaryImageUrl, editionCode);
  }
  const edition = inferEdition(slug, primaryImageUrl, editionCode);
  const index = [...slug.toLowerCase()].reduce((sum, char) => sum + char.charCodeAt(0), 0) % PRODUCT_ONLY_BY_EDITION[edition].length;
  return PRODUCT_ONLY_BY_EDITION[edition][index];
}

export function isPlaceholderImageUrl(url?: string | null): boolean {
  if (!url) return true;
  return url.startsWith("https://snidel.com/assets/");
}

function inferEdition(
  slugOrName: string,
  imageUrl?: string | null,
  editionCode?: string | null,
): EditionCode {
  if (editionCode === "1023" || editionCode === "1201") return editionCode;
  const haystack = `${slugOrName} ${imageUrl ?? ""}`.toLowerCase();
  if (haystack.includes("1023") || haystack.includes("my-select") || haystack.includes("my select")) {
    return "1023";
  }
  if (haystack.includes("1201") || haystack.includes("holiday")) {
    return "1201";
  }
  return "1023";
}

/**
 * Resolve a single product image for web: real URL passes through.
 * Missing/placeholder URLs use keyword/edition fallbacks in dev only,
 * and a neutral placeholder in production so another product's photo is never shown.
 */
export function resolveProductImage(
  slugOrName: string,
  imageUrl?: string | null,
  editionCode?: string | null,
): string {
  if (imageUrl && !isPlaceholderImageUrl(imageUrl)) {
    return imageUrl;
  }
  if (!import.meta.env.DEV) {
    return NEUTRAL_PRODUCT_PLACEHOLDER;
  }
  const edition = inferEdition(slugOrName, imageUrl, editionCode);
  const haystack = `${slugOrName} ${imageUrl ?? ""}`.toLowerCase();
  for (const rule of FALLBACK_BY_KEYWORD) {
    if (rule.keywords.some((k) => haystack.includes(k))) {
      return FALLBACK_BY_EDITION[rule.edition][rule.index];
    }
  }
  return FALLBACK_BY_EDITION[edition][0];
}

export interface ResolvedGalleryItem {
  src: string;
  altText?: string | null;
  colorName?: string | null;
  isPrimary: boolean;
}

/**
 * Resolve a PDP gallery: real images first (sorted), otherwise dev-only
 * edition fallbacks or a single neutral placeholder in production.
 */
export function resolveProductGallery(
  slug: string,
  images: ProductImage[],
  editionCode?: string | null,
): ResolvedGalleryItem[] {
  const realImages = images
    .filter((img) => !isPlaceholderImageUrl(img.imageUrl))
    .sort((a, b) => a.displayOrder - b.displayOrder);

  if (realImages.length > 0) {
    return realImages.map((img) => ({
      src: img.imageUrl,
      altText: img.altText,
      colorName: img.colorName,
      isPrimary: img.isPrimary,
    }));
  }

  if (!import.meta.env.DEV) {
    return [{ src: NEUTRAL_PRODUCT_PLACEHOLDER, altText: null, colorName: null, isPrimary: true }];
  }

  const edition = inferEdition(slug, undefined, editionCode);
  const fallbacks = FALLBACK_BY_EDITION[edition];
  return fallbacks.map((src, idx) => ({
    src,
    altText: slug,
    isPrimary: idx === 0,
  }));
}

export function formatEditDisplay(
  editionCode?: string | null,
  editLabel?: string | null,
): string | undefined {
  const labelPart = editLabel ? editLabel.replace("_", " ") : undefined;
  if (editionCode && labelPart) {
    return `${editionCode} · ${labelPart}`;
  }
  return editionCode ?? labelPart ?? undefined;
}
