"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminOrMod } from "@/lib/auth/guards";
import { validateAppointmentInput } from "@/lib/admin/validation";
import { parseBogotaDateTimeLocal } from "@/lib/date/bogota";

export type AppointmentActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string | undefined>;
};

function asString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function createAppointmentAction(
  _prev: AppointmentActionState | null,
  formData: FormData,
): Promise<AppointmentActionState> {
  const user = await requireAdminOrMod();

  const input = {
    name: asString(formData, "name"),
    type: asString(formData, "type"),
    description: asString(formData, "description"),
    scheduledAt: asString(formData, "scheduledAt"),
    address: asString(formData, "address"),
  };

  const fieldErrors = validateAppointmentInput(input);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: "Revisa los campos de la cita.", fieldErrors };
  }

  const scheduledAt = parseBogotaDateTimeLocal(input.scheduledAt);
  if (!scheduledAt) {
    return { ok: false, message: "Fecha y hora inválidas.", fieldErrors: { scheduledAt: "Fecha y hora inválidas." } };
  }

  await prisma.appointment.create({
    data: {
      name: input.name,
      type: input.type,
      description: input.description || null,
      scheduledAt,
      address: input.address || null,
      userId: user.id,
    },
  });

  revalidatePath("/admin/calendar");
  return { ok: true, message: "Cita agendada." };
}
