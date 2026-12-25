"use client";

import type { EditionCode } from "./editionStore";

export type MoodIcon = "sun" | "sunset" | "moon" | "rain";

export type TimeMoodId = "morning" | "midday" | "dusk" | "evening";
export type WeatherMoodId = "rain" | "cool" | "warm";
export type MoodId = TimeMoodId | WeatherMoodId;

export interface WeatherMood {
  id: MoodId;
  title: string;
  suggestion: string;
  editionCode: EditionCode;
  icon: MoodIcon;
  source: "time" | "weather";
}

const EDITION_LABEL: Record<EditionCode, string> = {
  "1023": "MY SELECT",
  "1201": "HOLIDAY EDITION",
};

export function editionPillLabel(code: EditionCode): string {
  return `${code} · ${EDITION_LABEL[code]}`;
}

const MOODS: Record<MoodId, Omit<WeatherMood, "source">> = {
  morning: {
    id: "morning",
    title: "Sáng thanh lịch",
    suggestion: "Ánh sáng sớm dịu — lớp áo thanh thoát cho ngày mới.",
    editionCode: "1023",
    icon: "sun",
  },
  midday: {
    id: "midday",
    title: "Trưa nắng thoáng nhẹ",
    suggestion: "Nắng đứng bóng — phom thoáng nhẹ, chất liệu mát tay.",
    editionCode: "1023",
    icon: "sun",
  },
  dusk: {
    id: "dusk",
    title: "Chiều tà dịu dàng",
    suggestion: "Nắng chiều hạ thấp — khoác lớp dệt ấm vừa đủ.",
    editionCode: "1201",
    icon: "sunset",
  },
  evening: {
    id: "evening",
    title: "Tối cuối năm se lạnh",
    suggestion: "Gió đêm se lạnh — ưu tiên áo khoác và len dệt.",
    editionCode: "1201",
    icon: "moon",
  },
  rain: {
    id: "rain",
    title: "Mưa se lạnh",
    suggestion: "Trời mưa và se lạnh — lớp ngoài chống gió, dệt ấm hợp hơn cả.",
    editionCode: "1201",
    icon: "rain",
  },
  cool: {
    id: "cool",
    title: "Trời se lạnh",
    suggestion: "Nhiệt độ dưới 22°C — thêm áo khoác hoặc len dệt mỏng.",
    editionCode: "1201",
    icon: "rain",
  },
  warm: {
    id: "warm",
    title: "Trời ấm nhẹ",
    suggestion: "Trên 27°C — chọn chất liệu thoáng nhẹ, ít lớp.",
    editionCode: "1023",
    icon: "sun",
  },
};

/** Zero-network time-of-day mood from the visitor's local clock. */
export function resolveTimeMood(now: Date = new Date()): WeatherMood {
  const hour = now.getHours();
  const id: TimeMoodId =
    hour >= 5 && hour < 11
      ? "morning"
      : hour >= 11 && hour < 16
        ? "midday"
        : hour >= 16 && hour < 19
          ? "dusk"
          : "evening";
  return { ...MOODS[id], source: "time" };
}

export function isRainCode(code: number): boolean {
  return (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    (code >= 95 && code <= 99)
  );
}

/** Maps real Open-Meteo readings to a mood; null when readings are invalid or inconclusive. */
export function resolveWeatherMood(
  temperatureC: number | null | undefined,
  weatherCode: number | null | undefined,
): WeatherMood | null {
  if (typeof temperatureC !== "number" || !Number.isFinite(temperatureC)) return null;
  if (typeof weatherCode !== "number" || !Number.isFinite(weatherCode)) return null;
  if (isRainCode(weatherCode)) return { ...MOODS.rain, source: "weather" };
  if (temperatureC <= 22) return { ...MOODS.cool, source: "weather" };
  if (temperatureC >= 27) return { ...MOODS.warm, source: "weather" };
  return null;
}

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const CACHE_KEY = "snidel:weather-mood:v1";
const CACHE_TTL_MS = 30 * 60 * 1000;
const FETCH_TIMEOUT_MS = 3000;

interface CachedReading {
  at: number;
  temperature: number;
  code: number;
}

function readCache(): CachedReading | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedReading;
    if (
      typeof parsed?.at !== "number" ||
      typeof parsed.temperature !== "number" ||
      typeof parsed.code !== "number" ||
      Date.now() - parsed.at > CACHE_TTL_MS
    ) {
      sessionStorage.removeItem(CACHE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(reading: CachedReading): void {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(reading));
  } catch {
    // storage unavailable — skip caching
  }
}

/** Real Open-Meteo current weather (no API key, 3s timeout, 30-min sessionStorage cache). Returns null on any failure. */
export async function fetchWeatherMood(
  latitude: number,
  longitude: number,
  fetchImpl: typeof fetch = fetch,
): Promise<WeatherMood | null> {
  const cached = readCache();
  if (cached) return resolveWeatherMood(cached.temperature, cached.code);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const url = `${FORECAST_URL}?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&current=temperature_2m,weather_code`;
    const res = await fetchImpl(url, { signal: controller.signal });
    if (!res.ok) return null;
    const body = (await res.json()) as {
      current?: { temperature_2m?: number; weather_code?: number };
    };
    const temperature = body.current?.temperature_2m;
    const code = body.current?.weather_code;
    if (typeof temperature !== "number" || typeof code !== "number") return null;
    writeCache({ at: Date.now(), temperature, code });
    return resolveWeatherMood(temperature, code);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
