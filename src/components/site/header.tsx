"use client";

import { Menu, Phone, X } from "lucide-react";
import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { useOrderState } from "@/components/inquiry/order-store";
import { cn } from "@/lib/cn";
import type { ContactInfo, NavLink } from "./contact";
import { Logo } from "./logo";

export function Header({
  contact,
  nav,
  orderHref,
  pickHref,
}: {
  contact: ContactInfo;
  nav: NavLink[];
  orderHref?: string;
  /** Đích của "Đặt hàng" khi khách chưa chọn sản phẩm nào (bảng giá). */
  pickHref?: string;
}) {
  const { qty } = useOrderState();
  const orderTarget = Object.keys(qty).length > 0 ? orderHref : (pickHref ?? orderHref);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b border-transparent bg-cream-50/92 backdrop-blur-md backdrop-saturate-150 transition-[border-color,box-shadow] duration-200",
        scrolled && "border-gray-200 shadow-sm",
      )}
    >
      <div className="container-page flex h-(--header-h) items-center gap-6">
        <Logo siteName={contact.siteName} hasBrand={contact.hasBrand} />
        <nav aria-label="Điều hướng chính" className="ml-auto hidden gap-1 lg:flex">
          {nav
            .filter((l) => !l.mobileOnly)
            .map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-sm px-3.5 py-2.5 text-[0.95rem] font-medium text-brown-700 no-underline hover:bg-bordeaux-50 hover:text-bordeaux-700"
              >
                {l.label}
              </a>
            ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-4">
          {contact.hotline && (
            <>
              <a
                href={`tel:${contact.hotline.tel}`}
                data-track="click_phone"
                data-loc="header"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "hidden lg:inline-flex")}
              >
                <Phone aria-hidden />
                {contact.hotline.display}
              </a>
              <a
                href={`tel:${contact.hotline.tel}`}
                data-track="click_phone"
                data-loc="header"
                aria-label={`Gọi ${contact.hotline.display}`}
                className="grid size-11 place-items-center rounded-sm border border-gray-200 bg-white text-bordeaux-700 lg:hidden"
              >
                <Phone className="size-5" aria-hidden />
              </a>
            </>
          )}
          {orderTarget && (
            <a
              href={orderTarget}
              data-track="click_order"
              data-loc="header"
              className={cn(buttonVariants({ size: "sm" }), "hidden lg:inline-flex")}
            >
              Đặt hàng
            </a>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Đóng menu" : "Mở menu"}
            className="grid size-11 cursor-pointer place-items-center rounded-sm border border-gray-200 bg-white text-bordeaux-700 lg:hidden"
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>
      <nav
        id="mobile-nav"
        aria-label="Menu di động"
        hidden={!open}
        className="grid gap-0.5 border-t border-gray-200 bg-cream-50 px-(--gutter) pt-3 pb-5 lg:hidden"
      >
        {nav.map((l) => (
          <a
            key={l.href}
            href={l.href}
            onClick={() => setOpen(false)}
            className="border-b border-gray-200 px-1 py-3 font-medium no-underline"
          >
            {l.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
