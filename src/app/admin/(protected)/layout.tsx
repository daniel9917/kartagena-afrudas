import { requireAdminOrMod } from "@/lib/auth/guards";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdminOrMod();
  return <AdminShell user={{ email: user.email, role: user.role }}>{children}</AdminShell>;
}
