import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ProductForm } from "../ProductForm";
import { ProductImagesManager } from "./ProductImagesManager";
import { updateProductAction } from "@/lib/admin/products";

type Props = { params: Promise<{ id: string }> };

export default async function EditProductPage({ params }: Props) {
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      inventoryItem: true,
      images: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!product) notFound();

  const action = updateProductAction.bind(null, product.id);

  return (
    <div>
      <p className="eyebrow">Catálogo</p>
      <h1 className="h2">Editar producto</h1>
      <ProductImagesManager
        productId={product.id}
        productName={product.name}
        initialImages={product.images.map((image) => ({
          id: image.id,
          url: image.url,
          alt: image.alt,
          sortOrder: image.sortOrder,
        }))}
      />
      <ProductForm
        action={action}
        submitLabel="Guardar cambios"
        showImageManager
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
