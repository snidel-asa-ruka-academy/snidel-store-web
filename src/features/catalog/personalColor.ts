import type { ProductDetail } from "@/types/api";

export type PersonalColorSeason =
  | "Spring Warm"
  | "Summer Cool"
  | "Autumn Mute"
  | "Winter Clear";

export interface PersonalColorHint {
  season: PersonalColorSeason;
  labelVi: string;
  undertoneNote: string;
  bestForTip: string;
}

export interface ColorSwatch {
  colorName: string;
  colorHex: string;
}

export interface SeasonalPresetSwatch extends ColorSwatch {
  labelVi: string;
  editorialNote: string;
  hint: PersonalColorHint;
}

const FALLBACK_HEX = "#D4C9BC";

const SEASON_COPY: Record<PersonalColorSeason, Omit<PersonalColorHint, "season">> = {
  "Spring Warm": {
    labelVi: "Xuân Ấm · Rạng rỡ",
    undertoneNote:
      "Gam ấm, sáng nhẹ và trong trẻo — hợp với làn da có ánh vàng hoặc hồng đào.",
    bestForTip: "Ưu tiên ivory, hồng đào, be sữa và ánh nắng dịu để tôn da tự nhiên.",
  },
  "Summer Cool": {
    labelVi: "Hè Mát · Dịu nhẹ",
    undertoneNote:
      "Gam mát, độ bão hòa thấp và mềm mại — hợp với da có undertone hồng hoặc xanh nhẹ.",
    bestForTip: "Chọn hồng phấn, xanh bụi, lavender pha sương để giữ vẻ thanh thoát.",
  },
  "Autumn Mute": {
    labelVi: "Thu Trầm · Ấm dịu",
    undertoneNote:
      "Gam ấm đất, trầm và hơi khói — hợp với da ấm, tóc nâu hoặc ánh đồng.",
    bestForTip: "Espresso, nâu caramel, ô liu và be đất giúp tổng thể sâu và sang.",
  },
  "Winter Clear": {
    labelVi: "Đông Sáng · Tương phản",
    undertoneNote:
      "Gam mát, đậm hoặc sắc nét — hợp với da sáng tương phản cao và undertone xanh.",
    bestForTip: "Thử xanh navy, đỏ rượu, đen tuyền hoặc trắng tinh để tạo điểm nhấn rõ.",
  },
};

export function normalizeHexColor(colorHex?: string | null): string | null {
  if (typeof colorHex !== "string") return null;
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colorHex.trim());
  if (!match) return null;
  const raw = match[1];
  const expanded =
    raw.length === 3
      ? raw
          .split("")
          .map((digit) => digit + digit)
          .join("")
      : raw;
  return `#${expanded.toUpperCase()}`;
}

function hexToRgb(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function rgbToHsl(r: number, g: number, b: number) {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const lightness = (max + min) / 2;

  let hue = 0;
  if (delta !== 0) {
    if (max === red) {
      hue = 60 * (((green - blue) / delta) % 6);
    } else if (max === green) {
      hue = 60 * ((blue - red) / delta + 2);
    } else {
      hue = 60 * ((red - green) / delta + 4);
    }
    if (hue < 0) hue += 360;
  }

  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  return { h: hue, s: saturation, l: lightness };
}

export function hexToRgba(colorHex: string | null | undefined, alpha: number): string {
  const { r, g, b } = hexToRgb(normalizeHexColor(colorHex) ?? FALLBACK_HEX);
  const clamped = Math.min(1, Math.max(0, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}

export function classifyPersonalColor(colorHex?: string | null): PersonalColorHint {
  const hex = normalizeHexColor(colorHex) ?? FALLBACK_HEX;
  const { r, g, b } = hexToRgb(hex);
  const { h, s, l } = rgbToHsl(r, g, b);
  const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
  const hueWarmth = Math.cos(((h - 30) * Math.PI) / 180);
  const warmth = (r - b) / 255 + hueWarmth * Math.min(chroma, 0.16) * 1.4;
  const clarity = chroma * (1 - Math.abs(2 * l - 1) * 0.35);

  let season: PersonalColorSeason;
  if (chroma < 0.02 && l < 0.45) {
    season = "Winter Clear";
  } else if (warmth >= 0) {
    season = l >= 0.58 || (l >= 0.46 && clarity >= 0.14) ? "Spring Warm" : "Autumn Mute";
  } else {
    season = l < 0.44 || (clarity >= 0.32 && s >= 0.5) ? "Winter Clear" : "Summer Cool";
  }

  return { season, ...SEASON_COPY[season] };
}

export function getVariantColorSwatches(product: ProductDetail): ColorSwatch[] {
  const seen = new Set<string>();
  const swatches: ColorSwatch[] = [];
  for (const variant of product.variants) {
    const colorName = variant.colorName.trim();
    if (!colorName) continue;
    const colorHex = normalizeHexColor(variant.colorHex) ?? FALLBACK_HEX;
    const key = `${colorName.toLocaleLowerCase("vi")}|${colorHex}`;
    if (seen.has(key)) continue;
    seen.add(key);
    swatches.push({ colorName, colorHex });
  }
  return swatches;
}

export const SEASONAL_PRESET_SWATCHES: SeasonalPresetSwatch[] = [
  {
    colorName: "Ivory",
    colorHex: "#FAF7F2",
    labelVi: "Ngà tinh",
    editorialNote: "Nền sáng dịu, dễ làm nổi bật cả undertone ấm lẫn mát.",
    hint: classifyPersonalColor("#FAF7F2"),
  },
  {
    colorName: "Blush",
    colorHex: "#EBC8CF",
    labelVi: "Hồng phấn",
    editorialNote: "Sắc hồng mềm có ánh ấm nhẹ, hợp làn da sáng rạng rỡ.",
    hint: classifyPersonalColor("#EBC8CF"),
  },
  {
    colorName: "Dusty Blue",
    colorHex: "#CBDCE8",
    labelVi: "Xanh bụi",
    editorialNote: "Xanh mát pha sương khói, cân bằng làn da thiên mát.",
    hint: classifyPersonalColor("#CBDCE8"),
  },
  {
    colorName: "Espresso",
    colorHex: "#4A3730",
    labelVi: "Nâu Espresso",
    editorialNote: "Trầm ấm có chiều sâu, tôn lên vẻ sang của tông da ấm.",
    hint: classifyPersonalColor("#4A3730"),
  },
];
