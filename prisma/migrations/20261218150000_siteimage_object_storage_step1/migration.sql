-- Step 1 (safe): make SiteImage compatible with object storage while keeping legacy bytes.
ALTER TABLE "SiteImage"
  ADD COLUMN IF NOT EXISTS "bucket" TEXT NOT NULL DEFAULT 'uploads',
  ADD COLUMN IF NOT EXISTS "key" TEXT,
  ALTER COLUMN "data" DROP NOT NULL;

CREATE INDEX IF NOT EXISTS "SiteImage_key_idx" ON "SiteImage"("key");
