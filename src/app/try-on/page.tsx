import type { Metadata } from "next";
import TryOnStudioPage from "@/views/TryOnStudioPage";

export const metadata: Metadata = {
  title: "Phòng thử đồ AI",
  description: "Thử đồ ảo cùng AI và tạo bìa tạp chí cá nhân SNIDEL × ASA & RUKA.",
};

export default function Page() {
  return <TryOnStudioPage />;
}
