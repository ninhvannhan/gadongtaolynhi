# Implementation Roadmap

> Phase 0 – DRAFT. Mỗi phase kết thúc bằng **review gate** – chỉ sang phase sau khi chủ kinh doanh duyệt. Mỗi gate có **Git checkpoint** (commit + tag `phase-N-approved`).

## Tổng quan

| Phase | Nội dung | Đầu ra | Gate |
|---|---|---|---|
| 0 | Discovery | Bộ tài liệu `docs/` | ✅ Đã duyệt 2026-12-05 |
| 1 | UX/UI | Design system, wireframe, mockup Landing (desktop/mobile), form, CTA, Admin, shot list ảnh | ✅ Đã duyệt 2026-12-05 |
| 2 | Architecture | Khởi tạo repo, schema Prisma + migration, Zod schemas, state machine + unit test, auth design | ✅ Đã duyệt 2026-12-05 (tag `phase-2-approved`) |
| 3 | Frontend | Landing, responsive, form, CTA, trang cảm ơn, 4 trang sản phẩm, trang nội dung (blog nếu duyệt) | ✅ Đã duyệt 2026-12-05 (tag `phase-3-approved`) |
| 4 | Backend | Form submission, inquiry, product, content, user, notification, tracking | ✅ Đã duyệt 2026-12-05 (tag `phase-4-approved`) |
| 5 | Admin | Dashboard, yêu cầu, sơ chế, sản phẩm, nội dung, người dùng, báo cáo, vận chuyển | ⏳ Đã bàn giao – chờ chủ kinh doanh chạy thử (D-046, [phase-5-admin.md](phase-5-admin.md)) |
| 6 | Testing | Responsive, form, validation, spam, quyền, SEO, Lighthouse, security, backup/restore | ✋ Báo cáo kiểm thử có số đo thật |
| 7 | Deployment | Docker, Nginx, SSL, domain, backup, monitoring, tài liệu vận hành | ✋ Go-live (chủ thao tác DNS) |

Thứ tự 3/4/5 thực tế sẽ đan xen theo **lát cắt dọc** (vd: lát "form → lưu DB → hiện trong Admin") để demo sớm, nhưng vẫn review theo gate.

## Phase 1 – UX/UI (kế hoạch chi tiết)

1. **Design tokens & style guide**: màu, typography (chốt font sau khi xem dấu tiếng Việt), spacing, bo góc, bóng, icon set, trạng thái component.
2. **Wireframe lo-fi**: toàn bộ 12 section Landing (mobile + desktop), trang sản phẩm, trang cảm ơn.
3. **Mockup hi-fi**: Landing desktop 1440 + mobile 375; form với đủ trạng thái (mặc định, chọn Gà biếu sống, chọn làm thịt hộ, lỗi, đang gửi, thành công).
4. **Mockup Admin**: đăng nhập, dashboard, danh sách yêu cầu, chi tiết yêu cầu (trạng thái + sơ chế + lịch sử), sửa sản phẩm, cài đặt.
5. **Shot list ảnh**: danh sách ảnh cần chụp, tỉ lệ, bối cảnh, ghi chú (không chứa ảnh AI giả làm ảnh thật).
6. **Microcopy**: toàn bộ text giao diện (CTA, lỗi, trang cảm ơn) – chỉ dựa trên nghiệp vụ đã chốt.

Hình thức trình bày (chọn 1 – `[CẦN XÁC NHẬN]`):
- **A. Prototype HTML tĩnh** (khuyến nghị): xem trực tiếp trên điện thoại thật, gần với sản phẩm cuối, tái sử dụng token. Không phải code nghiệp vụ.
- **B. Figma**: chỉnh sửa trực quan, comment dễ; cần chủ cấp quyền/tạo file Figma.

## Phase 2 – Architecture (đầu ra)

- `git init`, cấu trúc thư mục, ESLint/Prettier/TS strict, Vitest, Playwright.
- Chốt phiên bản package (stable mới nhất), ghi vào decision log, lockfile.
- `docker-compose.yml` dev (cần Docker Desktop).
- `schema.prisma` + migration + CHECK constraint SQL + seed (4 sản phẩm, không Kê gà).
- Module domain thuần + unit test: state machine, service rules, inquiry code, phone normalize, source attribution.
- Test "no-ke-ga" chạy trong CI.

## Phase 3–5 – Lát cắt đề xuất

1. Layout + design system + Header/Footer/MobileCtaBar (đọc site_settings).
2. Section sản phẩm + trang sản phẩm (đọc DB) + SEO metadata/JSON-LD.
3. Form đặt hàng + API + trang cảm ơn + tracking.
4. Admin auth + danh sách/chi tiết yêu cầu + đổi trạng thái + sơ chế.
5. Admin sản phẩm + media upload.
6. Các section nội dung + Admin nội dung + FAQ + SEO + redirect.
7. Thông báo Admin + báo cáo + vùng giao hàng + người dùng + audit log.
8. Trang nội dung, chính sách; blog (nếu duyệt).

## Phase 6 – Kiểm thử

| Loại | Công cụ | Tiêu chí |
|---|---|---|
| Unit | Vitest | Domain logic ≥ 90% nhánh |
| E2E | Playwright (Chromium + WebKit mobile) | Luồng đặt hàng 4 sản phẩm, LIVE/BUTCHER, lỗi, rate limit, Admin xử lý tới COMPLETED |
| Quyền | Playwright + unit | Mỗi vai trò bị chặn đúng |
| A11y | axe-core | 0 lỗi nghiêm trọng |
| SEO | Script kiểm tra H1/canonical/sitemap + Rich Results Test | |
| Performance | Lighthouse CI (mobile) | Báo cáo số đo thật so với mục tiêu |
| Security | `npm audit`, kiểm tra header, thử XSS/CSRF cơ bản | |
| Backup | Diễn tập restore | Ghi biên bản |

## Rủi ro lịch trình

- Chưa có ảnh thật → UI dùng placeholder, cần buổi chụp ảnh trước go-live.
- Chưa có giá / mô hình giá gà sống → chặn hoàn thiện card & form.
- Chưa có Docker → dev dùng `prisma dev` (D-028); Docker vẫn cần cho Phase 7.
- Dữ liệu địa giới 2 cấp cần nguồn chuẩn.
