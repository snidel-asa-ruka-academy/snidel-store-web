"use client";

const STORAGE_KEY = "snidel:recent-viewed";
const MAX_SLUGS = 6;

export function getRecentViewedSlugs(): string[] {
  try {
    if (typeof window === "undefined") return [];
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is string => typeof s === "string" && s.length > 0).slice(0, MAX_SLUGS);
  } catch {
    return [];
  }
}

export function trackRecentViewedSlug(slug: string): void {
  const trimmed = slug.trim();
  if (!trimmed) return;
  try {
    if (typeof window === "undefined") return;
    const next = [trimmed, ...getRecentViewedSlugs().filter((s) => s !== trimmed)].slice(0, MAX_SLUGS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // SSR or private mode with storage disabled: skip persistence.
  }
}
