import type { MetadataRoute } from "next";

const SITE_URL = "https://snidel-store-web.vercel.app";
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  process.env.VITE_API_BASE_URL ??
  "https://snidel-store-api.onrender.com";

interface ProductSlugPage {
  items?: Array<{ slug: string; updatedAt?: string }>;
  content?: Array<{ slug: string; updatedAt?: string }>;
}

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/lookbook`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/community`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/styling`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/try-on`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/fit-check`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/size-guide`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  try {
    const res = await fetch(`${API_BASE}/api/v1/products?size=100&page=0`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return staticRoutes;
    const data = (await res.json()) as ProductSlugPage;
    const list = data.items ?? data.content ?? [];
    const productRoutes: MetadataRoute.Sitemap = list
      .filter((item) => Boolean(item.slug))
      .map((item) => ({
        url: `${SITE_URL}/products/${item.slug}`,
        lastModified: item.updatedAt ? new Date(item.updatedAt) : now,
        changeFrequency: "weekly",
        priority: 0.8,
      }));
    return [...staticRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
