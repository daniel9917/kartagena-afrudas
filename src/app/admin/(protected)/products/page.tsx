import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatCop } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ user?: string }> };

export default async function AdminProductsPage({ searchParams }: Props) {
  const { user } = await searchParams;
  const products = await prisma.product.findMany({
    include: { inventoryItem: true },
    orderBy: [{ updatedAt: "desc" }],
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", alignItems: "end", flexWrap: "wrap", marginBottom: "1rem" }}>
        <div>
          <h1 className="h2" style={{ marginBottom: ".25rem" }}>Productos</h1>
          <p className="lead" style={{ marginBottom: 0 }}>Crea, edita y actualiza stock de las piezas del catálogo.</p>
        </div>
        <Link className="btn btn--primary" href="/admin/products/new">Nuevo producto</Link>
      </div>
      {user === "created" && <p className="form-success" role="status">Usuario mod creado.</p>}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
          <thead>
            <tr>
              {["Producto", "Categoría", "Precio", "Stock", "Estado", ""].map((h) => (
                <th key={h} style={{ textAlign: "left", padding: ".75rem", borderBottom: "1px solid var(--border-subtle)", fontSize: ".9rem" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td style={{ padding: ".75rem", borderBottom: "1px solid var(--border-subtle)" }}>
                  <div style={{ display: "flex", gap: ".75rem", alignItems: "center" }}>
                    {p.imageUrl ? (
                      <Image src={p.imageUrl} alt={p.imageAlt} width={56} height={56} style={{ objectFit: "cover", borderRadius: 8, background: "#fff" }} />
                    ) : (
                      <div style={{ width: 56, height: 56, borderRadius: 8, background: "rgba(59,35,19,.08)" }} aria-hidden="true" />
                    )}
                    <div>
                      <div style={{ fontWeight: 600 }}>{p.name}</div>
                      <div className="craft-note" style={{ margin: 0 }}>{p.slug}</div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: ".75rem", borderBottom: "1px solid var(--border-subtle)" }}>{p.categoryId}</td>
                <td style={{ padding: ".75rem", borderBottom: "1px solid var(--border-subtle)" }}>{formatCop(p.priceCop)}</td>
                <td style={{ padding: ".75rem", borderBottom: "1px solid var(--border-subtle)" }}>{p.inventoryItem?.quantityAvailable ?? 0}</td>
                <td style={{ padding: ".75rem", borderBottom: "1px solid var(--border-subtle)" }}>{p.status}</td>
                <td style={{ padding: ".75rem", borderBottom: "1px solid var(--border-subtle)" }}>
                  <Link className="btn btn--secondary btn--sm" href={`/admin/products/${p.id}`}>Editar</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
