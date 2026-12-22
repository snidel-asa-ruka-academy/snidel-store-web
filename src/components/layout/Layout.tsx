import { Outlet } from "react-router";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";

export function Layout() {
  return (
    <div className="min-h-dvh bg-[#FAF7F2] text-[#1F1B1A]">
      <Navbar />
      <main className="pt-20 md:pt-24">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
