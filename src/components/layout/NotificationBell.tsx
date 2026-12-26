"use client";

import { useEffect, useRef, useState } from "react";
import { Link } from "@/lib/router-compat";
import { Bell, BellOff } from "lucide-react";
import { useAuthStore } from "@/features/auth/authStore";
import { isApiError } from "@/types/problemDetail";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "@/features/notifications";

const UNREAD_LABEL = "thông báo chưa đọc";

/** Relative Vietnamese timestamp: "vừa xong", "5 phút trước", "2 giờ trước", fallback to date. */
function formatRelativeVN(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return "—";
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function NotificationBell() {
  const profile = useAuthStore((s) => s.profile);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const query = useNotificationsQuery(Boolean(profile));
  const notifications = query.data ?? [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = useMarkNotificationReadMutation();
  const markAllRead = useMarkAllNotificationsReadMutation();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!profile) return null;

  const errorMessage = query.isError
    ? isApiError(query.error)
      ? query.error.detail
      : "Không tải được thông báo."
    : null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={
          unreadCount > 0
            ? `Thông báo, ${unreadCount} ${UNREAD_LABEL}`
            : "Thông báo"
        }
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
        className="relative cursor-pointer rounded-full p-2 text-[11px] font-medium tracking-[0.18em] uppercase transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#9E5A69] px-1 text-[9px] font-semibold text-[#FAF7F2]"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Thông báo"
          className="absolute right-0 z-50 mt-2 w-80 border border-[#D4C9BC] bg-[#FAF7F2] shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-[#D4C9BC]/70 px-4 py-3">
            <span className="text-[11px] font-semibold tracking-[0.2em] text-[#1F1B1A] uppercase">
              Thông báo
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markAllRead.isPending}
                onClick={() => markAllRead.mutate()}
                className="cursor-pointer text-[10px] font-medium tracking-[0.14em] text-[#7A6658] uppercase underline underline-offset-2 transition-colors hover:text-[#1F1B1A] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                Đánh dấu tất cả đã đọc
              </button>
            )}
          </div>

          {query.isPending ? (
            <p role="status" className="px-4 py-8 text-center text-sm text-[#7A6658]">
              Đang tải thông báo…
            </p>
          ) : errorMessage ? (
            <p role="alert" className="px-4 py-8 text-center text-sm text-[#9F2D37]">
              {errorMessage}
            </p>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
              <BellOff className="h-5 w-5 text-[#7A6658]" aria-hidden="true" />
              <p className="text-sm text-[#7A6658]">
                Chưa có thông báo nào. Những cập nhật về đơn hàng sẽ xuất hiện tại đây.
              </p>
            </div>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <li
                  key={String(n.id)}
                  className={`border-b border-[#D4C9BC]/60 last:border-b-0 ${n.read ? "" : "bg-[#F3EDE4]/60"}`}
                >
                  <button
                    type="button"
                    disabled={n.read || markRead.isPending}
                    onClick={() => markRead.mutate(n.id)}
                    title={n.read ? undefined : "Đánh dấu đã đọc"}
                    className="block w-full cursor-pointer px-4 py-3 text-left transition-colors hover:bg-[#F3EDE4]/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1F1B1A] disabled:cursor-default"
                  >
                    {n.title && (
                      <span className="block text-[11px] font-semibold tracking-[0.08em] text-[#1F1B1A] uppercase">
                        {n.title}
                      </span>
                    )}
                    <span className="block text-sm leading-relaxed text-[#1F1B1A]">
                      {n.message}
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-2">
                      <span className="text-[10px] tracking-[0.12em] text-[#7A6658] uppercase">
                        {formatRelativeVN(n.createdAt)}
                      </span>
                      {n.link && (
                        <Link
                          to={n.link}
                          onClick={() => setOpen(false)}
                          className="text-[10px] font-medium tracking-[0.12em] text-[#9E5A69] uppercase underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                        >
                          Xem chi tiết
                        </Link>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
