"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { createAppointmentAction } from "@/lib/admin/appointments";

type AppointmentItem = {
  id: string;
  name: string;
  type: string;
  description: string | null;
  scheduledAt: string;
  address: string | null;
  userEmail: string;
};

type Props = {
  currentUser: { email: string; role: "ADMIN" | "MOD" };
  monthAppointments: AppointmentItem[];
  upcomingAppointments: AppointmentItem[];
  todayIso: string;
};

const WEEK_DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function ymd(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  // Monday-start offset
  const offset = (first.getDay() + 6) % 7;
  const cells: (Date | null)[] = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= last.getDate(); d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
function weekRange(today: Date) {
  // Monday-start week containing today
  const offset = (today.getDay() + 6) % 7;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
  return { start, end };
}
function formatDateTime(iso: string) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("es-CO", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}
function formatLongDate(d: Date) {
  return new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
}
function toLocalDateTimeValue(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function minDateTimeValue(today: Date) {
  // allow today; min is start of current hour-ish? use now-like floor to today 00:00 for date, but better current time
  const now = new Date();
  // if today is selected later, we still enforce server-side; min attr uses today start for simplicity
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}T00:00`;
}

export function AppointmentCalendar({ currentUser, monthAppointments, upcomingAppointments, todayIso }: Props) {
  const today = useMemo(() => startOfDay(new Date(todayIso)), [todayIso]);
  const [selectedDay, setSelectedDay] = useState<Date>(today);
  const [showForm, setShowForm] = useState(false);
  const [state, formAction, isPending] = useActionState(createAppointmentAction, null);

  useEffect(() => {
    if (state?.ok) {
      setShowForm(false);
    }
  }, [state]);

  const year = today.getFullYear();
  const month = today.getMonth();
  const cells = useMemo(() => monthGrid(year, month), [year, month]);
  const { start: weekStart, end: weekEnd } = useMemo(() => weekRange(today), [today]);

  const appointmentsByDay = useMemo(() => {
    const map = new Map<string, AppointmentItem[]>();
    for (const a of monthAppointments) {
      const key = ymd(new Date(a.scheduledAt));
      const list = map.get(key) ?? [];
      list.push(a);
      map.set(key, list);
    }
    return map;
  }, [monthAppointments]);

  const selectedKey = ymd(selectedDay);
  const selectedAppointments = appointmentsByDay.get(selectedKey) ?? [];
  const defaultDateTime = useMemo(() => {
    const d = new Date(selectedDay);
    d.setHours(9, 0, 0, 0);
    // if selected is today and 9am passed, keep 9am but server allows any time today; acceptable
    return toLocalDateTimeValue(d);
  }, [selectedDay]);

  const minValue = minDateTimeValue(today);
  const err = state?.fieldErrors ?? {};

  return (
    <div className="admin-calendar">
      <div className="admin-calendar__layout">
        <section className="admin-card admin-calendar__panel" aria-labelledby="calendar-month">
          <div className="admin-calendar__header">
            <div>
              <p className="admin-calendar__month" id="calendar-month">
                {MONTHS[month]} {year}
              </p>
              <p className="admin-calendar__sub">Semana actual resaltada. Selecciona un día para ver o agendar citas.</p>
            </div>
            <button type="button" className="btn btn--primary btn--sm" onClick={() => setShowForm((v) => !v)}>
              {showForm ? "Cerrar formulario" : "Agendar cita"}
            </button>
          </div>
          {state?.ok && !showForm && <p className="form-success" role="status" style={{ marginBottom: "1rem" }}>{state.message}</p>}

          <div className="admin-calendar__weekdays" aria-hidden="true">
            {WEEK_DAYS.map((d) => <span key={d} className="admin-calendar__weekday">{d}</span>)}
          </div>
          <div className="admin-calendar__grid" role="grid" aria-label={`Calendario de ${MONTHS[month]} ${year}`}>
            {cells.map((day, i) => {
              if (!day) return <div key={`e-${i}`} className="admin-calendar__cell admin-calendar__cell--empty" aria-hidden="true" />;
              const isToday = sameDay(day, today);
              const isSelected = sameDay(day, selectedDay);
              const inCurrentWeek = day >= weekStart && day <= weekEnd;
              const isPast = day < today;
              const count = appointmentsByDay.get(ymd(day))?.length ?? 0;
              const className = [
                "admin-calendar__cell",
                isToday ? "is-today" : "",
                isSelected ? "is-selected" : "",
                inCurrentWeek ? "is-current-week" : "",
                isPast ? "is-past" : "",
              ].filter(Boolean).join(" ");
              return (
                <button
                  key={ymd(day)}
                  type="button"
                  role="gridcell"
                  className={className}
                  aria-pressed={isSelected}
                  aria-label={`${formatLongDate(day)}${count ? `, ${count} cita(s)` : ""}`}
                  onClick={() => setSelectedDay(day)}
                >
                  <span className="admin-calendar__daynum">{day.getDate()}</span>
                  {count > 0 && <span className="admin-calendar__count" aria-hidden="true">{count}</span>}
                </button>
              );
            })}
          </div>

          <div className="admin-calendar__legend" aria-label="Leyenda">
            <span><i className="admin-calendar__dot admin-calendar__dot--today" />Hoy</span>
            <span><i className="admin-calendar__dot admin-calendar__dot--week" />Semana actual</span>
            <span><i className="admin-calendar__dot admin-calendar__dot--appt" />Con citas</span>
          </div>

          <div className="admin-calendar__daydetail">
            <h2 className="admin-calendar__section-title">{formatLongDate(selectedDay)}</h2>
            {selectedAppointments.length === 0 ? (
              <p className="craft-note" style={{ margin: 0 }}>No hay citas para este día.</p>
            ) : (
              <ul className="admin-appt-list">
                {selectedAppointments.map((a) => (
                  <li key={a.id} className="admin-appt-item">
                    <div className="admin-appt-item__top">
                      <span className="admin-appt-item__name">{a.name}</span>
                      <span className="admin-appt-item__type">{a.type}</span>
                    </div>
                    <p className="admin-appt-item__meta">
                      {formatDateTime(a.scheduledAt)}
                      {a.address ? ` · ${a.address}` : ""}
                    </p>
                    {a.description && <p className="admin-appt-item__desc">{a.description}</p>}
                    {currentUser.role === "ADMIN" && <p className="admin-appt-item__owner">Agendada por: {a.userEmail}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <div className="admin-calendar__side">
          {showForm && (
            <section className="admin-card" aria-labelledby="new-appointment-title">
              <p className="eyebrow">Nueva cita</p>
              <h2 className="h3" id="new-appointment-title" style={{ marginBottom: "1rem" }}>Agendar cita</h2>
              <form action={formAction} className="form-grid">
                {state && !state.ok && <p className="checkout-error" role="alert">{state.message}</p>}
                {state?.ok && <p className="form-success" role="status">{state.message}</p>}
                <div className="field">
                  <label htmlFor="appt-name">Nombre de la cita</label>
                  <input id="appt-name" name="name" required minLength={2} placeholder="Ej. Trenzado con María" />
                  {err.name && <span className="field-error">{err.name}</span>}
                </div>
                <div className="field">
                  <label htmlFor="appt-type">Tipo</label>
                  <input id="appt-type" name="type" required minLength={2} placeholder="Ej. Cuidado capilar, asesoría, entrega" />
                  {err.type && <span className="field-error">{err.type}</span>}
                </div>
                <div className="field">
                  <label htmlFor="appt-date">Fecha y hora</label>
                  <input id="appt-date" name="scheduledAt" type="datetime-local" required min={minValue} defaultValue={defaultDateTime} key={defaultDateTime} />
                  <span className="field-hint">Solo fechas desde hoy en adelante.</span>
                  {err.scheduledAt && <span className="field-error">{err.scheduledAt}</span>}
                </div>
                <div className="field">
                  <label htmlFor="appt-address">Dirección <span className="field-optional">(opcional)</span></label>
                  <input id="appt-address" name="address" placeholder="Lugar o dirección" />
                  {err.address && <span className="field-error">{err.address}</span>}
                </div>
                <div className="field">
                  <label htmlFor="appt-description">Descripción <span className="field-optional">(opcional)</span></label>
                  <textarea id="appt-description" name="description" rows={3} placeholder="Notas o detalles de la cita" />
                  {err.description && <span className="field-error">{err.description}</span>}
                </div>
                <button type="submit" className="btn btn--primary" disabled={isPending}>
                  {isPending ? "Agendando…" : "Agendar cita"}
                </button>
              </form>
            </section>
          )}

          <section className="admin-card" aria-labelledby="upcoming-title">
            <p className="eyebrow">Próximas</p>
            <h2 className="h3" id="upcoming-title" style={{ marginBottom: "1rem" }}>Citas más cercanas</h2>
            {upcomingAppointments.length === 0 ? (
              <p className="craft-note" style={{ margin: 0 }}>No hay citas próximas.</p>
            ) : (
              <ul className="admin-appt-list">
                {upcomingAppointments.map((a) => (
                  <li key={a.id} className="admin-appt-item">
                    <div className="admin-appt-item__top">
                      <span className="admin-appt-item__name">{a.name}</span>
                      <span className="admin-appt-item__type">{a.type}</span>
                    </div>
                    <p className="admin-appt-item__meta">
                      {formatDateTime(a.scheduledAt)}
                      {a.address ? ` · ${a.address}` : ""}
                    </p>
                    {currentUser.role === "ADMIN" && <p className="admin-appt-item__owner">Agendada por: {a.userEmail}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
