"use client";

import { ArrowRight, MessageCircle, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import type { ContactInfo } from "./contact";

/** Thanh CTA cố định trên mobile (FR-L14). Tự ẩn khi form đặt hàng đang hiển thị. */
export function MobileCtaBar({ contact, orderHref }: { contact: ContactInfo; orderHref?: string }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const form = document.getElementById("dat-hang");
    if (!form || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([en]) => setHidden(!!en?.isIntersecting), { threshold: 0.15 });
    io.observe(form);
    return () => io.disconnect();
  }, []);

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
          href={orderHref}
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
