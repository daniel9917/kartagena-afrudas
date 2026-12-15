import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ProductForm } from "../ProductForm";
import { updateProductAction } from "@/lib/admin/products";
import type { ColorOption } from "@/lib/commerce/types";

type Props = { params: Promise<{ id: string }> };

export default async function EditProductPage({ params }: Props) {
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: { inventoryItem: true },
  });
  if (!product) notFound();

  const action = updateProductAction.bind(null, product.id);
  const colors = Array.isArray(product.availableColors)
    ? (product.availableColors as ColorOption[])
    : [];

  return (
    <div>
      <p className="eyebrow">Catálogo</p>
      <h1 className="h2">Editar producto</h1>
      <ProductForm
        action={action}
        submitLabel="Guardar cambios"
        initial={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          categoryId: product.categoryId,
          description: product.description,
          materials: product.materials,
          availableColors: colors,
          priceCop: product.priceCop,
          stock: product.inventoryItem?.quantityAvailable ?? 0,
          status: product.status,
          imageUrl: product.imageUrl,
          imageAlt: product.imageAlt,
        }}
      />
    </div>
  );
}
