# Deployment Guide

> Phase 0 – DRAFT. Giai đoạn đầu **chỉ chạy local**. Phần production là kế hoạch; mọi thao tác tốn phí (VPS, storage, domain, DNS) do chủ kinh doanh duyệt và tự thực hiện trên tài khoản của mình.

## 1. Hiện trạng máy dev (kiểm tra 2026-12-05)

| Công cụ | Trạng thái |
|---|---|
| Node.js | v26.13.0 ✔ (production sẽ dùng image Node **LTS**) |
| npm | 11.20.0 ✔ |
| Git | 2.53 ✔ – thư mục dự án **chưa** là git repo |
| Docker / Docker Compose | **Chưa cài** |
| PostgreSQL | **Chưa cài** |

→ Trước Phase 2/3 cần chọn: cài **Docker Desktop** (khuyến nghị – chạy Postgres, MinIO, Mailpit giống production) hoặc cài PostgreSQL native. Cài phần mềm trên máy do chủ máy thực hiện/đồng ý.

## 2. Local (dự kiến, khi đã có code)

```bash
cp .env.example .env              # điền giá trị local
docker compose up -d              # postgres, minio, mailpit
npm ci
npx prisma migrate dev
npm run db:seed
npm run admin:create              # tạo tài khoản OWNER (nhập mật khẩu tương tác)
npm run dev                       # http://localhost:3000
```

Dịch vụ dev:
| Dịch vụ | Cổng | Ghi chú |
|---|---|---|
| Next.js | 3000 | |
| PostgreSQL | 5432 | user/pass chỉ cho local |
| MinIO | 9000 / 9001 (console) | thay S3 |
| Mailpit | 8025 | xem email thông báo |

## 3. Biến môi trường (`.env.example` – dự kiến)

```
NODE_ENV=
SITE_URL=                         # vd http://localhost:3000; production: https://<domain>
DATABASE_URL=
SESSION_SECRET=                   # ≥ 32 byte ngẫu nhiên
IP_HASH_SALT=
S3_ENDPOINT=
S3_REGION=
S3_BUCKET=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_PUBLIC_BASE_URL=
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASSWORD=
NOTIFY_EMAIL_TO=
TELEGRAM_BOT_TOKEN=               # tùy chọn
TELEGRAM_CHAT_ID=
TURNSTILE_SITE_KEY=               # tùy chọn
TURNSTILE_SECRET_KEY=
ROBOTS_ALLOW_INDEX=false
LOG_LEVEL=info
```

ID tracking (GA4/GTM/Pixel) lưu trong `site_settings` (không phải secret).

## 4. Production (kế hoạch Phase 7)

```
Internet → Nginx (80/443, Let's Encrypt) → app (Next.js standalone, Node LTS, user non-root)
                                         → postgres (volume, không mở cổng ra ngoài)
           backup (cron container) → object storage ngoài
```

- Next.js `output: "standalone"`, Dockerfile multi-stage, image tối giản.
- Docker Compose production: `nginx`, `app`, `postgres`, `backup`. Object storage dùng dịch vụ S3-compatible bên ngoài (hoặc MinIO trên VPS – kém an toàn hơn cho backup).
- Migration: `prisma migrate deploy` chạy như bước riêng trước khi khởi động app phiên bản mới.
- Zero/low-downtime: build image mới → migrate → `docker compose up -d app` (chấp nhận gián đoạn vài giây ở MVP).
- Firewall: chỉ mở 22 (giới hạn IP nếu được), 80, 443.
- SSL: Certbot (webroot) + auto-renew; HSTS sau khi xác nhận HTTPS ổn định.
- Monitoring: uptime check `/api/health`, cảnh báo dung lượng đĩa, log rotate.

### Lựa chọn hạ tầng (chủ quyết định – `[CẦN XÁC NHẬN]`)

| Hạng mục | Phương án | Ghi chú |
|---|---|---|
| VPS | Nhà cung cấp trong nước hoặc quốc tế, ≥ 2 vCPU / 4GB RAM / 40GB SSD | Đủ cho MVP; chi phí chủ duyệt |
| Object storage | Dịch vụ S3-compatible (trong nước hoặc quốc tế) | Cần 2 bucket: ảnh + backup (khác vùng/nhà cung cấp) |
| Email gửi thông báo | SMTP của dịch vụ email doanh nghiệp / dịch vụ gửi mail | |
| CDN | Tùy chọn | Có thể thêm sau |

## 5. Domain (Mắt Bão)

Khi có domain, **chủ kinh doanh** tự tạo bản ghi DNS theo hướng dẫn đội dự án cung cấp:

| Bản ghi | Tên | Giá trị |
|---|---|---|
| A | `@` | IP VPS |
| A hoặc CNAME | `www` | IP VPS / `@` |
| TXT | `@` | Xác minh Google Search Console (nếu dùng DNS) |

Sau đó: chuẩn hóa 1 host chính (có/không `www`) bằng 301 ở Nginx, cập nhật `SITE_URL`, cấp SSL, bật `ROBOTS_ALLOW_INDEX=true`.

## 6. Checklist go-live (sẽ chi tiết ở Phase 7)

- [ ] Thông tin doanh nghiệp, hotline, Zalo, giá đã được chủ xác nhận
- [ ] Ảnh thật đã thay placeholder
- [ ] Chính sách bảo mật đã xuất bản
- [ ] Backup chạy + đã diễn tập restore
- [ ] Lighthouse/SEO/security đã đo & ghi kết quả
- [ ] Tracking IDs đã nhập và kiểm tra
- [ ] `robots` cho phép index, sitemap gửi Search Console
