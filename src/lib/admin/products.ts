"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminOrMod } from "@/lib/auth/guards";
import {
  parseColors,
  parseMaterials,
  slugify,
  validateProductInput,
} from "@/lib/admin/validation";
import { productCategories } from "@/lib/commerce/mock-data";
import { saveProductImage, deleteStoredObjectByUrl } from "@/lib/storage/product-images";

export type ProductActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string | undefined>;
};

function asString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function getCategory(categoryId: string) {
  return productCategories.find((c) => c.id === categoryId);
}

function parseProductForm(formData: FormData) {
  const name = asString(formData, "name");
  const slug = slugify(asString(formData, "slug") || name);
  const categoryId = asString(formData, "categoryId");
  const description = asString(formData, "description");
  const materials = parseMaterials(asString(formData, "materials"));
  const availableColors = parseColors(asString(formData, "availableColors"));
  const priceCop = Number(asString(formData, "priceCop"));
  const stock = Number(asString(formData, "stock"));
  const status = asString(formData, "status") || "active";
  const imageAlt = asString(formData, "imageAlt") || name;
  const imageFile = formData.get("image");
  return { name, slug, categoryId, description, materials, availableColors, priceCop, stock, status, imageAlt, imageFile };
}

function revalidateCatalog() {
  revalidatePath("/linea-creacion");
  revalidatePath("/admin/products");
}

export async function createProductAction(
  _prev: ProductActionState | null,
  formData: FormData,
): Promise<ProductActionState> {
  await requireAdminOrMod();
  const parsed = parseProductForm(formData);
  const errors = validateProductInput(parsed);
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: "Revisa los campos del producto.", fieldErrors: errors };
  }
  const category = getCategory(parsed.categoryId);
  if (!category) return { ok: false, message: "Categoría inválida." };

  const productId = asString(formData, "id") || `ka-cre-${Date.now().toString(36)}`;
  let imageUrl: string | null = null;
  try {
    if (parsed.imageFile instanceof File && parsed.imageFile.size > 0) {
      imageUrl = await saveProductImage(parsed.imageFile, productId);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo guardar la imagen.";
    return { ok: false, message, fieldErrors: { image: message } };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.create({
        data: {
          id: productId,
          slug: parsed.slug,
          line: category.line,
          categoryId: parsed.categoryId,
          name: parsed.name,
          description: parsed.description,
          materials: parsed.materials,
          availableColors: parsed.availableColors.length > 0 ? parsed.availableColors : Prisma.JsonNull,
          priceCop: parsed.priceCop,
          imageUrl,
          imageAlt: parsed.imageAlt,
          status: parsed.status as "active" | "draft" | "archived",
        },
      });
      await tx.inventoryItem.create({
        data: { productId, quantityAvailable: parsed.stock },
      });
    });
  } catch (error) {
    if (isRedirectError(error)) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "El slug o id ya existe. Usa otro valor." };
    }
    return { ok: false, message: "No se pudo crear el producto." };
  }

  revalidateCatalog();
  redirect("/admin/products");
}

export async function updateProductAction(
  productId: string,
  _prev: ProductActionState | null,
  formData: FormData,
): Promise<ProductActionState> {
  await requireAdminOrMod();
  const parsed = parseProductForm(formData);
  const errors = validateProductInput(parsed);
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: "Revisa los campos del producto.", fieldErrors: errors };
  }
  const category = getCategory(parsed.categoryId);
  if (!category) return { ok: false, message: "Categoría inválida." };

  let imageUrl: string | undefined;
  let previousImageUrl: string | null = null;
  try {
    if (parsed.imageFile instanceof File && parsed.imageFile.size > 0) {
      const existing = await prisma.product.findUnique({ where: { id: productId }, select: { imageUrl: true } });
      previousImageUrl = existing?.imageUrl ?? null;
      imageUrl = (await saveProductImage(parsed.imageFile, productId)) ?? undefined;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo guardar la imagen.";
    return { ok: false, message, fieldErrors: { image: message } };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: productId },
        data: {
          slug: parsed.slug,
          line: category.line,
          categoryId: parsed.categoryId,
          name: parsed.name,
          description: parsed.description,
          materials: parsed.materials,
          availableColors: parsed.availableColors.length > 0 ? parsed.availableColors : Prisma.JsonNull,
          priceCop: parsed.priceCop,
          imageAlt: parsed.imageAlt,
          status: parsed.status as "active" | "draft" | "archived",
          ...(imageUrl ? { imageUrl } : {}),
        },
      });
      await tx.inventoryItem.upsert({
        where: { productId },
        update: { quantityAvailable: parsed.stock, version: { increment: 1 } },
        create: { productId, quantityAvailable: parsed.stock },
      });
    });
  } catch (error) {
    if (isRedirectError(error)) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "El slug ya existe. Usa otro valor." };
    }
    return { ok: false, message: "No se pudo actualizar el producto." };
  }

  if (imageUrl && previousImageUrl && imageUrl !== previousImageUrl) {
    await deleteStoredObjectByUrl(previousImageUrl);
  }

  revalidateCatalog();
  redirect("/admin/products");
}
