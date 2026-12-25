"use client";

import { useEffect, useState } from "react";
import { Link } from "@/lib/router-compat";

const ICT_OFFSET_MS = 7 * 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Next rolling Sunday 20:00 ICT (UTC+7), as epoch ms. */
function nextDropAt(now: number): number {
  const ict = new Date(now + ICT_OFFSET_MS);
  const daysAhead = (7 - ict.getUTCDay()) % 7;
  const sunday20Ict =
    Date.UTC(ict.getUTCFullYear(), ict.getUTCMonth(), ict.getUTCDate() + daysAhead, 20, 0, 0) -
    ICT_OFFSET_MS;
  return sunday20Ict > now ? sunday20Ict : sunday20Ict + WEEK_MS;
}

function splitRemaining(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function DropCountdownBanner({ editionLabel }: { editionLabel: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const dropAt = nextDropAt(now);
  const { days, hours, minutes, seconds } = splitRemaining(dropAt - now);
  const units = [
    { value: days, label: "ngày" },
    { value: hours, label: "giờ" },
    { value: minutes, label: "phút" },
    { value: seconds, label: "giây" },
  ];

  return (
    <section
      aria-label={`Đợt mở bán ${editionLabel}`}
      className="border-b border-[#D4C9BC]/70 bg-[#F4EFE8] text-[#1F1B1A]"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-5 md:flex-row md:items-center md:justify-between md:px-10 lg:px-14">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[.22em] text-[#7A6658] uppercase">
            Drop tiếp theo · {editionLabel}
          </p>
          <p className="mt-1 font-display text-lg italic leading-snug md:text-xl">
            Mở bán Chủ nhật 20:00 ICT
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <time
            dateTime={new Date(dropAt).toISOString()}
            className="flex items-baseline gap-2 tabular-nums"
            aria-label="Thời gian còn lại tới đợt mở bán"
          >
            {units.map((unit) => (
              <span key={unit.label} className="flex items-baseline gap-1">
                <span className="font-display text-2xl leading-none">{String(unit.value).padStart(2, "0")}</span>
                <span className="text-[10px] tracking-[.16em] text-[#7A6658] uppercase">
                  {unit.label}
                </span>
              </span>
            ))}
          </time>

          <nav className="flex items-center gap-5" aria-label="Lối tắt đợt mở bán">
            <Link
              to="/shop"
              className="border-b border-[#1F1B1A] pb-0.5 text-xs tracking-[.08em] uppercase"
            >
              Xem cửa hàng ↗
            </Link>
            <Link
              to="/try-on"
              className="border-b border-[#7A6658] pb-0.5 text-xs tracking-[.08em] text-[#7A6658] uppercase transition-colors hover:border-[#1F1B1A] hover:text-[#1F1B1A]"
            >
              Phòng thử đồ ↗
            </Link>
          </nav>
        </div>
      </div>
    </section>
  );
}
