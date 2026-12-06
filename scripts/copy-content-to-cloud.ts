/**
 * Chép NỘI DUNG từ DB đang dùng (DATABASE_URL trong .env) sang DB trên mạng (DATABASE_URL trong
 * .env.cloud) – D-051. Dùng 1 lần sau `npm run cloud:db:deploy`, trước `npm run cloud:create-owner`.
 *   npm run cloud:copy-content
 *
 * Chỉ chép: vai trò, địa giới, sản phẩm & biến thể, ảnh, phí ship, section, FAQ, trang, bài viết,
 * SEO, redirect, cài đặt website. KHÔNG chép: tài khoản, phiên đăng nhập, yêu cầu/khách hàng,
 * nhật ký, hàng đợi thông báo, rate limit (dữ liệu cá nhân & dữ liệu thử ở máy dev).
 * Cột người sửa/người tải lên → để trống (tài khoản không được chép).
 * Không ghi đè: dòng đã có ở DB đích (trùng khóa) được giữ nguyên. Không in chuỗi kết nối.
 */
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import pg from "pg";

const TABLES = [
  "roles",
  "provinces",
  "districts",
  "wards",
  "products",
  "product_variants",
  "media_assets",
  "product_images",
  "shipping_rules",
  "landing_sections",
  "faqs",
  "pages",
  "articles",
  "seo_metadata",
  "redirects",
  "site_settings",
] as const;
const USER_COLUMNS = new Set(["uploaded_by", "updated_by", "created_by", "author_id"]);
const BATCH = 500;

function targetUrl(): string {
  let text: string;
  try {
    text = readFileSync(".env.cloud", "utf8");
  } catch {
    throw new Error("Chưa có file .env.cloud (xem hướng dẫn trong docs/deploy-cloudflare.md).");
  }
  const url = parseEnv(text).DATABASE_URL;
  if (!url?.startsWith("postgres")) throw new Error("DATABASE_URL trong .env.cloud chưa đúng.");
  return url;
}

async function main() {
  const sourceUrl = process.env.DATABASE_URL;
  if (!sourceUrl) throw new Error("Thiếu DATABASE_URL (DB nguồn) trong .env.");
  const destUrl = targetUrl();
  if (destUrl === sourceUrl) throw new Error("DB nguồn và DB đích trùng nhau.");

  const src = new pg.Client({ connectionString: sourceUrl });
  const dst = new pg.Client({ connectionString: destUrl });
  await src.connect();
  await dst.connect();
  try {
    const { rows: mig } = await dst.query<{ n: string }>(
      "select count(*)::text as n from _prisma_migrations where finished_at is not null",
    );
    if (Number(mig[0]?.n ?? 0) === 0)
      throw new Error("DB đích chưa có bảng – chạy npm run cloud:db:deploy trước.");

    await dst.query("begin");
    for (const table of TABLES) {
      const { rows: cols } = await dst.query<{ column_name: string; data_type: string }>(
        "select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = $1 order by ordinal_position",
        [table],
      );
      const names = cols.map((c) => c.column_name);
      const isJson = new Set(cols.filter((c) => c.data_type.startsWith("json")).map((c) => c.column_name));
      const { rows } = await src.query(`select ${names.map((n) => `"${n}"`).join(", ")} from "${table}"`);
      let inserted = 0;
      for (let i = 0; i < rows.length; i += BATCH) {
        const chunk = rows.slice(i, i + BATCH);
        const values: unknown[] = [];
        const tuples = chunk.map((row) => {
          const ph = names.map((n) => {
            let v = USER_COLUMNS.has(n) ? null : row[n];
            if (v !== null && isJson.has(n)) v = JSON.stringify(v);
            values.push(v);
            return `$${values.length}`;
          });
          return `(${ph.join(", ")})`;
        });
        const res = await dst.query(
          `insert into "${table}" (${names.map((n) => `"${n}"`).join(", ")}) values ${tuples.join(", ")} on conflict do nothing`,
          values,
        );
        inserted += res.rowCount ?? 0;
      }
      console.log(`${table}: ${inserted}/${rows.length} dòng mới`);
    }
    await dst.query("commit");
    console.log("Xong. Tiếp theo: npm run cloud:create-owner");
  } catch (e) {
    await dst.query("rollback").catch(() => {});
    throw e;
  } finally {
    await src.end();
    await dst.end();
  }
}

main().catch((e: unknown) => {
  console.error((e as Error).message);
  process.exitCode = 1;
});
