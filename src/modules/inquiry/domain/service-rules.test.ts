import { describe, expect, it } from "vitest";
import { PRODUCT_CODES } from "@/modules/product/domain/catalog";
import { resolveServiceFields } from "./service-rules";

describe("resolveServiceFields", () => {
  it("làm thịt hộ: phí 0, làm sạch, hút chân không nguyên con", () => {
    expect(resolveServiceFields("GA_BIEU_SONG", "BUTCHER")).toEqual({
      ok: true,
      value: {
        serviceType: "BUTCHER",
        serviceFee: 0n,
        processingType: "CLEANED_RAW",
        packagingType: "VACUUM_SEALED_WHOLE",
      },
    });
  });

  it("nhận gà sống: không có quy cách sơ chế", () => {
    expect(resolveServiceFields("GA_BIEU_SONG", "LIVE")).toEqual({
      ok: true,
      value: { serviceType: "LIVE", serviceFee: 0n, processingType: null, packagingType: null },
    });
  });

  it("gà biếu sống bắt buộc chọn hình thức nhận – không tự chọn thay khách", () => {
    expect(resolveServiceFields("GA_BIEU_SONG", null)).toEqual({ ok: false, error: "SERVICE_TYPE_REQUIRED" });
    expect(resolveServiceFields("GA_BIEU_SONG", undefined)).toEqual({
      ok: false,
      error: "SERVICE_TYPE_REQUIRED",
    });
  });

  it("sản phẩm khác không được có hình thức nhận", () => {
    for (const code of PRODUCT_CODES.filter((c) => c !== "GA_BIEU_SONG")) {
      expect(resolveServiceFields(code, "BUTCHER")).toEqual({ ok: false, error: "SERVICE_TYPE_NOT_ALLOWED" });
      expect(resolveServiceFields(code, null)).toMatchObject({
        ok: true,
        value: { serviceType: null, serviceFee: 0n },
      });
    }
  });
});
