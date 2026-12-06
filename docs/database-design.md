# Database Design

> Phase 0 – DRAFT · PostgreSQL + Prisma. Tên bảng `snake_case` (Prisma `@@map`), khóa chính `uuid` (v7 nếu Prisma hỗ trợ, nếu không `uuid` v4), thời gian `timestamptz` UTC, tiền **`bigint` VNĐ** (không dùng float).

## 1. Điều chỉnh so với danh sách dự kiến

| Bảng brief | Quyết định | Lý do |
|---|---|---|
| users, roles | Giữ; `roles` là enum + bảng `roles` để mô tả (RBAC cơ bản, 4 vai trò cố định) | Đơn giản, đủ MVP |
| products, product_images | Giữ | |
| landing_sections | Giữ, nội dung `jsonb` theo schema Zod từng loại section | Admin sửa có cấu trúc, không page-builder |
| inquiries, inquiry_items, inquiry_status_histories | Giữ | |
| customers | Giữ, unique theo SĐT chuẩn hóa | Gộp khách quay lại |
| articles | Giữ (dùng khi blog được duyệt) | |
| seo_metadata | Giữ, theo `path` | |
| site_settings | Giữ, key–value có kiểu | |
| audit_logs | Giữ | |
| **Thêm** `sessions` | Session Admin | Auth |
| **Thêm** `inquiry_processing` | Bước sơ chế cho dòng BUTCHER | Mục VII.3 |
| **Thêm** `inquiry_notes` | Ghi chú nội bộ | FR-I05 |
| **Thêm** `faqs` | FAQ riêng (sắp xếp, gắn sản phẩm) | Dễ quản lý hơn jsonb |
| **Thêm** `pages` | Trang nội dung & chính sách | `/gioi-thieu`, `/chinh-sach-*` |
| **Thêm** `media_assets` | Thư viện ảnh (key S3, alt, kích thước) | Dùng chung cho mọi nơi |
| **Thêm** `provinces`, `wards` | Địa giới hành chính 2 cấp | Form địa chỉ |
| **Thêm** `shipping_rules` | Vùng giao × nhóm vận chuyển | Mục VIII |
| **Thêm** `redirects` | 301 | SEO |
| **Thêm** `notification_outbox` | Thông báo Admin có retry | Không mất thông báo |
| **Thêm** `rate_limit_buckets` | Rate limit bền | Chống spam |

## 2. ERD

```mermaid
erDiagram
  users ||--o{ sessions : has
  roles ||--o{ users : assigns
  users ||--o{ inquiries : "assigned"
  customers ||--o{ inquiries : places
  inquiries ||--|{ inquiry_items : contains
  products ||--o{ inquiry_items : "referenced (snapshot)"
  inquiries ||--o{ inquiry_status_histories : logs
  inquiries ||--o{ inquiry_notes : has
  inquiry_items ||--o| inquiry_processing : "BUTCHER only"
  products ||--o{ product_images : has
  media_assets ||--o{ product_images : file
  products ||--o{ faqs : "optional"
  provinces ||--o{ wards : has
  provinces ||--o{ shipping_rules : has
  users ||--o{ audit_logs : acts
  articles }o--|| media_assets : cover
```

## 3. Enum

```text
RoleCode           = OWNER | ADMIN | STAFF | EDITOR
ProductCode        = GA_U_MUOI | GA_BIEU_SONG | CHAN_GA_U_MUOI | CHAN_GA_TUOI   -- cố định 4 giá trị
ProductKind        = PROCESSED | LIVE | FRESH
ShippingCategory   = LIVE_CHICKEN | BUTCHERED_RAW | SALTED | FRESH_FEET
InquiryStatus      = NEW | CONTACTING | CONFIRMED | PREPARING | PROCESSING | PACKING | SHIPPING | COMPLETED | CANCELLED
ServiceType        = LIVE | BUTCHER
ProcessingType     = CLEANED_RAW
PackagingType      = VACUUM_SEALED_WHOLE
ProcessingStage    = WAITING | BUTCHERING | CLEANED | WAITING_VACUUM | VACUUM_SEALED
InquirySource      = GOOGLE_ORGANIC | GOOGLE_ADS | FACEBOOK_ADS | FACEBOOK_ORGANIC | ZALO | DIRECT | REFERRAL | PHONE | ZALO_CHAT | OTHER
ShippingSupport    = SUPPORTED | CONTACT | NOT_SUPPORTED
ContentStatus      = DRAFT | PUBLISHED
```

