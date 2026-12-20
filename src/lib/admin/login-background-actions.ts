"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/guards";
import { deleteStoredSiteImageRecord, replaceStoredSiteImage } from "@/lib/admin/site-images";
import { deleteObject } from "@/lib/storage/object-storage";
import { ADMIN_LOGIN_BACKGROUND_SETTING_KEY } from "@/lib/admin/login-background";

export type LoginBackgroundActionState = {
  ok: boolean;
  message: string;
};

export async function updateAdminLoginBackgroundAction(
  _prev: LoginBackgroundActionState | null,
  formData: FormData,
): Promise<LoginBackgroundActionState> {
  await requireAdmin();
  const imageAlt = String(formData.get("imageAlt") ?? "").trim() || "Fondo de acceso administrativo";
  const removeImage = String(formData.get("removeImage") ?? "") === "on";
  const file = formData.get("image");

  let removedKey: string | null = null;
  let replacedOldKey: string | null = null;
  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.siteSetting.findUnique({
        where: { key: ADMIN_LOGIN_BACKGROUND_SETTING_KEY },
        select: { imageId: true },
      });

      let imageId = existing?.imageId ?? null;
      if (removeImage) {
        if (existing?.imageId) {
          removedKey = await deleteStoredSiteImageRecord(tx as unknown as typeof prisma, existing.imageId);
        }
        imageId = null;
      } else {
        const replaced = await replaceStoredSiteImage(
          tx as unknown as typeof prisma,
          existing?.imageId,
          file,
          "site/admin-login",
        );
        imageId = replaced.imageId;
        replacedOldKey = replaced.oldKey;
      }

      await tx.siteSetting.upsert({
        where: { key: ADMIN_LOGIN_BACKGROUND_SETTING_KEY },
        update: { imageId, imageAlt },
        create: { key: ADMIN_LOGIN_BACKGROUND_SETTING_KEY, imageId, imageAlt },
      });
    });
    await deleteObject(removedKey);
    await deleteObject(replacedOldKey);
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo actualizar el fondo." };
  }

  revalidatePath("/admin/login");
  revalidatePath("/admin/personalizar");
  return {
    ok: true,
    message: removeImage ? "Fondo restaurado al predeterminado." : "Fondo de acceso actualizado.",
  };
}
