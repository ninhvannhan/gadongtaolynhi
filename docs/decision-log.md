# Decision Log

> Trạng thái: **Proposed** (chờ duyệt) · **Accepted** · **Rejected** · **Superseded**.
> Nghiệp vụ đã chốt trong brief được ghi là **Accepted (brief)**.

| ID | Ngày | Quyết định | Trạng thái |
|---|---|---|---|
| D-000 | 2026-12-05 | Phạm vi: Landing Page + quản lý inquiry, không E-commerce; đúng 4 sản phẩm; không Kê gà; làm thịt hộ miễn phí với quy cách cố định | Accepted (brief) |
| D-001 | 2026-12-05 | Kiến trúc modular monolith Next.js (App Router), không NestJS | Proposed |
| D-002 | 2026-12-05 | PostgreSQL + Prisma; tiền lưu `bigint` VNĐ | Proposed |
| D-003 | 2026-12-05 | Public form dùng Route Handler `POST /api/inquiries`; Admin dùng Server Actions | Proposed |
| D-004 | 2026-12-05 | Auth tự xây: session lưu DB + argon2id, thay vì Auth.js/Better Auth | Proposed |
| D-005 | 2026-12-05 | Không Redis/queue ở MVP; rate limit bằng Postgres + Nginx; thông báo qua outbox table | Proposed |
| D-006 | 2026-12-05 | Không dùng headless CMS; Admin tự xây với form có cấu trúc | Proposed |
| D-007 | 2026-12-05 | `ProductCode` là enum cố định 4 giá trị; CHECK constraint cho service_fee=0 và quy cách BUTCHER | Proposed |
| D-008 | 2026-12-05 | Form MVP chọn 1 sản phẩm / lần gửi; DB hỗ trợ nhiều dòng | Superseded bởi D-047 (2026-12-05) |
| D-009 | 2026-12-05 | Địa giới 2 cấp Tỉnh/Thành – Phường/Xã | Superseded bởi D-050 |
| D-010 | 2026-12-05 | Thêm trang chính sách (bảo mật, vận chuyển, đổi trả) ngoài sitemap brief | Proposed |
| D-011 | 2026-12-05 | Admin có "Tạo yêu cầu thủ công" cho đơn qua điện thoại/Zalo | Implemented (Phase 5) – nguồn PHONE/ZALO_CHAT, giá vẫn do hệ thống chụp lại |
| D-012 | 2026-12-05 | Admin không tạo được sản phẩm mới trong MVP | Proposed |
| D-013 | 2026-12-05 | Banner thông báo cookie/tracking đơn giản + Consent Mode | Proposed |
| D-014 | 2026-12-05 | Lựa chọn "Hình thức nhận" không chọn sẵn mặc định | Proposed |
| D-015 | 2026-12-05 | Phase 1 trình bày bằng prototype HTML tĩnh (`design/`) thay vì Figma | Accepted (phương án đề xuất, chủ duyệt Phase 0) |
| D-016 | 2026-12-05 | Font: Playfair Display (tiêu đề) + Be Vietnam Pro (nội dung); phương án B: Lora | Proposed |
| D-017 | 2026-12-05 | Mobile Hero: ảnh 3:2 phía trên, tiêu đề + CTA nằm trong màn hình đầu | Proposed |
| D-018 | 2026-12-05 | Icon nét mảnh theo bộ Lucide (`lucide-react`) | Proposed |
| D-019 | 2026-12-05 | `unit_price_snapshot` cho phép NULL (yêu cầu tạo thủ công khi sản phẩm chưa niêm yết giá); form public luôn có giá vì chỉ nhận sản phẩm đã xuất bản | Proposed |
| D-020 | 2026-12-05 | Chưa seed địa giới hành chính – import khi chủ duyệt nguồn dữ liệu chính thức | Superseded bởi D-050 |
| D-021 | 2026-12-05 | Chưa chọn S3 local cho dev (ảnh MinIO cộng đồng đã ngừng phát hành) – chốt ở Phase 4 | Proposed |
| D-022 | 2026-12-05 | Không dùng bản RC/major chưa được hệ sinh thái hỗ trợ: Prisma 7.10.1 (không 8.0-rc), TypeScript 6.0.3 (không 7.x), ESLint 9.39.5 (không 10.x) | Accepted |
| D-023 | 2026-12-05 | Kiểm thử ràng buộc DB bằng PGlite (Postgres WASM) trong Vitest khi chưa có Docker | Accepted |
| D-024 | 2026-12-05 | Email Admin lưu chữ thường + CHECK thay cho extension `citext` | Accepted |
| D-025 | 2026-12-05 | Khóa ngoại kép `(product_id, product_code)` để `product_code` snapshot luôn khớp sản phẩm thật | Accepted |
| D-026 | 2026-12-05 | Trang public dựng theo request + cache dữ liệu bằng `unstable_cache` có tag (revalidate 300s); build không cần DB | Proposed |
| D-027 | 2026-12-05 | Chế độ xem trước `CONTENT_PREVIEW` (chỉ dev/staging, bị chặn ở production) để review giao diện khi chưa có giá/nội dung duyệt | Proposed |
| D-028 | 2026-12-05 | DB dev dùng `prisma dev` (Postgres cục bộ tích hợp trong Prisma CLI) khi chưa có Docker; production vẫn PostgreSQL thật | Proposed |
| D-029 | 2026-12-05 | Quy cách làm thịt hộ (các bước, gồm/không gồm, phí 0đ) là hằng số domain trong code, Admin không sửa được | Proposed |
| D-030 | 2026-12-05 | Văn bản marketing Landing lưu `landing_sections.content` (JSON, kiểm tra bằng Zod theo từng section); section sai cấu trúc bị bỏ qua thay vì làm hỏng trang | Proposed |
| D-031 | 2026-12-05 | Ô Tỉnh/Thành dùng `<select>` gốc (chưa phải combobox tìm kiếm như UX doc) – đổi khi có dữ liệu địa giới đầy đủ | Proposed |
| D-032 | 2026-12-05 | Ở chế độ xem trước (dev/staging), API nhận yêu cầu cho sản phẩm chưa xuất bản/chưa có giá: giá snapshot NULL, ghi chú hệ thống "[Hệ thống] Tạo ở chế độ xem trước", thông báo gắn nhãn [XEM TRƯỚC]. Production luôn từ chối (BR-P02) | Proposed |
| D-033 | 2026-12-05 | Chỉ cập nhật bước sơ chế khi yêu cầu ở trạng thái PROCESSING ("Đang làm thịt"); mỗi lần tiến đúng 1 bước | Proposed – cần chủ xác nhận |
| D-034 | 2026-12-05 | Service ghi sản phẩm/nội dung/cài đặt/người dùng làm cùng giao diện Admin ở Phase 5 (theo lát cắt roadmap); Phase 4 làm: nhận yêu cầu, thông báo, xác thực, xử lý yêu cầu | Proposed |
| D-035 | 2026-12-05 | Thông báo Admin: outbox ghi cùng transaction; gửi ngay sau phản hồi bằng `after()` của Next.js và thử lại bằng `npm run jobs:maintenance` (cron ở Phase 7). Nội dung chỉ có mã yêu cầu, sản phẩm, nguồn, link Admin | Proposed |
| D-036 | 2026-12-05 | Test tích hợp chạy trên PGlite qua `@electric-sql/pglite-socket` (Postgres thật qua TCP, không cần Docker) | Accepted |
| D-037 | 2026-12-05 | Idempotency: cùng `idempotencyKey` + cùng SĐT → trả lại mã cũ (200) không giới hạn 10 phút (khóa là duy nhất trong DB); khác SĐT → 409 | Proposed |
| D-038 | 2026-12-05 | Thư viện ảnh / tải ảnh lên S3 hoãn tới khi chốt D-021 (nơi lưu ảnh). Admin sản phẩm chỉ sửa chữ, giá, hiển thị | Proposed – cần chủ quyết định nơi lưu ảnh |
| D-039 | 2026-12-05 | Lệnh `npm run db:seed:demo-users` tạo 4 tài khoản demo (owner/admin/staff/editor @demo.local) cho UAT; mật khẩu lấy từ `DEMO_USER_PASSWORD` trong `.env`, từ chối chạy khi `NODE_ENV=production` | Proposed |
| D-040 | 2026-12-05 | Chuyển hướng do Admin cấu hình lưu trong DB, xử lý lúc chạy ở trang catch-all `[...slug]` và trang sản phẩm (trước khi trả 404); chặn `/`, `/admin`, `/api`, chuỗi và vòng lặp | Proposed |
| D-041 | 2026-12-05 | Danh sách trang nội dung cố định theo seed – Admin chỉ sửa, chưa có tạo/xóa trang (blog/bài viết chưa được duyệt) | Proposed |
| D-042 | 2026-12-05 | Cài đặt sửa được trong Admin: tên thương hiệu, hotline, Zalo, email, địa chỉ, giờ làm việc, khu vực, pháp lý, Google Business Profile, GTM, mạng xã hội. Logo, GA4, Meta Pixel, Turnstile chờ quyết định riêng | Proposed |
| D-043 | 2026-12-05 | Nội dung trang chủ sửa bằng form theo cấu trúc từng khối (không sửa JSON thô); danh sách hiển thị đủ số dòng tối đa, dòng trống tự bỏ | Proposed |
| D-044 | 2026-12-05 | Không phải OWNER sửa nội dung đã được chủ xác nhận (bảo quản, nguồn gốc, trang cần xác nhận, cài đặt) → hệ thống lưu nội dung và tự bỏ xác nhận, không chặn thao tác; chỉ chặn khi cố tự bật xác nhận | Proposed |
| D-045 | 2026-12-05 | Xuất CSV yêu cầu: tối đa 5.000 yêu cầu/lần, UTF-8 có BOM (mở đúng trong Excel), chống CSV injection, ghi nhật ký (chỉ bộ lọc + số dòng) | Proposed |
| D-046 | 2026-12-05 | Chủ kinh doanh vận hành một mình: giữ nguyên phân quyền trong code, chỉ dùng 1 tài khoản OWNER (tạo bằng `npm run user:create-owner`); không tạo tài khoản khác; bỏ UAT theo vai trò, thay bằng chủ tự chạy thử. Cần thêm người → tạo tài khoản trong mục Người dùng, không sửa code | Accepted (chủ đồng ý 2026-12-05) |
| D-047 | 2026-12-05 | Mỗi sản phẩm có nhiều loại/giá; khách chọn nhiều loại, mỗi loại một số lượng trong một yêu cầu (thay D-008). Thiết kế: bảng chọn ±, tóm tắt + tạm tính, gà biếu 2 ô số lượng sống/làm thịt hộ – xem docs/proposal-variants-multi-item.md. Chủ đã chốt: giá cố định theo loại; hiện tạm tính kèm ghi chú; gà biếu chia sống/làm thịt hộ trong cùng loại; chưa cần tạm hết/giới hạn theo loại; chưa giảm giá theo số lượng | Đang làm: ✅ chọn nhiều sản phẩm/số lượng/chia sống–làm thịt hộ (2026-12-05, chủ yêu cầu); ✅ danh sách loại nhận 2026-12-06, mockup design/bang-gia-dat-hang.html được duyệt; ✅ lát ① bảng product_variants + Admin "Các loại & giá" (products.price = giá thấp nhất loại đang bán, tự tính); ✅ lát ② thẻ sản phẩm + trang chi tiết hiện "Từ …" và bảng các loại; ✅ lát ③ form khách chọn ± theo loại (gà biếu mỗi loại 2 ô sống/làm thịt hộ), API bắt buộc chọn loại đang bán + chụp tên/giá loại, đơn thủ công theo loại, Admin hiện tên loại; ✅ lát ④ CSV thêm cột Loại + Thành tiền (tạm tính), báo cáo tách theo loại. ✅ giống mockup (2026-12-06, chủ yêu cầu): khối Sản phẩm trang chủ = bảng giá kiêm bảng chọn (bấm + ngay ở bảng giá, tab lọc nhanh), tóm tắt dính bên phải (màn rộng) / thanh tóm tắt dưới màn hình (mobile), form đặt hàng chỉ hiện tóm tắt + link Sửa; trang sản phẩm dùng cùng bảng chọn; lựa chọn giữ khi chuyển trang bằng sessionStorage (chỉ mã loại + số lượng, không dữ liệu cá nhân), xóa sau khi gửi thành công. Ẩn khối Sản phẩm trong Admin → bảng chọn tự hiện trong form; ✅ 2026-12-06 chủ yêu cầu: gà biếu mỗi loại 1 ô số lượng + ô tích "Làm thịt hộ miễn phí" (không tích = nhận gà sống), thay 2 ô sống/làm thịt hộ – khách không còn chia một loại thành vài con sống, vài con làm thịt hộ (API và đơn thủ công trong Admin vẫn cho chia) |
| D-048 | 2026-12-06 | Rà soát UX toàn trang (chủ yêu cầu): menu/footer "Liên hệ" chỉ hiện khi có thông tin liên hệ; footer thêm cột "Khám phá" (các mục đang hiện + Đặt hàng); nút "Đặt hàng" ở đầu trang và thanh dưới mobile đưa tới bảng giá khi khách chưa chọn sản phẩm, đã chọn thì tới form; trang sản phẩm bỏ phần đầu lặp tên/giá trong bảng chọn; form trống có nút "Chọn sản phẩm ở bảng giá"; link nhỏ đủ vùng bấm ≥ 40px; bước 02 Làm thịt hộ đổi theo ô tích. Còn chờ chủ: thông tin liên hệ, ảnh thật, nội dung Giới thiệu/Nguồn gốc/Hình ảnh, mô tả & quy cách sản phẩm, đơn vị (con/kg), xuất bản sản phẩm & FAQ, dữ liệu địa giới đầy đủ (D-009/D-031) | Accepted (chủ yêu cầu 2026-12-06) |
| D-049 | 2026-12-06 | Chuẩn bị bản test cuối (chủ đồng ý): đơn vị gà ủ muối & gà biếu = "con", 2 loại chân gà = "kg"; xuất bản 4 sản phẩm + 9 FAQ (qua service Admin, có nhật ký). Hotline + địa chỉ theo poster đã nhập, chưa "xác nhận". Bảng chọn tự bỏ lựa chọn cũ không còn hợp lệ (loại ngừng bán/sản phẩm ẩn). Bản production chạy thử ở cổng 3001 (CONTENT_PREVIEW=false) | Accepted (chủ đồng ý 2026-12-06) |
| D-050 | 2026-12-06 | Địa giới 3 cấp theo danh mục **cũ 63 tỉnh/thành** (chủ chọn): Tỉnh/Thành → Quận/Huyện (bắt buộc) → Phường/Xã/Thị trấn (không bắt buộc). Dữ liệu 63 / 696 / 10.035 mục từ ThangLeQuoc/vietnamese-provinces-database v2.4.0 (MIT), lưu trong repo, nhập bằng `npm run db:seed:locations` (chạy lại được, không xóa). Server kiểm tra quận/huyện thuộc tỉnh, phường/xã thuộc quận/huyện; yêu cầu lưu bản chụp tên. Admin (chi tiết, tạo tay) và CSV có Quận/Huyện; yêu cầu cũ không có quận/huyện vẫn hiển thị bình thường. Lưu ý pháp lý: từ 01/07/2025 tên cũ không còn hiệu lực – nhân viên có thể cần đổi sang địa chỉ mới khi gửi hàng. Thay thế D-009 (2 cấp) và D-020 (chưa seed); D-031 vẫn dùng `<select>` gốc | Accepted (chủ chọn 2026-12-06) |
| D-051 | 2026-12-06 | Chạy thử trên Cloudflare Workers gói Free + Neon Postgres Free + GitHub repo riêng tư (chủ chọn; chủ tự tạo/đăng nhập tài khoản). OpenNext (`npm run cf:build`, build bằng webpack); Prisma thêm client bản `cloudflare` + `compilerBuild = "small"` (Worker ~2,45 MB nén < 3 MB); mỗi request 1 kết nối DB; argon2id chạy JS thuần (@noble/hashes) trên Workers, native trên Node – cùng chuỗi PHC, tương thích 2 chiều; IP từ CF-Connecting-IP (`TRUST_PROXY=cloudflare`); không dùng incremental cache. Rủi ro đã báo chủ: gói Free 10 ms CPU/request → đăng nhập Admin (~1 s CPU) có thể bị chặn, cần Workers Paid 5 USD/tháng (chủ tự quyết). Chưa có cron dọn dẹp/gửi lại thông báo; SMTP chưa kiểm chứng trên Workers. Hướng dẫn: docs/deploy-cloudflare.md | Accepted (chủ chọn 2026-12-06) |
| D-052 | 2026-12-06 | Tự động ghi mỗi yêu cầu mới (khách gửi trên website) thành 1 dòng trong Google Trang tính của chủ, qua Web App Google Apps Script (không cần Google Cloud). **Chủ chọn ghi đủ thông tin khách (tên, SĐT, địa chỉ)** – ngoại lệ có chủ đích của FR-A10 chỉ cho kênh này; chủ tự quản lý quyền chia sẻ Trang tính. Thực hiện như kênh outbox `GOOGLE_SHEET`: outbox chỉ giữ mã yêu cầu, dữ liệu khách đọc từ DB lúc gửi; thử lại tối đa 5 lần; script bỏ qua mã đã có (không trùng dòng); xác thực bằng khóa bí mật `GOOGLE_SHEETS_SECRET`; ô chữ định dạng văn bản (giữ số 0 đầu SĐT, chống công thức). Yêu cầu tạo tay trong Admin và thay đổi trạng thái không ghi sang. Hướng dẫn: docs/google-sheets.md | Accepted (chủ chọn 2026-12-06) |

