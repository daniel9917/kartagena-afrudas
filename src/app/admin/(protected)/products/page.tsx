import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatCop } from "@/lib/format";
import { requireUser } from "@/lib/auth/guards";
import { ProductRowActions } from "@/components/admin/ProductRowActions";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ user?: string }> };

export default async function AdminProductsPage({ searchParams }: Props) {
  const [{ user }, currentUser] = await Promise.all([
    searchParams,
    requireUser(),
  ]);
  const products = await prisma.product.findMany({
    include: { inventoryItem: true },
    orderBy: [{ updatedAt: "desc" }],
  });

  return (
    <div>
      <div className="admin-products__header">
        <div>
          <h1 className="h2" style={{ marginBottom: ".25rem" }}>Productos</h1>
          <p className="lead" style={{ marginBottom: 0 }}>Crea, edita y actualiza stock de las piezas del catálogo.</p>
        </div>
        <Link className="btn btn--primary" href="/admin/products/new">Nuevo producto</Link>
      </div>
      {user === "created" && <p className="form-success" role="status">Usuario mod creado.</p>}
      <div className="admin-table-wrap">
        <table className="admin-table admin-table--products">
          <thead>
            <tr>
              {["Producto", "Categoría", "Precio", "Stock", "Estado", ""].map((h) => (
                <th key={h || "action"} className={!h ? "admin-table__action" : undefined}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td data-label="Producto">
                  <div className="admin-products__product">
                    {p.imageUrl ? (
                      <Image src={p.imageUrl} alt={p.imageAlt} width={56} height={56} className="admin-products__thumb" />
                    ) : (
                      <div className="admin-products__thumb admin-products__thumb--empty" aria-hidden="true" />
                    )}
                    <div>
                      <div style={{ fontWeight: 600 }}>{p.name}</div>
                      <div className="craft-note" style={{ margin: 0 }}>{p.slug}</div>
                    </div>
                  </div>
                </td>
                <td data-label="Categoría">{p.categoryId}</td>
                <td data-label="Precio">{formatCop(p.priceCop)}</td>
                <td data-label="Stock">{p.inventoryItem?.quantityAvailable ?? 0}</td>
                <td data-label="Estado">{p.status}</td>
                <td data-label="Acción" className="admin-table__action">
                  <ProductRowActions
                    productId={p.id}
                    productName={p.name}
                    canDelete={currentUser.role === "ADMIN"}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
