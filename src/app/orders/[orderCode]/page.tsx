import type { Metadata } from "next";
import OrderSuccessPage from "@/views/OrderSuccessPage";

export const metadata: Metadata = {
  title: "Chi tiết đơn hàng",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <OrderSuccessPage />;
}
