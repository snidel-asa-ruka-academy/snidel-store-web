import type { Metadata } from "next";
import FaqPage from "@/views/FaqPage";

export const metadata: Metadata = {
  title: "Câu hỏi thường gặp",
  description: "Giải đáp thắc mắc về đặt hàng, thanh toán, vận chuyển và đổi trả.",
};

export default function Page() {
  return <FaqPage />;
}
