export type EditionId = "1023" | "1201";

export interface EditionMeta {
  id: EditionId;
  code: EditionId;
  name: string;
  shortLabel: string;
  issueTitle: string;
  season: string;
  accent: string;
  accentInk: string;
  pairingNote: string;
}

export const EDITION_META: Record<EditionId, EditionMeta> = {
  "1023": {
    id: "1023",
    code: "1023",
    name: "MY SELECT",
    shortLabel: "1023 · MY SELECT",
    issueTitle: "The Atelier Issue",
    season: "AW26",
    accent: "#CBDCE8",
    accentInk: "#4B687D",
    pairingNote:
      "Phối cùng bốt da cao gót và phụ kiện ánh kim để hoàn thiện tinh thần Street × Formal.",
  },
  "1201": {
    id: "1201",
    code: "1201",
    name: "HOLIDAY EDITION",
    shortLabel: "1201 · HOLIDAY EDITION",
    issueTitle: "The Holiday Issue",
    season: "HOLIDAY 26",
    accent: "#EBC8CF",
    accentInk: "#9E5A69",
    pairingNote:
      "Kết hợp cùng phụ kiện ngọc trai và bốt da ánh bóng cho vẻ thanh lịch mùa lễ hội.",
  },
};

export interface EditionSource {
  editionCode?: string | null;
  slug?: string | null;
  name?: string | null;
  primaryImageUrl?: string | null;
}

/** Resolve edition metadata from real API fields, falling back to slug/name hints. */
export function resolveEdition(source: EditionSource): EditionMeta {
  if (source.editionCode === "1023" || source.editionCode === "1201") {
    return EDITION_META[source.editionCode];
  }
  const haystack = `${source.slug ?? ""} ${source.name ?? ""} ${source.primaryImageUrl ?? ""}`.toLowerCase();
  if (haystack.includes("1201") || haystack.includes("holiday")) {
    return EDITION_META["1201"];
  }
  return EDITION_META["1023"];
}

export function buildPassportUrl(slug: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/passport/${encodeURIComponent(slug)}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy copy path.
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function fnv1a(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function finderModule(row: number, col: number): boolean {
  if (row < 0 || col < 0 || row > 6 || col > 6) return false;
  const ring = row === 0 || row === 6 || col === 0 || col === 6;
  const core = row >= 2 && row <= 4 && col >= 2 && col <= 4;
  return ring || core;
}

function dataModule(seed: number, row: number, col: number): boolean {
  let x = (seed ^ Math.imul(row + 1, 374761393) ^ Math.imul(col + 1, 668265263)) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  return ((x ^ (x >>> 16)) & 1) === 1;
}

/**
 * Deterministic QR-style matrix (finder patterns + seeded data modules).
 * Used purely as a visual passport mark — no external QR service involved.
 */
export function buildQrMatrix(value: string, size = 25): boolean[][] {
  const seed = fnv1a(value);
  const matrix: boolean[][] = [];
  for (let row = 0; row < size; row += 1) {
    const line: boolean[] = [];
    for (let col = 0; col < size; col += 1) {
      const topLeft = row < 8 && col < 8;
      const topRight = row < 8 && col >= size - 8;
      const bottomLeft = row >= size - 8 && col < 8;
      if (topLeft) line.push(finderModule(row, col));
      else if (topRight) line.push(finderModule(row, col - (size - 7)));
      else if (bottomLeft) line.push(finderModule(row - (size - 7), col));
      else line.push(dataModule(seed, row, col));
    }
    matrix.push(line);
  }
  return matrix;
}

/** SVG path for a QR matrix, drawn on a 1-unit-per-module coordinate grid. */
export function buildQrPath(matrix: boolean[][]): string {
  const parts: string[] = [];
  matrix.forEach((row, rowIndex) => {
    row.forEach((on, colIndex) => {
      if (on) parts.push(`M${colIndex} ${rowIndex}h1v1h-1z`);
    });
  });
  return parts.join("");
}
