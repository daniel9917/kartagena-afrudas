"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { prisma } from "@/lib/db";
import { requireAdmin, requireAdminOrMod } from "@/lib/auth/guards";
import {
  MAX_SERVICE_IMAGES,
  MAX_SERVICE_VIDEOS,
  deleteStoredObjectByUrl,
  parseVideoUrl,
  saveServiceImages,
  saveServiceVideo,
} from "@/lib/storage/service-media";

export type ServiceActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string | undefined>;
};

function asString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function parseServiceForm(formData: FormData) {
  const title = asString(formData, "title");
  const shortDescription = asString(formData, "shortDescription");
  const imageAlt = asString(formData, "imageAlt") || title;
  const imageFiles = formData.getAll("images").filter((v): v is File => v instanceof File && v.size > 0);
  return { title, shortDescription, imageAlt, imageFiles };
}

function validate(input: { title: string; shortDescription: string }) {
  const fieldErrors: Record<string, string | undefined> = {};
  if (input.title.length < 2) fieldErrors.title = "Escribe el nombre del servicio.";
  if (input.shortDescription.length < 10) fieldErrors.shortDescription = "Escribe una descripción corta más completa.";
  return fieldErrors;
}

function revalidateServices() {
  revalidatePath("/linea-cuidado");
  revalidatePath("/admin/services");
  revalidatePath("/");
}

async function syncServiceCover(tx: any, serviceId: string) {
  const first = await tx.serviceImage.findFirst({
    where: { serviceId },
    orderBy: { sortOrder: "asc" },
    select: { url: true, alt: true },
  });
  const service = await tx.service.findUnique({ where: { id: serviceId }, select: { imageAlt: true, title: true, imageId: true } });
  // Keep legacy imageId as null when gallery images exist; preserve if no gallery and legacy exists.
  await tx.service.update({
    where: { id: serviceId },
    data: {
      imageId: first ? null : (service?.imageId ?? null),
      imageAlt: first?.alt || service?.imageAlt || service?.title || "",
    },
  });
  return first;
}

export async function createServiceAction(
  _prev: ServiceActionState | null,
  formData: FormData,
): Promise<ServiceActionState> {
  await requireAdminOrMod();
  const parsed = parseServiceForm(formData);
  const fieldErrors = validate(parsed);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Revisa los campos del servicio.", fieldErrors };
  }
  if (parsed.imageFiles.length > MAX_SERVICE_IMAGES) {
    return { ok: false, message: `Puedes subir máximo ${MAX_SERVICE_IMAGES} imágenes.`, fieldErrors: { image: `Máximo ${MAX_SERVICE_IMAGES} imágenes.` } };
  }

  const serviceId = crypto.randomUUID();
  let imageUrls: string[] = [];
  try {
    imageUrls = await saveServiceImages(parsed.imageFiles, serviceId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudieron guardar las imágenes.";
    return { ok: false, message, fieldErrors: { image: message } };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const last = await tx.service.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
      await tx.service.create({
        data: {
          id: serviceId,
          title: parsed.title,
          shortDescription: parsed.shortDescription,
          imageAlt: parsed.imageAlt,
          sortOrder: (last?.sortOrder ?? 0) + 1,
          images: imageUrls.length > 0 ? {
            create: imageUrls.map((url, index) => ({ url, alt: parsed.imageAlt, sortOrder: index })),
          } : undefined,
        },
      });
    });
  } catch (error) {
    await Promise.all(imageUrls.map((url) => deleteStoredObjectByUrl(url).catch(() => {})));
    if (isRedirectError(error)) throw error;
    return { ok: false, message: "No se pudo crear el servicio." };
  }

  revalidateServices();
  redirect(`/admin/services/${serviceId}`);
}

export async function updateServiceAction(
  serviceId: string,
  _prev: ServiceActionState | null,
  formData: FormData,
): Promise<ServiceActionState> {
  await requireAdminOrMod();
  const parsed = parseServiceForm(formData);
  const fieldErrors = validate(parsed);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Revisa los campos del servicio.", fieldErrors };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.service.findUnique({ where: { id: serviceId }, select: { id: true } });
      if (!existing) throw new Error("El servicio ya no existe.");
      await tx.service.update({
        where: { id: serviceId },
        data: {
          title: parsed.title,
          shortDescription: parsed.shortDescription,
          imageAlt: parsed.imageAlt,
        },
      });
      await syncServiceCover(tx, serviceId);
    });
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo actualizar el servicio." };
  }

  revalidateServices();
  return { ok: true, message: "Servicio actualizado." };
}

