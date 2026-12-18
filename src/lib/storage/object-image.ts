import { prisma } from "@/lib/db";
import {
  deleteObject,
  isObjectStorageConfigured,
  makeObjectKey,
  putObject,
  UPLOADS_BUCKET,
} from "@/lib/storage/object-storage";

export const MAX_SITE_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export function siteImageUrl(id: string | null | undefined) {
  return id ? `/api/site-images/${id}` : null;
}

export async function readImageUpload(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) return null;
  if (!ALLOWED.has(file.type)) {
    throw new Error("La imagen debe ser JPG, PNG, WEBP o AVIF.");
  }
  if (file.size > MAX_SITE_IMAGE_BYTES) {
    throw new Error("La imagen debe pesar máximo 5 MB.");
  }
  const data = Buffer.from(await file.arrayBuffer());
  return { data, mimeType: file.type, size: file.size, name: file.name || "image" };
}

type DbLike = Pick<typeof prisma, "siteImage">;

export async function createStoredSiteImage(
  tx: DbLike,
  file: FormDataEntryValue | null,
  prefix: string,
): Promise<{ id: string; key: string } | null> {
  const upload = await readImageUpload(file);
  if (!upload) return null;
  if (!isObjectStorageConfigured()) {
    throw new Error("Object storage no está configurado. Configura las variables AWS_* de Neon Object Storage.");
  }
  const key = makeObjectKey(prefix, upload.name, upload.mimeType);
  await putObject({ key, body: upload.data, contentType: upload.mimeType });
  try {
    const created = await tx.siteImage.create({
      data: {
        bucket: UPLOADS_BUCKET,
        key,
        mimeType: upload.mimeType,
        size: upload.size,
      },
      select: { id: true, key: true },
    });
    return { id: created.id, key: created.key ?? key };
  } catch (error) {
    await deleteObject(key);
    throw error;
  }
}

export async function getSiteImageKey(tx: DbLike, id: string | null | undefined): Promise<string | null> {
  if (!id) return null;
  const row = await tx.siteImage.findUnique({ where: { id }, select: { key: true } });
  return row?.key ?? null;
}

export async function deleteStoredSiteImageRecord(tx: DbLike, id: string | null | undefined): Promise<string | null> {
  if (!id) return null;
  const old = await tx.siteImage.findUnique({ where: { id }, select: { key: true } });
  await tx.siteImage.delete({ where: { id } }).catch(() => undefined);
  return old?.key ?? null;
}

export async function replaceStoredSiteImage(
  tx: DbLike,
  existingImageId: string | null | undefined,
  file: FormDataEntryValue | null,
  prefix: string,
): Promise<{ imageId: string | null; changed: boolean; oldKey: string | null }> {
  const upload = await readImageUpload(file);
  if (!upload) return { imageId: existingImageId ?? null, changed: false, oldKey: null };
  if (!isObjectStorageConfigured()) {
    throw new Error("Object storage no está configurado. Configura las variables AWS_* de Neon Object Storage.");
  }
  const key = makeObjectKey(prefix, upload.name, upload.mimeType);
  await putObject({ key, body: upload.data, contentType: upload.mimeType });
  try {
    const created = await tx.siteImage.create({
      data: { bucket: UPLOADS_BUCKET, key, mimeType: upload.mimeType, size: upload.size },
      select: { id: true },
    });

    let oldKey: string | null = null;
    if (existingImageId) {
      oldKey = await deleteStoredSiteImageRecord(tx, existingImageId);
    }
    return { imageId: created.id, changed: true, oldKey };
  } catch (error) {
    await deleteObject(key);
    throw error;
  }
}
