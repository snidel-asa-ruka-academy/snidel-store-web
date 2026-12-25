"use client";

import type { ReactNode } from "react";
import { Link, useParams } from "@/lib/router-compat";
import { ShieldCheck, Truck } from "lucide-react";

type PolicyType = "returns" | "shipping" | "privacy";

const POLICY_META: Record<PolicyType, { eyebrow: string; title: string; intro: string }> = {
  returns: {
    eyebrow: "Chính sách",
    title: "Đổi trả & hoàn tiền",
    intro:
      "Chúng tôi mong mỗi món đồ đến tay bạn đều vừa vặn và xứng đáng. Nếu chưa như mong đợi, quy trình đổi trả dưới đây được thiết kế để diễn ra suôn sẻ nhất.",
  },
  shipping: {
    eyebrow: "Chính sách",
    title: "Giao hàng & thanh toán",
    intro:
      "Mỗi đơn hàng được đóng gói thủ công tại Tokyo Atelier và gửi đến bạn trong hộp editorial bảo vệ đầy đủ.",
  },
  privacy: {
    eyebrow: "Chính sách",
    title: "Quyền riêng tư",
    intro:
      "Dữ liệu của bạn được xử lý minh bạch, tối giản và chỉ phục vụ trải nghiệm mua sắm. Chúng tôi cam kết tuân thủ chuẩn PDPA.",
  },
};

function isPolicyType(value: string | undefined): value is PolicyType {
  return value === "returns" || value === "shipping" || value === "privacy";
}

export default function PolicyPage() {
  const { type } = useParams<{ type: string }>();
  const policyType: PolicyType = isPolicyType(type) ? type : "returns";
  const meta = POLICY_META[policyType];

  return (
    <section className="mx-auto w-full max-w-4xl px-6 py-16 md:px-10 md:py-24">
      <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
        {meta.eyebrow}
      </p>
      <h1 className="mt-3 font-display text-4xl font-medium tracking-[0.04em] text-[#1F1B1A] md:text-5xl">
        {meta.title}
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#7A6658]">{meta.intro}</p>

      {policyType === "returns" && <ReturnsBody />}
      {policyType === "shipping" && <ShippingBody />}
      {policyType === "privacy" && <PrivacyBody />}

      <nav aria-label="Chính sách khác" className="mt-12 border-t border-[#D4C9BC]/70 pt-6">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[#7A6658] uppercase">
          Xem thêm
        </p>
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {(
            [
              ["/policies/returns", "Đổi trả & hoàn tiền"],
              ["/policies/shipping", "Giao hàng & thanh toán"],
              ["/policies/privacy", "Quyền riêng tư"],
              ["/size-guide", "Hướng dẫn chọn cỡ"],
              ["/faq", "Câu hỏi thường gặp"],
            ] as const
          )
            .filter(([to]) => !to.startsWith(`/policies/${policyType}`))
            .map(([to, label]) => (
              <li key={to}>
                <Link
                  to={to}
                  className="text-[#7A6658] underline underline-offset-4 transition-colors hover:text-[#1F1B1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A]"
                >
                  {label}
                </Link>
              </li>
            ))}
        </ul>
      </nav>
    </section>
  );
}

function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <div className="mt-10">
      <h2 className="text-[11px] font-semibold tracking-[0.22em] text-[#1F1B1A] uppercase">
        {heading}
      </h2>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#7A6658]">{children}</div>
    </div>
  );
}

function ReturnsBody() {
  return (
    <>
      <Section heading="Điều kiện đổi trả">
        <p>
          Bạn có thể yêu cầu đổi cỡ hoặc trả hàng trong vòng <strong className="text-[#1F1B1A]">07 ngày</strong> kể từ khi nhận hàng. Sản phẩm phải còn nguyên tag, chưa qua giặt hoặc chỉnh sửa và kèm hóa đơn.
        </p>
        <p>
          Sản phẩm cuối mùa (final sale) được giảm giá sâu chỉ hỗ trợ đổi cỡ, không áp dụng hoàn tiền.
        </p>
      </Section>
      <Section heading="Đổi cỡ vì lý do khác nhau">
        <p>
          Đổi cỡ miễn phí cho lần đầu tiên của mỗi đơn hàng. Từ lần thứ hai hoặc với sản phẩm trong đợt final sale, phí chuyển hai chiều sẽ do khách chi trả theo biểu phí đơn vị vận chuyển.
        </p>
        <p>
          Hãy đối chiếu số đo trước khi đặt hàng tại{" "}
          <Link to="/size-guide" className="text-[#9E5A69] underline underline-offset-4">hướng dẫn chọn cỡ</Link>{" "}
          để giảm thiểu nhu cầu đổi trả.
        </p>
      </Section>
      <Section heading="Cách tạo yêu cầu">
        <p>
          Mở{" "}
          <Link to="/lookup" className="text-[#9E5A69] underline underline-offset-4">trang tra cứu đơn hàng</Link>{" "}
          — nhập mã đơn và email/số điện thoại đã dùng khi đặt, rồi chọn “Yêu cầu đổi trả” ngay trong phần chi tiết đơn. Thành viên đăng nhập cũng có thể tạo yêu cầu từ mục “Đơn hàng của tôi”.
        </p>
        <p>
          Sau khi yêu cầu được duyệt, đơn vị vận chuyển sẽ đến lấy hàng trong 02 ngày làm việc. Hàng đạt điều kiện được hoàn tiền qua hình thức thanh toán gốc trong 03 – 07 ngày làm việc.
        </p>
      </Section>
    </>
  );
}

