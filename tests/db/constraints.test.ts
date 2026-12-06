/**
 * Kiểm thử migration + ràng buộc nghiệp vụ trên PostgreSQL thật (PGlite – Postgres biên dịch WASM,
 * chạy trong tiến trình, không cần Docker). Áp dụng toàn bộ prisma/migrations theo thứ tự.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PRODUCT_SEED } from "../../prisma/seed/data";

const MIGRATIONS = join(import.meta.dirname, "../../prisma/migrations");
let pg: PGlite;
const ids: Record<string, string> = {};

const uuid = () => crypto.randomUUID();

async function rejects(sql: string, params: unknown[], constraint: RegExp) {
  await expect(pg.query(sql, params)).rejects.toThrow(constraint);
}

async function insertInquiry(overrides: Record<string, unknown> = {}) {
  const row = {
    id: uuid(),
    inquiry_code: `GDT-261205-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()
      .replace(/[ILOU]/g, "X")}`,
    customer_id: ids.customer,
    customer_name: "Khách thử",
    phone: "0912345678",
    province_code: "01",
    province_name: "Thành phố Hà Nội",
    address: "Số 1",
    source: "DIRECT",
    status: "NEW",
    ...overrides,
  };
  const cols = Object.keys(row);
  await pg.query(
    `INSERT INTO inquiries (${cols.join(",")}, updated_at) VALUES (${cols.map((_, i) => `$${i + 1}`).join(",")}, now())`,
    Object.values(row),
  );
  return row.id as string;
}

async function insertItem(inquiryId: string, code: string, fields: Record<string, unknown> = {}) {
  const row = {
    id: uuid(),
    inquiry_id: inquiryId,
    product_id: ids[code],
    product_code: code,
    product_name_snapshot: code,
    unit_price_snapshot: 1_000_000,
    quantity: 1,
    ...fields,
  };
  const cols = Object.keys(row);
  await pg.query(
    `INSERT INTO inquiry_items (${cols.join(",")}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(",")})`,
    Object.values(row),
  );
  return row.id as string;
}

beforeAll(async () => {
  pg = new PGlite();
  const dirs = readdirSync(MIGRATIONS, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  for (const d of dirs) await pg.exec(readFileSync(join(MIGRATIONS, d, "migration.sql"), "utf8"));

  for (const p of PRODUCT_SEED) {
    const id = uuid();
    ids[p.code] = id;
    await pg.query(
      `INSERT INTO products (id, code, slug, name, kind, shipping_category, supports_butcher_service, sort_order, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8, now())`,
      [id, p.code, p.slug, p.name, p.kind, p.shippingCategory, p.supportsButcherService, p.sortOrder],
    );
  }
  await pg.query(
    `INSERT INTO provinces (code, name, slug_unaccent) VALUES ('01','Thành phố Hà Nội','thanh pho ha noi')`,
  );
  ids.customer = uuid();
  await pg.query(`INSERT INTO customers (id, phone, name) VALUES ($1,'0912345678','Khách thử')`, [
    ids.customer,
  ]);
}, 60_000);

afterAll(async () => {
  await pg?.close();
});

describe("migrations", () => {
  it("áp dụng được trên PostgreSQL và tạo đủ bảng", async () => {
    const { rows } = await pg.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'`,
    );
    expect(rows[0]!.n).toBe(27); // + product_variants (D-047), districts (D-050)
  });

  it("enum ProductCode chỉ có 4 giá trị", async () => {
    const { rows } = await pg.query<{ v: string }>(
      `SELECT unnest(enum_range(NULL::"ProductCode"))::text AS v`,
    );
    expect(rows.map((r) => r.v)).toEqual(["GA_U_MUOI", "GA_BIEU_SONG", "CHAN_GA_U_MUOI", "CHAN_GA_TUOI"]);
  });
});

describe("products", () => {
  it("không xuất bản sản phẩm chưa có giá", async () => {
    await rejects(
      `UPDATE products SET is_published = true WHERE code = 'GA_U_MUOI'`,
      [],
      /published_requires_price/,
    );
    await pg.query(`UPDATE products SET price = 1250000, is_published = true WHERE code = 'GA_U_MUOI'`);
  });

  it("giá phải > 0", async () => {
    await rejects(`UPDATE products SET price = 0 WHERE code = 'CHAN_GA_TUOI'`, [], /price_positive/);
  });

  it("chỉ gà biếu sống có dịch vụ làm thịt hộ", async () => {
    await rejects(
      `UPDATE products SET supports_butcher_service = true WHERE code = 'CHAN_GA_TUOI'`,
      [],
      /butcher_only_live_gift/,
    );
    await rejects(
      `UPDATE products SET supports_butcher_service = false WHERE code = 'GA_BIEU_SONG'`,
      [],
      /butcher_only_live_gift/,
    );
  });

  it("không thêm được sản phẩm ngoài 4 mã", async () => {
    await expect(
      pg.query(
        `INSERT INTO products (id, code, slug, name, kind, shipping_category, updated_at)
         VALUES ($1, 'KHAC', 'khac', 'Khác', 'FRESH', 'FRESH_FEET', now())`,
        [uuid()],
      ),
    ).rejects.toThrow(/invalid input value for enum/);
  });
});

describe("inquiry_items – quy tắc làm thịt hộ", () => {
  it("lưu đúng quy cách làm thịt hộ, phí 0", async () => {
    const inq = await insertInquiry();
    await insertItem(inq, "GA_BIEU_SONG", {
      service_type: "BUTCHER",
      processing_type: "CLEANED_RAW",
      packaging_type: "VACUUM_SEALED_WHOLE",
    });
    const { rows } = await pg.query<{ service_fee: number }>(
      `SELECT service_fee::int FROM inquiry_items WHERE inquiry_id = $1`,
      [inq],
    );
    expect(rows[0]!.service_fee).toBe(0);
  });

  it("không cộng phí làm thịt hộ", async () => {
    const inq = await insertInquiry();
    await rejects(
      `INSERT INTO inquiry_items (id, inquiry_id, product_id, product_code, product_name_snapshot, quantity, service_type, service_fee, processing_type, packaging_type)
       VALUES ($1,$2,$3,'GA_BIEU_SONG','x',1,'BUTCHER',50000,'CLEANED_RAW','VACUUM_SEALED_WHOLE')`,
      [uuid(), inq, ids.GA_BIEU_SONG],
      /service_fee_zero/,
    );
  });

  it("gà biếu sống bắt buộc có hình thức nhận", async () => {
    const inq = await insertInquiry();
    await expect(insertItem(inq, "GA_BIEU_SONG")).rejects.toThrow(/service_type_chk/);
  });

  it("sản phẩm khác không được có hình thức nhận", async () => {
    const inq = await insertInquiry();
    await expect(insertItem(inq, "CHAN_GA_TUOI", { service_type: "LIVE" })).rejects.toThrow(
      /service_type_chk/,
    );
  });

  it("làm thịt hộ thiếu quy cách hoặc nhận sống có quy cách đều bị chặn", async () => {
    const inq = await insertInquiry();
    await expect(insertItem(inq, "GA_BIEU_SONG", { service_type: "BUTCHER" })).rejects.toThrow(
      /butcher_spec/,
    );
    await expect(
      insertItem(inq, "GA_BIEU_SONG", { service_type: "LIVE", processing_type: "CLEANED_RAW" }),
    ).rejects.toThrow(/butcher_spec/);
  });

  it("product_code phải khớp sản phẩm thật", async () => {
    const inq = await insertInquiry();
    await expect(
      pg.query(
        `INSERT INTO inquiry_items (id, inquiry_id, product_id, product_code, product_name_snapshot, quantity)
         VALUES ($1,$2,$3,'CHAN_GA_TUOI','x',1)`,
        [uuid(), inq, ids.GA_U_MUOI],
      ),
    ).rejects.toThrow(/product_code_fkey/);
  });

  it("số lượng > 0", async () => {
    const inq = await insertInquiry();
    await expect(insertItem(inq, "CHAN_GA_TUOI", { quantity: 0 })).rejects.toThrow(/quantity_chk/);
  });
});

describe("product_variants (D-047)", () => {
  const insertVariant = (productId: string, name: string, price: number) =>
    pg.query(
      `INSERT INTO product_variants (id, product_id, name, price, updated_at) VALUES ($1,$2,$3,$4,now()) RETURNING id`,
      [uuid(), productId, name, price],
    );

  it("giá > 0, tên không rỗng, không trùng tên trong cùng sản phẩm", async () => {
    await expect(insertVariant(ids.CHAN_GA_U_MUOI!, "Size 4", 0)).rejects.toThrow(/price_positive_chk/);
    await expect(insertVariant(ids.CHAN_GA_U_MUOI!, "  ", 1000)).rejects.toThrow(/name_chk/);
    await insertVariant(ids.CHAN_GA_U_MUOI!, "Size 4", 1_000_000);
    await expect(insertVariant(ids.CHAN_GA_U_MUOI!, "Size 4", 1_000_000)).rejects.toThrow(/name_key/);
    // Sản phẩm khác được dùng cùng tên loại
    await insertVariant(ids.CHAN_GA_TUOI!, "Size 4", 1_000_000);
  });

  it("loại của dòng yêu cầu phải thuộc đúng sản phẩm, có tên chụp lại; không xóa loại đã có yêu cầu", async () => {
    const r = await insertVariant(ids.GA_U_MUOI!, "Loại VIP", 2_500_000);
    const variantId = (r.rows[0] as { id: string }).id;
    const inq = await insertInquiry();
    await expect(
      insertItem(inq, "CHAN_GA_TUOI", { variant_id: variantId, variant_name_snapshot: "Loại VIP" }),
    ).rejects.toThrow(/variant_product_fkey/);
    await expect(insertItem(inq, "GA_U_MUOI", { variant_id: variantId })).rejects.toThrow(
      /variant_snapshot_chk/,
    );
    await insertItem(inq, "GA_U_MUOI", { variant_id: variantId, variant_name_snapshot: "Loại VIP" });
    await expect(pg.query(`DELETE FROM product_variants WHERE id = $1`, [variantId])).rejects.toThrow(
      /variant/,
    );
  });
});

describe("inquiry_processing", () => {
  it("chỉ tạo được cho dòng làm thịt hộ", async () => {
    const inq = await insertInquiry();
    const live = await insertItem(inq, "GA_BIEU_SONG", { service_type: "LIVE" });
    await rejects(
      `INSERT INTO inquiry_processing (id, inquiry_item_id, updated_at) VALUES ($1,$2,now())`,
      [uuid(), live],
      /chỉ áp dụng cho dòng làm thịt hộ/,
    );
    const inq2 = await insertInquiry();
    const butcher = await insertItem(inq2, "GA_BIEU_SONG", {
      service_type: "BUTCHER",
      processing_type: "CLEANED_RAW",
      packaging_type: "VACUUM_SEALED_WHOLE",
    });
    await pg.query(`INSERT INTO inquiry_processing (id, inquiry_item_id, updated_at) VALUES ($1,$2,now())`, [
      uuid(),
      butcher,
    ]);
  });
});

describe("inquiries", () => {
  it("hủy phải có lý do", async () => {
    await expect(insertInquiry({ status: "CANCELLED" })).rejects.toThrow(/cancel_reason/);
    await expect(insertInquiry({ status: "CANCELLED", cancelled_reason: "  " })).rejects.toThrow(
      /cancel_reason/,
    );
    await insertInquiry({ status: "CANCELLED", cancelled_reason: "Khách đổi ý" });
  });

  it("CONFIRMED trở đi phải đã kiểm tra khả năng giao", async () => {
    await expect(insertInquiry({ status: "CONFIRMED" })).rejects.toThrow(/confirmed_requires_delivery_check/);
    await insertInquiry({ status: "CONFIRMED", delivery_checked: true, ever_confirmed_at: new Date() });
  });

  it("định dạng SĐT và mã yêu cầu", async () => {
    await expect(insertInquiry({ phone: "+84912345678" })).rejects.toThrow(/phone_format/);
    await expect(insertInquiry({ inquiry_code: "GDT-261205-ILOU" })).rejects.toThrow(/code_format/);
  });
});

describe("nhật ký chỉ-thêm", () => {
  it("không sửa được lịch sử trạng thái và audit log", async () => {
    const inq = await insertInquiry();
    await pg.query(`INSERT INTO inquiry_status_histories (id, inquiry_id, to_status) VALUES ($1,$2,'NEW')`, [
      uuid(),
      inq,
    ]);
    await rejects(`UPDATE inquiry_status_histories SET to_status = 'COMPLETED'`, [], /chỉ cho phép thêm mới/);
    await pg.query(`INSERT INTO audit_logs (id, action, entity_type) VALUES ($1,'test','x')`, [uuid()]);
    await rejects(`UPDATE audit_logs SET action = 'sua'`, [], /chỉ cho phép thêm mới/);
  });
});
