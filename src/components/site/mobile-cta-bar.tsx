"use client";

import { ArrowRight, MessageCircle, Phone } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useOrderState } from "@/components/inquiry/order-store";
import { cn } from "@/lib/cn";
import { formatVnd } from "@/lib/format";
import type { ContactInfo } from "./contact";

/**
 * Thanh CTA cố định trên mobile (FR-L14). Tự ẩn khi form đặt hàng đang hiển thị.
 * Đã chọn hàng ở bảng giá (trang có bảng chọn) → thành thanh tóm tắt: số dòng + tạm tính + "Đặt hàng".
 */
export function MobileCtaBar({
  contact,
  orderHref,
  pickHref,
}: {
  contact: ContactInfo;
  orderHref?: string;
  /** Đích của "Đặt hàng" khi khách chưa chọn sản phẩm nào (bảng giá). */
  pickHref?: string;
}) {
  const [hidden, setHidden] = useState(false);
  const { summary, qty } = useOrderState();
  const orderTarget = Object.keys(qty).length > 0 ? orderHref : (pickHref ?? orderHref);
  const pathname = usePathname();

  // Theo dõi lại mỗi khi đổi trang (thanh nằm ở layout, không bị gắn lại khi chuyển trang).
  useEffect(() => {
    const form = document.getElementById("dat-hang");
    if (!form || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([en]) => setHidden(!!en?.isIntersecting), { threshold: 0.15 });
    io.observe(form);
    return () => {
      io.disconnect();
      setHidden(false);
    };
  }, [pathname]);

  if (summary && orderHref) {
    return (
      <nav
        aria-label="Sản phẩm đã chọn"
        className={cn(
          "fixed inset-x-0 bottom-0 z-60 grid gap-px border-t border-gray-200 bg-gray-200 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(46,33,26,.25)] transition-transform duration-200 ease-soft md:hidden",
          contact.hotline ? "grid-cols-[64px_1fr]" : "grid-cols-1",
          hidden && "translate-y-[110%]",
        )}
      >
        {contact.hotline && (
          <a
            href={`tel:${contact.hotline.tel}`}
            data-track="click_phone"
            data-loc="mobile_bar"
            tabIndex={hidden ? -1 : undefined}
            className="flex h-(--mobile-cta-h) flex-col items-center justify-center gap-0.5 bg-white text-xs font-semibold text-bordeaux-700 no-underline"
          >
            <Phone className="size-[22px]" aria-hidden />
            Gọi
          </a>
        )}
        <a
          href={orderHref}
          data-track="click_order"
          data-loc="mobile_bar_summary"
          tabIndex={hidden ? -1 : undefined}
          className="flex h-(--mobile-cta-h) min-w-0 items-center justify-between gap-3 bg-bordeaux-700 px-4 text-white no-underline"
        >
          <span className="grid min-w-0 leading-tight" aria-live="polite">
            <span className="truncate text-xs text-cream-100">
              {summary.lineCount} dòng · {summary.quantity} sản phẩm
            </span>
            <span className="truncate text-[1.05rem] font-semibold">
              {summary.subtotal !== null ? `Tạm tính ${formatVnd(summary.subtotal)}` : "Chờ báo giá"}
            </span>
          </span>
          <span className="flex flex-none items-center gap-1.5 text-[15px] font-semibold">
            Đặt hàng <ArrowRight className="size-5" aria-hidden />
          </span>
        </a>
      </nav>
    );
  }

  const cols = [contact.hotline, contact.zaloUrl].filter(Boolean).length;
  if (!orderHref && cols === 0) return null;
  const template = orderHref
    ? cols === 2
      ? "grid-cols-[1fr_1fr_1.4fr]"
      : cols === 1
        ? "grid-cols-[1fr_1.6fr]"
        : "grid-cols-1"
    : cols === 2
      ? "grid-cols-2"
      : "grid-cols-1";

  return (
    <nav
      aria-label="Liên hệ nhanh"
      className={cn(
        "fixed inset-x-0 bottom-0 z-60 grid gap-px border-t border-gray-200 bg-gray-200 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(46,33,26,.25)] transition-transform duration-200 ease-soft md:hidden",
        template,
        hidden && "translate-y-[110%]",
      )}
    >
      {contact.hotline && (
        <a
          href={`tel:${contact.hotline.tel}`}
          data-track="click_phone"
          data-loc="mobile_bar"
          className="flex h-(--mobile-cta-h) flex-col items-center justify-center gap-0.5 bg-white text-xs font-semibold text-bordeaux-700 no-underline"
        >
          <Phone className="size-[22px]" aria-hidden />
          Gọi
        </a>
      )}
      {contact.zaloUrl && (
        <a
          href={contact.zaloUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-track="click_zalo"
          data-loc="mobile_bar"
          className="flex h-(--mobile-cta-h) flex-col items-center justify-center gap-0.5 bg-white text-xs font-semibold text-zalo no-underline"
        >
          <MessageCircle className="size-[22px]" aria-hidden />
          Zalo
        </a>
      )}
      {orderHref && (
        <a
          href={orderTarget}
          data-track="click_order"
          data-loc="mobile_bar"
          tabIndex={hidden ? -1 : undefined}
          className="flex h-(--mobile-cta-h) items-center justify-center gap-2 bg-bordeaux-700 text-[15px] font-semibold text-white no-underline"
        >
          Đặt hàng <ArrowRight className="size-5" aria-hidden />
        </a>
      )}
    </nav>
  );
}
