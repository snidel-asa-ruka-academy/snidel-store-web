import type { Metadata } from "next";
import FitCheckPage from "@/views/FitCheckPage";

export const metadata: Metadata = {
  title: "Bình chọn trang phục",
  description: "Tham gia bình chọn thiết kế đẹp nhất cùng bạn bè.",
};

export default function Page() {
  return <FitCheckPage />;
}
