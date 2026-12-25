import type { Metadata } from "next";
import HomePage from "@/views/HomePage";

export const metadata: Metadata = {
  title: { absolute: "SNIDEL × ASA & RUKA — Web Storefront" },
  description: "Khám phá bộ sưu tập SNIDEL × ASA & RUKA — phong cách thời trang nữ biên tập, lookbook và mua sắm trực tuyến.",
};

export default function Page() {
  return <HomePage />;
}
