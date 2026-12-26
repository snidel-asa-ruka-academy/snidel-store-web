"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@/lib/router-compat";
import { ArrowUpRight, Clock, Copy, Mail, MapPin, Phone, Send } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { showToast } from "@/lib/toastStore";

const PAGE_TITLE = "Liên hệ | SNIDEL × ASA & RUKA";
const CARE_EMAIL = "care@snidel-asaruka.example";

const SUBJECTS = ["Đơn hàng", "Đổi size", "Quà tặng", "Khác"] as const;
type Subject = (typeof SUBJECTS)[number];

const SHOWROOMS = [
  {
    index: "01",
    city: "TP. Hồ Chí Minh",
    name: "Saigon Atelier",
    address: "Khu vực Quận 1, TP. Hồ Chí Minh — địa chỉ cụ thể đang cập nhật",
    note: "Không gian trưng bày dự kiến cho bộ sưu tập 1023 · MY SELECT và 1201 · HOLIDAY EDITION.",
  },
  {
    index: "02",
    city: "Hà Nội",
    name: "Hanoi Salon",
    address: "Khu vực Hoàn Kiếm, Hà Nội — địa chỉ cụ thể đang cập nhật",
    note: "Điểm hẹn tư vấn chọn cỡ và phối đồ theo lịch hẹn, dự kiến mở cùng đợt ra mắt tiếp theo.",
  },
] as const;

const HELP_LINKS = [
  { to: "/faq", label: "Câu hỏi thường gặp" },
  { to: "/size-guide", label: "Hướng dẫn chọn cỡ" },
  { to: "/policies/returns", label: "Đổi trả & hoàn tiền" },
  { to: "/lookup", label: "Tra cứu đơn hàng" },
] as const;

const controlClasses =
  "w-full rounded-sm border border-[#D4C9BC] bg-white px-3.5 py-2.5 text-sm text-[#1F1B1A] placeholder:text-[#7A6658]/70 transition-colors duration-200 focus:border-[#1F1B1A] focus:outline-none aria-[invalid=true]:border-[#9F2D37]";

