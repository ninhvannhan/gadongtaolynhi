# Technical Architecture

> Phase 0 – DRAFT

## 1. Tổng quan

**Modular monolith Full-stack Next.js** – một ứng dụng duy nhất phục vụ Landing Page public, trang SEO, API form và Admin. Không NestJS, không microservice, không Redis/queue trong MVP (lý do ở `decision-log.md` D-001, D-005).

```mermaid
flowchart LR
  U[Trình duyệt khách / Admin] -->|HTTPS| N[Nginx: TLS, gzip/brotli, cache static, giới hạn body, rate limit tầng 1]
  N --> A[Next.js app - Node.js container]
  A --> DB[(PostgreSQL)]
  A --> S3[(Object Storage S3-compatible)]
  A --> M[SMTP / Telegram Bot API - thông báo Admin]
  A -.client.-> GA[GA4 / GTM / Meta Pixel]
  B[Backup job] --> DB
  B --> OFF[(Lưu trữ backup ngoài máy chủ)]
  S3 --> OFF
```

## 2. Công nghệ

Phiên bản: chọn **bản stable mới nhất tại thời điểm khởi tạo** (Phase 2/3), kiểm tra changelog/advisory, khóa bằng `package-lock.json`. Không ghi cứng số phiên bản ở đây để tránh lỗi thời; ghi vào `decision-log.md` khi khởi tạo.

| Lớp | Công nghệ | Lý do |
|---|---|---|
| Runtime | Node.js LTS (máy dev hiện có v26 – Docker image sẽ dùng bản **LTS** chính thức) | Ổn định production |
| Framework | Next.js App Router, React, TypeScript strict | SSG/ISR cho SEO, Server Actions cho Admin, một codebase |
| UI | Tailwind CSS, shadcn/ui (Radix) | Component a11y sẵn, tự sở hữu mã, nhẹ |
| Form | React Hook Form + Zod (`@hookform/resolvers`) | Dùng chung schema client/server |
| ORM/DB | Prisma + PostgreSQL | Migration, type-safe, seed |
| Auth | Tự xây session DB + argon2id (thư viện `@node-rs/argon2` hoặc tương đương) | Ít phụ thuộc, đủ cho vài tài khoản Admin; xem D-004 |
| Storage | S3 API (`@aws-sdk/client-s3` + presigned URL); local dev: MinIO | Không lưu ảnh trong DB, dễ đổi nhà cung cấp |
| Ảnh | `next/image` + `sharp` (resize khi upload, tạo biến thể) | Performance |
| Logging | `pino` (JSON) | Nhẹ, có redact field |
| Email | `nodemailer` (SMTP) | Thông báo Admin; dev dùng Mailpit |
| Test | Vitest (unit), Playwright (e2e), axe (a11y) | |
| Lint | ESLint + Prettier, `tsc --noEmit` trong CI | |
| Hạ tầng | Docker, Docker Compose, Nginx, Certbot/Let's Encrypt | Theo brief |

Không thêm: Redux/Zustand (không cần), thư viện animation nặng (framer-motion – dùng CSS), UI kit thứ hai, CMS headless (Strapi/Payload – quá nặng cho 4 sản phẩm; xem D-006).

## 3. Cấu trúc thư mục đề xuất

```
/
├── docs/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed/                    # seed products (4), roles, site_settings rỗng, địa giới
├── public/                      # favicon, ảnh placeholder tĩnh
├── src/
│   ├── app/
│   │   ├── (public)/            # layout public
│   │   │   ├── page.tsx         # Landing
│   │   │   ├── san-pham/[slug]/page.tsx
│   │   │   ├── cam-on/page.tsx
│   │   │   └── [contentSlug]/page.tsx   # gioi-thieu, nguon-goc..., chinh-sach...
│   │   ├── admin/               # layout admin + middleware auth
│   │   ├── api/
│   │   │   ├── inquiries/route.ts
│   │   │   ├── locations/...
│   │   │   └── health/route.ts
│   │   ├── sitemap.ts
│   │   └── robots.ts
│   ├── components/
│   │   ├── ui/                  # shadcn (nguyên bản, ít sửa)
│   │   ├── landing/             # mỗi section 1 thư mục, component nhỏ
│   │   ├── forms/inquiry/
│   │   └── admin/
│   ├── modules/                 # BUSINESS LOGIC – không import React
│   │   ├── inquiry/
│   │   │   ├── domain/          # state-machine.ts, service-rules.ts, inquiry-code.ts (thuần, có unit test)
│   │   │   ├── schemas.ts       # Zod (dùng chung client/server)
│   │   │   ├── repository.ts    # Prisma
│   │   │   └── service.ts       # createInquiry, changeStatus, updateProcessing...
│   │   ├── product/
│   │   ├── content/
│   │   ├── auth/
│   │   ├── shipping/
│   │   ├── report/
│   │   ├── notification/
│   │   └── audit/
│   ├── lib/
│   │   ├── db.ts  logger.ts  env.ts (Zod validate env)  storage.ts
│   │   ├── rate-limit.ts  phone.ts  money.ts  tracking.ts
│   └── middleware.ts            # bảo vệ /admin, security headers
├── tests/ (e2e)
├── docker/ (Dockerfile, nginx.conf, backup scripts)
├── docker-compose.yml           # dev: postgres, minio, mailpit
├── .env.example
└── package.json / package-lock.json
```

