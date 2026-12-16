"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/guards";
import { readImageUpload } from "@/lib/admin/site-images";
import { LINES, type LineKey } from "@/lib/content";

export type PersonalizationActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string | undefined>;
};

function asString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function parseTags(value: string) {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of value.split(/[\n,]/)) {
    const tag = raw.trim().replace(/\s+/g, " ");
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  return tags;
}

function revalidatePersonalized() {
  revalidatePath("/");
  revalidatePath("/linea-creacion");
  revalidatePath("/linea-cuidado");
  revalidatePath("/nosotrxs");
  revalidatePath("/memoria-y-raiz");
  revalidatePath("/admin/personalizar");
}

async function replaceImage(tx: typeof prisma, existingImageId: string | null | undefined, file: FormDataEntryValue | null) {
  const upload = await readImageUpload(file);
  if (!upload) return { imageId: existingImageId ?? null, changed: false };
  const created = await tx.siteImage.create({ data: upload, select: { id: true } });
  if (existingImageId) {
    await tx.siteImage.delete({ where: { id: existingImageId } }).catch(() => undefined);
  }
  return { imageId: created.id, changed: true };
}

export async function updateHomeLineAction(
  line: LineKey,
  _prev: PersonalizationActionState | null,
  formData: FormData,
): Promise<PersonalizationActionState> {
  await requireAdmin();
  if (line !== "creacion" && line !== "cuidado") {
    return { ok: false, message: "Línea inválida." };
  }

  const description = asString(formData, "description");
  const tags = parseTags(asString(formData, "tags"));
  const imageAlt = asString(formData, "imageAlt") || `Imagen de ${LINES[line].title}`;
  const removeImage = asString(formData, "removeImage") === "on";
  const file = formData.get("image");

  const fieldErrors: Record<string, string | undefined> = {};
  if (description.length < 10) fieldErrors.description = "Escribe una descripción más completa.";
  if (tags.length === 0) fieldErrors.tags = "Agrega al menos una etiqueta.";
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Revisa los campos de la tarjeta.", fieldErrors };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.homeLineSetting.findUnique({
        where: { line },
        select: { imageId: true },
      });

      let imageId = existing?.imageId ?? null;
      if (removeImage) {
        if (existing?.imageId) {
          await tx.siteImage.delete({ where: { id: existing.imageId } }).catch(() => undefined);
        }
        imageId = null;
      } else {
        const replaced = await replaceImage(tx as unknown as typeof prisma, existing?.imageId, file);
        imageId = replaced.imageId;
      }

      await tx.homeLineSetting.upsert({
        where: { line },
        update: { description, tags, imageAlt, imageId },
        create: { line, description, tags, imageAlt, imageId },
      });
    });
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo guardar la tarjeta." };
  }

  revalidatePersonalized();
  return { ok: true, message: "Tarjeta actualizada." };
}

export async function createServiceAction(
  _prev: PersonalizationActionState | null,
  formData: FormData,
): Promise<PersonalizationActionState> {
  await requireAdmin();
  const title = asString(formData, "title");
  const shortDescription = asString(formData, "shortDescription");
  const imageAlt = asString(formData, "imageAlt") || title;
  const file = formData.get("image");

  const fieldErrors: Record<string, string | undefined> = {};
  if (title.length < 2) fieldErrors.title = "Escribe el nombre del servicio.";
  if (shortDescription.length < 10) fieldErrors.shortDescription = "Escribe una descripción corta más completa.";
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Revisa los campos del servicio.", fieldErrors };
  }

  try {
    await prisma.$transaction(async (tx) => {
      let imageId: string | null = null;
      const upload = await readImageUpload(file);
      if (upload) {
        const image = await tx.siteImage.create({ data: upload, select: { id: true } });
        imageId = image.id;
      }
      const last = await tx.service.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
      await tx.service.create({
        data: {
          title,
          shortDescription,
          imageAlt,
          imageId,
          sortOrder: (last?.sortOrder ?? 0) + 1,
        },
      });
    });
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo crear el servicio." };
  }

  revalidatePersonalized();
  return { ok: true, message: "Servicio creado." };
}

export async function deleteServiceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = asString(formData, "id");
  if (!id) return;
  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.service.findUnique({ where: { id }, select: { imageId: true } });
      if (!existing) return;
      await tx.service.delete({ where: { id } });
      if (existing.imageId) await tx.siteImage.delete({ where: { id: existing.imageId } }).catch(() => undefined);
    });
  } catch {
    // ignore missing/stale records
  }
  revalidatePersonalized();
}

export async function createTeamMemberAction(
  _prev: PersonalizationActionState | null,
  formData: FormData,
): Promise<PersonalizationActionState> {
  await requireAdmin();
  const name = asString(formData, "name");
  const role = asString(formData, "role");
  const aboutMe = asString(formData, "aboutMe");
  const imageAlt = asString(formData, "imageAlt") || `Retrato de ${name}`;
  const file = formData.get("image");

  const fieldErrors: Record<string, string | undefined> = {};
  if (name.length < 2) fieldErrors.name = "Escribe el nombre.";
  if (role.length < 2) fieldErrors.role = "Escribe el rol o nota.";
  if (aboutMe.length < 10) fieldErrors.aboutMe = "Escribe una descripción más completa.";
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Revisa los campos de la persona.", fieldErrors };
  }

  try {
    await prisma.$transaction(async (tx) => {
      let imageId: string | null = null;
      const upload = await readImageUpload(file);
      if (upload) {
        const image = await tx.siteImage.create({ data: upload, select: { id: true } });
        imageId = image.id;
      }
      const last = await tx.teamMember.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
      await tx.teamMember.create({
        data: { name, role, aboutMe, imageAlt, imageId, sortOrder: (last?.sortOrder ?? 0) + 1 },
      });
    });
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo crear la tarjeta." };
  }

  revalidatePersonalized();
  return { ok: true, message: "Persona agregada." };
}

export async function deleteTeamMemberAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = asString(formData, "id");
  if (!id) return;
  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.teamMember.findUnique({ where: { id }, select: { imageId: true } });
      if (!existing) return;
      await tx.teamMember.delete({ where: { id } });
      if (existing.imageId) await tx.siteImage.delete({ where: { id: existing.imageId } }).catch(() => undefined);
    });
  } catch {
    // ignore
  }
  revalidatePersonalized();
}

export async function updateMissionImageAction(
  _prev: PersonalizationActionState | null,
  formData: FormData,
): Promise<PersonalizationActionState> {
  await requireAdmin();
  const imageAlt = asString(formData, "imageAlt") || "Imagen de misión";
  const removeImage = asString(formData, "removeImage") === "on";
  const file = formData.get("image");

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.siteSetting.findUnique({
        where: { key: "memoria.misionImage" },
        select: { imageId: true },
      });
      let imageId = existing?.imageId ?? null;
      if (removeImage) {
        if (existing?.imageId) await tx.siteImage.delete({ where: { id: existing.imageId } }).catch(() => undefined);
        imageId = null;
      } else {
        const replaced = await replaceImage(tx as unknown as typeof prisma, existing?.imageId, file);
        imageId = replaced.imageId;
        if (!replaced.changed && !existing) {
          // nothing uploaded and no record
        }
      }
      await tx.siteSetting.upsert({
        where: { key: "memoria.misionImage" },
        update: { imageId, imageAlt },
        create: { key: "memoria.misionImage", imageId, imageAlt },
      });
    });
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo actualizar la imagen." };
  }

  revalidatePersonalized();
  return { ok: true, message: "Imagen de misión actualizada." };
}
