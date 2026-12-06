import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { ReactNode } from "react";
import type { SiteSettings } from "@/modules/content/site-settings";
import type { NavLink } from "./contact";
import { Logo } from "./logo";

interface FooterProps {
  settings: SiteSettings;
  siteName: string;
  products: { slug: string; name: string }[];
  pages: { slug: string; title: string }[];
  /** Các mục trên trang chủ (cùng menu đầu trang) – chỉ mục có section đang hiện. */
  nav?: NavLink[];
  orderHref?: string;
}

/** Footer (FR-L13): mục nào chưa có dữ liệu thì ẩn – không hiển thị chỗ trống hay giá trị mẫu. */
const linkCls = "inline-flex min-h-10 items-center";

export function Footer({ settings, siteName, products, pages, nav = [], orderHref }: FooterProps) {
  const contactItems: { icon: ReactNode; content: ReactNode }[] = [];
  if (settings.hotline)
    contactItems.push({
      icon: <Phone aria-hidden />,
      content: (
        <a href={`tel:${settings.hotline.tel}`} data-track="click_phone" data-loc="footer">
          {settings.hotline.display}
        </a>
      ),
    });
  if (settings.zaloUrl)
    contactItems.push({
      icon: <MessageCircle aria-hidden />,
      content: (
        <a
          href={settings.zaloUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-track="click_zalo"
          data-loc="footer"
        >
          Nhắn Zalo
        </a>
      ),
    });
  if (settings.email)
    contactItems.push({
      icon: <Mail aria-hidden />,
      content: <a href={`mailto:${settings.email}`}>{settings.email}</a>,
    });
  if (settings.address) contactItems.push({ icon: <MapPin aria-hidden />, content: settings.address });
  if (settings.workingHours)
    contactItems.push({ icon: <Clock aria-hidden />, content: settings.workingHours });

  const columns: { title: string; body: ReactNode }[] = [];
  if (contactItems.length)
    columns.push({
      title: "Liên hệ",
      body: (
        <ul className="grid gap-3">
          {contactItems.map((c, i) => (
            <li
              key={i}
              className="flex items-start gap-3 [&_svg]:mt-[3px] [&_svg]:size-[18px] [&_svg]:text-gold-300"
            >
              {c.icon}
              <span>{c.content}</span>
            </li>
          ))}
        </ul>
      ),
    });
  if (products.length)
    columns.push({
      title: "Sản phẩm",
      body: (
        <ul className="grid">
          {products.map((p) => (
            <li key={p.slug}>
              <a href={`/san-pham/${p.slug}`} className={linkCls}>
                {p.name}
              </a>
            </li>
          ))}
        </ul>
      ),
    });
  const explore = [...nav, ...(orderHref ? [{ href: orderHref, label: "Đặt hàng" }] : [])];
  if (explore.length)
    columns.push({
      title: "Khám phá",
      body: (
        <ul className="grid">
          {explore.map((l) => (
            <li key={l.href}>
              <a href={l.href} className={linkCls}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      ),
    });
  if (pages.length)
    columns.push({
      title: "Thông tin",
      body: (
        <ul className="grid">
          {pages.map((p) => (
            <li key={p.slug}>
              <a href={`/${p.slug}`} className={linkCls}>
                {p.title}
              </a>
            </li>
          ))}
        </ul>
      ),
    });

  return (
    <footer
      id="lien-he"
      className="bg-bordeaux-950 pt-16 pb-[calc(2rem+var(--mobile-cta-h))] text-[0.95rem] text-cream-50/82 md:pb-8 [&_a]:no-underline [&_a:hover]:text-gold-300"
    >
      <div className="container-page">
        <div className="grid gap-10 md:grid-cols-[repeat(auto-fit,minmax(170px,1fr))]">
          <div>
            <Logo siteName={siteName} hasBrand={!!settings.brandName} dark />
            {settings.serviceArea && <p className="mt-6 max-w-[36ch] text-sm">{settings.serviceArea}</p>}
            {settings.socialLinks.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {settings.socialLinks.map((s) => (
                  <li key={s.url}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center rounded-full border border-gold-300/35 px-3 text-xs font-semibold"
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {columns.map((c) => (
            <div key={c.title}>
              <h2 className="mb-4 font-sans text-[0.8rem] leading-none font-semibold tracking-[0.16em] text-gold-300 uppercase">
                {c.title}
              </h2>
              {c.body}
            </div>
          ))}
        </div>
        {(settings.brandName || settings.legalInfo) && (
          <div className="mt-12 flex flex-wrap justify-between gap-x-6 gap-y-3 border-t border-gold-300/20 pt-6 text-sm text-cream-50/60">
            {settings.brandName && (
              <span>
                © {new Date().getFullYear()} {settings.brandName}
              </span>
            )}
            {settings.legalInfo && <span>{settings.legalInfo}</span>}
          </div>
        )}
      </div>
    </footer>
  );
}
