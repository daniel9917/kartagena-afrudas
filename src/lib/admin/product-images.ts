"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminOrMod } from "@/lib/auth/guards";
import {
  MAX_PRODUCT_IMAGES,
  deleteStoredObjectByUrl,
  saveProductImages,
} from "@/lib/storage/product-images";

export type ProductImageActionState = {
  ok: boolean;
  message: string;
};

function revalidate() {
  revalidatePath("/linea-creacion");
  revalidatePath("/admin/products");
}

async function getProductWithImages(productId: string) {
  return prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      name: true,
      imageAlt: true,
      images: { orderBy: { sortOrder: "asc" }, select: { id: true, url: true, alt: true, sortOrder: true } },
    },
  });
}

async function syncPrimaryImage(tx: typeof prisma | Parameters<Parameters<typeof prisma.$transaction>[0]>[0], productId: string) {
  const first = await tx.productImage.findFirst({
    where: { productId },
    orderBy: { sortOrder: "asc" },
    select: { url: true, alt: true },
  });
  const product = await tx.product.findUnique({ where: { id: productId }, select: { imageAlt: true, name: true } });
  await tx.product.update({
    where: { id: productId },
    data: {
      imageUrl: first?.url ?? null,
      imageAlt: first?.alt || product?.imageAlt || product?.name || "",
    },
  });
}

export async function addProductImagesAction(
  productId: string,
  _prev: ProductImageActionState | null,
  formData: FormData,
): Promise<ProductImageActionState> {
  await requireAdminOrMod();
  const product = await getProductWithImages(productId);
  if (!product) return { ok: false, message: "El producto no existe." };

  const files = formData.getAll("images").filter((v): v is File => v instanceof File && v.size > 0);
  if (files.length === 0) return { ok: false, message: "Selecciona al menos una imagen." };

  const remaining = MAX_PRODUCT_IMAGES - product.images.length;
  if (remaining <= 0) return { ok: false, message: `Este producto ya tiene ${MAX_PRODUCT_IMAGES} imágenes.` };
  if (files.length > remaining) {
    return { ok: false, message: `Solo puedes agregar ${remaining} imagen(es) más. Máximo ${MAX_PRODUCT_IMAGES}.` };
  }

  let urls: string[] = [];
  try {
    urls = await saveProductImages(files, productId);
    await prisma.$transaction(async (tx) => {
      const start = product.images.length;
      for (const [offset, url] of urls.entries()) {
        await tx.productImage.create({
          data: {
            productId,
            url,
            alt: product.imageAlt || product.name,
            sortOrder: start + offset,
          },
        });
      }
      await syncPrimaryImage(tx, productId);
    });
  } catch (error) {
    await Promise.all(urls.map((url) => deleteStoredObjectByUrl(url).catch(() => {})));
    return { ok: false, message: error instanceof Error ? error.message : "No se pudieron agregar las imágenes." };
  }

  revalidate();
  revalidatePath(`/admin/products/${productId}`);
  return { ok: true, message: urls.length === 1 ? "Imagen agregada." : "Imágenes agregadas." };
}

export async function deleteProductImageAction(productId: string, imageId: string): Promise<ProductImageActionState> {
  await requireAdminOrMod();
  const image = await prisma.productImage.findUnique({
    where: { id: imageId },
    select: { id: true, productId: true, url: true },
  });
  if (!image || image.productId !== productId) return { ok: false, message: "La imagen no existe." };

  try {
    await prisma.$transaction(async (tx) => {
      await tx.productImage.delete({ where: { id: imageId } });
      const remaining = await tx.productImage.findMany({
        where: { productId },
        orderBy: { sortOrder: "asc" },
        select: { id: true },
      });
      for (const [index, row] of remaining.entries()) {
        await tx.productImage.update({ where: { id: row.id }, data: { sortOrder: index } });
      }
      await syncPrimaryImage(tx, productId);
    });
  } catch {
    return { ok: false, message: "No se pudo eliminar la imagen." };
  }

  await deleteStoredObjectByUrl(image.url).catch(() => {});
  revalidate();
  revalidatePath(`/admin/products/${productId}`);
  return { ok: true, message: "Imagen eliminada." };
}

export async function reorderProductImagesAction(
  productId: string,
  orderedImageIds: string[],
): Promise<ProductImageActionState> {
  await requireAdminOrMod();
  const product = await getProductWithImages(productId);
  if (!product) return { ok: false, message: "El producto no existe." };

  const currentIds = product.images.map((image) => image.id);
  if (orderedImageIds.length !== currentIds.length) {
    return { ok: false, message: "La lista de imágenes no es válida." };
  }
  const currentSet = new Set(currentIds);
  if (orderedImageIds.some((id) => !currentSet.has(id)) || new Set(orderedImageIds).size !== currentIds.length) {
    return { ok: false, message: "La lista de imágenes no es válida." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      // two-phase update avoids unique conflicts if constraints are added later
      for (const [index, id] of orderedImageIds.entries()) {
        await tx.productImage.update({ where: { id }, data: { sortOrder: index + 1000 } });
      }
      for (const [index, id] of orderedImageIds.entries()) {
        await tx.productImage.update({ where: { id }, data: { sortOrder: index } });
      }
      await syncPrimaryImage(tx, productId);
    });
  } catch {
    return { ok: false, message: "No se pudo actualizar el orden." };
  }

  revalidate();
  revalidatePath(`/admin/products/${productId}`);
  return { ok: true, message: "Orden actualizado." };
}