Quy tắc phụ thuộc: `app → components → modules → lib`. `modules/*/domain` không phụ thuộc Prisma/Next. Component UI không chứa quy tắc nghiệp vụ (ví dụ phí làm thịt = 0 nằm ở `modules/inquiry/domain/service-rules.ts`).

## 4. Luồng tạo inquiry (backend)

1. `POST /api/inquiries` (Route Handler – dễ áp rate limit, trả mã lỗi rõ, dùng được từ nhiều trang).
2. Kiểm tra: Origin/Content-Type, body ≤ 16KB, honeypot, thời gian điền ≥ 3s, (Turnstile nếu bật), rate limit IP + SĐT.
3. Parse Zod → chuẩn hóa SĐT, trim/escape text.
4. Đọc sản phẩm từ DB (`is_published`, giá hiện tại) → không tin giá/tên từ client.
5. Áp `service-rules`: chỉ `GA_BIEU_SONG` có `service_type`; gán `service_fee=0`, `processing_type`, `packaging_type`.
6. Transaction: upsert `customers` (theo SĐT chuẩn hóa) → insert `inquiries` (mã yêu cầu) → `inquiry_items` (snapshot) → `inquiry_status_histories` (NEW) → nếu BUTCHER: `inquiry_processing` (WAITING).
7. Sau commit: enqueue thông báo (bảng `notification_outbox`, gửi ngay best-effort + cron retry).
8. Trả `{ code }` → client chuyển `/cam-on?ma=...` và bắn `form_submit` + `lead_success`.

## 5. Cache & revalidate

- Trang public đọc DB qua hàm có `cache tag` (`products`, `product:{slug}`, `settings`, `faqs`, `landing`).
- Server Action Admin sau khi lưu gọi `revalidateTag(...)`.
- Không cache trang Admin và API.

## 6. Bảo mật tầng ứng dụng (tóm tắt – chi tiết `security-backup.md`)

- `middleware.ts`: kiểm tra cookie session cho `/admin/**` (kiểm tra thật ở server – middleware chỉ là lớp đầu).
- Mỗi Server Action gọi `requireRole([...])`.
- Security headers: CSP (nonce cho GTM), HSTS, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy.
- Env validate bằng Zod lúc khởi động; thiếu secret → app không chạy.

## 7. Rate limit

- MVP 1 instance → **bảng PostgreSQL** `rate_limit_buckets` (fixed window) hoặc in-memory LRU. Đề xuất Postgres để bền qua restart và đúng khi scale nhẹ. Nginx `limit_req` làm lớp ngoài.
- Khi cần scale nhiều instance → cân nhắc Redis (chi phí thêm 1 service, ghi trong D-005).

## 8. Logging & lỗi

- `pino` JSON ra stdout → Docker log (rotate). Redact: `phone`, `address`, `password`, cookie.
- Mỗi request có `requestId`. Lỗi trả client dạng chung, chi tiết chỉ trong log.
- `error.tsx`/`not-found.tsx` thân thiện, có Gọi/Zalo.
- Monitoring Phase 7: uptime check `/api/health` (DB ping) – công cụ do chủ chọn.

## 9. Khả năng mở rộng thành E-commerce

- `inquiries` + `inquiry_items` đã có snapshot giá, nhiều dòng → có thể nâng cấp thành `orders`.
- `customers` tách riêng → thêm tài khoản khách sau.
- `products` có `price_unit`, `shipping_category` → thêm biến thể/tồn kho sau.
- Module tách biệt → có thể tách backend riêng nếu thực sự cần.

## 10. Môi trường

| Env | Mục đích | Ghi chú |
|---|---|---|
| local | Dev trên máy | Cần cài **Docker Desktop** (hiện máy chưa có) cho Postgres/MinIO/Mailpit, hoặc cài Postgres native |
| staging | Duyệt trước production | `noindex`, Basic Auth Nginx – khi có hạ tầng |
| production | Chạy thật | Khi có domain + VPS – chủ kinh doanh quyết định |
