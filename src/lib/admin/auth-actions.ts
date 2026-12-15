"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, deleteCurrentSession } from "@/lib/auth/session";

export type LoginState = { ok: boolean; message: string };

export async function loginAction(_prev: LoginState | null, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/admin/products");

  if (!email || !password) return { ok: false, message: "Ingresa correo y contraseña." };

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, message: "Credenciales inválidas." };
  }

  await createSession(user.id);
  redirect(next.startsWith("/admin") ? next : "/admin/products");
}

export async function logoutAction() {
  await deleteCurrentSession();
  redirect("/");
}
