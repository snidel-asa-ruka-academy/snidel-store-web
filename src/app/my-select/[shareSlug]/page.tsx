import type { Metadata } from "next";
import SharedLookbookPage from "@/views/SharedLookbookPage";

export const metadata: Metadata = {
  title: "My Select Lookbook",
  description: "Xem và nhập trọn bộ lookbook chia sẻ từ SNIDEL × ASA & RUKA.",
};

export default function Page() {
  return <SharedLookbookPage />;
}
