import Link from "next/link";
import type { Metadata } from "next";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Không tìm thấy trang", robots: { index: false } };

/** 404 – trả đúng mã 404, gợi ý quay lại các mục chính. */
export default function NotFound() {
  return (
    <main id="main" className="container-page grid min-h-[70vh] place-items-center py-16 text-center">
      <div className="max-w-[520px]">
        <p className="mb-3 text-[0.78rem] font-semibold tracking-[0.18em] text-gold-700 uppercase">Lỗi 404</p>
        <h1 className="text-h2">Không tìm thấy trang</h1>
        <p className="mt-4 text-brown-600">Trang bạn tìm không tồn tại hoặc chưa được xuất bản.</p>
        <div className="mt-8 grid gap-3 sm:flex sm:justify-center">
          <Link href="/" className={buttonVariants()}>
            Về trang chủ
          </Link>
          <Link href="/#san-pham" className={buttonVariants({ variant: "outline" })}>
            Xem sản phẩm
          </Link>
        </div>
      </div>
    </main>
  );
}
