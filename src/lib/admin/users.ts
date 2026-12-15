"use server";

import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/guards";
import { hashPassword } from "@/lib/auth/password";
import { validateNewUserInput } from "@/lib/admin/validation";

export type UserActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: { email?: string; password?: string };
};

export async function createModUserAction(
  _prev: UserActionState | null,
  formData: FormData,
): Promise<UserActionState> {
  const admin = await requireAdmin();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fieldErrors = validateNewUserInput({ email, password });
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Revisa los datos del usuario.", fieldErrors };
  }

  try {
    await prisma.user.create({
      data: {
        email,
        passwordHash: hashPassword(password),
        role: "MOD",
        createdById: admin.id,
      },
    });
  } catch (error) {
    if (isRedirectError(error)) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "Ya existe un usuario con ese correo.", fieldErrors: { email: "Correo ya registrado." } };
    }
    return { ok: false, message: "No se pudo crear el usuario." };
  }

  redirect("/admin/products?user=created");
}