`ProductCode` là enum cố định → về mặt kỹ thuật **không thể** thêm sản phẩm thứ 5 (ví dụ Kê gà) mà không sửa schema + migration có review.

## 4. Bảng chi tiết

### users
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| id | uuid | PK |
| email | citext | unique, not null |
| name | text | not null |
| password_hash | text | argon2id |
| role | RoleCode | not null, FK roles.code |
| is_active | bool | default true |
| failed_login_count | int | default 0 |
| locked_until | timestamptz | null |
| last_login_at | timestamptz | null |
| created_at / updated_at | timestamptz | |

### roles
`code` (PK, RoleCode), `name`, `description`. Quyền ánh xạ trong code (`modules/auth/permissions.ts`), không lưu ma trận trong DB (đơn giản, có test).

### sessions
`id` (text, hash SHA-256 của token – không lưu token thô), `user_id` FK, `expires_at`, `created_at`, `last_seen_at`, `ip`, `user_agent`. Index `user_id`, `expires_at`.

### products
| Cột | Kiểu | Ràng buộc |
|---|---|---|
| id | uuid | PK |
| code | ProductCode | **unique** |
| slug | text | unique |
| name | text | not null |
| kind | ProductKind | not null |
| shipping_category | ShippingCategory | not null |
| short_description | text | |
| description | text | Markdown an toàn |
| price | bigint | null cho tới khi chủ nhập; CHECK `price > 0` khi không null |
| price_unit | text | vd `con`, `kg`, `hộp`, `gói` `[CẦN XÁC NHẬN]` |
| price_note | text | vd "Giá theo trọng lượng thực tế" (nếu chủ yêu cầu) |
| specification | text | quy cách |
| storage_info | text | bảo quản – chỉ xuất bản khi `storage_info_confirmed` |
| storage_info_confirmed | bool | default false |
| shipping_info | text | |
| min_quantity / max_quantity | int | default 1 / 50 `[CẦN XÁC NHẬN]` |
| supports_butcher_service | bool | true **chỉ** cho GA_BIEU_SONG (CHECK) |
| is_published | bool | default false; CHECK: published ⇒ price not null |
| sort_order | int | |
| created_at / updated_at | timestamptz | |

CHECK: `supports_butcher_service = (code = 'GA_BIEU_SONG')`.

### product_images
`id`, `product_id` FK, `media_asset_id` FK, `sort_order`, `is_primary`. Unique partial index: 1 ảnh primary / sản phẩm.

### media_assets
`id`, `storage_key` (unique), `mime_type`, `width`, `height`, `bytes`, `alt` (not null), `caption`, `category` (PRODUCT/PACKAGING/PROCESSING/DELIVERY/GIFT/OTHER), `is_real_photo` bool (true = ảnh thật của doanh nghiệp), `uploaded_by`, `created_at`. Không lưu binary.

### customers
`id`, `phone` (chuẩn hóa `0xxxxxxxxx`, unique), `name` (tên gần nhất), `first_seen_at`, `last_seen_at`, `inquiry_count`.

### inquiries
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | uuid | PK |
| inquiry_code | text | unique, vd `GDT-261205-7KQ3` (ngày + 4 ký tự base32 Crockford, retry khi trùng) – không lộ số lượng đơn |
| customer_id | uuid FK | |
| customer_name | text | snapshot |
| phone | text | snapshot chuẩn hóa |
| province_code | text FK provinces | |
| province_name | text | snapshot |
| ward_code | text FK wards | null nếu không bắt buộc |
| ward_name | text | snapshot |
| address | text | |
| note | text | ghi chú khách |
| source | InquirySource | suy ra từ UTM/referrer |
| utm_source / utm_medium / utm_campaign / utm_term / utm_content | text | |
| referrer | text | cắt 500 ký tự |
| landing_path | text | |
| gclid / fbclid | text | |
| status | InquiryStatus | default NEW |
| assigned_user_id | uuid FK users | null |
| delivery_checked | bool | default false – bắt buộc true trước CONFIRMED |
| delivery_checked_by / _at | | |
| ever_confirmed_at | timestamptz | đặt lần đầu đạt CONFIRMED – dùng cho tỷ lệ chuyển đổi |
| cancelled_reason | text | bắt buộc khi CANCELLED (CHECK) |
| ip_hash | text | SHA-256(IP + salt) – phục vụ chống spam, không lưu IP thô |
| user_agent | text | |
| created_at / updated_at | timestamptz | |

