import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/guards";
import { ServiceRowActions } from "@/components/admin/ServiceRowActions";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  const user = await requireUser();
  const services = await prisma.service.findMany({
    include: {
      _count: { select: { images: true, videos: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div>
      <div className="admin-products__header">
        <div>
          <h1 className="h2" style={{ marginBottom: ".25rem" }}>Servicios</h1>
          <p className="lead" style={{ marginBottom: 0 }}>Crea y edita los servicios de la línea de cuidado, incluyendo imágenes y videos.</p>
        </div>
        <Link className="btn btn--primary" href="/admin/services/new">Nuevo servicio</Link>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table admin-table--products">
          <thead>
            <tr>
              {["Servicio", "Imágenes", "Videos", "Orden", ""].map((h) => (
                <th key={h || "action"} className={!h ? "admin-table__action" : undefined}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {services.length === 0 && (
              <tr><td colSpan={5}><p className="catalog-empty" style={{ margin: 0 }}>Aún no hay servicios. Crea el primero.</p></td></tr>
            )}
            {services.map((s) => (
              <tr key={s.id}>
                <td data-label="Servicio">
                  <div className="admin-products__product">
                    {s.images[0]?.url ? (
                      <img src={s.images[0].url} alt={s.images[0].alt || s.title} width={56} height={56} className="admin-products__thumb" loading="lazy" />
                    ) : (
                      <div className="admin-products__thumb admin-products__thumb--empty" aria-hidden="true" />
                    )}
                    <div>
                      <div style={{ fontWeight: 600 }}>{s.title}</div>
                      <div className="craft-note" style={{ margin: 0 }}>{s.shortDescription}</div>
                    </div>
                  </div>
                </td>
                <td data-label="Imágenes">{s._count.images}</td>
                <td data-label="Videos">{s._count.videos}</td>
                <td data-label="Orden">{s.sortOrder}</td>
                <td data-label="Acción" className="admin-table__action">
                  <ServiceRowActions serviceId={s.id} serviceName={s.title} canDelete={user.role === "ADMIN"} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