function ShippingBody() {
  return (
    <>
      <div className="mt-8 flex flex-wrap gap-4">
        <span className="inline-flex items-center gap-2 border border-[#D4C9BC] bg-[#F3EDE4] px-4 py-2 text-[11px] font-semibold tracking-[0.14em] text-[#1F1B1A] uppercase">
          <Truck className="h-4 w-4 text-[#9E5A69]" aria-hidden="true" />
          Miễn phí giao hàng cho đơn từ 2.000.000₫
        </span>
        <span className="inline-flex items-center gap-2 border border-[#D4C9BC] bg-[#F3EDE4] px-4 py-2 text-[11px] font-semibold tracking-[0.14em] text-[#1F1B1A] uppercase">
          <ShieldCheck className="h-4 w-4 text-[#9E5A69]" aria-hidden="true" />
          Đóng gói thủ công tại Tokyo Atelier
        </span>
      </div>
      <Section heading="Phí & thời gian giao hàng">
        <p>
          Đơn hàng từ <strong className="text-[#1F1B1A]">2.000.000₫</strong> được miễn phí vận chuyển toàn quốc. Đơn dưới ngưỡng này áp dụng phí tiêu chuẩn <strong className="text-[#1F1B1A]">30.000₫</strong>.
        </p>
        <p>
          Nội thành Hà Nội và TP. Hồ Chí Minh: 01 – 02 ngày làm việc. Các tỉnh thành khác: 02 – 05 ngày làm việc. Thời gian xử lý đóng gói là 01 ngày làm việc, không tính ngày nghỉ và lễ.
        </p>
      </Section>
      <Section heading="Phương thức thanh toán">
        <p>
          <strong className="text-[#1F1B1A]">COD (thanh toán khi nhận hàng):</strong> áp dụng cho đơn đến 5.000.000₫. Vui lòng chuẩn bị số tiền chẵn để nhân viên giao hàng thuận tiện kiểm đếm.
        </p>
        <p>
          <strong className="text-[#1F1B1A]">SePay QR:</strong> quét mã QR tại bước thanh toán để chuyển khoản tự động qua mọi ngân hàng. Đơn hàng được xác nhận ngay khi hệ thống ghi nhận giao dịch, thường trong vài phút.
        </p>
      </Section>
      <Section heading="Kiểm tra khi nhận hàng">
        <p>
          Vui lòng quay video khi mở gói để bảo vệ quyền lợi của bạn trong trường hợp hàng lỗi vận chuyển. Mọi khiếu nại cần gửi kèm video trong 48 giờ kể từ lúc nhận.
        </p>
      </Section>
    </>
  );
}

function PrivacyBody() {
  return (
    <>
      <Section heading="Dữ liệu chúng tôi thu thập">
        <p>
          Chúng tôi chỉ thu thập những gì cần thiết để hoàn tất đơn hàng và cá nhân hóa trải nghiệm: họ tên, email, số điện thoại, địa chỉ giao hàng và lịch sử đơn hàng của bạn.
        </p>
      </Section>
      <Section heading="Mục đích sử dụng">
        <p>
          Dữ liệu được dùng để xử lý đơn hàng, hỗ trợ đổi trả, gửi thông báo về trạng thái đơn và — chỉ khi bạn đồng ý — các bản tin tuyển chọn. Chúng tôi không bán dữ liệu cho bên thứ ba.
        </p>
      </Section>
      <Section heading="Cam kết PDPA">
        <p>
          Chúng tôi tuân thủ chuẩn PDPA (Luật Bảo vệ Dữ liệu Cá nhân). Bạn có quyền yêu cầu truy cập, chỉnh sửa hoặc xóa dữ liệu của mình bất cứ lúc nào bằng cách liên hệ hỗ trợ qua email kèm thông tin tài khoản.
        </p>
        <p>
          Dữ liệu thanh toán được xử lý bởi đối tác cổng thanh toán đạt chuẩn PCI-DSS; chúng tôi không lưu trữ số thẻ trên hệ thống.
        </p>
      </Section>
    </>
  );
}
