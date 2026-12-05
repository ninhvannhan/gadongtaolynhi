import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * Logo dạng chữ. Chưa có logo/tên thương hiệu → chỉ hiển thị "Gà Đông Tảo" (không bịa thương hiệu).
 * Ảnh logo từ thư viện media sẽ thay ở Phase 5.
 */
export function Logo({ siteName, hasBrand, dark }: { siteName: string; hasBrand: boolean; dark?: boolean }) {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-3 no-underline"
      aria-label={`${siteName} – Trang chủ`}
    >
      <span className="grid leading-[1.1]">
        <span
          className={cn(
            "font-serif text-[1.15rem] font-semibold",
            dark ? "text-cream-50" : "text-bordeaux-800",
          )}
        >
          {siteName}
        </span>
        {hasBrand && (
          <span
            className={cn(
              "mt-[3px] text-[10.5px] tracking-[0.16em] uppercase",
              dark ? "text-gold-300" : "text-gold-700",
            )}
          >
            Gà Đông Tảo
          </span>
        )}
      </span>
    </Link>
  );
}
