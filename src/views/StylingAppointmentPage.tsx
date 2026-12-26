"use client";

import { useState, type FormEvent } from "react";
import { Calendar, CheckCircle2 } from "lucide-react";
import { apiClient } from "@/lib/apiClient";
import { useAuthStore } from "@/features/auth/authStore";

export default function StylingAppointmentPage() {
  const profile = useAuthStore((s) => s.profile);
  const [mode, setMode] = useState<"ONLINE" | "BOUTIQUE">("ONLINE");
  const [locationCode, setLocationCode] = useState("HCM_BOUTIQUE");
  const [dateTime, setDateTime] = useState("");
  const [occasionNote, setOccasionNote] = useState("");
  const [shareCloset, setShareCloset] = useState(false);
  const [resultCode, setResultCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!dateTime) {
      setError("Vui lòng chọn ngày và giờ hẹn.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiClient.post<{ appointmentCode: string }>(
        "/api/v1/styling-appointments",
        {
          mode,
          locationCode: mode === "BOUTIQUE" ? locationCode : null,
          scheduledAt: new Date(dateTime).toISOString(),
          occasionNote: occasionNote.trim() || null,
          shareClosetConsent: shareCloset,
        },
      );
      setResultCode(res.appointmentCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể đặt lịch tư vấn.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl px-6 py-12">
      <p className="text-[10px] tracking-[0.22em] text-[#7A6658] uppercase">
        Clienteling 1-1 · Private Styling
      </p>
      <h1 className="mt-2 font-display text-4xl italic text-[#1F1B1A]">
        Đặt lịch tư vấn riêng
      </h1>
      <p className="mt-2 text-sm text-[#7A6658]">
        30 phút cùng stylist cá nhân qua online hoặc tại boutique TP.HCM / Hà Nội.
      </p>

      {!profile ? (
        <div className="mt-8 border border-[#D4C9BC] bg-[#FAF7F2] p-6 text-sm text-[#7A6658]">
          Vui lòng đăng nhập tài khoản thành viên để đặt lịch tư vấn 1-1.
        </div>
      ) : resultCode ? (
        <div className="mt-8 border border-[#D4C9BC] bg-[#FAF7F2] p-6">
          <CheckCircle2 className="h-6 w-6 text-[#2E5E42]" aria-hidden="true" />
          <h2 className="mt-3 font-display text-2xl italic text-[#1F1B1A]">
            Đã gửi yêu cầu lịch hẹn
          </h2>
          <p className="mt-2 text-sm text-[#7A6658]">
            Mã lịch hẹn: <strong className="text-[#1F1B1A]">{resultCode}</strong>. Đội ngũ stylist sẽ
            xác nhận sớm nhất.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-5 border border-[#D4C9BC] bg-[#FAF7F2] p-6">
          <div className="flex gap-3">
            {(["ONLINE", "BOUTIQUE"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex-1 border px-4 py-2.5 text-xs tracking-[0.14em] uppercase ${
                  mode === m
                    ? "border-[#1F1B1A] bg-[#1F1B1A] text-[#FAF7F2]"
                    : "border-[#D4C9BC] bg-white text-[#1F1B1A]"
                }`}
              >
                {m === "ONLINE" ? "Tư vấn Online" : "Tại Boutique"}
              </button>
            ))}
          </div>

          {mode === "BOUTIQUE" ? (
            <label className="block text-xs text-[#7A6658]">
              Chọn Boutique
              <select
                value={locationCode}
                onChange={(e) => setLocationCode(e.target.value)}
                className="mt-1.5 w-full border border-[#D4C9BC] bg-white px-3 py-2.5 text-sm text-[#1F1B1A]"
              >
                <option value="HCM_BOUTIQUE">SNIDEL Boutique TP.HCM (Demo)</option>
                <option value="HN_BOUTIQUE">SNIDEL Boutique Hà Nội (Demo)</option>
              </select>
            </label>
          ) : null}

          <label className="block text-xs text-[#7A6658]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> Thời gian mong muốn
            </span>
            <input
              type="datetime-local"
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
              className="mt-1.5 w-full border border-[#D4C9BC] bg-white px-3 py-2.5 text-sm text-[#1F1B1A]"
              required
            />
          </label>

          <label className="block text-xs text-[#7A6658]">
            Dịp mặc &amp; phong cách mong muốn
            <textarea
              rows={3}
              value={occasionNote}
              onChange={(e) => setOccasionNote(e.target.value)}
              placeholder="VD: Tìm đầm dự tiệc cuối năm, cao 1m58..."
              className="mt-1.5 w-full border border-[#D4C9BC] bg-white px-3 py-2.5 text-sm text-[#1F1B1A]"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#1F1B1A]">
            <input
              type="checkbox"
              checked={shareCloset}
              onChange={(e) => setShareCloset(e.target.checked)}
              className="h-4 w-4 accent-[#1F1B1A]"
            />
            Đồng ý chia sẻ Tủ đồ số (Digital Closet) cho stylist xem trước buổi tư vấn
          </label>

          {error ? <p className="text-xs text-[#8F3A3A]">{error}</p> : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full border border-[#1F1B1A] bg-[#1F1B1A] px-5 py-3 text-xs tracking-[0.16em] text-[#FAF7F2] uppercase disabled:opacity-50"
          >
            {submitting ? "Đang gửi…" : "Xác nhận đặt lịch"}
          </button>
        </form>
      )}
    </section>
  );
}
