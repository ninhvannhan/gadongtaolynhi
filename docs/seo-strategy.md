# SEO Strategy

> Phase 0 – DRAFT. Không tuyên bố kết quả xếp hạng. Không đánh dấu dữ liệu sai thực tế.

## 1. Mục tiêu

- Index đúng, nhanh các trang có giá trị: `/`, 4 trang sản phẩm, trang nội dung đã xác nhận.
- Xếp hạng cho cụm từ khóa thương mại & thông tin về Gà Đông Tảo (nghiên cứu từ khóa thật bằng Google Search Console/Keyword Planner sau khi có dữ liệu – **không** bịa số lượt tìm kiếm).

## 2. Kiến trúc từ khóa (giả thuyết, cần kiểm chứng)

| Trang | Ý định | Cụm từ khóa ứng viên |
|---|---|---|
| `/` | Thương mại – thương hiệu | gà Đông Tảo, mua gà Đông Tảo, gà Đông Tảo biếu |
| `/san-pham/ga-dong-tao-u-muoi` | Thương mại | gà Đông Tảo ủ muối, giá gà Đông Tảo ủ muối |
| `/san-pham/ga-dong-tao-bieu-song` | Thương mại | gà Đông Tảo sống, gà Đông Tảo làm quà biếu, mua gà Đông Tảo làm thịt sẵn |
| `/san-pham/chan-ga-dong-tao-u-muoi` | Thương mại | chân gà Đông Tảo ủ muối |
| `/san-pham/chan-ga-dong-tao-tuoi` | Thương mại | chân gà Đông Tảo tươi, giá chân gà Đông Tảo |
| `/nguon-goc-ga-dong-tao` | Thông tin | nguồn gốc gà Đông Tảo |
| `/quy-trinh-so-che` | Thông tin + niềm tin | gà Đông Tảo làm sạch hút chân không |
| `/bao-quan-ga-dong-tao` | Thông tin | bảo quản gà Đông Tảo |
| `/tin-tuc/*` | Thông tin | xem mục 6 |

Mỗi cụm chỉ gán cho **một** trang để tránh ăn thịt từ khóa (cannibalization).

## 3. On-page

- Một H1 duy nhất / trang (Landing: H1 ở Hero; section dùng H2; card sản phẩm dùng H3).
- Title ≤ 60 ký tự, description 120–160 ký tự, viết riêng từng trang, sửa được trong Admin; có giá trị mặc định sinh từ dữ liệu sản phẩm.
- Canonical tuyệt đối theo `SITE_URL`; bỏ tham số UTM khỏi canonical.
- Breadcrumb hiển thị + `BreadcrumbList`.
- Alt ảnh bắt buộc (Admin không lưu ảnh khi thiếu alt).
- Slug tiếng Việt không dấu, gạch nối (đã chốt).
- Liên kết nội bộ theo `sitemap.md` mục 5.
- Nội dung trang sản phẩm ≥ đủ để trả lời: là gì, quy cách, giá, bảo quản, vận chuyển, cách đặt, FAQ riêng.

## 4. Technical SEO

| Hạng mục | Triển khai |
|---|---|
| Metadata | `generateMetadata` (Next.js Metadata API) đọc `seo_metadata` → fallback từ dữ liệu |
| Render | SSG + revalidate theo tag (HTML đầy đủ cho bot) |
| `sitemap.xml` | `app/sitemap.ts` – chỉ trang `PUBLISHED`, không `noindex`, `lastModified` thật |
| `robots.txt` | `app/robots.ts`: production cho phép, chặn `/admin`, `/api`, `/cam-on`; staging/local `Disallow: /` |
| Canonical | Mọi trang |
| Open Graph / Twitter | title, description, ảnh 1200×630, `locale: vi_VN` |
| Redirect 301 | Bảng `redirects` + `next.config` cho redirect cố định (vd `/san-pham` → `/#san-pham`, chuẩn hóa `www`/không `www` ở Nginx) |
| 404 | Trang 404 hữu ích, trả đúng status 404 |
| `hreflang` | Không cần (chỉ tiếng Việt) |
| Tốc độ | Xem `technical-architecture.md` & NFR-02/03 |
| HTTPS | Bắt buộc ở production |