---

### D-001 – Modular monolith Next.js
- **Bối cảnh:** MVP nhỏ, 1 đội, SEO quan trọng, ngân sách hạ tầng thấp.
- **Quyết định:** 1 app Next.js gồm public + API + Admin; business logic trong `src/modules`.
- **Lý do:** 1 lần deploy, 1 container, SSG cho SEO, chia sẻ Zod schema. NestJS thêm 1 service + chi phí vận hành mà không có nhu cầu kỹ thuật thực sự.
- **Hệ quả:** Nếu sau này cần app mobile/đối tác → tách API dựa trên `modules/` đã độc lập.

### D-004 – Auth tự xây
- **Phương án:** (a) Auth.js – mạnh cho OAuth, nhưng credentials provider hạn chế & mặc định JWT; (b) Better Auth – đầy đủ, thêm bảng & phụ thuộc; (c) tự xây session DB.
- **Đề xuất:** (c) – chỉ cần email/mật khẩu cho vài nhân viên; ít mã, kiểm soát rõ, dễ audit. Dùng thư viện đã được kiểm chứng cho phần mật mã (argon2, crypto random). Nếu sau này cần OAuth/2FA phức tạp → cân nhắc chuyển (b).

### D-005 – Không Redis
- **Chi phí Redis:** thêm 1 container, giám sát, backup cấu hình. **Lợi ích:** rate limit nhanh, đa instance. MVP 1 instance, lưu lượng thấp → Postgres đủ. Xem lại khi cần scale ngang.

