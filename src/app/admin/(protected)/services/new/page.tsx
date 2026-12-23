import { ServiceForm } from "../ServiceForm";
import { createServiceAction } from "@/lib/admin/services";

export default function NewServicePage() {
  return (
    <div>
      <p className="eyebrow">Línea Cuidado</p>
      <h1 className="h2">Nuevo servicio</h1>
      <p className="body-copy">Después de crear el servicio podrás agregar imágenes y videos en la pantalla de edición.</p>
      <ServiceForm action={createServiceAction} submitLabel="Crear servicio" />
    </div>
  );
}
