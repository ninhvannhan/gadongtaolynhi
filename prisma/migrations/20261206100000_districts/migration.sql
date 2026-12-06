-- AlterTable
ALTER TABLE "inquiries" ADD COLUMN     "district_code" TEXT,
ADD COLUMN     "district_name" TEXT;

-- AlterTable
ALTER TABLE "wards" ADD COLUMN     "district_code" TEXT;

-- CreateTable
CREATE TABLE "districts" (
    "code" TEXT NOT NULL,
    "province_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug_unaccent" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "districts_pkey" PRIMARY KEY ("code")
);

-- CreateIndex
CREATE INDEX "districts_province_code_idx" ON "districts"("province_code");

-- CreateIndex
CREATE INDEX "wards_district_code_idx" ON "wards"("district_code");

-- AddForeignKey
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_district_code_fkey" FOREIGN KEY ("district_code") REFERENCES "districts"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "districts" ADD CONSTRAINT "districts_province_code_fkey" FOREIGN KEY ("province_code") REFERENCES "provinces"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wards" ADD CONSTRAINT "wards_district_code_fkey" FOREIGN KEY ("district_code") REFERENCES "districts"("code") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Có quận/huyện thì phải có tên chụp lại lúc gửi (như province_name).
ALTER TABLE "inquiries" ADD CONSTRAINT "inquiries_district_snapshot_chk" CHECK ("district_code" IS NULL OR "district_name" IS NOT NULL);
