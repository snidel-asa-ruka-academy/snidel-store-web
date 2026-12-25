import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "../index.css";
import { Providers } from "./providers";

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant-garamond",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const SITE_URL = "https://snidel-store-web.vercel.app";

export const viewport: Viewport = {
  themeColor: "#FAF7F2",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SNIDEL × ASA & RUKA — Web Storefront",
    template: "%s | SNIDEL × ASA & RUKA",
  },
  description:
    "SNIDEL × ASA & RUKA — Bộ sưu tập thời trang nữ phong cách biên tập, tuyển chọn theo từng edition. Khám phá lookbook và mua sắm trực tuyến.",
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "SNIDEL × ASA & RUKA — Web Storefront",
    description:
      "Bộ sưu tập thời trang nữ phong cách biên tập, tuyển chọn theo từng edition. Khám phá lookbook và mua sắm trực tuyến.",
    type: "website",
    url: SITE_URL,
    siteName: "SNIDEL × ASA & RUKA",
    locale: "vi_VN",
  },
  twitter: {
    card: "summary_large_image",
    title: "SNIDEL × ASA & RUKA — Web Storefront",
    description:
      "Bộ sưu tập thời trang nữ phong cách biên tập, tuyển chọn theo từng edition.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="bg-[#FAF7F2] text-[#1F1B1A] antialiased selection:bg-[#EBC8CF] selection:text-[#1F1B1A]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
