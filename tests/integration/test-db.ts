/**
 * PostgreSQL thật cho test tích hợp, không cần Docker: PGlite (Postgres WASM) + pglite-socket
 * mở cổng TCP → Prisma Client (adapter pg) kết nối như DB bình thường. Áp dụng toàn bộ migration + seed.
 */
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { seedBase } from "../../prisma/seed/seed-base";

const MIGRATIONS = join(import.meta.dirname, "../../prisma/migrations");

async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      srv.close(() => (typeof addr === "object" && addr ? resolve(addr.port) : reject(new Error("no port"))));
    });
  });
}

export interface TestDb {
  db: PrismaClient;
  stop: () => Promise<void>;
}

export async function startTestDb(): Promise<TestDb> {
  const pg = await PGlite.create();
  for (const dir of readdirSync(MIGRATIONS)
    .filter((d) => /^\d/.test(d))
    .sort()) {
    await pg.exec(readFileSync(join(MIGRATIONS, dir, "migration.sql"), "utf8"));
  }
  const port = await freePort();
  const server = new PGLiteSocketServer({ db: pg, port, host: "127.0.0.1" });
  await server.start();
  // max: 1 – PGlite xử lý tuần tự một kết nối; transaction chạy đúng ngữ nghĩa.
  const adapter = new PrismaPg({
    connectionString: `postgresql://postgres@127.0.0.1:${port}/postgres`,
    max: 1,
  });
  const db = new PrismaClient({ adapter });
  await seedBase(db);
  await db.province.create({
    data: { code: "01", name: "Thành phố Hà Nội", slugUnaccent: "thanh pho ha noi" },
  });
  await db.district.create({
    data: { code: "001", provinceCode: "01", name: "Quận Ba Đình", slugUnaccent: "quan ba dinh" },
  });
  await db.ward.create({
    data: {
      code: "00004",
      provinceCode: "01",
      districtCode: "001",
      name: "Phường Trúc Bạch",
      slugUnaccent: "phuong truc bach",
    },
  });
  await db.province.create({ data: { code: "33", name: "Tỉnh Hưng Yên", slugUnaccent: "tinh hung yen" } });
  await db.district.create({
    data: { code: "326", provinceCode: "33", name: "Huyện Văn Giang", slugUnaccent: "huyen van giang" },
  });
  return {
    db,
    stop: async () => {
      await db.$disconnect();
      await server.stop();
      await pg.close();
    },
  };
}

/** Xuất bản sản phẩm với giá thử (chỉ trong DB test). */
export async function publishAllProducts(db: PrismaClient, price = 1_000_000n) {
  await db.product.updateMany({ data: { price, priceUnit: "con", isPublished: true } });
}
