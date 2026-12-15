import { prisma } from "@/lib/db";
import { requireAdminOrMod } from "@/lib/auth/guards";
import { AppointmentCalendar } from "@/components/admin/AppointmentCalendar";

export const dynamic = "force-dynamic";

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
export default async function AdminCalendarPage() {
  const user = await requireAdminOrMod();
  const now = new Date();
  const today = startOfDay(now);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  const scope = user.role === "ADMIN" ? {} : { userId: user.id };

  const [monthAppointments, upcomingAppointments] = await Promise.all([
    prisma.appointment.findMany({
      where: { ...scope, scheduledAt: { gte: monthStart, lte: monthEnd } },
      include: { user: { select: { email: true } } },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.appointment.findMany({
      where: { ...scope, scheduledAt: { gte: today } },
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
        todayIso={today.toISOString()}
      />
    </div>
  );
}
