import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { VariantView } from "@/modules/product/server/queries";

/**
 * Bảng giá các loại của một sản phẩm (D-047): tên loại, quy cách, giá / đơn vị.
 * `compact`: dùng trong thẻ sản phẩm (ẩn quy cách dài, chữ nhỏ hơn).
 */
export function VariantPriceList({
  variants,
  unit,
  compact,
  className,
}: {
  variants: VariantView[];
  unit: string | null;
  compact?: boolean;
  className?: string;
}) {
  if (variants.length === 0) return null;
  return (
    <ul className={cn("grid divide-y divide-gray-200", className)} aria-label="Các loại và giá">
      {variants.map((v) => (
        <li
          key={v.id}
          className={cn(
            "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3",
            compact ? "py-2" : "py-3",
          )}
        >
          <span className="min-w-0">
            <span className={cn("block font-semibold text-brown-900", compact ? "text-[0.92rem]" : "")}>
              {v.name}
            </span>
            {v.specification && (
              <span
                className={cn(
                  "block text-brown-600",
                  compact ? "text-[0.82rem]" : "text-[0.9rem]",
                )}
              >
                {v.specification}
              </span>
            )}
          </span>
          <span className="text-right whitespace-nowrap">
            <span
              className={cn(
                "font-serif font-semibold text-bordeaux-700",
                compact ? "text-[1.02rem]" : "text-[1.2rem]",
              )}
            >
              {formatVnd(v.price)}
            </span>
            {unit && <span className="text-[0.8rem] text-brown-600"> /{unit}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
