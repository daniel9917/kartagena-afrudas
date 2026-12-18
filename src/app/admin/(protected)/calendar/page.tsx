import { prisma } from "@/lib/db";
import { requireAdminOrMod } from "@/lib/auth/guards";
import { AppointmentCalendar } from "@/components/admin/AppointmentCalendar";
import {
  bogotaDateEndUtc,
  bogotaDateStartUtc,
  bogotaTodayYmd,
  getBogotaYmd,
} from "@/lib/date/bogota";

export const dynamic = "force-dynamic";

export default async function AdminCalendarPage() {
  const user = await requireAdminOrMod();
  const now = new Date();
  const { year, month, day } = getBogotaYmd(now);
  const todayStart = bogotaDateStartUtc(year, month, day);
  const monthStart = bogotaDateStartUtc(year, month, 1);
  const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthEnd = bogotaDateEndUtc(year, month, lastDayOfMonth);
  const scope = user.role === "ADMIN" ? {} : { userId: user.id };

  const [monthAppointments, upcomingAppointments] = await Promise.all([
    prisma.appointment.findMany({
      where: { ...scope, scheduledAt: { gte: monthStart, lte: monthEnd } },
      include: { user: { select: { email: true } } },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.appointment.findMany({
      where: { ...scope, scheduledAt: { gte: todayStart } },
      include: { user: { select: { email: true } } },
      orderBy: { scheduledAt: "asc" },
      take: 20,
    }),
  ]);

  const serialize = (a: (typeof upcomingAppointments)[number]) => ({
    id: a.id,
    name: a.name,
    type: a.type,
    description: a.description,
    scheduledAt: a.scheduledAt.toISOString(),
    address: a.address,
    userEmail: a.user.email,
  });

  return (
    <div>
      <div style={{ marginBottom: "1.25rem" }}>
        <p className="eyebrow">Agenda</p>
        <h1 className="h2" style={{ marginBottom: ".35rem" }}>Calendario</h1>
        <p className="lead" style={{ marginBottom: 0 }}>
          Agenda y consulta las citas de Kartagena Afrudas.
        </p>
      </div>

      <AppointmentCalendar
        currentUser={{ email: user.email, role: user.role }}
        monthAppointments={monthAppointments.map(serialize)}
        upcomingAppointments={upcomingAppointments.map(serialize)}
        todayYmd={bogotaTodayYmd(now)}
      />
    </div>
  );
}
