import type { Metadata } from "next";
import FitCheckPage from "@/views/FitCheckPage";

export const metadata: Metadata = {
  title: "Hỏi bạn thân",
  description: "Tạo phòng bình chọn trang phục và gửi bạn bè góp ý nhanh.",
};

export default function Page() {
  return <FitCheckPage />;
}
