import type { Metadata } from "next";
import GuestOrderLookupPage from "@/views/GuestOrderLookupPage";

export const metadata: Metadata = {
  title: "Tra cứu đơn hàng",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <GuestOrderLookupPage />;
}
