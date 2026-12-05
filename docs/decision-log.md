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
| D-008 | 2026-12-05 | Form MVP chọn 1 sản phẩm / lần gửi; DB hỗ trợ nhiều dòng | Proposed |
| D-009 | 2026-12-05 | Địa giới 2 cấp Tỉnh/Thành – Phường/Xã | Proposed |
| D-010 | 2026-12-05 | Thêm trang chính sách (bảo mật, vận chuyển, đổi trả) ngoài sitemap brief | Proposed |
| D-011 | 2026-12-05 | Admin có "Tạo yêu cầu thủ công" cho đơn qua điện thoại/Zalo | Proposed |
| D-012 | 2026-12-05 | Admin không tạo được sản phẩm mới trong MVP | Proposed |
| D-013 | 2026-12-05 | Banner thông báo cookie/tracking đơn giản + Consent Mode | Proposed |
| D-014 | 2026-12-05 | Lựa chọn "Hình thức nhận" không chọn sẵn mặc định | Proposed |
| D-015 | 2026-12-05 | Phase 1 trình bày bằng prototype HTML tĩnh (`design/`) thay vì Figma | Accepted (phương án đề xuất, chủ duyệt Phase 0) |
| D-016 | 2026-12-05 | Font: Playfair Display (tiêu đề) + Be Vietnam Pro (nội dung); phương án B: Lora | Proposed |
| D-017 | 2026-12-05 | Mobile Hero: ảnh 3:2 phía trên, tiêu đề + CTA nằm trong màn hình đầu | Proposed |
| D-018 | 2026-12-05 | Icon nét mảnh theo bộ Lucide (`lucide-react`) | Proposed |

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

### D-014 – Không chọn sẵn hình thức nhận
- Brief: "Không tự động thay đổi lựa chọn". Chọn sẵn có thể khiến khách gửi nhầm. Bắt khách chọn chủ động đảm bảo dữ liệu đúng ý khách.

---

## Phiên bản package
Sẽ ghi tại Phase 2 khi khởi tạo (tên package – phiên bản – ngày kiểm tra).
