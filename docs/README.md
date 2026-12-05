# Landing Page Gà Đông Tảo – Tài liệu dự án

> **Phase 0 – Discovery**: đã duyệt 2026-12-05.
> **Phase 1 – UX/UI**: đã duyệt 2026-12-05 ([../design/](../design/README.md)).
> **Phase 4 – Backend**: nhận yêu cầu, thông báo, xác thực, xử lý yêu cầu – **CHỜ DEMO END-TO-END** ([phase-4-backend.md](phase-4-backend.md)).

## Mục lục

| Tài liệu | Nội dung |
|---|---|
| [business-requirements.md](business-requirements.md) | Mục tiêu, khách hàng, 4 sản phẩm, quy tắc nghiệp vụ, ngoài phạm vi |
| [functional-requirements.md](functional-requirements.md) | Yêu cầu chức năng theo module, NFR, truy vết tiêu chí nghiệm thu |
| [sitemap.md](sitemap.md) | URL public/Admin/API, chiến lược render, liên kết nội bộ |
| [user-flows.md](user-flows.md) | Luồng chuyển đổi, form, state machine yêu cầu, sơ chế, đăng nhập |
| [landing-page-ux-ui.md](landing-page-ux-ui.md) | Nguyên tắc, màu, chữ, wireframe 12 section, UX form, Admin UX |
| [technical-architecture.md](technical-architecture.md) | Kiến trúc, công nghệ, cấu trúc thư mục, luồng backend |
| [database-design.md](database-design.md) | ERD, bảng, enum, ràng buộc, transaction, seed |
| [api-specification.md](api-specification.md) | API public, Server Actions Admin, quy tắc suy ra nguồn khách |
| [seo-strategy.md](seo-strategy.md) | On-page, technical SEO, structured data, nội dung, local SEO |
| [conversion-tracking.md](conversion-tracking.md) | GA4/GTM/Pixel, event, UTM, quy tắc không gửi PII |
| [security-backup.md](security-backup.md) | Mô hình đe dọa, RBAC, headers, backup & restore |
| [deployment-guide.md](deployment-guide.md) | Local, biến môi trường, production, domain Mắt Bão |
| [implementation-roadmap.md](implementation-roadmap.md) | Phase 0–7, review gate, kế hoạch Phase 1 |
| [decision-log.md](decision-log.md) | Các quyết định kiến trúc/nghiệp vụ & trạng thái |
| [phase-2-architecture.md](phase-2-architecture.md) | Phase 2 – kết quả: cấu trúc code, schema, ràng buộc DB, domain logic, test |
| [phase-3-frontend.md](phase-3-frontend.md) | Phase 3 – kết quả: trang public, form, tracking, SEO, việc còn chờ |
| [phase-4-backend.md](phase-4-backend.md) | Phase 4 – kết quả: API nhận yêu cầu, chống spam, thông báo, xác thực, xử lý yêu cầu |
| [photo-shot-list.md](photo-shot-list.md) | Phase 1 – danh sách ảnh thật cần chụp (mã khớp prototype) |
| [microcopy.md](microcopy.md) | Phase 1 – toàn bộ chữ trên giao diện, thông báo lỗi, nhãn trạng thái |
| [../design/](../design/README.md) | Phase 1 – prototype HTML: Landing, trang sản phẩm, form, cảm ơn, Admin, style guide, wireframe |

## Hiện trạng repository

- Thư mục `gadongtaolynhi` **trống** khi bắt đầu (không có code, không có cấu hình), **chưa** là git repo.
- Máy dev: Node v26.13, npm 11.20, Git 2.53. **Chưa có** Docker và PostgreSQL.
- Tên thư mục gợi ý một tên thương hiệu, nhưng **chưa được xác nhận** → không dùng trong tài liệu/giao diện.

## Thông tin cần xác nhận

Ký hiệu ưu tiên: 🔴 chặn Phase 1 · 🟠 chặn Phase 3–5 · 🟢 cần trước go-live.

### Thương hiệu & liên hệ
| ID | Câu hỏi | Mức |
|---|---|---|
| Q-BR-01 | Tên thương hiệu chính thức, logo (file vector), slogan (nếu có) | 🔴 |
| Q-BR-02 | Hotline (1 hay nhiều số), link Zalo (cá nhân `zalo.me/sđt` hay Zalo OA) | 🟠 |
| Q-BR-03 | Địa chỉ, giờ làm việc, khu vực phục vụ, MXH (Facebook, TikTok, YouTube…) | 🟢 |
| Q-BR-04 | Thông tin pháp lý: tên doanh nghiệp/hộ kinh doanh, MST, giấy phép, chứng nhận (chỉ những gì có giấy tờ) | 🟢 |
| Q-BR-05 | Website có cần thông báo với Bộ Công Thương (website TMĐT bán hàng) không – chủ tự kiểm tra | 🟢 |

### Sản phẩm & giá
| ID | Câu hỏi | Mức |
|---|---|---|
| Q-PRICE-01 | Giá + đơn vị từng sản phẩm (đ/con, đ/kg, đ/hộp, đ/gói?) | 🔴 |
| Q-PRICE-02 | **Gà biếu sống tính giá thế nào?** Cố định theo con, theo kg, hay theo hạng cân? Có khoảng trọng lượng không? | 🔴 |
| Q-PRICE-03 | Quy cách từng sản phẩm (trọng lượng, số lượng/gói, kiểu đóng gói, hộp quà?) | 🔴 |
| Q-PRICE-04 | Số lượng tối thiểu/tối đa mỗi lần đặt | 🟠 |
| Q-PRICE-05 | Chân gà ủ muối và Gà ủ muối có cùng điều kiện vận chuyển không? | 🟠 |
| Q-FORM-01 | Một lần gửi form chọn 1 sản phẩm (đề xuất) hay nhiều sản phẩm? | 🔴 |

