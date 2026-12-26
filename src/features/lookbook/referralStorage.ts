"use client";

const STORAGE_KEY = "snidel:lookbook-ref";

export function saveLookbookRef(slug: string): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, slug);
  } catch {
    // Storage unavailable (private mode / quota); attribution is best-effort.
  }
}

export function getLookbookRef(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function clearLookbookRef(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable; nothing to clear.
  }
}