Index: `(status, created_at desc)`, `(source, created_at)`, `phone`, `assigned_user_id`, `created_at`.

### inquiry_items
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | uuid | PK |
| inquiry_id | uuid FK | cascade |
| product_id | uuid FK | restrict |
| product_code | ProductCode | snapshot |
| product_name_snapshot | text | |
| unit_price_snapshot | bigint | giá tại thời điểm gửi |
| price_unit_snapshot | text | |
| quantity | int | CHECK > 0 |
| service_type | ServiceType | null nếu không phải GA_BIEU_SONG |
| service_fee | bigint | not null default 0, **CHECK service_fee = 0** |
| processing_type | ProcessingType | null |
| packaging_type | PackagingType | null |

CHECK ràng buộc nghiệp vụ:
```sql
CHECK (
  (product_code = 'GA_BIEU_SONG' AND service_type IS NOT NULL)
  OR (product_code <> 'GA_BIEU_SONG' AND service_type IS NULL)
)
CHECK (
  (service_type = 'BUTCHER' AND processing_type = 'CLEANED_RAW' AND packaging_type = 'VACUUM_SEALED_WHOLE')
  OR (service_type IS DISTINCT FROM 'BUTCHER' AND processing_type IS NULL AND packaging_type IS NULL)
)
CHECK (service_fee = 0)
```
(Prisma chưa khai báo CHECK trực tiếp → thêm bằng SQL trong migration.)

### inquiry_status_histories
`id`, `inquiry_id`, `from_status` (null cho bản ghi đầu), `to_status`, `note`, `changed_by` (null = hệ thống/khách), `created_at`. Chỉ insert, không update/delete.

### inquiry_processing
`id`, `inquiry_item_id` (unique FK), `stage` ProcessingStage default WAITING, `updated_by`, `updated_at`, `history` jsonb (danh sách {stage, at, by}) hoặc bảng con – đề xuất jsonb cho gọn.

### inquiry_notes
`id`, `inquiry_id`, `author_id`, `body`, `created_at`.

### provinces / districts / wards
`provinces(code PK, name, slug_unaccent, sort_order, is_active)`; `districts(code PK, province_code FK, name, slug_unaccent, is_active)`; `wards(code PK, province_code FK, district_code FK null, name, slug_unaccent, is_active)`.
`inquiries` lưu bản chụp `district_code` + `district_name` (CHECK: có mã thì phải có tên), giống tỉnh và phường/xã.
Dữ liệu (D-050, chủ chọn): danh mục **cũ 63 tỉnh/thành – 696 quận/huyện – 10.035 phường/xã** (trước 01/07/2025), file `prisma/seed/locations/dvhc-63-tinh.json`, nguồn ThangLeQuoc/vietnamese-provinces-database v2.4.0 (MIT). Nhập/cập nhật: `npm run db:seed:locations` (chạy lại được, không xóa mục cũ).

### shipping_rules
`id`, `province_code` FK, `shipping_category`, `support` ShippingSupport, `note`, `updated_by`, `updated_at`. Unique `(province_code, shipping_category)`. Không có dòng = coi là `CONTACT`.

### landing_sections
`id`, `key` (unique: `hero`, `about`, `butcher_service`, `origin_process`, `packaging`, `reasons`, `gallery`, `faq`, `order_form`), `title`, `content` jsonb (validate theo Zod schema của từng key), `is_visible`, `sort_order`, `updated_by`, `updated_at`.

