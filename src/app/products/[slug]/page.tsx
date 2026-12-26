import type { Metadata } from "next";
import ProductDetailPage from "@/views/ProductDetailPage";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  process.env.VITE_API_BASE_URL ??
  "https://snidel-store-api.onrender.com";

interface ProductSeoData {
  name?: string;
  description?: string | null;
  stylingNote?: string | null;
  basePrice?: number;
  images?: Array<{ imageUrl?: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const res = await fetch(`${API_BASE}/api/v1/products/${encodeURIComponent(slug)}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      return { title: "Chi tiết sản phẩm" };
    }
    const product = (await res.json()) as ProductSeoData;
    const title = product.name ?? "Chi tiết sản phẩm";
    const priceNote =
      typeof product.basePrice === "number"
        ? ` — ${new Intl.NumberFormat("vi-VN").format(product.basePrice)}₫`
        : "";
    const description =
      (product.stylingNote || product.description || "Thiết kế tuyển chọn từ SNIDEL × ASA & RUKA.")
        .slice(0, 155) + priceNote;
    const firstImage = product.images?.[0]?.imageUrl;
    const ogImages =
      firstImage && firstImage.startsWith("https://") ? [{ url: firstImage, alt: title }] : undefined;

    return {
      title,
      description,
      openGraph: {
        title: `${title}${priceNote}`,
        description,
        type: "website",
        images: ogImages,
      },
      twitter: {
        card: ogImages ? "summary_large_image" : "summary",
        title: `${title}${priceNote}`,
        description,
        images: ogImages ? [ogImages[0].url] : undefined,
      },
    };
  } catch {
    return { title: "Chi tiết sản phẩm" };
  }
}

export default function Page() {
  return <ProductDetailPage />;
}
