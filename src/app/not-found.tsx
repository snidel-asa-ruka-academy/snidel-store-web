import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[55vh] max-w-2xl flex-col items-center justify-center px-6 py-20 text-center">
      <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A6658] uppercase">404</p>
      <h1 className="mt-3 font-display text-4xl text-[#1F1B1A] italic md:text-5xl">
        Không tìm thấy trang
      </h1>
      <p className="mt-3 text-sm text-[#7A6658]">
        Trang bạn tìm có thể đã đổi đường dẫn hoặc không còn tồn tại.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center justify-center rounded-sm bg-[#1F1B1A] px-6 py-3 text-xs font-medium tracking-[0.14em] text-[#FAF7F2] uppercase hover:opacity-90"
      >
        Về trang chủ
      </Link>
    </section>
  );
}
