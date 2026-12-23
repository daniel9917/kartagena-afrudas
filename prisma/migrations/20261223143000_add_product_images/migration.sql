-- CreateTable
CREATE TABLE "ProductImage" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "alt" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProductImage_productId_sortOrder_idx" ON "ProductImage"("productId", "sortOrder");

-- AddForeignKey
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill existing primary product images (idempotent)
INSERT INTO "ProductImage" ("id", "productId", "url", "alt", "sortOrder", "createdAt")
SELECT
    'legacy_' || "id",
    "id",
    "imageUrl",
    COALESCE("imageAlt", ''),
    0,
    CURRENT_TIMESTAMP
FROM "Product"
WHERE "imageUrl" IS NOT NULL
  AND BTRIM("imageUrl") <> ''
  AND NOT EXISTS (
    SELECT 1 FROM "ProductImage" pi WHERE pi."productId" = "Product"."id"
  );
