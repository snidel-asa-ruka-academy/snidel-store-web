import type { Metadata } from "next";
import LookbookPage from "@/views/LookbookPage";

export const metadata: Metadata = {
  title: "Lookbook",
  description: "Bộ ảnh biên tập và gợi ý phối đồ SNIDEL × ASA & RUKA.",
};

export default function Page() {
  return <LookbookPage />;
}
