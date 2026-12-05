"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { LogoMark } from "@/components/site/logo-mark";
import { cn } from "@/lib/cn";
import type { AdminNavItem } from "@/modules/admin/nav";

export function AdminFrame({
  nav,
  badges,
  siteName,
  user,
  footer,
  children,
}: {
  nav: AdminNavItem[];
  badges: Record<string, number>;
  siteName: string;
  user: { name: string; roleLabel: string };
  footer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  // Menu mobile gắn với đường dẫn lúc mở → tự đóng khi chuyển trang, không cần effect.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (v: boolean) => setOpenAt(v ? pathname : null);
  const active = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
  // Mục con (vd /admin/noi-dung/faq) không làm mục cha (/admin/noi-dung) sáng theo.
  const best = nav.filter((i) => active(i.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="min-h-screen bg-[#F6F4F1] text-[15px] lg:pl-[248px]">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col bg-bordeaux-950 text-cream-50/80 transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Điều hướng quản trị"
      >
        <div className="flex items-center gap-3 border-b border-gold-300/15 px-5 py-5">
          <LogoMark className="size-10 shrink-0" />
          <div className="min-w-0">
            <div className="font-serif text-[1.05rem] font-semibold text-gold-300">{siteName}</div>
            <div className="text-xs tracking-[0.14em] text-gold-300/60 uppercase">Quản trị</div>
          </div>
        </div>
        <nav className="grid gap-0.5 overflow-y-auto p-3">
          {nav.map((item, i) => {
            const head = item.section !== nav[i - 1]?.section ? item.section : undefined;
            return (
              <div key={item.href}>
                {head && (
                  <div className="px-3 pt-3.5 pb-1 text-[10.5px] tracking-[0.14em] text-gold-300/55 uppercase">
                    {head}
                  </div>
                )}
                <Link
                  href={item.href}
                  aria-current={best === item.href ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-sm px-3 py-2.5 font-medium no-underline hover:bg-cream-50/5 hover:text-white",
                    best === item.href && "bg-gold-300/15 text-gold-300",
                  )}
                >
                  {item.label}
                  {!!badges[item.href] && (
                    <span className="ml-auto rounded-full bg-bordeaux-600 px-2 py-0.5 text-[11px] text-white">
                      {badges[item.href]}
                    </span>
                  )}
                </Link>
              </div>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-gold-300/15 px-5 py-4 text-sm">{footer}</div>
      </aside>
      {open && (
        <button
          type="button"
          aria-label="Đóng menu"
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-15 items-center gap-3 border-b border-gray-200 bg-white px-5">
          <button
            type="button"
            className="rounded-sm border border-gray-300 px-3 py-1.5 text-sm lg:hidden"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            Menu
          </button>
          <div className="ml-auto flex items-center gap-2.5 text-sm">
            <span className="grid size-8 place-items-center rounded-full bg-gold-200 text-xs font-bold text-bordeaux-800">
              {user.name
                .split(/\s+/)
                .filter((w) => /^\p{L}/u.test(w))
                .slice(-2)
                .map((w) => w[0])
                .join("")
                .toUpperCase()}
            </span>
            <span>
              {user.name} · <span className="text-brown-600">{user.roleLabel}</span>
            </span>
          </div>
        </header>
        <main id="main" className="max-w-[1280px] px-5 pt-6 pb-16">
          {children}
        </main>
      </div>
    </div>
  );
}
