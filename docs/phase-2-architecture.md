# Phase 2 – Architecture: kết quả

> Ngày: 2026-12-05 · Trạng thái: **CHỜ REVIEW schema & API**
> Phase 2 chưa có giao diện, chưa có API chạy thật và chưa kết nối database thật. Phần đó làm ở Phase 3–4.

## 1. Đã làm

| Hạng mục | Kết quả |
|---|---|
| Git | Repo `main`. Commit + tag `phase-0-approved`, `phase-1-approved` |
| Khung dự án | Next.js 16 App Router, TypeScript strict (`noUncheckedIndexedAccess`), ESLint (core-web-vitals + TS), Prettier, Vitest |
| Phiên bản | Bản stable mới nhất tương thích, cố định chính xác + lockfile – xem `decision-log.md` |
| Database | `prisma/schema.prisma` (25 bảng, 16 enum) + 2 migration: khởi tạo và ràng buộc nghiệp vụ |
| Domain logic | State machine trạng thái, quy tắc làm thịt hộ, bước sơ chế, mã yêu cầu, SĐT, nguồn khách, chống spam, phân quyền |
| Validation | Zod schema form đặt hàng, dùng chung client/server, thông báo tiếng Việt theo `microcopy.md` |
| Seed | Idempotent: 4 vai trò, 4 sản phẩm (**chưa có giá, chưa xuất bản**), section, 9 FAQ nháp, khóa cài đặt rỗng, 8 trang, redirect `/san-pham` |
| Môi trường | `.env.example`, kiểm tra env bằng Zod, `docker-compose.yml` (Postgres 18 + Mailpit) |
| Kiểm thử | **105 test pass**: unit test domain, test ràng buộc DB trên PostgreSQL nhúng (PGlite), test quét "Kê gà" |
| Build | `tsc`, `eslint`, `prettier --check`, `next build` đều pass |

## 2. Cấu trúc code

```
prisma/
  schema.prisma
  migrations/20261205000000_init/                  ← Prisma sinh
  migrations/20261205000100_business_constraints/  ← CHECK, trigger, index viết tay
  seed/data.ts  seed/index.ts
prisma.config.ts
src/
  app/                     ← khung Next.js (giao diện làm ở Phase 3)
  generated/prisma/        ← Prisma Client (không commit)
  lib/db.ts  lib/env.ts
  modules/
    product/domain/catalog.ts           ← định nghĩa cố định 4 sản phẩm
    inquiry/domain/status.ts            ← state machine + nhãn tiếng Việt
    inquiry/domain/service-rules.ts     ← làm thịt hộ: phí 0, quy cách cố định
    inquiry/domain/processing.ts        ← 5 bước sơ chế
    inquiry/domain/inquiry-code.ts      ← GDT-YYMMDD-XXXX (giờ VN, Crockford)
    inquiry/domain/phone.ts             ← chuẩn hóa + che SĐT
    inquiry/domain/source.ts            ← suy ra nguồn khách
    inquiry/domain/anti-spam.ts         ← honeypot, thời gian điền
    inquiry/schemas.ts                  ← Zod form đặt hàng
    auth/domain/permissions.ts          ← RBAC 4 vai trò
tests/
  db/constraints.test.ts   no-ke-ga.test.ts   seed-data.test.ts
```

ESLint chặn `src/modules/**/domain` import React, Next hoặc Prisma, để business logic không lẫn với UI. Một test riêng (`enum-parity.test.ts`) bảo đảm hằng số domain luôn khớp enum Prisma.

## 3. Ràng buộc nghiệp vụ trong database

Các ràng buộc này chặn dữ liệu sai **kể cả khi code có lỗi** hoặc khi có người sửa tay trực tiếp trong DB. Mỗi ràng buộc đều đã được test trên PostgreSQL thật.

| Quy tắc | Cơ chế |
|---|---|
| Chỉ 4 sản phẩm, không có Kê gà | Enum `ProductCode` 4 giá trị |
| Không xuất bản sản phẩm chưa có giá; giá > 0 | CHECK |
| Chỉ Gà biếu sống có dịch vụ làm thịt hộ | CHECK |
| Phí làm thịt hộ luôn bằng 0 | CHECK `service_fee = 0` |
| Gà biếu sống bắt buộc có hình thức nhận; sản phẩm khác thì không có | CHECK |
| Làm thịt hộ ⇒ `CLEANED_RAW` + `VACUUM_SEALED_WHOLE`; nhận sống ⇒ không có quy cách | CHECK |
| `product_code` snapshot khớp sản phẩm thật | Khóa ngoại kép |
| Chỉ dòng làm thịt hộ mới có bước sơ chế | Trigger |
| Hủy đơn phải có lý do | CHECK |
| Từ CONFIRMED trở đi phải đã xác nhận khả năng giao | CHECK |
| Định dạng SĐT, mã yêu cầu, slug | CHECK |
| Lịch sử trạng thái và audit log không sửa được | Trigger |
| Tối đa 1 ảnh chính mỗi sản phẩm | Partial unique index |

