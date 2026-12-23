import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ProductForm } from "../ProductForm";
import { updateProductAction } from "@/lib/admin/products";

type Props = { params: Promise<{ id: string }> };

export default async function EditProductPage({ params }: Props) {
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: { inventoryItem: true },
  });
  if (!product) notFound();

  const action = updateProductAction.bind(null, product.id);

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
