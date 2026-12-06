import { describe, expect, it } from "vitest";
import { createInquiryInputSchema, type CreateInquiryInput } from "./schemas";

const valid: CreateInquiryInput = {
  customerName: "Nguyễn Văn Á",
  phone: "+84 912 345 678",
  items: [{ productCode: "GA_BIEU_SONG", quantity: 2, serviceType: "BUTCHER" }],
  provinceCode: "01",
  districtCode: "001",
  wardCode: "00004",
  address: "Số 1 ngõ 2 phố Huế",
  note: "",
  consent: true,
  tracking: { utmSource: "facebook", utmMedium: "paid_social" },
  antiSpam: { hp: "", startedAt: Date.now() - 30_000 },
};

const errorsOf = (input: unknown) => {
  const r = createInquiryInputSchema.safeParse(input);
  if (r.success) return {};
  const out: Record<string, string> = {};
  for (const i of r.error.issues) out[i.path.join(".")] ??= i.message; // giống RHF: lỗi đầu tiên mỗi ô
  return out;
};

describe("createInquiryInputSchema", () => {
  it("bắt buộc chọn quận/huyện (D-050)", () => {
    expect(errorsOf({ ...valid, districtCode: "" })).toMatchObject({
      districtCode: "Vui lòng chọn quận/huyện.",
    });
  });

  it("chấp nhận dữ liệu hợp lệ và chuẩn hóa", () => {
    const r = createInquiryInputSchema.parse(valid);
    expect(r.phone).toBe("0912345678");
    expect(r.note).toBeNull();
    expect(r.items[0]).toEqual({ productCode: "GA_BIEU_SONG", quantity: 2, serviceType: "BUTCHER" });
  });

  it("bỏ qua các trường không được phép gửi từ client (giá, phí, trạng thái)", () => {
    const r = createInquiryInputSchema.parse({
      ...valid,
      status: "CONFIRMED",
      items: [{ ...valid.items[0], unitPrice: 1, serviceFee: 500_000 }],
    });
    expect(r).not.toHaveProperty("status");
    expect(r.items[0]).not.toHaveProperty("serviceFee");
    expect(r.items[0]).not.toHaveProperty("unitPrice");
  });

  it("báo thiếu hình thức nhận cùng lúc với lỗi các trường khác (hồi quy Phase 3)", () => {
    const e = errorsOf({
      ...valid,
      customerName: "",
      address: "",
      items: [{ productCode: "GA_BIEU_SONG", quantity: 1, serviceType: null }],
    });
    expect(e["items.0.serviceType"]).toBe("Vui lòng chọn hình thức nhận.");
    expect(e.customerName).toBe("Vui lòng nhập họ tên.");
    expect(e.address).toBe("Vui lòng nhập địa chỉ chi tiết.");
  });

  it("gà biếu sống thiếu hình thức nhận", () => {
    expect(errorsOf({ ...valid, items: [{ productCode: "GA_BIEU_SONG", quantity: 1 }] })).toEqual({
      "items.0.serviceType": "Vui lòng chọn hình thức nhận.",
    });
  });

  it("sản phẩm khác gửi kèm hình thức nhận bị từ chối", () => {
    expect(
      errorsOf({ ...valid, items: [{ productCode: "CHAN_GA_TUOI", quantity: 1, serviceType: "BUTCHER" }] }),
    ).toEqual({ "items.0.serviceType": "Sản phẩm này không có lựa chọn hình thức nhận." });
  });

  it("sản phẩm không tồn tại (vd. sản phẩm ngoài danh mục) bị từ chối", () => {
    expect(errorsOf({ ...valid, items: [{ productCode: "KHAC", quantity: 1 }] })).toHaveProperty(
      "items.0.productCode",
    );
  });

  it("báo lỗi tiếng Việt cho các trường bắt buộc", () => {
    const errs = errorsOf({
      ...valid,
      customerName: "",
      phone: "0912",
      provinceCode: "",
      address: "",
      consent: false,
    });
    expect(errs).toMatchObject({
      customerName: "Vui lòng nhập họ tên.",
      phone: "Số điện thoại chưa đúng (10 số, bắt đầu bằng 0).",
      provinceCode: "Vui lòng chọn tỉnh/thành phố.",
      address: "Vui lòng nhập địa chỉ chi tiết.",
      consent: "Vui lòng đồng ý để chúng tôi liên hệ.",
    });
  });

  it("nhận nhiều sản phẩm; cùng gà biếu được 2 dòng khác hình thức nhận (D-047)", () => {
    const r = createInquiryInputSchema.parse({
      ...valid,
      items: [
        { productCode: "GA_BIEU_SONG", quantity: 1, serviceType: "LIVE" },
        { productCode: "GA_BIEU_SONG", quantity: 2, serviceType: "BUTCHER" },
        { productCode: "CHAN_GA_TUOI", quantity: 1 },
      ],
    });
    expect(r.items).toHaveLength(3);
  });

  it("trùng (sản phẩm, hình thức nhận) → lỗi; danh sách rỗng → lỗi", () => {
    expect(
      errorsOf({
        ...valid,
        items: [
          { productCode: "CHAN_GA_TUOI", quantity: 1 },
          { productCode: "CHAN_GA_TUOI", quantity: 2 },
        ],
      }),
    ).toHaveProperty("items", "Sản phẩm bị lặp.");
    expect(errorsOf({ ...valid, items: [] })).toHaveProperty("items", "Vui lòng chọn ít nhất một sản phẩm.");
  });

  it("số lượng phải là số nguyên dương", () => {
    expect(errorsOf({ ...valid, items: [{ ...valid.items[0], quantity: 0 }] })).toHaveProperty(
      "items.0.quantity",
    );
    expect(errorsOf({ ...valid, items: [{ ...valid.items[0], quantity: 1.5 }] })).toHaveProperty(
      "items.0.quantity",
    );
  });
});
