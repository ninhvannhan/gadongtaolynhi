# Phase 4 – Backend (kết quả)

> Trạng thái: **chờ demo end-to-end**. Chạy theo README → "Chạy local". Gửi form ở http://localhost:3000/#dat-hang, xem dữ liệu bằng `npm run db:studio` (bảng `inquiries`, `inquiry_items`, `inquiry_processing`, `inquiry_status_histories`).

## 1. Luồng đã chạy end-to-end

```
Form (Landing / trang sản phẩm)
  → POST /api/inquiries
      Origin cùng site · JSON ≤ 16 KB · rate limit IP (5/10 phút)
      Zod (dùng chung với form) · chống spam (honeypot, điền < 3 giây, form quá 24 giờ)
      idempotency (gửi trùng → trả lại mã cũ) · rate limit SĐT (3/giờ)
  → 1 transaction: khách hàng · yêu cầu (trạng thái NEW, nguồn khách) · dòng sản phẩm (snapshot tên, giá)
      · làm thịt hộ: phí 0, CLEANED_RAW + VACUUM_SEALED_WHOLE, bước sơ chế WAITING · lịch sử · outbox thông báo
  → 201 { inquiryCode, redirectTo } → /cam-on?ma=… → lead_success (1 lần)
  → sau phản hồi: gửi thông báo Email/Telegram (kênh nào đã cấu hình)
```

Đã thử trên trình duyệt: điền form thật → trang cảm ơn hiện mã `GDT-261205-HRNA`; DB có đúng 1 yêu cầu: nguồn ZALO (từ `utm_source=zalo`), làm thịt hộ phí 0đ, quy cách cố định, bước sơ chế "Chờ sơ chế", lịch sử NEW; dataLayer chỉ có `form_start`, `form_submit`, `lead_success`, không có dữ liệu cá nhân.

## 2. Đã làm

| Hạng mục | Vị trí |
|---|---|
| API nhận yêu cầu | `src/app/api/inquiries/route.ts`, `src/modules/inquiry/server/create-inquiry.ts` |
| Kiểm tra sức khỏe | `GET /api/health` → `{ status, db }` (503 khi DB lỗi) |
| Rate limit trên PostgreSQL | `src/lib/rate-limit.ts` (một câu UPSERT nguyên tử, khóa là hash) |
| Lỗi & phản hồi thống nhất | `src/lib/errors.ts`, `src/lib/api-response.ts` – mã lỗi theo api-specification §1, lỗi 500 kèm `requestId` |
| Log | `src/lib/logger.ts` (pino, JSON) – tự che SĐT, tên, địa chỉ, ghi chú, email, mật khẩu, token |
| Thông báo Admin | `src/modules/notification` – outbox, gửi Telegram/Email, thử lại 1–2–4–8 phút, tối đa 5 lần |
| Xác thực | `src/modules/auth/server` – argon2id, phiên lưu DB (chỉ lưu hash token), hết hạn trượt 7 ngày / tối đa 30 ngày, khóa 15 phút sau 10 lần sai, rate limit 5 lần/15 phút, cookie `httpOnly` + `SameSite=Lax` (+ `Secure`, tiền tố `__Host-` khi chạy HTTPS) |
| Tạo OWNER đầu tiên | `npm run user:create-owner` – nhập tương tác, mật khẩu không hiện, chỉ chạy được khi chưa có OWNER |
| Xử lý yêu cầu (cho Admin Phase 5) | `src/modules/inquiry/server/admin.ts` – danh sách/lọc/tìm, chi tiết, đổi trạng thái theo state machine, xác nhận khả năng giao, cập nhật sơ chế, ghi chú, gán người xử lý. Có kiểm tra quyền, khóa dòng chống thao tác đồng thời, lịch sử + audit log |
| Audit log | `src/modules/audit/audit.ts` – đăng nhập (thành công/thất bại/khóa), đổi trạng thái, sơ chế, gán, xác nhận giao, đổi mật khẩu, tạo OWNER |
| Việc định kỳ | `npm run jobs:maintenance` – gửi lại thông báo, dọn rate limit & phiên hết hạn |

Quyết định mới: D-032 → D-037 trong [decision-log.md](decision-log.md).

## 3. Kiểm thử

- **165 test** (`npm run check`), trong đó 27 test tích hợp chạy trên PostgreSQL thật (PGlite qua TCP, D-036):
  - tạo yêu cầu: từ chối sản phẩm chưa xuất bản, snapshot giá không đổi khi sửa giá sau, quy cách làm thịt hộ, nhận sống không có sơ chế, số lượng ngoài giới hạn, phường/xã sai tỉnh, idempotency (kể cả gửi trùng đồng thời), trùng mã tự sinh lại, outbox không chứa dữ liệu khách;
  - thông báo: gửi thành công, lỗi → thử lại có giãn cách, kênh mất cấu hình → FAILED;
  - xác thực: mật khẩu băm argon2id, thông báo lỗi chung, rate limit, khóa sau 10 lần sai và tự mở sau 15 phút, tài khoản vô hiệu, hạn phiên 7/30 ngày, đổi mật khẩu đăng xuất thiết bị khác;
  - xử lý yêu cầu: đủ vòng đời NEW → COMPLETED có làm thịt hộ, chặn mọi bước sai (chưa xác nhận giao, nhảy bước sơ chế, đóng gói khi chưa hút chân không…), hủy bắt buộc lý do, xung đột khi người khác vừa đổi, 2 thao tác đồng thời chỉ 1 thành công, phân quyền 4 vai trò.
- `prettier --check`, `next build` – đạt.
- `npm audit`: chỉ còn 3 lỗi cũ trong Prisma CLI (xem decision-log), gói mới không có cảnh báo.

## 4. Chưa làm / để phase sau

| Việc | Ghi chú |
|---|---|
| Giao diện Admin + Server Action (đăng nhập, danh sách, chi tiết…) | Phase 5 – gọi các service đã có |
| Service sửa sản phẩm, nội dung, FAQ, SEO, cài đặt, người dùng, upload ảnh S3 | Phase 5 cùng giao diện (D-034) |
| Export CSV, báo cáo | Phase 5 |
| Cloudflare Turnstile | Tùy chọn – chỉ làm nếu spam thực tế vượt khả năng honeypot + rate limit; cần chủ tạo tài khoản Cloudflare |
| Cron chạy `jobs:maintenance`, Nginx đặt `X-Real-IP` + `TRUST_PROXY=true` | Phase 7 |
| Gửi email/Telegram thật | Cần chủ cung cấp SMTP hoặc tạo bot Telegram (tự điền vào `.env` trên máy chủ, không gửi qua chat) |

## 5. Cần anh/chị xác nhận

1. **D-033** – chỉ cập nhật bước sơ chế khi yêu cầu ở "Đang làm thịt".
2. **D-032** – ở môi trường xem trước nhận yêu cầu cho sản phẩm chưa có giá (để demo/UAT); production luôn từ chối.
3. **D-037** – gửi lại cùng form (cùng khóa, cùng SĐT) luôn trả mã cũ, không giới hạn 10 phút như bản đặc tả.
4. Kênh nhận thông báo: Email, Telegram hay cả hai? Ai nhận?
5. Thông báo chỉ có mã yêu cầu + sản phẩm + link Admin (không có SĐT/địa chỉ khách) – nhân viên mở Admin để xem chi tiết. Có cần thêm thông tin gì không?