export async function deleteServiceAction(serviceId: string): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  if (!serviceId) return { ok: false, message: "Servicio inválido." };

  const service = await prisma.service.findUnique({
    where: { id: serviceId },
    select: { id: true, imageId: true, images: { select: { url: true } }, videos: { select: { url: true, kind: true } } },
  });
  if (!service) return { ok: false, message: "El servicio ya no existe." };

  try {
    await prisma.$transaction(async (tx) => {
      await tx.service.delete({ where: { id: serviceId } });
      if (service.imageId) await tx.siteImage.delete({ where: { id: service.imageId } }).catch(() => undefined);
    });
  } catch {
    return { ok: false, message: "No se pudo eliminar el servicio." };
  }

  const urls = new Set<string>();
  for (const image of service.images) urls.add(image.url);
  for (const video of service.videos) if (video.kind === "upload") urls.add(video.url);
  await Promise.all([...urls].map((url) => deleteStoredObjectByUrl(url).catch(() => {})));

  revalidateServices();
  return { ok: true, message: "Servicio eliminado." };
}

export async function addServiceImagesAction(
  serviceId: string,
  _prev: ServiceActionState | null,
  formData: FormData,
): Promise<ServiceActionState> {
  await requireAdminOrMod();
  const service = await prisma.service.findUnique({
    where: { id: serviceId },
    select: { id: true, title: true, imageAlt: true, images: { select: { id: true } } },
  });
  if (!service) return { ok: false, message: "El servicio no existe." };

  const files = formData.getAll("images").filter((v): v is File => v instanceof File && v.size > 0);
  if (files.length === 0) return { ok: false, message: "Selecciona al menos una imagen." };
  const remaining = MAX_SERVICE_IMAGES - service.images.length;
  if (remaining <= 0) return { ok: false, message: `Este servicio ya tiene ${MAX_SERVICE_IMAGES} imágenes.` };
  if (files.length > remaining) return { ok: false, message: `Solo puedes agregar ${remaining} imagen(es) más. Máximo ${MAX_SERVICE_IMAGES}.` };

  let urls: string[] = [];
  try {
    urls = await saveServiceImages(files, serviceId);
    await prisma.$transaction(async (tx) => {
      const start = service.images.length;
      for (const [offset, url] of urls.entries()) {
        await tx.serviceImage.create({ data: { serviceId, url, alt: service.imageAlt || service.title, sortOrder: start + offset } });
      }
      await syncServiceCover(tx, serviceId);
    });
  } catch (error) {
    await Promise.all(urls.map((url) => deleteStoredObjectByUrl(url).catch(() => {})));
    return { ok: false, message: error instanceof Error ? error.message : "No se pudieron agregar las imágenes." };
  }

  revalidateServices();
  revalidatePath(`/admin/services/${serviceId}`);
  return { ok: true, message: urls.length === 1 ? "Imagen agregada." : "Imágenes agregadas." };
}

export async function deleteServiceImageAction(serviceId: string, imageId: string): Promise<ServiceActionState> {
  await requireAdminOrMod();
  const image = await prisma.serviceImage.findUnique({ where: { id: imageId }, select: { id: true, serviceId: true, url: true } });
  if (!image || image.serviceId !== serviceId) return { ok: false, message: "La imagen no existe." };
  try {
    await prisma.$transaction(async (tx) => {
      await tx.serviceImage.delete({ where: { id: imageId } });
      const remaining = await tx.serviceImage.findMany({ where: { serviceId }, orderBy: { sortOrder: "asc" }, select: { id: true } });
      for (const [index, row] of remaining.entries()) await tx.serviceImage.update({ where: { id: row.id }, data: { sortOrder: index } });
      await syncServiceCover(tx, serviceId);
    });
  } catch {
    return { ok: false, message: "No se pudo eliminar la imagen." };
  }
  await deleteStoredObjectByUrl(image.url).catch(() => {});
  revalidateServices();
  revalidatePath(`/admin/services/${serviceId}`);
  return { ok: true, message: "Imagen eliminada." };
}

export async function reorderServiceImagesAction(serviceId: string, orderedIds: string[]): Promise<ServiceActionState> {
  await requireAdminOrMod();
  const images = await prisma.serviceImage.findMany({ where: { serviceId }, select: { id: true } });
  const currentIds = images.map((i) => i.id);
  if (orderedIds.length !== currentIds.length || new Set(orderedIds).size !== currentIds.length || orderedIds.some((id) => !currentIds.includes(id))) {
    return { ok: false, message: "La lista de imágenes no es válida." };
  }
  try {
    await prisma.$transaction(async (tx) => {
      for (const [index, id] of orderedIds.entries()) await tx.serviceImage.update({ where: { id }, data: { sortOrder: index + 1000 } });
      for (const [index, id] of orderedIds.entries()) await tx.serviceImage.update({ where: { id }, data: { sortOrder: index } });
      await syncServiceCover(tx, serviceId);
    });
  } catch {
    return { ok: false, message: "No se pudo actualizar el orden." };
  }
  revalidateServices();
  revalidatePath(`/admin/services/${serviceId}`);
  return { ok: true, message: "Orden actualizado." };
}

