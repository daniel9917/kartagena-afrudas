"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin, requireAdminOrMod } from "@/lib/auth/guards";
import {
  parseMaterials,
  slugify,
  validateProductInput,
} from "@/lib/admin/validation";
import { productCategories } from "@/lib/commerce/mock-data";
import {
  MAX_PRODUCT_IMAGES,
  deleteStoredObjectByUrl,
  saveProductImages,
} from "@/lib/storage/product-images";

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
  const priceCop = Number(asString(formData, "priceCop"));
  const stock = Number(asString(formData, "stock"));
  const status = asString(formData, "status") || "active";
  const imageAlt = asString(formData, "imageAlt") || name;
  const imageFiles = formData.getAll("images").filter((value): value is File => value instanceof File && value.size > 0);
  return { name, slug, categoryId, description, materials, priceCop, stock, status, imageAlt, imageFiles };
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
  if (parsed.imageFiles.length > MAX_PRODUCT_IMAGES) {
    return { ok: false, message: `Puedes subir máximo ${MAX_PRODUCT_IMAGES} imágenes.`, fieldErrors: { image: `Máximo ${MAX_PRODUCT_IMAGES} imágenes.` } };
  }
  const category = getCategory(parsed.categoryId);
  if (!category) return { ok: false, message: "Categoría inválida." };

  const productId = asString(formData, "id") || `ka-cre-${Date.now().toString(36)}`;
  let imageUrls: string[] = [];
  try {
    imageUrls = await saveProductImages(parsed.imageFiles, productId);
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
          priceCop: parsed.priceCop,
          imageUrl: imageUrls[0] ?? null,
          imageAlt: parsed.imageAlt,
          status: parsed.status as "active" | "draft" | "archived",
          images: imageUrls.length > 0 ? {
            create: imageUrls.map((url, index) => ({ url, alt: parsed.imageAlt, sortOrder: index })),
          } : undefined,
        },
      });
      await tx.inventoryItem.create({
        data: { productId, quantityAvailable: parsed.stock },
      });
    });
  } catch (error) {
    await Promise.all(imageUrls.map((url) => deleteStoredObjectByUrl(url).catch(() => {})));
    if (isRedirectError(error)) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "El slug o id ya existe. Usa otro valor." };
    }
    return { ok: false, message: "No se pudo crear el producto." };
  }

  revalidateCatalog();
  redirect("/admin/products");
}

export async function deleteProductAction(
  productId: string,
): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  if (!productId) return { ok: false, message: "Producto inválido." };

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { imageUrl: true, images: { select: { url: true } } },
  });
  if (!product) return { ok: false, message: "El producto ya no existe." };

  try {
    await prisma.product.delete({ where: { id: productId } });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return { ok: false, message: "El producto ya no existe." };
    }
    return { ok: false, message: "No se pudo eliminar el producto." };
  }

  const urls = new Set<string>(product.images.map((image) => image.url));
  if (product.imageUrl) urls.add(product.imageUrl);
  await Promise.all([...urls].map((url) => deleteStoredObjectByUrl(url).catch(() => {})));

  revalidateCatalog();
  return { ok: true, message: "Producto eliminado." };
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
          priceCop: parsed.priceCop,
          imageAlt: parsed.imageAlt,
          status: parsed.status as "active" | "draft" | "archived",
        },
      });
      await tx.inventoryItem.upsert({
        where: { productId },
        update: { quantityAvailable: parsed.stock, version: { increment: 1 } },
        create: { productId, quantityAvailable: parsed.stock },
      });

      const firstImage = await tx.productImage.findFirst({
        where: { productId },
        orderBy: { sortOrder: "asc" },
        select: { url: true, alt: true },
      });
      await tx.product.update({
        where: { id: productId },
        data: {
          imageUrl: firstImage?.url ?? null,
          imageAlt: firstImage?.alt || parsed.imageAlt,
        },
      });
    });
  } catch (error) {
    if (isRedirectError(error)) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "El slug ya existe. Usa otro valor." };
    }
    return { ok: false, message: "No se pudo actualizar el producto." };
  }

  revalidateCatalog();
  redirect("/admin/products");
}
