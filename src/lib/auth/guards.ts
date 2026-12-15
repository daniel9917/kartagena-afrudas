import { redirect } from "next/navigation";
import type { UserRole } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/session";

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requireRole(roles: readonly UserRole[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/admin/products");
  return user;
}

export async function requireAdmin() {
  return requireRole(["ADMIN"]);
}

export async function requireAdminOrMod() {
  return requireRole(["ADMIN", "MOD"]);
}
