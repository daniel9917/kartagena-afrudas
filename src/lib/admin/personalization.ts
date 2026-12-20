"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/guards";
import {
  createStoredSiteImage,
  deleteStoredSiteImageRecord,
  replaceStoredSiteImage,
} from "@/lib/admin/site-images";
import { LINES, NOSOTRXS, type LineKey } from "@/lib/content";
import { deleteObject } from "@/lib/storage/object-storage";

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

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

async function replaceImage(
  tx: Tx,
  existingImageId: string | null | undefined,
  file: FormDataEntryValue | null,
  prefix: string,
) {
  return replaceStoredSiteImage(tx as unknown as typeof prisma, existingImageId, file, prefix);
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

  let removedKey: string | null = null;
  let replacedOldKey: string | null = null;
  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.homeLineSetting.findUnique({
        where: { line },
        select: { imageId: true },
      });

      let imageId = existing?.imageId ?? null;
      if (removeImage) {
        if (existing?.imageId) removedKey = await deleteStoredSiteImageRecord(tx as unknown as typeof prisma, existing.imageId);
        imageId = null;
      } else {
        const replaced = await replaceImage(tx, existing?.imageId, file, `site/home/${line}`);
        imageId = replaced.imageId;
        replacedOldKey = replaced.oldKey;
      }

      await tx.homeLineSetting.upsert({
        where: { line },
        update: { description, tags, imageAlt, imageId },
        create: { line, description, tags, imageAlt, imageId },
      });
    });
    await deleteObject(removedKey);
    await deleteObject(replacedOldKey);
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
      const createdImage = await createStoredSiteImage(tx as unknown as typeof prisma, file, "site/services");
      if (createdImage) imageId = createdImage.id;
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

export async function updateServiceAction(
  id: string,
  _prev: PersonalizationActionState | null,
  formData: FormData,
): Promise<PersonalizationActionState> {
  await requireAdmin();
  const serviceId = id || asString(formData, "id");
  if (!serviceId) return { ok: false, message: "Servicio inválido." };

  const title = asString(formData, "title");
  const shortDescription = asString(formData, "shortDescription");
  const imageAlt = asString(formData, "imageAlt") || title;
  const removeImage = asString(formData, "removeImage") === "on";
  const file = formData.get("image");

  const fieldErrors: Record<string, string | undefined> = {};
  if (title.length < 2) fieldErrors.title = "Escribe el nombre del servicio.";
  if (shortDescription.length < 10) fieldErrors.shortDescription = "Escribe una descripción corta más completa.";
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Revisa los campos del servicio.", fieldErrors };
  }

  let removedKey: string | null = null;
  let replacedOldKey: string | null = null;
  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.service.findUnique({
        where: { id: serviceId },
        select: { imageId: true },
      });
      if (!existing) throw new Error("El servicio ya no existe.");

      let imageId = existing.imageId;
      if (removeImage) {
        if (existing.imageId) removedKey = await deleteStoredSiteImageRecord(tx as unknown as typeof prisma, existing.imageId);
        imageId = null;
      } else {
        const replaced = await replaceImage(tx, existing.imageId, file, "site/services");
        imageId = replaced.imageId;
        replacedOldKey = replaced.oldKey;
      }

      await tx.service.update({
        where: { id: serviceId },
        data: { title, shortDescription, imageAlt, imageId },
      });
    });
    await deleteObject(removedKey);
    await deleteObject(replacedOldKey);
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo actualizar el servicio." };
  }

  revalidatePersonalized();
  return { ok: true, message: "Servicio actualizado." };
}

export async function materializeDefaultServicesAction(): Promise<void> {
  await requireAdmin();
  try {
    await prisma.$transaction(async (tx) => {
      if ((await tx.service.count()) > 0) return;
      for (const [index, title] of LINES.cuidado.categories.entries()) {
        await tx.service.create({
          data: {
            title,
            shortDescription: "Consulta disponibilidad y detalles de esta sesión por canal directo.",
            imageAlt: title,
            sortOrder: index + 1,
          },
        });
      }
    });
  } catch {
    // Ignore concurrent materialization or stale defaults.
  }
  revalidatePersonalized();
}

