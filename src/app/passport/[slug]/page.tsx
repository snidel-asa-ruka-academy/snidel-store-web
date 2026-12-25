import type { Metadata } from "next";
import PassportPage from "@/views/PassportPage";

export const metadata: Metadata = {
  title: "Product Passport",
  description: "Nguồn gốc, hướng dẫn bảo quản và thông tin biên tập của thiết kế SNIDEL × ASA & RUKA.",
};

export default function Page() {
  return <PassportPage />;
}
