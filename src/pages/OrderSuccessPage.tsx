export default function OrderSuccessPage() {
  return (
    <section className="mx-auto w-full max-w-3xl px-6 py-16 text-center md:px-10">
      <p className="text-[11px] font-semibold tracking-[0.24em] text-[#7A6658] uppercase">
        Đặt hàng thành công
      </p>
      <h1 className="mt-3 font-display text-5xl text-[#1F1B1A] italic md:text-6xl">
        Cảm ơn bạn đã mua sắm
      </h1>
      <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#7A6658]">
        Chi tiết đơn hàng và trạng thái thanh toán sẽ hiển thị tại đây sau khi đặt hàng.
      </p>
    </section>
  );
}
