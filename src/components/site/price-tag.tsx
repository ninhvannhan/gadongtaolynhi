import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/cn";

/**
 * Giá niêm yết từ DB. price = null chỉ xảy ra ở chế độ xem trước (production không hiển thị
 * sản phẩm chưa có giá – BR-P02).
 */
export function PriceTag({
  price,
  unit,
  note,
  size = "md",
  from,
}: {
  price: number | null;
  unit: string | null;
  note?: string | null;
  size?: "md" | "lg";
  /** Nhiều loại giá → hiện "Từ …" (giá thấp nhất). */
  from?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-1.5">
      {price === null ? (
        <span className="rounded-sm bg-warning-50 px-2 py-1 text-sm font-semibold text-warning-700">
          Chưa có giá (xem trước)
        </span>
      ) : (
        <>
          {from && <span className="text-sm text-brown-600">Từ</span>}
          <span
            className={cn(
              "font-serif leading-[1.1] font-semibold text-bordeaux-700",
              size === "lg" ? "text-[2rem]" : "text-2xl",
            )}
          >
            {formatVnd(price)}
          </span>
        </>
      )}
      {price !== null && unit && <span className="text-sm text-brown-600">/ {unit}</span>}
      {note && <span className="w-full text-[0.78rem] text-gray-500">{note}</span>}
    </div>
  );
}
