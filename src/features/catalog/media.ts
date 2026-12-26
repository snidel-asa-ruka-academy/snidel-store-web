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

/** Verified real model-worn photos (640px) for the 13 live catalog SKUs. */
export const MODEL_IMAGE_BY_SLUG: Record<string, string> = {
  "blush-shaggy-cardigan-slip": "/images-1/models/look-1-640.webp",
  "ribbon-bow-pinafore": "/images-1/models/look-2-640.webp",
  "blush-teddy-lace-mini": "/images-1/models/look-3-640.webp",
  "belted-wool-maxi-trench": "/images-1/models/look-4-640.webp",
  "houndstooth-bow-cape-coat": "/images-1/models/look-5-640.webp",
  "sheer-polka-dot-ruffle-dress": "/images-1/models/look-6-640.webp",
  "tulle-flare-mini-skort-black": "/images-1/models/look-5-640.webp",
  "square-toe-long-boots-beige": "/images-1/models/look-4-640.webp",
  "square-toe-long-boots-black": "/images-1/models/look-3-640.webp",
  "bow-chunky-heel-pumps-black": "/images-1/models/look-6-640.webp",
  "quilted-vanity-bag-floral": "/images-1/models/look-2-640.webp",
  "quilted-vanity-bag-black": "/images-1/models/look-5-640.webp",
  "long-shoulder-bag-mocha": "/images-1/models/look-3-640.webp",
};

/** Verified real model-worn photos (1080px) used as the second PDP gallery item. */
export const MODEL_GALLERY_BY_SLUG: Record<string, string> = {
  "blush-shaggy-cardigan-slip": "/images-1/models/look-1-1080.webp",
  "ribbon-bow-pinafore": "/images-1/models/look-2-1080.webp",
  "blush-teddy-lace-mini": "/images-1/models/look-3-1080.webp",
  "belted-wool-maxi-trench": "/images-1/models/look-4-1080.webp",
  "houndstooth-bow-cape-coat": "/images-1/models/look-5-1080.webp",
  "sheer-polka-dot-ruffle-dress": "/images-1/models/look-6-1080.webp",
  "tulle-flare-mini-skort-black": "/images-1/models/look-5-1080.webp",
  "square-toe-long-boots-beige": "/images-1/models/look-4-1080.webp",
  "square-toe-long-boots-black": "/images-1/models/look-3-1080.webp",
  "bow-chunky-heel-pumps-black": "/images-1/models/look-6-1080.webp",
  "quilted-vanity-bag-floral": "/images-1/models/look-2-1080.webp",
  "quilted-vanity-bag-black": "/images-1/models/look-5-1080.webp",
  "long-shoulder-bag-mocha": "/images-1/models/look-3-1080.webp",
};

/** Verified product-only photos for the 13 live catalog SKUs. */
export const PRODUCT_IMAGE_BY_SLUG: Record<string, string> = {
  "blush-shaggy-cardigan-slip": "/images-1/products/blush-shaggy-cardigan-slip.webp",
  "ribbon-bow-pinafore": "/images-1/products/ribbon-bow-pinafore.webp",
  "blush-teddy-lace-mini": "/images-1/products/blush-teddy-lace-mini.webp",
  "belted-wool-maxi-trench": "/images-1/products/belted-wool-maxi-trench.webp",
  "houndstooth-bow-cape-coat": "/images-1/products/houndstooth-bow-cape-coat.webp",
  "sheer-polka-dot-ruffle-dress": "/images-1/products/sheer-polka-dot-ruffle-dress.webp",
  "tulle-flare-mini-skort-black": "/images/snidel-1201/product-only/SWFP265149_c_009_L.jpg",
  "square-toe-long-boots-beige": "/images/snidel-1201/product-only/SWGS265617_c_056_L.jpg",
  "square-toe-long-boots-black": "/images/snidel-1201/product-only/SWGS265617_c_009_L.jpg",
  "bow-chunky-heel-pumps-black": "/images/snidel-1201/product-only/SWGS265619_c_009_L.jpg",
  "quilted-vanity-bag-floral": "/images/snidel-1201/product-only/SWGB265630_c_930_L.jpg",
  "quilted-vanity-bag-black": "/images/snidel-1201/product-only/SWGB265630_c_009_L.jpg",
  "long-shoulder-bag-mocha": "/images/snidel-1201/product-only/SWGB265625_c_058_L.jpg",
};

export function resolveProductModeImage(
  slug: string,
  primaryImageUrl: string | null | undefined,
  editionCode: string | null | undefined,
  mode: ProductImageMode,
  secondaryImageUrl?: string | null,
): string {
  if (mode === "model") {
    return MODEL_IMAGE_BY_SLUG[slug] ?? resolveProductImage(slug, primaryImageUrl, editionCode);
  }
  return PRODUCT_IMAGE_BY_SLUG[slug] ?? resolveProductImage(slug, secondaryImageUrl ?? primaryImageUrl, editionCode);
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
  if (process.env.NODE_ENV === "production") {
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
    const gallery: ResolvedGalleryItem[] = realImages.map((img) => ({
      src: img.imageUrl,
      altText: img.altText,
      colorName: img.colorName,
      isPrimary: img.isPrimary,
    }));
    const modelGallerySrc = MODEL_GALLERY_BY_SLUG[slug];
    if (modelGallerySrc && !gallery.some((item) => item.src === modelGallerySrc)) {
      gallery.push({
        src: modelGallerySrc,
        altText: "Ảnh người mẫu mặc",
        colorName: null,
        isPrimary: false,
      });
    }
    return gallery;
  }

  if (process.env.NODE_ENV === "production") {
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
