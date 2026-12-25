"use client";

import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";

export function Layout({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#FAF7F2] text-[#1F1B1A]">
      <Navbar />
      <main className="pt-20 md:pt-24">{children}</main>
      <Footer />
    </div>
  );
}