## 5. Structured data (JSON-LD) – chỉ khi đủ điều kiện

| Schema | Trang | Điều kiện xuất |
|---|---|---|
| `Organization` / `LocalBusiness` (vd `FoodEstablishment`/`Store` – chốt sau) | `/`, `/lien-he` | Chỉ khi `brand_name`, `hotline`, `address` đã được chủ **xác nhận** (`is_confirmed`) |
| `Product` + `Offer` | 4 trang sản phẩm | Có tên, ảnh thật, giá > 0, `priceCurrency: VND`. **Không** khai báo `aggregateRating`/`review`. `availability` chỉ khai báo khi chủ xác nhận cách quản lý (mặc định bỏ qua) |
| `BreadcrumbList` | Trang con | Luôn |
| `FAQPage` | `/`, trang sản phẩm | Chỉ FAQ đã `PUBLISHED` và hiển thị trên trang (lưu ý Google hiện hạn chế rich result FAQ – vẫn hợp lệ về mặt ngữ nghĩa) |
| `Article` | `/tin-tuc/[slug]` | Có tác giả, ngày xuất bản, ảnh |
| `WebSite` | `/` | Luôn (không khai báo SearchAction vì không có tìm kiếm) |

Kiểm tra bằng Rich Results Test trước khi phát hành (Phase 6).

Lưu ý `Product` cho Gà biếu sống: nếu giá phụ thuộc trọng lượng (`[CẦN XÁC NHẬN]`), dùng `UnitPriceSpecification` với đơn vị kg hoặc bỏ `Offer` – không ghi giá cố định sai thực tế.

## 6. Nội dung (CMS hỗ trợ)

Chủ đề đã liệt kê trong brief: Gà Đông Tảo là gì; Đặc điểm; Cách phân biệt; Giá; Bảo quản; Chế biến; Làm quà biếu; Chân gà Đông Tảo; Quy trình sơ chế.

Quy tắc biên tập:
- Mỗi bài có **nguồn tham khảo** (trường `sources`) khi nêu dữ kiện lịch sử, dinh dưỡng, chỉ dẫn địa lý.
- Không nêu tác dụng chữa bệnh / công dụng y tế.
- Bài "Giá Gà Đông Tảo" trỏ về giá trong hệ thống, ghi ngày cập nhật, không đưa giá thị trường chung chung không có nguồn.
- Bài "Chế biến Gà Đông Tảo" là hướng dẫn nấu tại nhà cho khách – phải tách rõ: **dịch vụ làm thịt hộ không bao gồm chế biến**.
- Ai viết nội dung (chủ kinh doanh / thuê ngoài / đội dự án soạn nháp để chủ duyệt) `[CẦN XÁC NHẬN]`.

## 7. Local SEO

- Cấu trúc `site_settings`: tên doanh nghiệp, địa chỉ, hotline, giờ làm việc, khu vực phục vụ, URL Google Business Profile.
- NAP (Name–Address–Phone) thống nhất trên footer, `/lien-he`, JSON-LD, Google Business Profile.
- Chỉ xuất bản khi chủ xác nhận. Việc tạo/xác minh Google Business Profile do **chủ kinh doanh** tự thực hiện.

## 8. Search Console

- Chuẩn bị meta verification hoặc xác minh DNS (chủ tự thao tác tại Mắt Bão).
- Sau go-live: gửi sitemap, theo dõi Coverage, Core Web Vitals.

## 9. Checklist kiểm thử SEO (Phase 6)

- [ ] Mỗi trang 1 H1; title/description duy nhất
- [ ] Canonical đúng, không chứa UTM
- [ ] sitemap chỉ chứa URL 200 & indexable
- [ ] robots staging chặn toàn bộ
- [ ] JSON-LD hợp lệ, không có review/rating
- [ ] Không có chuỗi "kê gà" trong HTML/sitemap/JSON-LD
- [ ] Lighthouse SEO đo thực tế (mục tiêu 95+)