**Lỗi tìm thấy nhờ test:** bản đầu của ràng buộc quy cách làm thịt hộ vẫn cho lưu dòng `BUTCHER` thiếu quy cách. Nguyên nhân: PostgreSQL coi CHECK có kết quả NULL là hợp lệ. Đã sửa bằng `CASE … IS NOT DISTINCT FROM` và giữ test để phát hiện nếu lỗi quay lại. Migration chưa từng được áp dụng lên DB thật nào nên sửa trực tiếp được.

## 4. Thay đổi so với `database-design.md`

| Thay đổi | Lý do |
|---|---|
| Thêm `users.must_change_password` | Bắt đổi mật khẩu tạm sau khi reset (security-backup §3) |
| Thêm `inquiries.idempotency_key` (unique) | Chống gửi trùng form (FR-F12) |
| `unit_price_snapshot` cho phép NULL | Yêu cầu tạo thủ công khi chưa có giá (D-019). Form public vẫn luôn có giá |
| Email lưu chữ thường + CHECK thay vì `citext` | Không phụ thuộc extension (D-024) |
| Khóa ngoại kép `(product_id, product_code)` | D-025 |
| `audit_logs.entity_id` kiểu text | Có thực thể khóa chính không phải uuid (`site_settings.key`) |

Nguồn sự thật hiện là `prisma/schema.prisma` và các file migration. `database-design.md` giữ vai trò mô tả thiết kế.

## 5. API – hợp đồng đã hiện thực hóa một phần

- `createInquiryInputSchema` khớp `api-specification.md` §2. Điểm khác: MVP giới hạn **1 sản phẩm** mỗi lần gửi (D-008), đổi bằng hằng số `MAX_ITEMS_PER_INQUIRY`.
- Server **bỏ qua** giá, tên, phí, quy cách, trạng thái, nguồn khách nếu client gửi lên. Có test chứng minh.
- Bảng chuyển trạng thái và mã lỗi (`INVALID_TRANSITION`, `DELIVERY_NOT_CHECKED`, `PROCESSING_NOT_FINISHED`, `CANCEL_REASON_REQUIRED`…) sẽ được Route Handler/Server Action trả về ở Phase 4.

## 6. Thiết kế xác thực (hiện thực ở Phase 4)

- Session lưu trong DB (bảng `sessions`, chỉ lưu hash SHA-256 của token), cookie `httpOnly; Secure; SameSite=Lax`.
- Mật khẩu băm bằng argon2id (`@node-rs/argon2`). Khóa tạm tài khoản bằng `failed_login_count` + `locked_until`.
- Phân quyền: `can(role, permission)` đã có unit test. Mỗi Server Action sẽ gọi `requireRole`/`requirePermission`.
- OWNER đầu tiên được tạo bằng script CLI nhập mật khẩu tương tác, không có mật khẩu mặc định.

## 7. Cách chạy

```powershell
npm ci
npm run check            # typecheck + lint + 105 test (không cần Docker)
npm run build
```

Khi đã có Docker Desktop:

```powershell
Copy-Item .env.example .env   # rồi điền SESSION_SECRET, IP_HASH_SALT
docker compose up -d
npx prisma migrate deploy
npm run db:seed
```

## 8. Chưa làm / chưa kiểm chứng

- **Chưa chạy trên PostgreSQL thật qua Docker**: máy chưa cài Docker. Migration đã được kiểm chứng trên PGlite (PostgreSQL 17 biên dịch WASM), còn `prisma migrate deploy` và seed qua Prisma Client chưa chạy với server Postgres thật.
- Chưa có giao diện (Phase 3), Route Handler/Server Action, auth, logger, rate limit, upload (Phase 4).
- Chưa cài Playwright (cài ở Phase 3 khi có trang để test).
- Chưa có dữ liệu địa giới hành chính (D-020) và S3 cho dev (D-021).

## 9. Cần anh/chị duyệt

1. Schema và các ràng buộc ở mục 3–4.
2. D-019 (giá snapshot NULL cho đơn thủ công), D-020, D-021.
3. Đồng ý cài **Docker Desktop** để Phase 3–4 chạy được DB thật (Q-INF-01).
4. Nguồn dữ liệu địa giới hành chính 34 tỉnh/thành và phường/xã mà anh/chị chấp nhận.
