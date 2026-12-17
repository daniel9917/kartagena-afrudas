"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { requireAdmin } from "@/lib/auth/guards";
import {
  ADMIN_LOGIN_BG_COOKIE,
  DEFAULT_ADMIN_LOGIN_BACKGROUND,
  isAllowedAdminLoginBackground,
} from "@/lib/admin/login-background";

export type LoginBackgroundActionState = {
  ok: boolean;
  message: string;
};

export async function updateAdminLoginBackgroundAction(
  _prev: LoginBackgroundActionState | null,
  formData: FormData,
): Promise<LoginBackgroundActionState> {
  await requireAdmin();
  const value = String(formData.get("background") ?? "").trim();
  if (!isAllowedAdminLoginBackground(value)) {
    return { ok: false, message: "Selecciona un fondo válido." };
  }

  const jar = await cookies();
  jar.set(ADMIN_LOGIN_BG_COOKIE, value, {
    path: "/",
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/admin/login");
  revalidatePath("/admin/personalizar");
  return {
    ok: true,
    message:
      value === DEFAULT_ADMIN_LOGIN_BACKGROUND
        ? "Fondo actualizado al predeterminado."
        : "Fondo de acceso actualizado.",
  };
}