### D-006 – Không headless CMS
- Strapi/Payload/Directus: mạnh nhưng thêm service, phức tạp quyền, khó ràng buộc nghiệp vụ (4 sản phẩm cố định, phí 0). Admin tự xây với form có cấu trúc dễ dùng hơn cho chủ kinh doanh.

### D-007 – Ràng buộc ở tầng DB
- Nghiệp vụ "phí 0đ", "quy cách cố định", "chỉ 4 sản phẩm" được bảo vệ cả ở code và DB, để lỗi code hoặc thao tác tay vào DB không thể tạo dữ liệu sai.

### D-008 – 1 sản phẩm / lần gửi
- Đơn giản trên mobile, tăng tỉ lệ hoàn thành. Khách cần nhiều sản phẩm ghi vào ghi chú hoặc gửi thêm; nhân viên gộp khi gọi. **Cần chủ xác nhận** – nếu khách thường mua combo (vd gà + chân gà làm quà) thì nên cho chọn nhiều sản phẩm.

### D-026 – Dựng theo request + cache có tag
- Giá, nội dung, liên hệ do Admin sửa ở Phase 5 phải lên trang ngay mà không cần build lại. Mỗi truy vấn đọc qua `cachedQuery()` (`src/lib/cache.ts`): `unstable_cache` với tag (`products`, `settings`, `landing`, `faqs`, `pages`, `seo`, `locations`), hết hạn 300 giây; Admin sẽ gọi `revalidateTag` khi lưu.
- Giá trị cache phải an toàn với JSON: giá là `number`, ngày là chuỗi ISO.
- `await connection()` đảm bảo build không chạm DB → build Docker không cần DB.

