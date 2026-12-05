# Landing Page Gà Đông Tảo

Landing Page bán hàng + quản lý yêu cầu đặt hàng (Next.js, PostgreSQL, Prisma).

- Tài liệu: [docs/](docs/README.md)
- Prototype giao diện: [design/](design/README.md) – `npm run prototype`
- Trạng thái: Phase 3 (Frontend) – chờ demo local. Xem [docs/phase-3-frontend.md](docs/phase-3-frontend.md).

## Bắt đầu

```powershell
npm ci
npm run check     # typecheck + lint + test
```

## Chạy local (không cần Docker)

```powershell
Copy-Item .env.example .env      # rồi điền SESSION_SECRET, IP_HASH_SALT; đặt CONTENT_PREVIEW=true để xem giao diện
npx prisma dev -n gadongtao -d   # Postgres cục bộ; in ra DATABASE_URL -> dán vào .env
npm run db:deploy                # áp migration
npm run db:seed                  # 4 sản phẩm, nội dung nháp
npm run db:seed:demo             # (tùy chọn) 3 tỉnh/thành mẫu cho ô địa chỉ – chỉ dev
npm run dev                      # http://localhost:3000
```

Docker Compose (khi có Docker Desktop): xem [docs/phase-2-architecture.md §7](docs/phase-2-architecture.md).

Không commit `.env`. Sao chép từ `.env.example`.
