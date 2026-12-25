import type { Metadata } from "next";
import CatalogPage from "@/views/CatalogPage";

export const metadata: Metadata = {
  title: "Bộ sưu tập",
  description: "Tất cả thiết kế SNIDEL × ASA & RUKA — lọc theo ấn bản, kích cỡ, dòng sản phẩm và mức giá.",
};

export default function Page() {
  return <CatalogPage />;
}
