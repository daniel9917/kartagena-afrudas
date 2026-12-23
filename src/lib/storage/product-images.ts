import path from "node:path";
import {
  deleteObject,
  isObjectStorageConfigured,
  makeObjectKey,
  putObject,
} from "@/lib/storage/object-storage";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PRODUCT_IMAGES = 5;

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

function imageExt(file: File) {
  return (
    path.extname(file.name).toLowerCase() ||
    (file.type === "image/png"
      ? ".png"
      : file.type === "image/webp"
        ? ".webp"
        : file.type === "image/avif"
          ? ".avif"
          : ".jpg")
  );
}

function validateImageFile(file: File) {
  if (!ALLOWED.has(file.type)) {
    throw new Error("La imagen debe ser JPG, PNG, WEBP o AVIF.");
  }
  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    throw new Error(`La imagen "${file.name}" pesa ${sizeMb} MB. El límite es 5 MB.`);
  }
}

export async function saveProductImage(file: File, productId: string): Promise<string | null> {
  if (!file || file.size === 0) return null;
  validateImageFile(file);
  if (!isObjectStorageConfigured()) {
    throw new Error("Object storage no está configurado. Configura las variables AWS_* de Neon Object Storage.");
  }

  const key = makeObjectKey(`products/${productId}`, `image${imageExt(file)}`, file.type);
  const bytes = Buffer.from(await file.arrayBuffer());
  await putObject({ key, body: bytes, contentType: file.type });
  return productImageProxyUrl(key);
}

export async function saveProductImages(files: File[], productId: string): Promise<string[]> {
  const selected = files.filter((file) => file instanceof File && file.size > 0);
  if (selected.length === 0) return [];
  if (selected.length > MAX_PRODUCT_IMAGES) {
    throw new Error(`Puedes subir máximo ${MAX_PRODUCT_IMAGES} imágenes por producto.`);
  }
  if (!isObjectStorageConfigured()) {
    throw new Error("Object storage no está configurado. Configura las variables AWS_* de Neon Object Storage.");
  }

  const urls: string[] = [];
  try {
    for (const file of selected) {
      validateImageFile(file);
      const key = makeObjectKey(`products/${productId}`, `image${imageExt(file)}`, file.type);
      const bytes = Buffer.from(await file.arrayBuffer());
      await putObject({ key, body: bytes, contentType: file.type });
      urls.push(productImageProxyUrl(key));
    }
    return urls;
  } catch (error) {
    await Promise.all(urls.map((url) => deleteStoredObjectByUrl(url).catch(() => {})));
    throw error;
  }
}

export async function deleteStoredObjectByUrl(url: string | null | undefined) {
  const key = keyFromProductImageUrl(url);
  if (!key) return;
  await deleteObject(key);
}

export function isStorageBackedProductImage(url: string | null | undefined) {
  return Boolean(keyFromProductImageUrl(url));
}
