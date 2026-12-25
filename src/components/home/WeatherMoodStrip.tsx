"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router-compat";
import { CloudRain, Moon, RotateCcw, Sunset, Sun } from "lucide-react";
import {
  editionPillLabel,
  fetchWeatherMood,
  resolveTimeMood,
  type MoodIcon,
  type WeatherMood,
} from "@/features/catalog";

const MOOD_ICONS: Record<MoodIcon, typeof Sun> = {
  sun: Sun,
  sunset: Sunset,
  moon: Moon,
  rain: CloudRain,
};

export function WeatherMoodStrip() {
  const [weatherMood, setWeatherMood] = useState<WeatherMood | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const timeMood = useMemo(() => resolveTimeMood(), []);
  const mood = weatherMood ?? timeMood;
  const Icon = MOOD_ICONS[mood.icon];

  const handleUpdate = () => {
    if (!("geolocation" in navigator)) {
      setStatus("error");
      setMessage("Trình duyệt không hỗ trợ định vị.");
      return;
    }
    setStatus("loading");
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        void fetchWeatherMood(coords.latitude, coords.longitude).then((next) => {
          if (next) {
            setWeatherMood(next);
            setStatus("idle");
          } else {
            setStatus("error");
            setMessage("Không lấy được thời tiết — đang dùng gợi ý theo giờ.");
          }
        });
      },
      (err) => {
        setStatus("error");
        setMessage(
          err.code === err.PERMISSION_DENIED
            ? "Bạn chưa cho phép định vị — đang dùng gợi ý theo giờ."
            : "Không xác định được vị trí — đang dùng gợi ý theo giờ.",
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 10 * 60 * 1000 },
    );
  };

  const handleReset = () => {
    setWeatherMood(null);
    setStatus("idle");
    setMessage(null);
  };

  return (
    <section
      aria-label="Gợi ý theo thời điểm và thời tiết"
      className="border-y border-[#D4C9BC]/70 bg-[#F3EDE4] text-[#1F1B1A]"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-6 py-6 md:flex-row md:items-center md:justify-between md:px-10 lg:px-14">
        <div className="flex min-w-0 items-start gap-4">
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D4C9BC]/70 bg-[#FAF7F2] text-[#7A6658]">
            <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] tracking-[.22em] text-[#7A6658] uppercase">
              {mood.source === "weather" ? "Thời tiết hiện tại" : "Thời điểm trong ngày"}
            </p>
            <h2 className="mt-1 font-display text-xl italic leading-snug md:text-2xl">{mood.title}</h2>
            <p className="mt-1 max-w-lg text-xs leading-6 text-[#7A6658]">{mood.suggestion}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 md:items-end">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              to={`/shop?editionCode=${mood.editionCode}`}
              className="inline-flex items-center rounded-full border border-[#1F1B1A] px-4 py-1.5 text-[10px] tracking-[.18em] transition-colors hover:bg-[#1F1B1A] hover:text-[#FAF7F2]"
            >
              {editionPillLabel(mood.editionCode)}
            </Link>
            <Link to="/lookbook" className="text-xs underline underline-offset-4">
              Xem lookbook
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleUpdate}
              disabled={status === "loading"}
              className="text-xs text-[#7A6658] underline underline-offset-4 disabled:cursor-wait disabled:opacity-60"
            >
              {status === "loading" ? "Đang lấy thời tiết…" : "Cập nhật theo thời tiết"}
            </button>
            {(weatherMood || message) && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs text-[#7A6658] underline underline-offset-4"
              >
                <RotateCcw size={12} strokeWidth={1.5} aria-hidden="true" />
                Theo giờ
              </button>
            )}
          </div>

          {message && (
            <p role="status" className="text-[11px] text-[#7A6658]">
              {message}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
