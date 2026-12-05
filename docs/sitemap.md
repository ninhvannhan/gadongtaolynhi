# Sitemap & Cấu trúc trang

> Phase 0 – DRAFT

## 1. Public

```
/                                   Landing Page chính (long-form, 12 section)
├── #san-pham                       anchor: Danh mục sản phẩm
├── #gioi-thieu                     anchor: Giới thiệu
├── #lam-thit-ho                    anchor: Dịch vụ làm thịt hộ miễn phí
├── #quy-trinh                      anchor: Nguồn gốc & quy trình
├── #dong-goi                       anchor: Đóng gói & bảo quản
├── #hinh-anh                       anchor: Hình ảnh thực tế
├── #hoi-dap                        anchor: FAQ
├── #dat-hang                       anchor: Form đặt hàng
└── #lien-he                        anchor: Footer/Liên hệ

/san-pham/ga-dong-tao-u-muoi        Trang sản phẩm (SEO)
/san-pham/ga-dong-tao-bieu-song     Trang sản phẩm (SEO) – 2 hình thức nhận
/san-pham/chan-ga-dong-tao-u-muoi   Trang sản phẩm (SEO)
/san-pham/chan-ga-dong-tao-tuoi     Trang sản phẩm (SEO)

/gioi-thieu                         Nội dung
/nguon-goc-ga-dong-tao              Nội dung (chỉ xuất bản khi nguồn gốc đã xác minh)
/quy-trinh-so-che                   Nội dung
/bao-quan-ga-dong-tao               Nội dung (chỉ xuất bản khi thông tin bảo quản đã xác nhận)
/lien-he                            Nội dung + CTA
/tin-tuc                            Danh sách bài viết (khi được phê duyệt)
/tin-tuc/[slug]                     Chi tiết bài viết

/chinh-sach-bao-mat                 Chính sách (đề xuất – cần cho form thu dữ liệu cá nhân)
/chinh-sach-van-chuyen              Chính sách (đề xuất)
/chinh-sach-doi-tra                 Chính sách (đề xuất, nếu có)

/cam-on                             Trang cảm ơn sau gửi form (noindex)

/sitemap.xml                        Sinh động từ DB (chỉ trang đã xuất bản)
/robots.txt                         Sinh động theo môi trường (staging: Disallow all)
```

> Ghi chú: `/san-pham` (không slug) **không** là trang riêng → 301 về `/#san-pham`. Các trang chính sách là đề xuất bổ sung ngoài danh sách brief, cần chủ kinh doanh duyệt (D-010).

## 2. Admin (không index, chặn trong robots, yêu cầu đăng nhập)

```
/admin/dang-nhap
/admin                              Dashboard (thẻ số + báo cáo nhanh)
/admin/yeu-cau                      Danh sách inquiry
/admin/yeu-cau/[code]               Chi tiết, đổi trạng thái, sơ chế, lịch sử
/admin/san-pham                     4 sản phẩm
/admin/san-pham/[id]                Sửa sản phẩm
/admin/noi-dung                     Section landing, banner
/admin/noi-dung/faq
/admin/noi-dung/trang               Trang nội dung + chính sách
/admin/noi-dung/bai-viet            (khi được phê duyệt)
/admin/thu-vien-anh
/admin/seo                          Metadata theo trang, redirect 301
/admin/van-chuyen                   Vùng giao × nhóm vận chuyển
/admin/bao-cao
/admin/nguoi-dung
/admin/cai-dat                      Thông tin doanh nghiệp, liên hệ, tracking IDs, thông báo
/admin/nhat-ky                      Audit log (OWNER/ADMIN)
```

## 3. API (xem `api-specification.md`)

```
POST /api/inquiries
GET  /api/locations/provinces
GET  /api/locations/provinces/[code]/wards
GET  /api/health
Admin: Server Actions (+ một số Route Handler /api/admin/* cho export CSV, upload ảnh)
```

## 4. Chiến lược render

| Trang | Render | Làm mới |
|---|---|---|
| `/` | Static + revalidate theo tag | Admin lưu nội dung → `revalidateTag` |
| `/san-pham/[slug]` | SSG `generateStaticParams` (4 slug) | tag `product:{slug}` |
| Trang nội dung | SSG | tag `page:{slug}` |
| `/tin-tuc/[slug]` | SSG + dynamicParams | tag `article:{slug}` |
| `/cam-on` | Dynamic, noindex | — |
| `/admin/**` | Dynamic, no-store | — |
| `sitemap.xml`, `robots.txt` | Route động, cache ngắn | — |

## 5. Liên kết nội bộ

- Card sản phẩm (landing) → trang sản phẩm; trang sản phẩm → 3 sản phẩm còn lại + `/quy-trinh-so-che` + `/bao-quan-ga-dong-tao`.
- Section làm thịt hộ → `/quy-trinh-so-che`, `/san-pham/ga-dong-tao-bieu-song`.
- Bài viết → trang sản phẩm liên quan.
- Breadcrumb trên mọi trang con: `Trang chủ › Sản phẩm › {Tên}`.
