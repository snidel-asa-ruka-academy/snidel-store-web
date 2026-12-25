import type { Metadata } from "next";
import PolicyPage from "@/views/PolicyPage";

export const metadata: Metadata = {
  title: "Chính sách",
  description: "Chính sách giao hàng, đổi trả và bảo mật của SNIDEL × ASA & RUKA.",
};

export default function Page() {
  return <PolicyPage />;
}