### faqs
`id`, `question`, `answer` (Markdown an toàn), `product_id` (null = FAQ chung), `sort_order`, `status` ContentStatus, `updated_at`.

### pages
`id`, `slug` unique, `title`, `body` (Markdown), `status`, `requires_owner_confirmation` bool, `owner_confirmed_at`, `published_at`, `updated_at`.

### articles
`id`, `slug` unique, `title`, `excerpt`, `body`, `cover_media_id`, `status`, `author_name`, `sources` (text – nguồn tham khảo bắt buộc khi có dữ kiện), `published_at`, `updated_at`.

### seo_metadata
`id`, `path` unique (vd `/`, `/san-pham/ga-dong-tao-u-muoi`), `title`, `description`, `canonical`, `og_image_media_id`, `noindex` bool, `updated_at`.

### redirects
`id`, `from_path` unique, `to_path`, `status_code` (301/308), `is_active`.

### site_settings
`key` PK, `value` jsonb, `is_confirmed` bool, `updated_by`, `updated_at`.
Khóa dự kiến: `brand_name`, `logo_media_id`, `hotline`, `zalo_url`, `email`, `address`, `working_hours`, `service_area`, `social_links`, `legal_info` (tên DN, MST, giấy phép…), `google_business_profile_url`, `ga4_id`, `gtm_id`, `meta_pixel_id`, `gsc_verification`, `notification_channels`, `form_quantity_limits`, `turnstile_enabled`.
Mọi khóa mặc định **rỗng** khi seed.

### audit_logs
`id`, `actor_id` (null = hệ thống), `action` (vd `inquiry.status_changed`, `product.price_updated`), `entity_type`, `entity_id`, `before` jsonb, `after` jsonb (đã che dữ liệu nhạy cảm), `ip_hash`, `created_at`. Chỉ insert; không có UI xóa.

### notification_outbox
`id`, `channel` (EMAIL/TELEGRAM), `payload` jsonb (không chứa địa chỉ đầy đủ – chỉ mã, sản phẩm, link Admin), `status` (PENDING/SENT/FAILED), `attempts`, `last_error`, `next_attempt_at`, `created_at`.

### rate_limit_buckets
`key` PK (vd `inq:ip:{hash}`), `count`, `window_start`. Dọn dẹp định kỳ.

## 5. Transaction

| Nghiệp vụ | Phạm vi transaction |
|---|---|
| Tạo inquiry | customers upsert + inquiries + inquiry_items + status_history + inquiry_processing + notification_outbox |
| Đổi trạng thái | kiểm tra state machine với `SELECT ... FOR UPDATE` + update inquiries + insert history + audit |
| Cập nhật sơ chế | update inquiry_processing + audit (+ kiểm tra điều kiện chuyển PACKING) |
| Sửa giá sản phẩm | update products + audit (không ảnh hưởng snapshot cũ) |

## 6. Seed

- `roles`: 4 vai trò.
- `products`: **đúng 4 sản phẩm** (tên, slug, kind, shipping_category, `price = null`, `is_published = false`). Mô tả để trống cho chủ kinh doanh nhập.
- `landing_sections`: khung rỗng `is_visible=false` trừ hero/sản phẩm/làm thịt hộ/form (với nội dung nghiệp vụ đã chốt).
- `faqs`: chỉ các câu trả lời suy ra **trực tiếp** từ nghiệp vụ đã chốt (vd "Làm thịt hộ có mất phí không? – Miễn phí."), trạng thái `DRAFT` để chủ duyệt.
- `provinces/wards`: import từ nguồn được duyệt.
- User OWNER đầu tiên: tạo qua script CLI `npm run admin:create` (nhập mật khẩu tương tác, không nằm trong seed/repo).
- Test CI: quét toàn repo + seed + nội dung DB build không chứa "kê gà"/"ke ga" (không phân biệt hoa thường, có/không dấu).

## 7. Lưu giữ dữ liệu

Thời hạn lưu dữ liệu khách hàng (vd 24 tháng rồi ẩn danh) `[CẦN XÁC NHẬN]` – liên quan quy định bảo vệ dữ liệu cá nhân.
