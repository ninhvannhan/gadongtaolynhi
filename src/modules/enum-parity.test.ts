/** Đảm bảo hằng số domain khớp enum Prisma (domain không import Prisma trực tiếp). */
import { describe, expect, it } from "vitest";
import * as E from "@/generated/prisma/enums";
import { ROLES } from "@/modules/auth/domain/permissions";
import { PROCESSING_STAGES } from "@/modules/inquiry/domain/processing";
import { SERVICE_TYPES } from "@/modules/inquiry/domain/service-rules";
import { INQUIRY_SOURCES } from "@/modules/inquiry/domain/source";
import { INQUIRY_STATUSES } from "@/modules/inquiry/domain/status";
import { PRODUCT_CODES, PRODUCT_KINDS, SHIPPING_CATEGORIES } from "@/modules/product/domain/catalog";

describe("domain ↔ Prisma enum", () => {
  it.each([
    ["ProductCode", PRODUCT_CODES, E.ProductCode],
    ["ProductKind", PRODUCT_KINDS, E.ProductKind],
    ["ShippingCategory", SHIPPING_CATEGORIES, E.ShippingCategory],
    ["InquiryStatus", INQUIRY_STATUSES, E.InquiryStatus],
    ["ServiceType", SERVICE_TYPES, E.ServiceType],
    ["ProcessingStage", PROCESSING_STAGES, E.ProcessingStage],
    ["InquirySource", INQUIRY_SOURCES, E.InquirySource],
    ["RoleCode", ROLES, E.RoleCode],
  ] as const)("%s khớp", (_name, domain, prismaEnum) => {
    expect([...domain].sort()).toEqual(Object.values(prismaEnum).sort());
  });
});
