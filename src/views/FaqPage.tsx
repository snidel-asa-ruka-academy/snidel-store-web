"use client";

import { Accordion } from "@/components/ui";
import { Link } from "@/lib/router-compat";

const FAQ_ITEMS = [
  {
    question: "Làm sao chọn đúng kích cỡ?",
    answer: (
      <>
        Hãy đối chiếu số đo vòng ngực, eo, mông với{" "}
        <Link to="/size-guide" className="text-[#9E5A69] underline underline-offset-4">bảng đo SNIDEL</Link>. Nếu số đo nằm giữa hai cỡ: chọn cỡ nhỏ hơn cho dáng ôm, cỡ lớn hơn cho dáng suông. Đổi cỡ miễn phí lần đầu trong 07 ngày nếu vẫn chưa vừa.
      </>
    ),
  },
  {
    question: "Giao hàng mất bao lâu, phí bao nhiêu?",
    answer: (
      <>
        Đơn từ 2.000.000₫ được miễn phí vận chuyển; dưới ngưỡng này phí tiêu chuẩn là 30.000₫. Nội thành Hà Nội và TP. Hồ Chí Minh nhận hàng trong 01 – 02 ngày làm việc, các tỉnh khác 02 – 05 ngày. Chi tiết tại{" "}
        <Link to="/policies/shipping" className="text-[#9E5A69] underline underline-offset-4">chính sách giao hàng</Link>.
      </>
    ),
  },
  {
    question: "Thanh toán qua SePay QR hoạt động thế nào?",
    answer: (
      <>
        Tại bước thanh toán, quét mã QR bằng ứng dụng ngân hàng bất kỳ và xác nhận chuyển khoản. Hệ thống SePay đối soát tự động và đơn hàng chuyển sang “Đã xác nhận” trong vài phút. Nếu chưa thấy xác nhận sau 15 phút, hãy kiểm tra tra cứu đơn hoặc liên hệ hỗ trợ.
      </>
    ),
  },
  {
    question: "Chính sách đổi trả ra sao?",
    answer: (
      <>
        Bạn có 07 ngày kể từ khi nhận hàng để đổi cỡ hoặc trả hàng, miễn là sản phẩm còn nguyên tag và chưa qua sử dụng. Tạo yêu cầu trực tiếp tại{" "}
        <Link to="/lookup" className="text-[#9E5A69] underline underline-offset-4">trang tra cứu đơn hàng</Link>; hàng đạt điều kiện được hoàn tiền trong 03 – 07 ngày làm việc.
      </>
    ),
  },
  {
    question: "Thử đồ AI (Try-on Studio) hoạt động ra sao?",
    answer: (
      <>
        Try-on Studio dùng AI để khoác lên ảnh của bạn những thiết kế trong bộ sưu tập và tạo bìa tạp chí editorial. Kết quả chỉ mang tính tham khảo về dáng và màu sắc; hãy vẫn đối chiếu bảng đo để chọn kích cỡ chính xác. Ảnh thử đồ chỉ bạn nhìn thấy cho đến khi chủ động chia sẻ.
      </>
    ),
  },
  {
    question: "My Select là gì?",
    answer: (
      <>
        My Select là tủ đồ cá nhân của bạn: lưu các sản phẩm yêu thích, tạo lookbook phối đồ rồi chia sẻ bằng đường dẫn riêng. Bộ tuyển chọn được đồng bộ với tài khoản thành viên, xem lại bất cứ lúc nào tại mục “Tài khoản”.
      </>
    ),
  },
] as const;

export default function FaqPage() {
  return (
    <section className="mx-auto w-full max-w-3xl px-6 py-16 md:px-10 md:py-24">
      <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
        Hỗ trợ
      </p>
      <h1 className="mt-3 font-display text-4xl font-medium tracking-[0.04em] text-[#1F1B1A] md:text-5xl">
        Câu hỏi thường gặp
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-[#7A6658]">
        Những thắc mắc phổ biến nhất về kích cỡ, giao hàng, thanh toán và các tính năng của cửa hàng.
      </p>
      <div className="mt-8">
        {FAQ_ITEMS.map((item) => (
          <Accordion key={item.question} title={item.question}>
            {item.answer}
          </Accordion>
        ))}
      </div>
      <p className="mt-10 border-t border-[#D4C9BC]/70 pt-6 text-sm text-[#7A6658]">
        Chưa tìm thấy câu trả lời?{" "}
        <Link
          to="/policies/returns"
          className="text-[#9E5A69] underline underline-offset-4 transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
        >
          Xem chính sách đổi trả
        </Link>{" "}
        hoặc{" "}
        <Link
          to="/lookup"
          className="text-[#9E5A69] underline underline-offset-4 transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
        >
          tra cứu đơn hàng của bạn
        </Link>
        .
      </p>
    </section>
  );
}