### D-027 – CONTENT_PREVIEW
- Seed để mọi sản phẩm **chưa xuất bản, chưa có giá** (đúng BR-P02), nên trang thật sẽ trống cho tới khi chủ nhập giá. Để demo giao diện, `CONTENT_PREVIEW=true` hiện cả sản phẩm/FAQ/trang nháp, có banner "Chế độ xem trước" và nhãn "Chưa xuất bản"/"Nháp".
- Zod chặn bật ở `NODE_ENV=production`. Sitemap không bao giờ dùng chế độ xem trước.

### D-029 – Quy cách làm thịt hộ là hằng số
- Brief đã chốt: phí 0đ, làm sạch, không chế biến, hút chân không nguyên con, không chặt. Đây là nghiệp vụ, không phải nội dung marketing → nằm ở `src/modules/inquiry/domain/butcher-service.ts`, DB cũng có CHECK (D-007). Admin chỉ sửa tiêu đề/đoạn dẫn của section.

### D-014 – Không chọn sẵn hình thức nhận
- Brief: "Không tự động thay đổi lựa chọn". Chọn sẵn có thể khiến khách gửi nhầm. Bắt khách chọn chủ động đảm bảo dữ liệu đúng ý khách.

---

## Phiên bản package (kiểm tra 2026-12-05, khóa bằng `package-lock.json`, cài `--save-exact`)

