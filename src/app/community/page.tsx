import type { Metadata } from "next";
import CommunityPage from "@/views/CommunityPage";

export const metadata: Metadata = {
  title: "Cộng đồng My Select",
  description: "Các bản phối đồ được cộng đồng SNIDEL × ASA & RUKA chia sẻ.",
};

export default function Page() {
  return <CommunityPage />;
}
