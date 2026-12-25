export type ShippingMethodCode = "STANDARD" | "EXPRESS";
export type ShippingZone = "INNER_CITY" | "PROVINCE";

export const FREE_SHIPPING_THRESHOLD = 2_000_000;

export interface ShippingQuote {
  zone: ShippingZone;
  shippingFee: number;
  estimatedDays: string;
  qualifiesForFreeShipping: boolean;
}

const INNER_CITY_KEYWORDS = [
  "ho chi minh",
  "tp hcm",
  "tphcm",
  "hcm",
  "sai gon",
  "saigon",
  "ha noi",
  "hanoi",
  "hn",
];

const INNER_CITY_PATTERN = new RegExp(
  `\\b(${INNER_CITY_KEYWORDS.map((keyword) => keyword.replaceAll(" ", "\\s+")).join("|")})\\b`,
);

function normalizeProvince(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function isInnerCityProvince(province: string): boolean {
  return INNER_CITY_PATTERN.test(normalizeProvince(province));
}

export function estimateShippingFee(
  subtotal: number,
  province: string,
  method: ShippingMethodCode,
): ShippingQuote {
  const zone: ShippingZone = isInnerCityProvince(province) ? "INNER_CITY" : "PROVINCE";
  const qualifiesForFreeShipping =
    method === "STANDARD" && subtotal >= FREE_SHIPPING_THRESHOLD;

  const shippingFee =
    method === "EXPRESS"
      ? 55_000
      : qualifiesForFreeShipping
        ? 0
        : zone === "INNER_CITY"
          ? 25_000
          : 35_000;

  const estimatedDays =
    method === "EXPRESS"
      ? "1–2 ngày"
      : zone === "INNER_CITY"
        ? "2–3 ngày"
        : "3–5 ngày";

  return { zone, shippingFee, estimatedDays, qualifiesForFreeShipping };
}
