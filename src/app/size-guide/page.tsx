import type { Metadata } from "next";
import SizeGuidePage from "@/views/SizeGuidePage";

export const metadata: Metadata = {
  title: "Hướng dẫn chọn size",
  description: "Bảng số đo chi tiết và mẹo chọn size chuẩn cho từng phom dáng SNIDEL.",
};

export default function Page() {
  return <SizeGuidePage />;
}
