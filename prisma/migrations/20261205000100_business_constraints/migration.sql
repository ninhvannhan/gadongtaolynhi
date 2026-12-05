-- =============================================================================
-- Ràng buộc nghiệp vụ ở tầng database (D-007).
-- Prisma chưa khai báo được CHECK / partial index / trigger nên viết SQL tay.
-- Mọi quy tắc ở đây cũng được kiểm tra ở tầng ứng dụng (src/modules/**/domain).
-- =============================================================================

-- ---------------------------------------------------------------- users
ALTER TABLE "users"
  ADD CONSTRAINT "users_email_lowercase_chk" CHECK ("email" = lower("email")),
  ADD CONSTRAINT "users_failed_login_count_chk" CHECK ("failed_login_count" >= 0);

-- ---------------------------------------------------------------- products
ALTER TABLE "products"
  ADD CONSTRAINT "products_price_positive_chk" CHECK ("price" IS NULL OR "price" > 0),
  -- Không xuất bản sản phẩm chưa có giá (BR-P02)
  ADD CONSTRAINT "products_published_requires_price_chk" CHECK (NOT "is_published" OR "price" IS NOT NULL),
  -- Dịch vụ làm thịt hộ chỉ dành cho Gà Đông Tảo biếu sống (BR-B02)
  ADD CONSTRAINT "products_butcher_only_live_gift_chk"
    CHECK ("supports_butcher_service" = ("code" = 'GA_BIEU_SONG')),
  ADD CONSTRAINT "products_quantity_range_chk" CHECK ("min_quantity" >= 1 AND "max_quantity" >= "min_quantity"),
  ADD CONSTRAINT "products_slug_format_chk" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

-- Cho phép inquiry_items tham chiếu cặp (id, code) → product_code luôn khớp sản phẩm thật
CREATE UNIQUE INDEX "products_id_code_key" ON "products" ("id", "code");

-- ---------------------------------------------------------------- product_images
CREATE UNIQUE INDEX "product_images_one_primary_key" ON "product_images" ("product_id") WHERE "is_primary";

-- ---------------------------------------------------------------- customers
ALTER TABLE "customers"
  ADD CONSTRAINT "customers_phone_format_chk" CHECK ("phone" ~ '^0[0-9]{9}$');

-- ---------------------------------------------------------------- inquiries
ALTER TABLE "inquiries"
  ADD CONSTRAINT "inquiries_phone_format_chk" CHECK ("phone" ~ '^0[0-9]{9}$'),
  ADD CONSTRAINT "inquiries_code_format_chk" CHECK ("inquiry_code" ~ '^GDT-[0-9]{6}-[0-9A-HJKMNP-TV-Z]{4,6}$'),
  -- Hủy phải có lý do
  ADD CONSTRAINT "inquiries_cancel_reason_chk"
    CHECK ("status" <> 'CANCELLED' OR length(btrim(coalesce("cancelled_reason", ''))) > 0),
  -- Từ CONFIRMED trở đi phải đã xác nhận khả năng giao và có mốc ever_confirmed_at
  ADD CONSTRAINT "inquiries_confirmed_requires_delivery_check_chk"
    CHECK ("status" IN ('NEW', 'CONTACTING', 'CANCELLED') OR ("delivery_checked" AND "ever_confirmed_at" IS NOT NULL));

-- ---------------------------------------------------------------- inquiry_items
ALTER TABLE "inquiry_items"
  ADD CONSTRAINT "inquiry_items_quantity_chk" CHECK ("quantity" > 0),
  ADD CONSTRAINT "inquiry_items_unit_price_chk" CHECK ("unit_price_snapshot" IS NULL OR "unit_price_snapshot" > 0),
  -- Phí làm thịt hộ luôn bằng 0 (BR-B03)
  ADD CONSTRAINT "inquiry_items_service_fee_zero_chk" CHECK ("service_fee" = 0),
  -- Hình thức nhận: bắt buộc với gà biếu sống, cấm với sản phẩm khác (BR-B02)
  ADD CONSTRAINT "inquiry_items_service_type_chk" CHECK (
    ("product_code" = 'GA_BIEU_SONG' AND "service_type" IS NOT NULL)
    OR ("product_code" <> 'GA_BIEU_SONG' AND "service_type" IS NULL)
  ),
  -- Quy cách làm thịt hộ cố định (BR-B05).
  -- Dùng CASE + IS NOT DISTINCT FROM: CHECK trả NULL sẽ được Postgres coi là hợp lệ,
  -- nên mọi nhánh phải luôn ra true/false (đã có test hồi quy).
  ADD CONSTRAINT "inquiry_items_butcher_spec_chk" CHECK (
    CASE WHEN "service_type" IS NOT DISTINCT FROM 'BUTCHER'
      THEN "processing_type" IS NOT DISTINCT FROM 'CLEANED_RAW'
       AND "packaging_type" IS NOT DISTINCT FROM 'VACUUM_SEALED_WHOLE'
      ELSE "processing_type" IS NULL AND "packaging_type" IS NULL
    END
  ),
  ADD CONSTRAINT "inquiry_items_product_code_fkey"
    FOREIGN KEY ("product_id", "product_code") REFERENCES "products" ("id", "code")
    ON UPDATE RESTRICT ON DELETE RESTRICT;

-- ---------------------------------------------------------------- inquiry_processing
-- Chỉ dòng BUTCHER mới có bước sơ chế
CREATE FUNCTION "inquiry_processing_requires_butcher"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "inquiry_items" WHERE "id" = NEW."inquiry_item_id" AND "service_type" = 'BUTCHER'
  ) THEN
    RAISE EXCEPTION 'inquiry_processing chỉ áp dụng cho dòng làm thịt hộ (BUTCHER)'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "inquiry_processing_requires_butcher_trg"
  BEFORE INSERT OR UPDATE OF "inquiry_item_id" ON "inquiry_processing"
  FOR EACH ROW EXECUTE FUNCTION "inquiry_processing_requires_butcher"();

-- ---------------------------------------------------------------- append-only logs
-- Lịch sử trạng thái và audit log không được sửa (xóa vẫn cho phép để thực hiện
-- yêu cầu xóa dữ liệu cá nhân / chính sách lưu giữ).
CREATE FUNCTION "forbid_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Bảng % chỉ cho phép thêm mới, không cho phép sửa', TG_TABLE_NAME
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

CREATE TRIGGER "inquiry_status_histories_no_update_trg"
  BEFORE UPDATE ON "inquiry_status_histories" FOR EACH ROW EXECUTE FUNCTION "forbid_update"();
CREATE TRIGGER "audit_logs_no_update_trg"
  BEFORE UPDATE ON "audit_logs" FOR EACH ROW EXECUTE FUNCTION "forbid_update"();

-- ---------------------------------------------------------------- khác
ALTER TABLE "redirects"
  ADD CONSTRAINT "redirects_status_code_chk" CHECK ("status_code" IN (301, 308)),
  ADD CONSTRAINT "redirects_paths_chk" CHECK ("from_path" LIKE '/%' AND "from_path" <> "to_path");

ALTER TABLE "rate_limit_buckets"
  ADD CONSTRAINT "rate_limit_buckets_count_chk" CHECK ("count" >= 0);

ALTER TABLE "notification_outbox"
  ADD CONSTRAINT "notification_outbox_attempts_chk" CHECK ("attempts" >= 0);
