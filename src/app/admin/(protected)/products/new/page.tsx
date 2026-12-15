import { ProductForm } from "../ProductForm";
import { createProductAction } from "@/lib/admin/products";

export default function NewProductPage() {
  return (
    <div>
      <p className="eyebrow">Catálogo</p>
      <h1 className="h2">Nuevo producto</h1>
      <ProductForm action={createProductAction} submitLabel="Crear producto" />
    </div>
  );
}
