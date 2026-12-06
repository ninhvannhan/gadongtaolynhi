// Bộ chuyển đổi OpenNext cho Cloudflare (D-051).
// Không cấu hình incremental cache (R2/KV): dữ liệu luôn đọc thẳng từ DB, Admin sửa là thấy ngay,
// không cần thêm tài nguyên Cloudflare nào ngoài Worker.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const config = defineCloudflareConfig({});
// Build bằng webpack: Turbopack tạo symlink cho package ngoài, Windows không cho tạo khi chưa
// bật Developer Mode → build trên máy Windows lỗi. Webpack cho kết quả chạy giống nhau.
config.buildCommand = "npx next build --webpack";
// Báo cho next.config.ts biết đang build cho Workers (dùng Prisma client bản Workers).
process.env.NEXT_BUILD_TARGET = "cloudflare";

export default config;
