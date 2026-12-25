"use client";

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

