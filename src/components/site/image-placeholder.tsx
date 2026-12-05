import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Khối giữ chỗ cho ảnh thật (docs/photo-shot-list.md). KHÔNG dùng ảnh mạng/AI giả làm ảnh sản phẩm.
 * Ảnh thật được gắn ở Phase 5 (thư viện media).
 */
export function ImagePlaceholder({
  label = "Ảnh thật sẽ cập nhật",
  ratio = "4 / 3",
  dark,
  compact,
  className,
}: {
  label?: string;
  ratio?: string;
  dark?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      style={{ aspectRatio: ratio }}
      className={cn(
        "grid place-items-center overflow-hidden rounded-md border text-center",
        dark
          ? "img-placeholder-dark border-gold-300/30 text-gold-300"
          : "img-placeholder border-gold-200 text-gold-700",
        className,
      )}
    >
      <span className="grid justify-items-center gap-1.5 p-4">
        <ImageIcon className={compact ? "size-5" : "size-7"} strokeWidth={1.4} aria-hidden />
        {!compact && (
          <span className="text-[0.72rem] font-semibold tracking-[0.12em] uppercase" aria-hidden>
            {label}
          </span>
        )}
      </span>
    </div>
  );
}
