import type { Metadata } from "next";
import ContactPage from "@/views/ContactPage";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Thông tin liên hệ chăm sóc khách hàng và showroom SNIDEL × ASA & RUKA.",
};

export default function Page() {
  return <ContactPage />;
}
