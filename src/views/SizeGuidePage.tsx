"use client";

import { Link } from "@/lib/router-compat";
import { Ruler } from "lucide-react";

const MEASUREMENT_COLUMNS = [
  "Kích cỡ",
  "Vòng ngực (cm)",
  "Vòng eo (cm)",
  "Vòng mông (cm)",
  "Cân nặng (kg)",
  "Chiều cao (cm)",
] as const;

const MEASUREMENT_ROWS = [
  ["XS", "76 – 80", "56 – 60", "82 – 86", "40 – 46", "150 – 158"],
  ["S", "80 – 84", "60 – 64", "86 – 90", "46 – 52", "155 – 163"],
  ["M", "84 – 88", "64 – 68", "90 – 94", "52 – 58", "160 – 168"],
  ["L", "88 – 94", "68 – 74", "94 – 100", "58 – 65", "165 – 172"],
] as const;

const DRESS_LENGTHS = [
  {
    label: "Mini dress",
    length: "Khoảng 85 – 90 cm",
    note: "Ngắn trên gối khoảng 15 – 20 cm — phù hợp dáng phối cùng boots, dành cho chiều cao 1m50 – 1m62.",
  },
  {
    label: "Midi dress",
    length: "Khoảng 105 – 112 cm",
    note: "Dài ngang bắp chân, thanh lịch cho văn phòng và dạo phố — cân mọi dáng từ 1m55 – 1m70.",
  },
  {
    label: "Maxi dress",
    length: "Khoảng 125 – 132 cm",
    note: "Dài qua cổ chân, dáng suông thướt tha — đẹp nhất với chiều cao 1m62 – 1m75 trở lên.",
  },
] as const;

const FIT_TIPS = [
  "Đo vòng ngực tại điểm đầy nhất, vòng eo tại phần mỏng nhất và vòng mông tại điểm rộng nhất, giữ dây đo song song sàn nhà.",
  "Nếu số đo nằm giữa hai kích cỡ: chọn cỡ nhỏ hơn cho dáng ôm (bodycon, cut-out), chọn cỡ lớn hơn cho dáng suông (A-line, shirt dress).",
  "Chất liệu len và knit có độ co giãn nhẹ — có thể giữ nguyên kích cỡ thường dùng; chất liệu không co giãn (poplin, taffeta) nên ưu tiên cỡ rộng hơn một bậc.",
  "Mặc giày có gót khi thử váy maxi để kiểm tra chiều dài thực tế; váy midi nên kết thúc giữa bắp chân để giữ tỷ lệ thanh lịch.",
] as const;

export default function SizeGuidePage() {
  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-16 md:px-10 md:py-24">
      <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
        Hướng dẫn chọn cỡ
      </p>
      <h1 className="mt-3 font-display text-4xl font-medium tracking-[0.04em] text-[#1F1B1A] md:text-5xl">
        Bảng đo SNIDEL
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#7A6658]">
        Mỗi thiết kế SNIDEL được cắt theo tỷ lệ chuẩn Nhật — ôm nhẹ ở vai, thả tinh tế ở thân.
        Hãy đối chiếu số đo của bạn với bảng dưới đây để chọn được dáng phù hợp nhất.
      </p>

      <div className="mt-10 overflow-x-auto border border-[#D4C9BC]/70 bg-[#FAF7F2]">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <caption className="sr-only">Bảng đo kích cỡ SNIDEL XS, S, M, L</caption>
          <thead>
            <tr className="border-b border-[#D4C9BC]/70 bg-[#F3EDE4]">
              {MEASUREMENT_COLUMNS.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="px-4 py-3 text-left text-[11px] font-semibold tracking-[0.14em] text-[#1F1B1A] uppercase"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MEASUREMENT_ROWS.map((row) => (
              <tr key={row[0]} className="border-b border-[#D4C9BC]/60 last:border-b-0">
                {row.map((cell, idx) => (
                  <td
                    key={idx}
                    className={`px-4 py-3 ${
                      idx === 0
                        ? "font-display text-lg text-[#1F1B1A]"
                        : "text-[#7A6658]"
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-12 flex items-center gap-2">
        <Ruler className="h-4 w-4 text-[#9E5A69]" aria-hidden="true" />
        <h2 className="text-[11px] font-semibold tracking-[0.22em] text-[#1F1B1A] uppercase">
          Chiều dài váy theo chiều cao
        </h2>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[#7A6658]">
        Phù hợp với dáng người từ 1m50 – 1m75. Số đo tính từ điểm cao nhất vai xuống gấu váy.
      </p>
      <ul className="mt-5 grid gap-4 md:grid-cols-3">
        {DRESS_LENGTHS.map((dress) => (
          <li key={dress.label} className="border border-[#D4C9BC]/70 bg-[#FAF7F2] p-5">
            <p className="font-display text-xl text-[#1F1B1A]">{dress.label}</p>
            <p className="mt-1 text-[11px] font-semibold tracking-[0.14em] text-[#9E5A69] uppercase">
              {dress.length}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#7A6658]">{dress.note}</p>
          </li>
        ))}
      </ul>

      <h2 className="mt-12 text-[11px] font-semibold tracking-[0.22em] text-[#1F1B1A] uppercase">
        Mẹo chọn cỡ
      </h2>
      <ul className="mt-4 space-y-3">
        {FIT_TIPS.map((tip) => (
          <li key={tip} className="flex gap-3 text-sm leading-relaxed text-[#7A6658]">
            <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#9E5A69]" />
            {tip}
          </li>
        ))}
      </ul>

      <p className="mt-10 border-t border-[#D4C9BC]/70 pt-6 text-sm text-[#7A6658]">
        Đã nhận hàng nhưng cỡ chưa vừa? Xem{" "}
        <Link
          to="/policies/returns"
          className="text-[#9E5A69] underline underline-offset-4 transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
        >
          chính sách đổi trả
        </Link>{" "}
        hoặc{" "}
        <Link
          to="/lookup"
          className="text-[#9E5A69] underline underline-offset-4 transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
        >
          tra cứu đơn hàng
        </Link>{" "}
        để tạo yêu cầu đổi cỡ trong 07 ngày.
      </p>
    </section>
  );
}
