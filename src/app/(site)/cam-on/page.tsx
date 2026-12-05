import Link from "next/link";
import { ArrowLeft, CircleCheck, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { getSiteContext } from "@/lib/site";
import { isInquiryCode } from "@/modules/inquiry/domain/inquiry-code";
import { CopyCodeButton, LeadSuccessTracker } from "./thank-you-client";

export const metadata: Metadata = {
  title: "Đã nhận yêu cầu đặt hàng",
  robots: { index: false, follow: false },
};

/**
 * Trang cảm ơn (FR-P06). Chỉ hiển thị mã + hướng dẫn chung – KHÔNG hiển thị tên/SĐT/địa chỉ
 * (tránh lộ dữ liệu nếu ai đó đoán mã). Mã sai định dạng → về trang chủ.
 */
export default async function ThankYouPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = (await searchParams).ma;
  const code = typeof raw === "string" ? raw.trim().toUpperCase() : "";
  if (!isInquiryCode(code)) redirect("/");

  const { contact, settings } = await getSiteContext();

  return (
    <section className="container-page">
      <div className="mx-auto max-w-[640px] pt-16 pb-(--section-y) text-center">
        <div className="mx-auto mb-6 grid size-[72px] place-items-center rounded-full border border-[#C2DEC8] bg-success-50 text-success-700">
          <CircleCheck className="size-9" strokeWidth={1.6} aria-hidden />
        </div>
        <h1 className="text-h2">Đã nhận yêu cầu đặt hàng của bạn</h1>
        <p className="mt-4 text-lead text-brown-600">
          Cảm ơn bạn. Nhân viên sẽ gọi lại để xác nhận giá, phí vận chuyển và khả năng giao hàng. Đơn chỉ được
          chuẩn bị sau khi bạn xác nhận.
        </p>

        <div className="mx-auto my-8 grid justify-items-center gap-2 rounded-lg border border-gold-500 bg-white p-6">
          <span className="text-sm text-brown-600">Mã yêu cầu của bạn</span>
          <strong className="font-mono text-[clamp(1.6rem,5vw,2.2rem)] leading-[1.1] tracking-[0.06em] text-bordeaux-800">
            {code}
          </strong>
          <CopyCodeButton code={code} />
        </div>

        <div className="my-8 text-left">
          <h2 className="mb-4 text-[1.3rem]">Tiếp theo</h2>
          <ol className="grid gap-4">
            {[
              settings.workingHours
                ? `Giữ máy – nhân viên sẽ gọi cho bạn trong giờ làm việc (${settings.workingHours}).`
                : "Giữ máy – nhân viên sẽ gọi cho bạn.",
              "Xác nhận sản phẩm, số lượng, hình thức nhận và địa chỉ giao.",
              "Đơn được chuẩn bị và giao sau khi bạn xác nhận. Bạn chưa phải thanh toán lúc này.",
            ].map((s, i) => (
              <li key={i} className="grid grid-cols-[32px_1fr] gap-3 text-brown-700">
                <span className="grid size-8 place-items-center rounded-full bg-gold-100 text-[0.9rem] font-bold text-gold-700">
                  {i + 1}
                </span>
                <span className="pt-1">{s}</span>
              </li>
            ))}
          </ol>
        </div>

        {(contact.hotline || contact.zaloUrl) && (
          <div className="grid gap-3">
            <p className="text-sm text-brown-600">Cần hỗ trợ ngay? Gửi kèm mã yêu cầu khi liên hệ.</p>
            <div className="grid gap-3 sm:flex sm:justify-center">
              {contact.hotline && (
                <a
                  href={`tel:${contact.hotline.tel}`}
                  data-track="click_phone"
                  data-loc="thank_you"
                  className={buttonVariants()}
                >
                  <Phone aria-hidden /> Gọi {contact.hotline.display}
                </a>
              )}
              {contact.zaloUrl && (
                <a
                  href={contact.zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track="click_zalo"
                  data-loc="thank_you"
                  className={buttonVariants({ variant: "outline" })}
                >
                  <MessageCircle aria-hidden /> Nhắn Zalo
                </a>
              )}
            </div>
          </div>
        )}

        <Link href="/" className={cn(buttonVariants({ variant: "ghost" }), "mt-8")}>
          <ArrowLeft aria-hidden /> Về trang chủ
        </Link>
      </div>
      <LeadSuccessTracker code={code} />
    </section>
  );
}
