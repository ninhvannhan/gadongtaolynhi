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
