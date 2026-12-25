import type { Metadata } from "next";
import GiftCardPage from "@/views/GiftCardPage";

export const metadata: Metadata = {
  title: "Thiệp quà tặng",
  description: "Mở thiệp quà tặng từ SNIDEL × ASA & RUKA.",
};

export default function Page() {
  return <GiftCardPage />;
}
