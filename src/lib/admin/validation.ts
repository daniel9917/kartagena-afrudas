import { productCategories } from "@/lib/commerce/mock-data";

export type ProductFormErrors = Partial<
  Record<
    | "name"
    | "slug"
    | "categoryId"
    | "description"
    | "materials"
    | "priceCop"
    | "stock"
    | "image"
    | "status",
    string
  >
>;

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function parseMaterials(value: string) {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseColors(value: string) {
  // format: "Nombre:#hex, Nombre:#hex"
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [name, hex] = part.split(":").map((s) => s.trim());
      return { name: name ?? "", hex: hex ?? "" };
    })
    .filter((c) => c.name && /^#[0-9a-fA-F]{6}$/.test(c.hex));
}

export function formatColors(colors: { name: string; hex: string }[]) {
  return colors.map((c) => `${c.name}:${c.hex}`).join(", ");
}

export function validateProductInput(input: {
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  materials: string[];
  priceCop: number;
  stock: number;
  status: string;
}) {
  const errors: ProductFormErrors = {};
  if (input.name.trim().length < 2) errors.name = "Escribe el nombre del producto.";
  if (!slugPattern.test(input.slug)) errors.slug = "Slug inválido (usa minúsculas y guiones).";
  if (!productCategories.some((c) => c.id === input.categoryId)) errors.categoryId = "Categoría inválida.";
  if (input.description.trim().length < 10) errors.description = "Escribe una descripción más completa.";
  if (input.materials.length === 0) errors.materials = "Agrega al menos un material.";
  if (!Number.isInteger(input.priceCop) || input.priceCop <= 0) errors.priceCop = "Precio inválido.";
  if (!Number.isInteger(input.stock) || input.stock < 0) errors.stock = "Stock inválido.";
  if (!["active", "draft", "archived"].includes(input.status)) errors.status = "Estado inválido.";
  return errors;
}

export function validateNewUserInput(input: { email: string; password: string }) {
  const errors: { email?: string; password?: string } = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) errors.email = "Correo inválido.";
  if (input.password.length < 8) errors.password = "La contraseña debe tener al menos 8 caracteres.";
  return errors;
}

import { bogotaTodayStartUtc, parseBogotaDateTimeLocal } from "@/lib/date/bogota";

export type AppointmentFormErrors = Partial<
  Record<"name" | "type" | "scheduledAt" | "address" | "description", string>
>;

export function validateAppointmentInput(input: {
  name: string;
  type: string;
  scheduledAt: string;
  address: string;
  description: string;
  now?: Date;
}) {
  const errors: AppointmentFormErrors = {};
  if (input.name.trim().length < 2) errors.name = "Escribe el nombre de la cita.";
  if (input.type.trim().length < 2) errors.type = "Escribe el tipo de cita.";

  if (!input.scheduledAt) {
    errors.scheduledAt = "Selecciona fecha y hora.";
  } else {
    const date = parseBogotaDateTimeLocal(input.scheduledAt);
    if (!date) {
      errors.scheduledAt = "Fecha y hora inválidas.";
    } else {
      const startOfToday = bogotaTodayStartUtc(input.now ?? new Date());
      if (date < startOfToday) {
        errors.scheduledAt = "La cita debe ser hoy o una fecha futura.";
      }
    }
  }

  if (input.address.trim().length > 200) errors.address = "La dirección es demasiado larga.";
  if (input.description.trim().length > 1000) errors.description = "La descripción es demasiado larga.";
  return errors;
}