### Nguồn gốc, quy trình, bảo quản
| ID | Câu hỏi | Mức |
|---|---|---|
| Q-ORG-01 | Thông tin trang trại/nguồn hàng đã xác minh được (địa điểm, giấy tờ) | 🟠 |
| Q-ORG-02 | Quy trình lựa chọn, chuẩn bị, sơ chế thực tế (mô tả để viết nội dung) | 🟠 |
| Q-ORG-03 | Nhiệt độ bảo quản, thời hạn sử dụng cho từng loại (tươi, ủ muối, đã làm thịt) | 🟢 |
| Q-ORG-04 | Thời gian chuẩn bị đơn làm thịt hộ (để ghi trong FAQ/thông báo) | 🟢 |

### Vận chuyển & thanh toán
| ID | Câu hỏi | Mức |
|---|---|---|
| Q-SHIP-01 | Vùng giao được cho từng nhóm (gà sống / đã sơ chế / ủ muối / chân tươi) | 🟠 |
| Q-SHIP-02 | Đơn vị vận chuyển, có giao lạnh không, phí vận chuyển tính thế nào (chỉ để hiển thị nội dung, hệ thống không tính) | 🟢 |
| Q-SHIP-03 | Hình thức thanh toán (chuyển khoản, COD…) để viết FAQ | 🟢 |
| Q-SHIP-04 | Chính sách đổi trả/khiếu nại | 🟢 |

### Hình ảnh & nội dung
| ID | Câu hỏi | Mức |
|---|---|---|
| Q-IMG-01 | Đã có ảnh thật chưa? Ai chụp? Có cần shot list không? | 🔴 |
| Q-CNT-01 | Ai viết nội dung giới thiệu, FAQ, bài viết SEO (chủ / thuê / đội dự án soạn nháp để chủ duyệt)? | 🟠 |
| Q-CNT-02 | Có phản hồi khách hàng thật (ảnh chụp tin nhắn, có sự đồng ý) không? | 🟢 |
| Q-CNT-03 | Có làm Blog/Tin tức trong MVP không? | 🟠 |

### UX & vận hành
| ID | Câu hỏi | Mức |
|---|---|---|
| Q-UX-01 | CTA ở section Làm thịt hộ có chọn sẵn "Làm thịt hộ" không? (đề xuất: không, chỉ highlight) | 🔴 |
| Q-UX-02 | Phường/Xã bắt buộc hay không? | 🟠 |
| Q-UX-03 | Phase 1 trình bày bằng prototype HTML (đề xuất) hay Figma? | 🔴 |
| Q-OPS-01 | Số nhân viên dùng Admin, vai trò của từng người, ma trận quyền | 🟠 |
| Q-OPS-02 | Kênh nhận thông báo đơn mới: Email, Telegram, khác? | 🟠 |
| Q-OPS-03 | Có cho mở lại đơn COMPLETED/CANCELLED hoặc lùi trạng thái không? | 🟠 |
| Q-OPS-04 | Có tạo yêu cầu thủ công cho đơn qua điện thoại/Zalo không (D-011)? | 🟠 |
| Q-OPS-05 | Thời hạn lưu dữ liệu khách hàng, audit log | 🟢 |

### Hạ tầng & tracking
| ID | Câu hỏi | Mức |
|---|---|---|
| Q-INF-01 | Đồng ý cài Docker Desktop trên máy dev? | 🟠 (chặn Phase 2) |
| Q-INF-02 | VPS, object storage, SMTP: nhà cung cấp & ngân sách | 🟢 |
| Q-INF-03 | Nơi lưu backup ngoài máy chủ; RPO/RTO chấp nhận được | 🟢 |
| Q-TRK-01 | Đã có GA4/GTM/Meta Pixel/Search Console chưa? Dùng GTM làm trung tâm? | 🟢 |
| Q-TRK-02 | Có dùng Cloudflare Turnstile (cần tài khoản Cloudflare) không? | 🟢 |
| Q-TRK-03 | Phân bổ nguồn: first-touch hay last-touch? Có gửi `value` cho event lead không? | 🟢 |

## Rủi ro chính

| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| Chưa có mô hình giá gà sống → card/form/JSON-LD sai | Cao | Chốt Q-PRICE-02 trước Phase 1 |
| Không có ảnh thật → giao diện kém "cao cấp", mất niềm tin | Cao | Shot list ở Phase 1, buổi chụp trước go-live |
| Nội dung (nguồn gốc, bảo quản) chưa xác minh → trang mỏng, SEO yếu | Trung bình | Cờ xác nhận, ẩn khi trống, kế hoạch nội dung |
| Vận chuyển gà sống/đồ lạnh toàn quốc có giới hạn thực tế | Trung bình | Vùng giao cấu hình + nhân viên xác nhận trước CONFIRMED |
| Dữ liệu địa giới thay đổi (sắp xếp đơn vị hành chính) | Trung bình | Bảng có `is_active`, script import, snapshot tên trong inquiry |
| Spam form làm nhiễu dữ liệu | Trung bình | Nhiều lớp chống spam, có thể bật Turnstile |
| Nghĩa vụ pháp lý dữ liệu cá nhân / TMĐT | Trung bình | Chủ rà soát, chính sách bảo mật trước go-live |
| Mở rộng phạm vi (giỏ hàng, nhiều sản phẩm) giữa chừng | Trung bình | Decision log + review gate |
| Máy dev chưa có Docker/Postgres | Thấp | Cài trước Phase 2 |
