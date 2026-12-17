export type AdminLoginBackgroundOption = {
  value: string;
  label: string;
};

export const ADMIN_LOGIN_BG_COOKIE = "ka_admin_login_bg";
export const DEFAULT_ADMIN_LOGIN_BACKGROUND = "/assets/img/hearts.jpg";

export const ADMIN_LOGIN_BACKGROUNDS: readonly AdminLoginBackgroundOption[] = [
  { value: "/assets/img/hearts.jpg", label: "Corazones" },
  { value: "/assets/img/stars.jpg", label: "Estrellas" },
  { value: "/assets/img/waves.jpg", label: "Ondas" },
] as const;

const ALLOWED = new Set(ADMIN_LOGIN_BACKGROUNDS.map((option) => option.value));

export function isAllowedAdminLoginBackground(value: string): boolean {
  return ALLOWED.has(value);
}
