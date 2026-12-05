/**
 * Thành phần giao diện Admin (trung tính, ưu tiên thao tác nhanh – design/admin.html).
 */
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export const inputCls =
  "min-h-10 w-full rounded-sm border border-gray-300 bg-white px-3 py-2 text-[0.95rem] text-brown-900 placeholder:text-gray-500 focus:border-bordeaux-700 focus:shadow-[0_0_0_3px_var(--color-bordeaux-100)] focus:outline-none disabled:bg-cream-50 disabled:text-gray-500 aria-invalid:border-error-700";

export const btn = {
  base: "inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-sm border px-4 text-[0.9rem] font-semibold whitespace-nowrap no-underline transition-colors disabled:cursor-not-allowed disabled:opacity-60 [&_svg]:size-4",
  primary: "border-transparent bg-bordeaux-700 text-white hover:bg-bordeaux-800",
  outline: "border-gray-300 bg-white text-brown-900 hover:bg-cream-50",
  danger: "border-error-700 bg-white text-error-700 hover:bg-error-50",
  ghost: "border-transparent bg-transparent text-brown-700 hover:bg-cream-100",
};
export const btnCls = (v: keyof Omit<typeof btn, "base"> = "primary", extra?: string) =>
  cn(btn.base, btn[v], extra);

export function PageHeader({
  title,
  description,
  back,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {back && (
          <Link
            href={back.href}
            className="mb-1 inline-block text-sm text-brown-600 no-underline hover:underline"
          >
            ← {back.label}
          </Link>
        )}
        <h1 className="font-serif text-[1.55rem] leading-tight font-semibold text-brown-900">{title}</h1>
        {description && <div className="mt-1 text-sm text-brown-600">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("rounded-md border border-gray-200 bg-white", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-5 py-3.5">
          {title && <h2 className="text-[1.02rem] font-bold text-brown-900">{title}</h2>}
          {actions}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

const TONES = {
  neutral: "bg-cream-100 text-brown-700",
  info: "bg-info-50 text-info-700",
  success: "bg-success-50 text-success-700",
  warning: "bg-warning-50 text-warning-700",
  danger: "bg-error-50 text-error-700",
  brand: "bg-bordeaux-50 text-bordeaux-800",
};
export type Tone = keyof typeof TONES;

export function Pill({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.78rem] font-semibold whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Notice({ tone = "info", children }: { tone?: Tone; children: ReactNode }) {
  return <div className={cn("rounded-sm px-4 py-3 text-sm", TONES[tone])}>{children}</div>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-brown-600">{children}</p>;
}

export function Kpi({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-md border p-4",
        accent ? "border-bordeaux-700 bg-bordeaux-700 text-white" : "border-gray-200 bg-white",
      )}
    >
      <div className={cn("text-[0.82rem]", accent ? "text-white/75" : "text-brown-600")}>{label}</div>
      <div
        className={cn(
          "mt-1.5 font-serif text-[1.85rem] leading-none font-semibold",
          !accent && "text-brown-900",
        )}
      >
        {value}
      </div>
      {sub && <div className={cn("mt-1 text-xs", accent ? "text-white/70" : "text-gray-500")}>{sub}</div>}
    </div>
  );
}

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="overflow-x-auto">
      <table
        className={cn(
          "w-full border-collapse text-left text-sm [&_td]:border-t [&_td]:border-gray-200 [&_td]:px-4 [&_td]:py-3 [&_td]:align-top [&_th]:bg-cream-50 [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-[0.78rem] [&_th]:font-semibold [&_th]:tracking-wide [&_th]:text-brown-600 [&_th]:uppercase",
          className,
        )}
      >
        {children}
      </table>
    </div>
  );
}

export function Label({ children, required, ...props }: ComponentProps<"label"> & { required?: boolean }) {
  return (
    <label className="mb-1.5 block text-sm font-semibold text-brown-900" {...props}>
      {children}
      {required && (
        <span className="text-error-700" aria-hidden>
          {" "}
          *
        </span>
      )}
    </label>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-xs text-brown-600">{children}</p>;
}

export function Pagination({
  page,
  pageSize,
  total,
  href,
}: {
  page: number;
  pageSize: number;
  total: number;
  href: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav
      className="flex items-center justify-between gap-3 border-t border-gray-200 px-4 py-3 text-sm"
      aria-label="Phân trang"
    >
      <span className="text-brown-600">
        Trang {page}/{pages} · {total} mục
      </span>
      <span className="flex gap-2">
        {page > 1 && (
          <Link className={btnCls("outline")} href={href(page - 1)}>
            ← Trước
          </Link>
        )}
        {page < pages && (
          <Link className={btnCls("outline")} href={href(page + 1)}>
            Sau →
          </Link>
        )}
      </span>
    </nav>
  );
}

const dtf = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
export function formatDateTime(d: Date | string | null | undefined): string {
  return d ? dtf.format(new Date(d)) : "—";
}
