import { prisma } from "@/lib/db";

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
  return { data, mimeType: file.type, size: file.size };
}

export async function deleteSiteImage(id: string | null | undefined) {
  if (!id) return;
  await prisma.siteImage.delete({ where: { id } }).catch(() => undefined);
}
