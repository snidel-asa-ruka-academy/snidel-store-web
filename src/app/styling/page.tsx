import type { Metadata } from "next";
import StylingAppointmentPage from "@/views/StylingAppointmentPage";

export const metadata: Metadata = {
  title: "Đặt lịch phối đồ 1-1",
  description: "Đặt lịch tư vấn phong cách riêng cùng stylist SNIDEL × ASA & RUKA.",
};

export default function Page() {
  return <StylingAppointmentPage />;
}
