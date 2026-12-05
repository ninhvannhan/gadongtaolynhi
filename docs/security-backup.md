# Security & Backup

> Phase 0 – DRAFT. Đây là thiết kế kỹ thuật, không phải tư vấn pháp lý; nghĩa vụ pháp lý (bảo vệ dữ liệu cá nhân, thông báo website TMĐT) chủ kinh doanh cần tự kiểm tra hoặc hỏi chuyên gia.

## 1. Mô hình đe dọa chính

| Rủi ro | Biện pháp |
|---|---|
| Spam/bot gửi form | Honeypot, thời gian điền tối thiểu, rate limit IP + SĐT (app + Nginx), giới hạn body, (tùy chọn) Cloudflare Turnstile |
| Brute-force đăng nhập Admin | Rate limit, khóa tạm, thông báo lỗi chung, argon2id, (sau) 2FA |
| Chiếm session | Cookie `httpOnly; Secure; SameSite=Lax`, token ngẫu nhiên 256-bit, lưu hash, hết hạn trượt 7 ngày / tuyệt đối 30 ngày, xoay khi đăng nhập |
| CSRF | Server Actions có kiểm tra Origin (Next.js); Route Handler POST kiểm tra `Origin`/`Sec-Fetch-Site` + JSON content-type |
| XSS | React escape mặc định; nội dung Markdown render qua sanitizer (whitelist), cấm HTML thô; CSP có nonce |
| SQL injection | Prisma parameterized; cấm `$queryRawUnsafe` với input |
| Upload độc hại | Presigned URL giới hạn MIME/size, kiểm tra magic bytes + re-encode bằng sharp, bucket private, phục vụ qua URL ký hoặc CDN read-only |
| Lộ dữ liệu khách | Phân quyền, trang cảm ơn không hiển thị PII, log redact, backup mã hóa |
| Lộ secret | `.env` không commit, `.env.example`, validate env, secret khác nhau mỗi môi trường |
| Leo thang quyền | `requireRole` ở mọi action, test quyền tự động |
| Dependency lỗ hổng | `npm audit` trong CI, Dependabot/Renovate (nếu dùng GitHub) |

## 2. RBAC

| Quyền | OWNER | ADMIN | STAFF | EDITOR |
|---|:-:|:-:|:-:|:-:|
| Xem/xử lý yêu cầu | ✔ | ✔ | ✔ | ✘ |
| Gán nhân viên | ✔ | ✔ | tự nhận | ✘ |
| Export CSV | ✔ | ✔ | ✘ | ✘ |
| Sửa giá sản phẩm | ✔ | ✔ | ✘ | ✘ |
| Sửa mô tả, ảnh, FAQ, trang, bài viết, SEO | ✔ | ✔ | ✘ | ✔ |
| Xuất bản nội dung cần chủ xác nhận (nguồn gốc, bảo quản, pháp lý) | ✔ | ✘ | ✘ | ✘ |
| Cài đặt site, tracking, vận chuyển, redirect | ✔ | ✔ | ✘ | ✘ |
| Quản lý người dùng | ✔ | ✔ (trừ OWNER) | ✘ | ✘ |
| Báo cáo | ✔ | ✔ | rút gọn | ✘ |
| Audit log | ✔ | ✔ | ✘ | ✘ |

Ma trận cần chủ xác nhận `[CẦN XÁC NHẬN]`.

## 3. Mật khẩu & tài khoản

- argon2id (tham số theo khuyến nghị OWASP hiện hành), mật khẩu ≥ 12 ký tự, kiểm tra danh sách mật khẩu phổ biến.
- OWNER đầu tiên tạo bằng CLI trên máy chủ; không có mật khẩu mặc định trong repo/seed.
- Reset mật khẩu: MVP do OWNER/ADMIN đặt mật khẩu tạm + bắt đổi lần đăng nhập đầu (chưa làm "quên mật khẩu qua email" – `S`).

## 4. HTTP security headers

`Strict-Transport-Security: max-age=31536000; includeSubDomains`, `Content-Security-Policy` (nonce; cho phép GTM/GA/Meta domain cần thiết), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` tối thiểu. Ẩn header `X-Powered-By`.

## 5. Audit log

Ghi: đăng nhập thành công/thất bại, đổi trạng thái, sửa yêu cầu, sửa giá/sản phẩm/nội dung/cài đặt, quản lý user, export CSV. Bảng chỉ-thêm, không có chức năng xóa trong UI. Lưu giữ tối thiểu 12 tháng `[CẦN XÁC NHẬN]`.

## 6. Dữ liệu cá nhân

- Thu tối thiểu: tên, SĐT, địa chỉ giao hàng, ghi chú.
- Ô đồng ý + chính sách bảo mật (nội dung chủ cung cấp/duyệt) trước khi go-live.
- IP chỉ lưu dạng hash có salt.
- Không gửi PII sang analytics.
- Cung cấp khả năng xóa/ẩn danh dữ liệu khách theo yêu cầu (chức năng Admin `S`).
- Việt Nam có quy định về bảo vệ dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP và Luật Bảo vệ dữ liệu cá nhân) – chủ kinh doanh cần rà soát nghĩa vụ áp dụng.

## 7. Backup

| Đối tượng | Cách | Tần suất | Lưu giữ | Nơi lưu |
|---|---|---|---|---|
| PostgreSQL | `pg_dump -Fc` → nén → mã hóa (`age`/GPG) | Hàng ngày 02:00 | 7 ngày + 4 tuần + 6 tháng | Object storage **khác nhà cung cấp/khác vùng** với VPS `[CẦN XÁC NHẬN nơi lưu]` |
| Ảnh (bucket) | `rclone sync` sang bucket backup có versioning | Hàng ngày | 30 ngày phiên bản cũ | Nơi lưu backup ngoài |
| Cấu hình (`.env`, nginx) | Chủ giữ bản sao an toàn (trình quản lý mật khẩu) | Khi thay đổi | — | Ngoài máy chủ |

- Script backup chạy bằng container cron riêng; ghi log; gửi cảnh báo khi thất bại (cùng kênh thông báo Admin).
- Khóa giải mã backup chủ kinh doanh giữ; **không** lưu cùng nơi với backup.
- Chi phí lưu trữ → chủ duyệt trước khi tạo dịch vụ.

## 8. Restore (tài liệu sẽ hoàn thiện ở Phase 7)

1. Tải bản backup mới nhất, giải mã.
2. Tạo DB trống → `pg_restore --clean --if-exists -d ...`.
3. `prisma migrate status` kiểm tra khớp phiên bản migration.
4. `rclone sync` ảnh từ bucket backup về bucket chính (nếu cần).
5. Khởi động app, chạy smoke test: `/api/health`, đăng nhập Admin, mở 1 yêu cầu, xem ảnh sản phẩm.

**Diễn tập restore**: thực hiện trên môi trường riêng ít nhất 1 lần trước go-live và định kỳ hàng quý; ghi kết quả (thời gian khôi phục, lỗi) vào `docs/ops/restore-drills.md`.

Mục tiêu đề xuất: RPO ≤ 24h, RTO ≤ 4h `[CẦN XÁC NHẬN]`.

## 9. Quy tắc vận hành

- Chủ kinh doanh giữ quyền quản trị tài khoản: Mắt Bão, VPS, object storage, Google, Meta, Zalo.
- Đội dự án không đăng nhập tài khoản ngoài, không xin mật khẩu Mắt Bão, không thay đổi DNS, không mua dịch vụ.
- Truy cập VPS (nếu được cấp) bằng SSH key riêng, có thể thu hồi; tắt đăng nhập mật khẩu và root.
