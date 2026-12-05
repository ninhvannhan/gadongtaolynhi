import { Badge } from "@/components/ui/badge";
import type { ProductKind } from "@/modules/product/domain/catalog";

const KIND_BADGE: Record<ProductKind, { tone: "live" | "fresh" | "salted"; label: string }> = {
  LIVE: { tone: "live", label: "Gà sống" },
  FRESH: { tone: "fresh", label: "Tươi" },
  PROCESSED: { tone: "salted", label: "Ủ muối · Đã chế biến" },
};

export function ProductBadges({
  kind,
  supportsButcherService,
  isPublic,
}: {
  kind: ProductKind;
  supportsButcherService: boolean;
  isPublic: boolean;
}) {
  const k = KIND_BADGE[kind];
  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge tone={k.tone}>{k.label}</Badge>
      {supportsButcherService && <Badge tone="gift">Làm thịt hộ miễn phí</Badge>}
      {!isPublic && <Badge tone="warning">Chưa xuất bản</Badge>}
    </div>
  );
}
