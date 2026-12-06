import { INQUIRY_STATUS_LABELS, type InquiryStatus } from "@/modules/inquiry/domain/status";
import { SERVICE_TYPE_SHORT_LABELS } from "@/modules/inquiry/domain/butcher-service";
import { Pill, type Tone } from "./ui";

const STATUS_TONE: Record<InquiryStatus, Tone> = {
  NEW: "brand",
  CONTACTING: "info",
  CONFIRMED: "success",
  PREPARING: "warning",
  PROCESSING: "warning",
  PACKING: "warning",
  SHIPPING: "info",
  COMPLETED: "success",
  CANCELLED: "neutral",
};

export function StatusPill({ status }: { status: InquiryStatus }) {
  return <Pill tone={STATUS_TONE[status]}>{INQUIRY_STATUS_LABELS[status]}</Pill>;
}

export function ServicePill({ serviceType }: { serviceType: "LIVE" | "BUTCHER" | null }) {
  if (!serviceType) return <span className="text-gray-500">—</span>;
  return (
    <Pill tone={serviceType === "BUTCHER" ? "brand" : "neutral"}>
      {SERVICE_TYPE_SHORT_LABELS[serviceType]}
    </Pill>
  );
}

type ItemLike = {
  productNameSnapshot: string;
  variantNameSnapshot?: string | null;
  quantity: number;
  serviceType: "LIVE" | "BUTCHER" | null;
};

/** Tóm tắt các dòng của yêu cầu: "Gà biếu – Loại VIP (Làm thịt hộ) × 2, Chân gà tươi – Size 4 cái/kg × 1". */
export function itemsSummary(items: ItemLike[]): string {
  return items
    .map(
      (i) =>
        `${i.productNameSnapshot}${i.variantNameSnapshot ? ` – ${i.variantNameSnapshot}` : ""}${i.serviceType ? ` (${SERVICE_TYPE_SHORT_LABELS[i.serviceType]})` : ""} × ${i.quantity}`,
    )
    .join(", ");
}

/** Các hình thức nhận có trong yêu cầu (không trùng). */
export function ServicePills({ items }: { items: ItemLike[] }) {
  const types = [...new Set(items.map((i) => i.serviceType).filter((t) => t !== null))];
  if (types.length === 0) return <span className="text-gray-500">—</span>;
  return (
    <span className="inline-flex flex-wrap gap-1">
      {types.map((t) => (
        <ServicePill key={t} serviceType={t} />
      ))}
    </span>
  );
}
