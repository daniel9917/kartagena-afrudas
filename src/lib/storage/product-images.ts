import path from "node:path";
import {
  UPLOADS_BUCKET,
  deleteObject,
  isObjectStorageConfigured,
  makeObjectKey,
  putObject,
} from "@/lib/storage/object-storage";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export function productImageProxyUrl(key: string) {
  return `/uploads/${key}`;
}

export function keyFromProductImageUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.startsWith("/uploads/")) {
    const key = value.slice("/uploads/".length);
    return key && !key.includes("..") ? key : null;
  }
  return null;
}

export async function saveProductImage(file: File, productId: string): Promise<string | null> {
  if (!file || file.size === 0) return null;
  if (!ALLOWED.has(file.type)) {
    throw new Error("La imagen debe ser JPG, PNG, WEBP o AVIF.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("La imagen debe pesar máximo 5 MB.");
  }
  if (!isObjectStorageConfigured()) {
    throw new Error("Object storage no está configurado. Configura las variables AWS_* de Neon Object Storage.");
  }

  const ext = path.extname(file.name).toLowerCase() || (file.type === "image/png" ? ".png" : file.type === "image/webp" ? ".webp" : file.type === "image/avif" ? ".avif" : ".jpg");
  const key = makeObjectKey(`products/${productId}`, `image${ext}`, file.type);
  const bytes = Buffer.from(await file.arrayBuffer());
  await putObject({ key, body: bytes, contentType: file.type });
  return productImageProxyUrl(key);
}

export async function deleteStoredObjectByUrl(url: string | null | undefined) {
  const key = keyFromProductImageUrl(url);
  if (!key) return;
  await deleteObject(key);
}

export function isStorageBackedProductImage(url: string | null | undefined) {
  return Boolean(keyFromProductImageUrl(url));
}
