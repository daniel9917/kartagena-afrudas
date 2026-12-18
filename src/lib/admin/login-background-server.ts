import { connection } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { siteImageUrl } from "@/lib/admin/site-images";
import {
  ADMIN_LOGIN_BACKGROUND_SETTING_KEY,
  DEFAULT_ADMIN_LOGIN_BACKGROUND,
} from "@/lib/admin/login-background";

export type AdminLoginBackgroundConfig = {
  imageUrl: string;
  imageAlt: string;
  imageId: string | null;
};

export async function getAdminLoginBackground(): Promise<AdminLoginBackgroundConfig> {
  await connection();
  if (!isDatabaseConfigured()) {
    return { imageUrl: DEFAULT_ADMIN_LOGIN_BACKGROUND, imageAlt: "Fondo de acceso administrativo", imageId: null };
  }
  try {
    const row = await prisma.siteSetting.findUnique({
      where: { key: ADMIN_LOGIN_BACKGROUND_SETTING_KEY },
      select: { imageId: true, imageAlt: true },
    });
    if (!row?.imageId) {
      return { imageUrl: DEFAULT_ADMIN_LOGIN_BACKGROUND, imageAlt: row?.imageAlt || "Fondo de acceso administrativo", imageId: null };
    }
    return {
      imageUrl: siteImageUrl(row.imageId) ?? DEFAULT_ADMIN_LOGIN_BACKGROUND,
      imageAlt: row.imageAlt || "Fondo de acceso administrativo",
      imageId: row.imageId,
    };
  } catch {
    return { imageUrl: DEFAULT_ADMIN_LOGIN_BACKGROUND, imageAlt: "Fondo de acceso administrativo", imageId: null };
  }
}
