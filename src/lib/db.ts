/**
 * Prisma Client dùng chung.
 *  - Node.js: 1 client cho cả tiến trình (singleton, tránh tạo nhiều kết nối khi hot-reload).
 *  - Cloudflare Workers (D-051): kết nối TCP không được dùng lại giữa các request → mỗi request
 *    1 client riêng, gắn theo đối tượng ctx của request đó (tự giải phóng khi request kết thúc).
 * Mọi nơi vẫn import `db` như cũ.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const isWorkers = () => typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Thiếu DATABASE_URL");
  // Workers: 1 kết nối/request (truy vấn song song xếp hàng) – ít kết nối tới DB, hợp gói Free của Neon.
  const pool = isWorkers() ? { max: 1, idleTimeoutMillis: 5_000 } : {};
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, ...pool }) });
}

const perRequest = new WeakMap<object, PrismaClient>();

function workersClient(): PrismaClient {
  const { ctx } = getCloudflareContext();
  let client = perRequest.get(ctx);
  if (!client) {
    client = createClient();
    perRequest.set(ctx, client);
  }
  return client;
}

function resolveClient(): PrismaClient {
  if (isWorkers()) return workersClient();
  return (globalForPrisma.prisma ??= createClient());
}

export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = resolveClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
