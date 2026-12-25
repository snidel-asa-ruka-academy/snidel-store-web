"use client";

import { Link } from "@/lib/router-compat";
import { ArrowUpRight } from "lucide-react";

const FOOTER_COLUMNS: {
  heading: string;
  links: { label: string; to?: string; href?: string }[];
}[] = [
  {
    heading: "Mua sắm",
    links: [
      { label: "Bộ sưu tập", to: "/shop" },
      { label: "Lookbook", to: "/lookbook" },
      { label: "Thử đồ AI & Bìa tạp chí", to: "/try-on" },
      { label: "Tra cứu đơn hàng", to: "/lookup" },
      { label: "Tài khoản", to: "/account" },
    ],
  },
  {
    heading: "Bộ sưu tập",
    links: [
      { label: "1023 · MY SELECT", to: "/shop?editionCode=1023" },
      { label: "1201 · HOLIDAY EDITION", to: "/shop?editionCode=1201" },
      { label: "ASA EDIT", to: "/shop?editLabel=ASA_EDIT" },
      { label: "RUKA EDIT", to: "/shop?editLabel=RUKA_EDIT" },
    ],
  },
  {
    heading: "Hỗ trợ",
    links: [
      { label: "Hướng dẫn chọn cỡ", to: "/size-guide" },
      { label: "Đổi trả & hoàn tiền", to: "/policies/returns" },
      { label: "Giao hàng & thanh toán", to: "/policies/shipping" },
      { label: "Quyền riêng tư", to: "/policies/privacy" },
      { label: "Câu hỏi thường gặp", to: "/faq" },
      { label: "Liên hệ", to: "/contact" },
    ],
  },
  {
    heading: "Chính thức",
    links: [
      { label: "SNIDEL Official", href: "https://snidel.com/" },
      { label: "1023 · MY SELECT", href: "https://snidel.com/Page/feature/2026/1023/" },
      {
        label: "1201 · HOLIDAY EDITION",
        href: "https://snidel.com/Page/feature/2026/1201/?plan=SN261201babymonster&advc=SN261201babymonster",
      },
      { label: "USAGI ONLINE", href: "https://usagi-online.com/brand/snidel/" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-[#D4C9BC]/70 bg-[#FAF7F2]">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr] md:px-10 lg:px-14">
        <div>
          <p className="whitespace-nowrap font-display text-2xl font-medium tracking-[0.12em] text-[#1F1B1A] uppercase xl:text-[1.65rem]">
            SNIDEL <span className="font-light italic opacity-60">×</span> ASA &amp; RUKA
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#7A6658]">
            Bản demo storefront học tập / portfolio lấy cảm hứng editorial từ SNIDEL × ASA &amp; RUKA.
            Không phải cửa hàng chính thức và không nhận thanh toán thật.
          </p>
        </div>

        {FOOTER_COLUMNS.map((column) => (
          <nav key={column.heading} aria-label={column.heading}>
            <h3 className="text-[11px] font-semibold tracking-[0.22em] text-[#1F1B1A] uppercase">
              {column.heading}
            </h3>
            <ul className="mt-4 space-y-2.5">
              {column.links.map((link) => (
                <li key={link.label}>
                  {link.href ? (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-[#7A6658] transition-colors hover:text-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                    >
                      <span>{link.label}</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      to={link.to ?? "/"}
                      className="text-sm text-[#7A6658] transition-colors hover:text-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                    >
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-[#D4C9BC]/70">
        <div className="mx-auto w-full max-w-7xl px-6 py-5 md:px-10 lg:px-14">
          <p className="max-w-3xl text-[11px] leading-relaxed tracking-[0.04em] text-[#7A6658]/90">
            Dự án học tập phi thương mại — không liên kết hoặc được bảo trợ bởi SNIDEL / Mash Style
            Lab. Dữ liệu và hình ảnh chỉ phục vụ mục đích demo kỹ thuật.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] tracking-[0.14em] text-[#7A6658] uppercase">
            <span>© 2026 SNIDEL × ASA &amp; RUKA</span>
            <span>Tokyo Atelier · AW26</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
