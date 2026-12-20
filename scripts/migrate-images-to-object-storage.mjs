import { PrismaClient } from "@prisma/client";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

const bucket = process.env.NEON_OBJECT_STORAGE_BUCKET || "uploads";
const required = ["AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_ENDPOINT_URL_S3", "AWS_REGION"];
for (const name of required) {
  if (!process.env[name]) {
    console.error(`Missing ${name}. Run with Neon object-storage env vars loaded.`);
    process.exit(1);
  }
}
if (!process.env.DATABASE_URL) {
  console.error("Missing DATABASE_URL.");
  process.exit(1);
}

const prisma = new PrismaClient();
const files = new Files({ adapter: neon({ bucket }) });

function extForMime(mimeType, keyOrName = "") {
  const ext = path.extname(keyOrName).toLowerCase();
  if (ext) return ext;
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  if (mimeType === "image/avif") return ".avif";
  return ".jpg";
}

async function ensureObject(key, bytes, contentType) {
  const exists = await files.exists(key).catch(() => false);
  if (!exists) {
    await files.upload(key, bytes, { contentType });
    return "uploaded";
  }
  return "exists";
}

async function migrateSiteImages() {
  const rows = await prisma.siteImage.findMany({
    select: { id: true, key: true, data: true, mimeType: true, size: true },
  });
  let uploaded = 0;
  let skipped = 0;
  let missing = 0;

  for (const row of rows) {
    if (row.key) {
      const exists = await files.exists(row.key).catch(() => false);
      if (exists) { skipped++; continue; }
      if (row.data) {
        const bytes = Buffer.from(row.data);
        await files.upload(row.key, bytes, { contentType: row.mimeType || "application/octet-stream" });
        uploaded++;
        continue;
      }
      missing++;
      continue;
    }

    if (!row.data) { missing++; continue; }
    const key = `site/legacy/${row.id}-${randomUUID()}${extForMime(row.mimeType)}`;
    const bytes = Buffer.from(row.data);
    const status = await ensureObject(key, bytes, row.mimeType || "application/octet-stream");
    await prisma.siteImage.update({ where: { id: row.id }, data: { key, bucket, size: row.size || bytes.byteLength } });
    if (status === "uploaded") uploaded++; else skipped++;
  }

  return { total: rows.length, uploaded, skipped, missing };
}

function keyFromLocalProductUrl(url) {
  if (!url || !url.startsWith("/uploads/")) return null;
  const key = url.slice("/uploads/".length);
  if (!key || key.includes("..")) return null;
  return key;
}

async function migrateProductImages() {
  const products = await prisma.product.findMany({
    select: { id: true, imageUrl: true },
  });
  let uploaded = 0;
  let skipped = 0;
  let missing = 0;

  for (const p of products) {
    const key = keyFromLocalProductUrl(p.imageUrl);
    if (!key) { skipped++; continue; }
    const exists = await files.exists(key).catch(() => false);
    if (exists) { skipped++; continue; }

    const localPath = path.join(process.cwd(), "data", "uploads", key);
    try {
      const bytes = await readFile(localPath);
      const mime = key.endsWith(".png") ? "image/png" : key.endsWith(".webp") ? "image/webp" : key.endsWith(".avif") ? "image/avif" : "image/jpeg";
      await files.upload(key, bytes, { contentType: mime });
      uploaded++;
    } catch {
      missing++;
      console.warn(`Missing local/product object for product ${p.id}: ${key}`);
    }
  }
  return { total: products.length, uploaded, skipped, missing };
}

try {
  const site = await migrateSiteImages();
  const products = await migrateProductImages();
  console.log(JSON.stringify({ bucket, siteImages: site, productImages: products }, null, 2));
} finally {
  await prisma.$disconnect();
}
