/**
 * Quy tắc dịch vụ làm thịt hộ (BR-B01…B07).
 * Backend luôn tự gán phí/quy cách – không nhận các giá trị này từ client.
 */
import type { ProductCode } from "@/modules/product/domain/catalog";

export const SERVICE_TYPES = ["LIVE", "BUTCHER"] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export const BUTCHER_SERVICE_FEE = 0n;
export const BUTCHER_PROCESSING_TYPE = "CLEANED_RAW" as const;
export const BUTCHER_PACKAGING_TYPE = "VACUUM_SEALED_WHOLE" as const;

/** Mô tả quy cách hiển thị cho khách – nguồn duy nhất. */
export const BUTCHER_SERVICE_DESCRIPTION =
  "Làm sạch, không chế biến, hút chân không nguyên con, không chặt nhỏ.";

export interface ResolvedServiceFields {
  serviceType: ServiceType | null;
  serviceFee: bigint;
  processingType: typeof BUTCHER_PROCESSING_TYPE | null;
  packagingType: typeof BUTCHER_PACKAGING_TYPE | null;
}

export type ServiceRuleError = "SERVICE_TYPE_REQUIRED" | "SERVICE_TYPE_NOT_ALLOWED";

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export function productRequiresServiceType(code: ProductCode): boolean {
  return code === "GA_BIEU_SONG";
}

export function resolveServiceFields(
  code: ProductCode,
  serviceType: ServiceType | null | undefined,
): Result<ResolvedServiceFields, ServiceRuleError> {
  const requires = productRequiresServiceType(code);
  if (requires && !serviceType) return { ok: false, error: "SERVICE_TYPE_REQUIRED" };
  if (!requires && serviceType) return { ok: false, error: "SERVICE_TYPE_NOT_ALLOWED" };

  if (serviceType === "BUTCHER") {
    return {
      ok: true,
      value: {
        serviceType,
        serviceFee: BUTCHER_SERVICE_FEE,
        processingType: BUTCHER_PROCESSING_TYPE,
        packagingType: BUTCHER_PACKAGING_TYPE,
      },
    };
  }
  return {
    ok: true,
    value: { serviceType: serviceType ?? null, serviceFee: 0n, processingType: null, packagingType: null },
  };
}
