import Link from "next/link";
import { cn } from "@/lib/cn";
import { LogoMark } from "./logo-mark";

/**
 * Logo Trại Gà Lý Nhi: biểu tượng + tên thương hiệu (lấy từ Cài đặt `brand_name`) + dòng "Gà Đông Tảo".
 * Chưa nhập tên thương hiệu → chỉ hiện "Gà Đông Tảo" cạnh biểu tượng.
 */
export function Logo({
  siteName,
  hasBrand,
  dark,
  compact,
}: {
  siteName: string;
  hasBrand: boolean;
  dark?: boolean;
  /** Màn hình rất hẹp: thu nhỏ chữ để không đẩy nút gọi/đặt hàng xuống dòng. */
  compact?: boolean;
}) {
  return (
    <Link
      href="/"
      className="inline-flex min-w-0 items-center gap-2.5 no-underline"
      aria-label={`${siteName} – Trang chủ`}
    >
      <LogoMark className={cn("shrink-0", compact ? "size-9" : "size-10 sm:size-11")} />
      <span className="grid min-w-0 leading-[1.1]">
        <span
          className={cn(
            "truncate font-serif font-semibold",
            compact ? "text-[1rem]" : "text-[1.05rem] sm:text-[1.2rem]",
            dark ? "text-cream-50" : "text-bordeaux-800",
          )}
        >
          {siteName}
        </span>
        {hasBrand && (
          <span
            className={cn(
              "mt-[3px] truncate text-[10px] tracking-[0.16em] uppercase sm:text-[10.5px]",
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
