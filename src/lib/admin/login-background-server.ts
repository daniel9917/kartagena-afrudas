import { cookies } from "next/headers";
import {
  ADMIN_LOGIN_BG_COOKIE,
  DEFAULT_ADMIN_LOGIN_BACKGROUND,
  isAllowedAdminLoginBackground,
} from "@/lib/admin/login-background";

export async function getAdminLoginBackground(): Promise<string> {
  const jar = await cookies();
  const value = jar.get(ADMIN_LOGIN_BG_COOKIE)?.value;
  if (value && isAllowedAdminLoginBackground(value)) return value;
  return DEFAULT_ADMIN_LOGIN_BACKGROUND;
}
