"use client";

import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from "@/lib/router-compat";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { EditionSwitcher } from "./EditionSwitcher";
import { NotificationBell } from "./NotificationBell";
import { SearchOverlay } from "./SearchOverlay";
import { EditorialDialog } from "@/components/ui/EditorialDialog";
import { useAuthModalStore, useAuthStore } from "@/features/auth";
import { useCart } from "@/features/cart/useCart";
import { useCartDrawerStore } from "@/features/cart/cartDrawerStore";
import type { EditionId } from "@/data/capsule";
import type { DropOrigin } from "@/components/ui/LiquidDropOverlay";

const NAV_LINKS = [
  { label: "Bộ sưu tập", to: "/shop" },
  { label: "Lookbook", to: "/lookbook" },
  { label: "Thử đồ AI", to: "/try-on" },
  { label: "Tra cứu đơn", to: "/lookup" },
  { label: "Hỏi bạn thân", to: "/fit-check" },
] as const;

export function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchTriggerRef = useRef<HTMLElement | null>(null);
  const mobileTriggerRef = useRef<HTMLElement | null>(null);

  const profile = useAuthStore((s) => s.profile);
  const openAuth = useAuthModalStore((s) => s.open);
  const openCart = useCartDrawerStore((s) => s.open);
  const { totalQuantity: cartCount } = useCart();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleEditionChange = (_id: EditionId, _origin?: DropOrigin) => {
    // Edition preference persists via editionStore; pages react to the change.
    void _id;
    void _origin;
  };

  const handleAccountClick = () => {
    if (profile) {
      navigate("/account");
    } else {
      openAuth();
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-[11px] font-medium tracking-[0.14em] whitespace-nowrap shrink-0 uppercase transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current ${
      isActive ? "underline underline-offset-4" : ""
    }`;

  return (
    <>
      <header
        className={`edition-navbar fixed top-0 right-0 left-0 z-50 border-b transition-[background-color,border-color,padding] duration-300 ${
          scrolled
            ? "border-[#D4C9BC]/70 bg-[#FAF7F2]/90 px-3 py-3 backdrop-blur-xl sm:px-5 md:px-10 lg:px-14"
            : "border-transparent bg-transparent px-3 py-5 sm:px-5 md:px-10 md:py-6 lg:px-14"
        } text-[#1F1B1A]`}
      >
        <div className="relative flex items-center justify-between gap-2 sm:gap-4 xl:grid xl:grid-cols-[1fr_auto_1fr]">
          {/* Desktop center nav */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden shrink-0 items-center justify-center gap-5 whitespace-nowrap text-[11px] tracking-[0.14em] xl:col-start-2 xl:row-start-1 xl:flex xl:justify-self-center 2xl:gap-7"
          >
            <ul className="flex shrink-0 items-center gap-5 whitespace-nowrap 2xl:gap-7">
              {NAV_LINKS.map((link) => (
                <li key={link.label}>
                  <NavLink to={link.to} className={navLinkClass}>
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <span className="hidden shrink-0 2xl:inline-flex">
              <EditionSwitcher variant="nav" onChange={(id, origin) => {
                handleEditionChange(id, origin);
                if (location.pathname === "/shop") {
                  const next = new URLSearchParams(searchParams);
                  next.set("editionCode", id);
                  next.delete("page");
                  setSearchParams(next);
                }
              }} />
            </span>
          </nav>

          {/* Mobile left: search */}
          <div className="order-1 flex shrink-0 items-center gap-2 xl:hidden">
            <button
              ref={(el) => {
                if (window.innerWidth < 1280) searchTriggerRef.current = el;
              }}
              type="button"
              aria-label="Mở tìm kiếm"
              onClick={() => setSearchOpen(true)}
              className="cursor-pointer rounded-full p-2 transition-colors hover:bg-[#F3EDE4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Wordmark: left on desktop, center on mobile/tablet */}
          <Link
            to="/"
            aria-label="SNIDEL × ASA & RUKA — Trang chủ"
            className="order-2 shrink-0 font-display text-[15px] font-medium tracking-[0.07em] whitespace-nowrap uppercase transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current sm:text-xl sm:tracking-[0.12em] xl:order-none xl:col-start-1 xl:row-start-1 xl:justify-self-start 2xl:text-[1.65rem]"
          >
            SNIDEL <span className="font-light italic opacity-60">×</span> ASA &amp; RUKA
          </Link>

          {/* Right actions */}
          <div className="order-3 flex shrink-0 items-center justify-end gap-1 sm:gap-2 xl:order-none xl:col-start-3 xl:row-start-1 xl:justify-self-end">
            <button
              ref={(el) => {
                if (window.innerWidth >= 1280) searchTriggerRef.current = el;
              }}
              type="button"
              aria-label="Tìm kiếm (phím tắt ⌘K)"
              onClick={() => setSearchOpen(true)}
              className="hidden cursor-pointer items-center gap-1.5 rounded-full p-2 text-[11px] font-medium tracking-[0.18em] uppercase transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current xl:inline-flex"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            {profile && (
              <span className="hidden shrink-0 sm:inline-flex">
                <NotificationBell />
              </span>
            )}

            <button
              type="button"
              onClick={handleAccountClick}
              aria-label={profile ? `Tài khoản ${profile.fullName}` : "Đăng nhập"}
              className="hidden shrink-0 cursor-pointer items-center gap-1.5 rounded-full p-2 text-[11px] font-medium tracking-[0.18em] whitespace-nowrap uppercase transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current sm:inline-flex"
            >
              <User className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Mở giỏ hàng, ${cartCount} sản phẩm`}
              className="relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full p-2 text-[11px] font-medium tracking-[0.18em] whitespace-nowrap uppercase transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              <ShoppingBag className="h-5 w-5 md:hidden xl:inline 2xl:hidden" aria-hidden="true" />
              {cartCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#9E5A69] px-1 text-[9px] font-semibold text-[#FAF7F2] md:hidden xl:flex 2xl:hidden"
                >
                  {cartCount > 9 ? "9+" : cartCount}
                </span>
              )}
              <span className="hidden shrink-0 whitespace-nowrap md:inline xl:hidden 2xl:inline">
                Giỏ hàng ({cartCount})
              </span>
            </button>

            <button
              ref={(el) => {
                mobileTriggerRef.current = el;
              }}
              type="button"
              aria-label="Mở menu điều hướng"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
              className="shrink-0 cursor-pointer rounded-full p-2 transition-colors hover:bg-[#F3EDE4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] xl:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <SearchOverlay
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        triggerRef={searchTriggerRef}
      />

      <EditorialDialog
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        triggerRef={mobileTriggerRef}
        variant="sheet-right"
        label="Menu điều hướng"
        className="max-w-xs"
      >
        <div className="flex h-full flex-col justify-between p-6">
          <div className="flex items-center justify-between border-b border-[#D4C9BC]/70 pb-4">
            <span className="font-display text-2xl font-medium tracking-[0.12em]">SNIDEL × BM</span>
            <span className="flex items-center gap-1">
              <NotificationBell />
              <button
                type="button"
                aria-label="Đóng menu"
                onClick={() => setMobileOpen(false)}
                className="cursor-pointer rounded-full border border-[#D4C9BC] p-2 text-[#1F1B1A] transition-colors hover:border-[#1F1B1A] hover:bg-[#1F1B1A] hover:text-[#FAF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </span>
          </div>

          <div className="pt-5">
            <span className="mb-2 block text-[10px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">
              Bộ sưu tập
            </span>
            <EditionSwitcher
              variant="nav"
              onChange={(id, origin) => {
                handleEditionChange(id, origin);
                if (location.pathname === "/shop") {
                  const next = new URLSearchParams(searchParams);
                  next.set("editionCode", id);
                  next.delete("page");
                  setSearchParams(next);
                }
                setMobileOpen(false);
              }}
              className="w-full justify-between"
            />
          </div>

          <ul className="my-auto flex flex-col gap-2 py-6">
            {NAV_LINKS.map((link, idx) => (
              <li key={link.label}>
                <NavLink
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-baseline justify-between border-b border-[#D4C9BC]/60 py-3 font-display text-4xl font-normal tracking-wide text-[#1F1B1A] italic transition-colors hover:text-[#9E5A69] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                >
                  <span>{link.label}</span>
                  <span className="font-sans text-xs font-medium tracking-[0.2em] text-[#7A6658] not-italic">
                    0{idx + 1}
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="space-y-3 border-t border-[#D4C9BC]/70 pt-4">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                handleAccountClick();
              }}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#1F1B1A] px-4 py-2.5 text-[11px] font-semibold tracking-[0.18em] text-[#FAF7F2] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
            >
              {profile ? "Tài khoản của tôi" : "Đăng nhập / Đăng ký"}
            </button>
            <p className="text-[10px] tracking-[0.18em] text-[#7A6658] uppercase">
              SNIDEL × ASA &amp; RUKA · Tokyo
            </p>
          </div>
        </div>
      </EditorialDialog>
    </>
  );
}
