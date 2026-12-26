import type { MetadataRoute } from "next";

const SITE_URL = "https://snidel-store-web.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/checkout", "/account", "/orders/", "/lookup"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
