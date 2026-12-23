import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ServiceForm } from "../ServiceForm";
import { ServiceImagesManager } from "./ServiceImagesManager";
import { ServiceVideosManager } from "./ServiceVideosManager";
import { updateServiceAction } from "@/lib/admin/services";

type Props = { params: Promise<{ id: string }> };

export default async function EditServicePage({ params }: Props) {
  const { id } = await params;
  const service = await prisma.service.findUnique({
    where: { id },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      videos: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!service) notFound();

  const action = updateServiceAction.bind(null, service.id);

  return (
    <div>
      <p className="eyebrow">Línea Cuidado</p>
      <h1 className="h2">Editar servicio</h1>
      <ServiceImagesManager
        serviceId={service.id}
        serviceName={service.title}
        initialImages={service.images.map((image) => ({ id: image.id, url: image.url, alt: image.alt, sortOrder: image.sortOrder }))}
      />
      <ServiceVideosManager
        serviceId={service.id}
        initialVideos={service.videos.map((video) => ({
          id: video.id,
          kind: video.kind === "youtube" ? "youtube" : video.kind === "tiktok" ? "tiktok" : "upload",
          url: video.url,
          youtubeId: video.youtubeId ?? null,
          title: video.title,
          sortOrder: video.sortOrder,
        }))}
      />
      <div className="admin-card" style={{ marginTop: "1rem" }}>
        <p className="eyebrow">Detalles</p>
        <h2 className="h3" style={{ marginBottom: 0 }}>Información del servicio</h2>
        <ServiceForm
          action={action}
          submitLabel="Guardar cambios"
          showImageManager
          initial={{ title: service.title, shortDescription: service.shortDescription, imageAlt: service.imageAlt }}
        />
      </div>
    </div>
  );
}
