import { requireAdmin } from "@/lib/auth/guards";
import { NewModUserForm } from "./NewModUserForm";

export default async function NewModUserPage() {
  await requireAdmin();
  return (
    <div style={{ maxWidth: 560 }}>
      <p className="eyebrow">Usuarios</p>
      <h1 className="h2">Crear usuario mod</h1>
      <p className="lead">Los usuarios mod pueden gestionar productos y stock. Solo un admin puede crear esta cuenta.</p>
      <NewModUserForm />
    </div>
  );
}