| Package | Phiên bản | Ghi chú |
|---|---|---|
| Node.js | 26.13 (máy dev) | Docker production: image Node LTS cùng major |
| next / eslint-config-next | 16.5.0 | |
| react / react-dom | 19.3.1 | |
| typescript | 6.0.3 | 7.0.2 là `latest` nhưng eslint-config-next yêu cầu < 6.1 |
| prisma / @prisma/client / @prisma/adapter-pg | 7.10.1 | `latest` trên npm đang là 8.0.0-rc → không dùng RC |
| pg | 8.23.1 | Driver cho Prisma adapter |
| zod | 4.6.7 | |
| vitest / vite | 5.1.2 / 8.4.1 | |
| eslint | 9.39.5 | eslint-plugin-react chưa hỗ trợ ESLint 10 |
| prettier | 3.10.2 | |
| tsx | 4.23.15 | Chạy seed |
| @electric-sql/pglite | 0.6.1 | Test DB không cần Docker |

| tailwindcss / @tailwindcss/postcss | 4.3.5 | Phase 3 |
| react-hook-form / @hookform/resolvers | 7.92.0 / 7.0.12 | Phase 3 |
| radix-ui | 1.8.2 | Primitive cho component kiểu shadcn/ui (Accordion, Tabs, Slot) – component tự viết trong `src/components/ui` |
| class-variance-authority / clsx / tailwind-merge | 0.7.1 / 2.1.1 / 3.7.3 | Phase 3 |
| lucide-react | 1.88.0 | Phase 3 (D-018) |
| @playwright/test | 1.65.2 | Cài sẵn, chưa tải trình duyệt – E2E ở Phase 6 |

| pino | 10.4.0 | Phase 4 – log JSON, redact dữ liệu cá nhân |
| @node-rs/argon2 | 2.2.2 | Phase 4 – argon2id (binary dựng sẵn, không cần install script) |
| nodemailer / @types/nodemailer | 10.6.3 / 8.0.2 | Phase 4 – email thông báo qua SMTP |
| @electric-sql/pglite-socket | 0.3.1 | Phase 4, chỉ dev – kéo theo 7 gói extension PGlite (peer dependency, không dùng) |

`npm audit`: 3 lỗi high nằm trong `effect` ← `@prisma/config` ← Prisma CLI (công cụ dòng lệnh, không chạy trong ứng dụng); chờ Prisma phát hành bản sửa. Gói thêm ở Phase 4 không có cảnh báo.
`allowScripts` trong package.json chỉ cho phép install script của prisma, @prisma/engines, esbuild.