type FormErrors = Partial<Record<"fullName" | "email" | "subject" | "message", string>>;
type Draft = { subject: string; body: string; mailtoHref: string };

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy copy path.
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function ContactPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState<Subject | "">("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = PAGE_TITLE;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  async function handleCopyAddress(address: string) {
    const ok = await copyToClipboard(address);
    showToast(
      ok
        ? { kind: "success", title: "Đã sao chép địa chỉ" }
        : { kind: "error", title: "Không sao chép được địa chỉ", description: "Vui lòng chọn và sao chép thủ công." },
    );
  }

  async function handleCopyDraft() {
    if (!draft) return;
    const ok = await copyToClipboard(`Tiêu đề: ${draft.subject}\n\n${draft.body}`);
    showToast(
      ok
        ? {
            kind: "success",
            title: "Đã sao chép nội dung thư",
            description: "Bạn có thể dán vào hộp thư và gửi tới kênh hỗ trợ chính thức.",
          }
        : { kind: "error", title: "Không sao chép được nội dung", description: "Vui lòng chọn và sao chép thủ công." },
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (!cleanName) nextErrors.fullName = "Vui lòng nhập họ tên.";
    if (!cleanEmail) {
      nextErrors.email = "Vui lòng nhập email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = "Địa chỉ email không đúng định dạng.";
    }
    if (!subject) nextErrors.subject = "Vui lòng chọn chủ đề.";
    if (!cleanMessage) nextErrors.message = "Vui lòng nhập nội dung cần hỗ trợ.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const subjectLine = `[SNIDEL × ASA & RUKA] ${subject} — ${cleanName}`;
    const body = [
      `Họ tên: ${cleanName}`,
      `Email: ${cleanEmail}`,
      `Chủ đề: ${subject}`,
      "",
      "Nội dung:",
      cleanMessage,
      "",
    ].join("\n");
    const mailtoHref = `mailto:${CARE_EMAIL}?subject=${encodeURIComponent(subjectLine)}&body=${encodeURIComponent(body)}`;

    setDraft({ subject: subjectLine, body, mailtoHref });
    window.location.href = mailtoHref;
    showToast({
      kind: "info",
      title: "Đã chuẩn bị bản nháp email",
      description: "Biểu mẫu chưa gửi trực tiếp. Nếu không mở được ứng dụng email, hãy sao chép nội dung bên dưới.",
    });
  }

  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-16 md:px-10 md:py-24">
      <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">Hỗ trợ</p>
      <h1 className="mt-3 font-display text-4xl font-medium tracking-[0.04em] text-[#1F1B1A] md:text-5xl">
        Liên hệ
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#7A6658]">
        Một lời nhắn, một câu hỏi về kích cỡ hay đơn hàng — chúng tôi luôn lắng nghe với sự chỉn chu
        của một maison. Thông tin showroom và kênh chăm sóc dưới đây là nội dung biên tập minh họa
        cho chiến dịch, chưa phải điểm liên hệ chính thức.
      </p>

      <div className="mt-8 border border-[#D4C9BC]/70 bg-[#F3EDE4]/60 px-5 py-4 text-sm leading-relaxed text-[#7A6658]">
        <span className="font-semibold text-[#1F1B1A]">Lưu ý trung thực: </span>
        Cửa hàng hiện chưa mở showroom vật lý và chưa kết nối biểu mẫu gửi trực tiếp. Mọi thông tin
        địa chỉ, hotline và email bên dưới được ghi rõ là minh họa; biểu mẫu chỉ mở bản nháp email
        trên thiết bị của bạn, không tự động gửi đi.
      </div>

      <div className="mt-12 flex items-center gap-2">
        <MapPin className="h-4 w-4 text-[#9E5A69]" aria-hidden="true" />
        <h2 className="text-[11px] font-semibold tracking-[0.22em] text-[#1F1B1A] uppercase">
          Showroom · Dự kiến
        </h2>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {SHOWROOMS.map((showroom) => (
          <article
            key={showroom.index}
            className="flex flex-col border border-[#D4C9BC]/70 bg-[#FAF7F2] p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-display text-lg italic text-[#9E5A69]">{showroom.index}</span>
              <span className="border border-[#D4C9BC] px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em] text-[#7A6658] uppercase">
                Minh họa · chưa mở cửa
              </span>
            </div>
            <p className="mt-4 text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
              {showroom.city}
            </p>
            <h3 className="mt-1 font-display text-2xl text-[#1F1B1A]">{showroom.name}</h3>
            <p className="mt-4 text-sm leading-relaxed text-[#1F1B1A]">{showroom.address}</p>
            <p className="mt-2 text-sm leading-relaxed text-[#7A6658]">{showroom.note}</p>
            <button
              type="button"
              onClick={() => void handleCopyAddress(showroom.address)}
              className="mt-5 inline-flex min-h-10 cursor-pointer items-center gap-2 self-start border border-[#D4C9BC] px-4 py-2 text-[11px] font-semibold tracking-[0.14em] text-[#1F1B1A] uppercase transition-colors hover:border-[#1F1B1A] hover:bg-[#F3EDE4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
            >
              <Copy className="h-3.5 w-3.5 text-[#9E5A69]" aria-hidden="true" />
              Sao chép địa chỉ
            </button>
          </article>
        ))}
      </div>

      <div className="mt-12 border-t border-[#D4C9BC]/70 pt-10">
        <h2 className="text-[11px] font-semibold tracking-[0.22em] text-[#1F1B1A] uppercase">
          Chăm sóc khách hàng
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#7A6658]">
          Thông tin dưới đây mang tính biên tập, sẽ được thay bằng kênh chính thức khi công bố.
        </p>
        <dl className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="border border-[#D4C9BC]/70 bg-[#FAF7F2] p-5">
            <dt className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
              <Clock className="h-4 w-4 text-[#9E5A69]" aria-hidden="true" />
              Giờ hỗ trợ
            </dt>
            <dd className="mt-3 text-sm text-[#1F1B1A]">Thứ 2 – Thứ 6 · 09:00 – 18:00</dd>
            <dd className="mt-1 text-xs leading-relaxed text-[#7A6658]">
              Nghỉ Thứ 7, Chủ nhật &amp; ngày lễ · khung giờ dự kiến.
            </dd>
          </div>
          <div className="border border-[#D4C9BC]/70 bg-[#FAF7F2] p-5">
            <dt className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
              <Phone className="h-4 w-4 text-[#9E5A69]" aria-hidden="true" />
              Hotline
            </dt>
            <dd className="mt-3 text-sm text-[#1F1B1A]">1900 xxx · đang cập nhật</dd>
            <dd className="mt-1 text-xs leading-relaxed text-[#7A6658]">
              Số minh họa, chưa kích hoạt tiếp nhận cuộc gọi.
            </dd>
          </div>
          <div className="border border-[#D4C9BC]/70 bg-[#FAF7F2] p-5">
            <dt className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
              <Mail className="h-4 w-4 text-[#9E5A69]" aria-hidden="true" />
              Email
            </dt>
            <dd className="mt-3 break-all text-sm text-[#1F1B1A]">{CARE_EMAIL}</dd>
            <dd className="mt-1 text-xs leading-relaxed text-[#7A6658]">
              Địa chỉ minh họa cho bản nháp, chưa phải hộp thư tiếp nhận chính thức.
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-12 border-t border-[#D4C9BC]/70 pt-10">
        <h2 className="text-[11px] font-semibold tracking-[0.22em] text-[#1F1B1A] uppercase">
          Gửi lời hỏi
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#7A6658]">
          Điền thông tin để soạn sẵn một thư email trên thiết bị của bạn. Chúng tôi không lưu hoặc
          gửi dữ liệu này qua máy chủ; bạn sẽ chủ động kiểm tra và gửi thư từ ứng dụng email của mình.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 max-w-2xl space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Họ tên" required error={errors.fullName}>
              <Input
                type="text"
                autoComplete="name"
                placeholder="Nguyễn Minh Anh"
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                }}
              />
            </Field>
            <Field label="Email" required error={errors.email}>
              <Input
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="ban@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
              />
            </Field>
          </div>

          <Field label="Chủ đề" required error={errors.subject}>
            <select
              value={subject}
              onChange={(event) => {
                setSubject(event.target.value as Subject | "");
                if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
              }}
              className={controlClasses}
            >
              <option value="">Chọn chủ đề</option>
              {SUBJECTS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Nội dung" required error={errors.message}>
            <textarea
              rows={5}
              placeholder="Chia sẻ mã đơn, kích cỡ cần đổi hoặc câu hỏi của bạn..."
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
              }}
              className={controlClasses}
            />
          </Field>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Button type="submit">
              <Send className="h-4 w-4" aria-hidden="true" />
              Soạn thư email
            </Button>
            <span className="text-xs text-[#7A6658]">
              Không gửi tự động — chỉ mở bản nháp trên ứng dụng email của bạn.
            </span>
          </div>
        </form>

        {draft ? (
          <div
            role="status"
            className="mt-8 max-w-2xl border border-[#D4C9BC] bg-[#F3EDE4]/60 p-5"
          >
            <p className="text-sm font-semibold text-[#1F1B1A]">
              Bản nháp đã được chuẩn bị — chưa được gửi đi
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#7A6658]">
              Ứng dụng email mặc định sẽ mở với nội dung đã điền sẵn. Nếu thiết bị của bạn chưa có
              ứng dụng email, hãy sao chép nội dung dưới đây và dán vào hộp thư của bạn; nhớ thay
              địa chỉ người nhận bằng kênh hỗ trợ chính thức khi được công bố.
            </p>
            <pre className="mt-4 max-h-56 overflow-auto whitespace-pre-wrap border border-[#D4C9BC]/70 bg-[#FAF7F2] p-4 font-sans text-xs leading-relaxed text-[#1F1B1A]">
              {`Tiêu đề: ${draft.subject}\n\n${draft.body}`}
            </pre>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button type="button" variant="secondary" onClick={() => void handleCopyDraft()}>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Sao chép nội dung thư
              </Button>
              <a
                href={draft.mailtoHref}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#D4C9BC] px-5 py-2.5 text-sm font-semibold tracking-[0.08em] text-[#7A6658] uppercase transition-colors hover:border-[#1F1B1A] hover:text-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                Mở lại ứng dụng email
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        ) : null}
      </div>

      <nav aria-label="Trang hỗ trợ khác" className="mt-12 border-t border-[#D4C9BC]/70 pt-6">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
          Xem thêm
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {HELP_LINKS.map((link) => (
            <li key={link.to}>
              <Link
                to={link.to}
                className="inline-flex items-center gap-1.5 text-sm text-[#7A6658] underline underline-offset-4 transition-colors hover:text-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
              >
                {link.label}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