export async function deleteServiceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = asString(formData, "id");
  if (!id) return;
  try {
    let keyToDelete: string | null = null;
    await prisma.$transaction(async (tx) => {
      const existing = await tx.service.findUnique({ where: { id }, select: { imageId: true } });
      if (!existing) return;
      if (existing.imageId) keyToDelete = await deleteStoredSiteImageRecord(tx as unknown as typeof prisma, existing.imageId);
      await tx.service.delete({ where: { id } });
    });
    await deleteObject(keyToDelete);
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
      const createdImage = await createStoredSiteImage(tx as unknown as typeof prisma, file, "site/team");
      if (createdImage) imageId = createdImage.id;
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

export async function updateTeamMemberAction(
  id: string,
  _prev: PersonalizationActionState | null,
  formData: FormData,
): Promise<PersonalizationActionState> {
  await requireAdmin();
  const teamMemberId = id || asString(formData, "id");
  if (!teamMemberId) return { ok: false, message: "Persona inválida." };

  const name = asString(formData, "name");
  const role = asString(formData, "role");
  const aboutMe = asString(formData, "aboutMe");
  const imageAlt = asString(formData, "imageAlt") || `Retrato de ${name}`;
  const removeImage = asString(formData, "removeImage") === "on";
  const file = formData.get("image");

  const fieldErrors: Record<string, string | undefined> = {};
  if (name.length < 2) fieldErrors.name = "Escribe el nombre.";
  if (role.length < 2) fieldErrors.role = "Escribe el rol o nota.";
  if (aboutMe.length < 10) fieldErrors.aboutMe = "Escribe una descripción más completa.";
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Revisa los campos de la persona.", fieldErrors };
  }

  let removedKey: string | null = null;
  let replacedOldKey: string | null = null;
  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.teamMember.findUnique({
        where: { id: teamMemberId },
        select: { imageId: true },
      });
      if (!existing) throw new Error("La persona ya no existe.");

      let imageId = existing.imageId;
      if (removeImage) {
        if (existing.imageId) removedKey = await deleteStoredSiteImageRecord(tx as unknown as typeof prisma, existing.imageId);
        imageId = null;
      } else {
        const replaced = await replaceImage(tx, existing.imageId, file, "site/team");
        imageId = replaced.imageId;
        replacedOldKey = replaced.oldKey;
      }

      await tx.teamMember.update({
        where: { id: teamMemberId },
        data: { name, role, aboutMe, imageAlt, imageId },
      });
    });
    await deleteObject(removedKey);
    await deleteObject(replacedOldKey);
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo actualizar la tarjeta." };
  }

  revalidatePersonalized();
  return { ok: true, message: "Tarjeta actualizada." };
}

export async function materializeDefaultTeamMembersAction(): Promise<void> {
  await requireAdmin();
  try {
    await prisma.$transaction(async (tx) => {
      if ((await tx.teamMember.count()) > 0) return;
      for (const [index, person] of NOSOTRXS.equipo.entries()) {
        await tx.teamMember.create({
          data: {
            name: person.name,
            role: person.role,
            aboutMe: person.aboutMe,
            imageAlt: `Retrato de ${person.name}`,
            sortOrder: index + 1,
          },
        });
      }
    });
  } catch {
    // Ignore concurrent materialization or stale defaults.
  }
  revalidatePersonalized();
}

export async function deleteTeamMemberAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = asString(formData, "id");
  if (!id) return;
  try {
    let keyToDelete: string | null = null;
    await prisma.$transaction(async (tx) => {
      const existing = await tx.teamMember.findUnique({ where: { id }, select: { imageId: true } });
      if (!existing) return;
      if (existing.imageId) keyToDelete = await deleteStoredSiteImageRecord(tx as unknown as typeof prisma, existing.imageId);
      await tx.teamMember.delete({ where: { id } });
    });
    await deleteObject(keyToDelete);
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

  let removedKey: string | null = null;
  let replacedOldKey: string | null = null;
  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.siteSetting.findUnique({
        where: { key: "memoria.misionImage" },
        select: { imageId: true },
      });
      let imageId = existing?.imageId ?? null;
      if (removeImage) {
        if (existing?.imageId) removedKey = await deleteStoredSiteImageRecord(tx as unknown as typeof prisma, existing.imageId);
        imageId = null;
      } else {
        const replaced = await replaceImage(tx, existing?.imageId, file, "site/mission");
        imageId = replaced.imageId;
        replacedOldKey = replaced.oldKey;
      }
      await tx.siteSetting.upsert({
        where: { key: "memoria.misionImage" },
        update: { imageId, imageAlt },
        create: { key: "memoria.misionImage", imageId, imageAlt },
      });
    });
    await deleteObject(removedKey);
    await deleteObject(replacedOldKey);
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo actualizar la imagen." };
  }

  revalidatePersonalized();
  return { ok: true, message: "Imagen de misión actualizada." };
}