export async function addServiceVideoAction(
  serviceId: string,
  _prev: ServiceActionState | null,
  formData: FormData,
): Promise<ServiceActionState> {
  await requireAdminOrMod();
  const service = await prisma.service.findUnique({ where: { id: serviceId }, select: { id: true, videos: { select: { id: true } } } });
  if (!service) return { ok: false, message: "El servicio no existe." };
  const remaining = MAX_SERVICE_VIDEOS - service.videos.length;
  if (remaining <= 0) return { ok: false, message: `Este servicio ya tiene ${MAX_SERVICE_VIDEOS} videos.` };

  const videoUrlInput = asString(formData, "videoUrl");
  const title = asString(formData, "videoTitle");
  const files = formData.getAll("video").filter((v): v is File => v instanceof File && v.size > 0);

  if (videoUrlInput) {
    const parsed = parseVideoUrl(videoUrlInput);
    if (!parsed) return { ok: false, message: "El enlace no es válido. Usa un enlace de YouTube o TikTok." };
    await prisma.serviceVideo.create({
      data: { serviceId, kind: parsed.kind, url: parsed.url, youtubeId: parsed.externalId, title, sortOrder: service.videos.length },
    });
    revalidateServices();
    revalidatePath(`/admin/services/${serviceId}`);
    return { ok: true, message: parsed.kind === "tiktok" ? "Video de TikTok agregado." : "Video de YouTube agregado." };
  }

  if (files.length === 0) return { ok: false, message: "Selecciona un video o pega un enlace de YouTube/TikTok." };
  if (files.length > remaining) return { ok: false, message: `Solo puedes agregar ${remaining} video(s) más. Máximo ${MAX_SERVICE_VIDEOS}.` };

  const uploaded: string[] = [];
  try {
    for (const [offset, file] of files.entries()) {
      const url = await saveServiceVideo(file, serviceId);
      if (!url) continue;
      uploaded.push(url);
      await prisma.serviceVideo.create({
        data: {
          serviceId,
          kind: "upload",
          url,
          title: title || file.name.replace(/\.[^.]+$/, ""),
          sortOrder: service.videos.length + offset,
        },
      });
    }
  } catch (error) {
    // keep already-saved rows; cleanup unsaved uploaded url if any dangling is unlikely here
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo agregar el video." };
  }

  revalidateServices();
  revalidatePath(`/admin/services/${serviceId}`);
  return { ok: true, message: uploaded.length === 1 ? "Video agregado." : "Videos agregados." };
}

export async function deleteServiceVideoAction(serviceId: string, videoId: string): Promise<ServiceActionState> {
  await requireAdminOrMod();
  const video = await prisma.serviceVideo.findUnique({ where: { id: videoId }, select: { id: true, serviceId: true, kind: true, url: true } });
  if (!video || video.serviceId !== serviceId) return { ok: false, message: "El video no existe." };
  try {
    await prisma.$transaction(async (tx) => {
      await tx.serviceVideo.delete({ where: { id: videoId } });
      const remaining = await tx.serviceVideo.findMany({ where: { serviceId }, orderBy: { sortOrder: "asc" }, select: { id: true } });
      for (const [index, row] of remaining.entries()) await tx.serviceVideo.update({ where: { id: row.id }, data: { sortOrder: index } });
    });
  } catch {
    return { ok: false, message: "No se pudo eliminar el video." };
  }
  if (video.kind === "upload") await deleteStoredObjectByUrl(video.url).catch(() => {});
  revalidateServices();
  revalidatePath(`/admin/services/${serviceId}`);
  return { ok: true, message: "Video eliminado." };
}

export async function reorderServiceVideosAction(serviceId: string, orderedIds: string[]): Promise<ServiceActionState> {
  await requireAdminOrMod();
  const videos = await prisma.serviceVideo.findMany({ where: { serviceId }, select: { id: true } });
  const currentIds = videos.map((v) => v.id);
  if (orderedIds.length !== currentIds.length || new Set(orderedIds).size !== currentIds.length || orderedIds.some((id) => !currentIds.includes(id))) {
    return { ok: false, message: "La lista de videos no es válida." };
  }
  try {
    await prisma.$transaction(async (tx) => {
      for (const [index, id] of orderedIds.entries()) await tx.serviceVideo.update({ where: { id }, data: { sortOrder: index + 1000 } });
      for (const [index, id] of orderedIds.entries()) await tx.serviceVideo.update({ where: { id }, data: { sortOrder: index } });
    });
  } catch {
    return { ok: false, message: "No se pudo actualizar el orden." };
  }
  revalidateServices();
  revalidatePath(`/admin/services/${serviceId}`);
  return { ok: true, message: "Orden actualizado." };
}
