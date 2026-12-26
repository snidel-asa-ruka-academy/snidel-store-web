"use client";

import { useMemo, useState, type FormEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import {
  useClosetCalendarQuery,
  useCreateCalendarEntryMutation,
  useDeleteCalendarEntryMutation,
  useToggleCalendarWornMutation,
  type CalendarEntry,
} from "@/features/closet";
import { showToast } from "@/lib/toastStore";
import { isApiError } from "@/types/problemDetail";

const DAY_MS = 24 * 60 * 60 * 1000;

function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseLocalDate(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

const WEEKDAY_LABELS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

function formatShortDate(date: Date): string {
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function friendlyError(error: unknown, fallback: string): string {
  return isApiError(error) ? error.detail : fallback;
}

export function ClosetCalendarSection({ enabled = true }: { enabled?: boolean }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const todayString = useMemo(() => toLocalDateString(new Date()), []);

  const days = useMemo(() => {
    const start = addDays(parseLocalDate(todayString), weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [todayString, weekOffset]);

  const from = toLocalDateString(days[0]);
  const to = toLocalDateString(days[6]);

  const calendarQuery = useClosetCalendarQuery(from, to, enabled);
  const createMutation = useCreateCalendarEntryMutation();
  const toggleMutation = useToggleCalendarWornMutation();
  const deleteMutation = useDeleteCalendarEntryMutation();

  const [plannedDate, setPlannedDate] = useState(todayString);
  const [title, setTitle] = useState("");
  const [occasion, setOccasion] = useState("");
  const [weatherSummary, setWeatherSummary] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const entry of calendarQuery.data ?? []) {
      const list = map.get(entry.plannedDate) ?? [];
      list.push(entry);
      map.set(entry.plannedDate, list);
    }
    return map;
  }, [calendarQuery.data]);

  const isInWindow = plannedDate >= from && plannedDate <= to;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (createMutation.isPending) return;
    const trimmedTitle = title.trim();
    if (!plannedDate) {
      setFormError("Vui lòng chọn ngày mặc.");
      return;
    }
    if (plannedDate < todayString) {
      setFormError("Ngày lên kế hoạch không được ở quá khứ.");
      return;
    }
    if (!trimmedTitle) {
      setFormError("Vui lòng nhập tên bộ phối.");
      return;
    }
    if (trimmedTitle.length > 120) {
      setFormError("Tên bộ phối tối đa 120 ký tự.");
      return;
    }
    if (occasion.trim().length > 32) {
      setFormError("Dịp mặc tối đa 32 ký tự.");
      return;
    }
    if (weatherSummary.trim().length > 120) {
      setFormError("Ghi chú thời tiết tối đa 120 ký tự.");
      return;
    }
    setFormError(null);
    try {
      await createMutation.mutateAsync({
        plannedDate,
        title: trimmedTitle,
        occasion: occasion.trim(),
        weatherSummary: weatherSummary.trim(),
      });
      setTitle("");
      setOccasion("");
      setWeatherSummary("");
      if (!isInWindow) {
        const target = parseLocalDate(plannedDate);
        const base = parseLocalDate(todayString);
        const diffDays = Math.round((target.getTime() - base.getTime()) / DAY_MS);
        setWeekOffset(Math.floor(diffDays / 7));
      }
      showToast({ kind: "success", title: "Đã lên kế hoạch bộ phối." });
    } catch (caught) {
      setFormError(friendlyError(caught, "Không lưu được kế hoạch. Vui lòng thử lại."));
    }
  }

  async function handleToggleWorn(entry: CalendarEntry) {
    try {
      await toggleMutation.mutateAsync({ id: entry.id, worn: !entry.worn });
    } catch (caught) {
      showToast({
        kind: "error",
        title: "Không cập nhật được trạng thái",
        description: friendlyError(caught, "Vui lòng thử lại."),
      });
    }
  }

  async function handleDelete(entry: CalendarEntry) {
    try {
      await deleteMutation.mutateAsync(entry.id);
    } catch (caught) {
      showToast({
        kind: "error",
        title: "Không xóa được kế hoạch",
        description: friendlyError(caught, "Vui lòng thử lại."),
      });
    }
  }

  const togglingId = toggleMutation.isPending ? toggleMutation.variables?.id : undefined;
  const deletingId = deleteMutation.isPending ? deleteMutation.variables : undefined;
  const rangeLabel =
    weekOffset === 0
      ? "7 ngày tới"
      : weekOffset === -1
        ? "Tuần trước"
        : weekOffset === 1
          ? "Tuần sau"
          : `${formatShortDate(days[0])} – ${formatShortDate(days[6])}`;

  return (
    <section className="mt-10" aria-labelledby="closet-calendar-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3
            id="closet-calendar-title"
            className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase"
          >
            Lịch phối đồ 7 ngày
          </h3>
          <p className="mt-1 text-sm text-[#7A6658]">
            {formatShortDate(days[0])} – {formatShortDate(days[6])} · {rangeLabel}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            aria-label="Tuần trước"
            onClick={() => setWeekOffset((v) => v - 1)}
            className="min-h-9 px-3"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span className="text-[12px]">Tuần trước</span>
          </Button>
          {weekOffset !== 0 ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setWeekOffset(0)}
              className="min-h-9 px-3 text-[12px]"
            >
              Hôm nay
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            aria-label="Tuần sau"
            onClick={() => setWeekOffset((v) => v + 1)}
            className="min-h-9 px-3"
          >
            <span className="text-[12px]">Tuần sau</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="mt-4 border border-[#D4C9BC]/80 bg-[#FAF7F2] p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Ngày mặc" required>
            <Input
              type="date"
              value={plannedDate}
              min={todayString}
              onChange={(event) => setPlannedDate(event.target.value)}
              disabled={createMutation.isPending}
            />
          </Field>
          <Field label="Tên bộ phối" required>
            <Input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={120}
              disabled={createMutation.isPending}
              placeholder="VD: Áo len kem + chân váy midi"
            />
          </Field>
          <Field label="Dịp mặc">
            <Input
              type="text"
              value={occasion}
              onChange={(event) => setOccasion(event.target.value)}
              maxLength={32}
              disabled={createMutation.isPending}
              placeholder="Đi làm, hẹn hò…"
            />
          </Field>
          <Field label="Thời tiết">
            <Input
              type="text"
              value={weatherSummary}
              onChange={(event) => setWeatherSummary(event.target.value)}
              maxLength={120}
              disabled={createMutation.isPending}
              placeholder="VD: Mát, có gió nhẹ"
            />
          </Field>
        </div>

        {formError ? (
          <p role="alert" className="mt-3 text-sm text-[#9F2D37]">
            {formError}
          </p>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          loading={createMutation.isPending}
          className="mt-4"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Lên lịch phối đồ
        </Button>
      </form>

      {calendarQuery.isLoading ? (
        <div aria-busy="true" aria-label="Đang tải lịch phối đồ" className="mt-4 grid gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton-shimmer h-20 w-full rounded-sm bg-[#EAE1D5]" />
          ))}
        </div>
      ) : calendarQuery.isError ? (
        <div role="alert" className="mt-4 flex flex-col items-start gap-3 border border-[#9F2D37]/30 bg-[#9F2D37]/5 px-5 py-4">
          <p className="text-sm text-[#1F1B1A]">Không tải được lịch phối đồ.</p>
          <p className="text-[13px] text-[#7A6658]">
            {friendlyError(calendarQuery.error, "Vui lòng kiểm tra kết nối và thử lại.")}
          </p>
          <Button type="button" variant="secondary" onClick={() => void calendarQuery.refetch()}>
            Thử lại
          </Button>
        </div>
      ) : (
        <ul className="mt-4 grid gap-3">
          {days.map((day) => {
            const dateString = toLocalDateString(day);
            const entries = entriesByDate.get(dateString) ?? [];
            const isToday = dateString === todayString;
            return (
              <li
                key={dateString}
                className={`border p-4 ${
                  isToday
                    ? "border-[#1F1B1A] bg-white"
                    : "border-[#D4C9BC]/80 bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-semibold tracking-[0.08em] text-[#7A6658] uppercase">
                    {WEEKDAY_LABELS[day.getDay()]} · {formatShortDate(day)}
                  </p>
                  {isToday ? (
                    <span className="rounded-full bg-[#EBC8CF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1F1B1A]">
                      Hôm nay
                    </span>
                  ) : null}
                </div>

                {entries.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[#7A6658]">Chưa có kế hoạch phối đồ.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {entries.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex flex-wrap items-start justify-between gap-3 border-t border-[#D4C9BC]/50 pt-2 first:border-t-0 first:pt-0"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[#1F1B1A]">
                            {entry.title || "Bộ phối chưa đặt tên"}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#7A6658]">
                            {[entry.occasion, entry.weatherSummary].filter(Boolean).join(" · ") ||
                              "Chưa ghi chú dịp mặc hoặc thời tiết"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleToggleWorn(entry)}
                            disabled={togglingId === entry.id}
                            aria-pressed={entry.worn}
                            className={`inline-flex min-h-9 cursor-pointer items-center rounded-full border px-3.5 text-[12px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] disabled:cursor-not-allowed disabled:opacity-50 ${
                              entry.worn
                                ? "border-[#5B7A67] bg-[#5B7A67]/15 text-[#3F5A4A]"
                                : "border-[#D4C9BC] bg-[#FAF7F2] text-[#7A6658] hover:border-[#7A6658]"
                            }`}
                          >
                            {togglingId === entry.id
                              ? "Đang lưu…"
                              : entry.worn
                                ? "Đã mặc"
                                : "Chưa mặc"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(entry)}
                            disabled={deletingId === entry.id}
                            aria-label={`Xóa kế hoạch ${entry.title || "bộ phối"}`}
                            className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[12px] font-medium text-[#9F2D37] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F2D37] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {deletingId === entry.id ? "Đang xóa…" : "Xóa"}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {!calendarQuery.isLoading && !calendarQuery.isError && (calendarQuery.data?.length ?? 0) === 0 ? (
        <div className="mt-4 flex flex-col items-center gap-2 border border-dashed border-[#D4C9BC] px-6 py-8 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3EDE4]">
            <CalendarDays className="h-5 w-5 text-[#7A6658]" aria-hidden="true" />
          </span>
          <p className="font-display text-xl text-[#1F1B1A]">Chưa có bộ phối nào trong 7 ngày này</p>
          <p className="max-w-sm text-sm text-[#7A6658]">
            Dùng biểu mẫu phía trên để lên kế hoạch phối đồ cho những ngày sắp tới.
          </p>
        </div>
      ) : null}
    </section>
  );
}
