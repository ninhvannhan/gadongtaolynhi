-- D-047: nhiều loại/giá mỗi sản phẩm. Sinh bằng prisma migrate diff + ràng buộc viết tay (D-007).

-- AlterTable
ALTER TABLE "inquiry_items" ADD COLUMN     "variant_id" UUID,
ADD COLUMN     "variant_name_snapshot" TEXT;

-- CreateTable
CREATE TABLE "product_variants" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "specification" TEXT,
    "price" BIGINT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "product_variants_product_id_sort_order_idx" ON "product_variants"("product_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_product_id_name_key" ON "product_variants"("product_id", "name");

-- CreateIndex
CREATE INDEX "inquiry_items_variant_id_idx" ON "inquiry_items"("variant_id");

-- AddForeignKey
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inquiry_items" ADD CONSTRAINT "inquiry_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ---------------------------------------------------------------- ràng buộc nghiệp vụ
ALTER TABLE "product_variants"
  ADD CONSTRAINT "product_variants_price_positive_chk" CHECK ("price" > 0),
  ADD CONSTRAINT "product_variants_name_chk" CHECK (length(btrim("name")) BETWEEN 1 AND 80);

-- Loại của dòng yêu cầu phải thuộc đúng sản phẩm của dòng đó
CREATE UNIQUE INDEX "product_variants_id_product_key" ON "product_variants" ("id", "product_id");
ALTER TABLE "inquiry_items"
  ADD CONSTRAINT "inquiry_items_variant_product_fkey"
    FOREIGN KEY ("variant_id", "product_id") REFERENCES "product_variants" ("id", "product_id")
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  ADD CONSTRAINT "inquiry_items_variant_snapshot_chk"
    CHECK ("variant_id" IS NULL OR "variant_name_snapshot" IS NOT NULL);

-- ---------------------------------------------------------------- chuyển dữ liệu
-- Sản phẩm đã có giá → 1 loại "Mặc định" cùng giá, để không mất giá đang dùng (chủ đổi tên/giá trong Admin).
INSERT INTO "product_variants" ("id", "product_id", "name", "price", "updated_at")
SELECT gen_random_uuid(), "id", 'Mặc định', "price", CURRENT_TIMESTAMP FROM "products" WHERE "price" IS NOT NULL;
