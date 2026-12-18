"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { createAppointmentAction } from "@/lib/admin/appointments";
import {
  bogotaDateTimeLocalValueFromYmd,
  formatBogotaDateTime,
  formatBogotaLongDateFromYmd,
  getBogotaYmd,
} from "@/lib/date/bogota";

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
  todayYmd: string; // YYYY-MM-DD in Bogota
};

const WEEK_DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

type Ymd = { year: number; month: number; day: number };

function parseYmd(value: string): Ymd {
  const [y, m, d] = value.split("-").map(Number);
  return { year: y, month: m, day: d };
}

function ymdString(y: number, m: number, d: number) {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function sameYmd(a: Ymd, b: Ymd) {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

function compareYmd(a: Ymd, b: Ymd) {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

function ymdFromDateInBogota(iso: string): Ymd {
  return getBogotaYmd(new Date(iso));
}

function monthGrid(year: number, month: number) {
  const first = new Date(Date.UTC(year, month - 1, 1, 12, 0, 0));
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  // Monday-start offset
  const offset = (first.getUTCDay() + 6) % 7;
  const cells: (Ymd | null)[] = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= lastDay; d++) cells.push({ year, month, day: d });
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function weekRange(today: Ymd) {
  // Monday-start week containing today, computed on calendar days.
  const anchor = new Date(Date.UTC(today.year, today.month - 1, today.day, 12, 0, 0));
  const offset = (anchor.getUTCDay() + 6) % 7;
  const start = new Date(Date.UTC(today.year, today.month - 1, today.day - offset, 12, 0, 0));
  const end = new Date(Date.UTC(today.year, today.month - 1, today.day - offset + 6, 12, 0, 0));
  const toYmd = (d: Date): Ymd => ({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() });
  return { start: toYmd(start), end: toYmd(end) };
}

function inRange(day: Ymd, start: Ymd, end: Ymd) {
  return compareYmd(day, start) >= 0 && compareYmd(day, end) <= 0;
}

function formatDateTime(iso: string) {
  return formatBogotaDateTime(iso);
}

function formatLongDate(day: Ymd) {
  return formatBogotaLongDateFromYmd(day.year, day.month, day.day);
}

export function AppointmentCalendar({ currentUser, monthAppointments, upcomingAppointments, todayYmd }: Props) {
  const today = useMemo(() => parseYmd(todayYmd), [todayYmd]);
  const [selectedDay, setSelectedDay] = useState<Ymd>(today);
  const [showForm, setShowForm] = useState(false);
  const [state, formAction, isPending] = useActionState(createAppointmentAction, null);

  useEffect(() => {
    if (state?.ok) {
      setShowForm(false);
    }
  }, [state]);

  const year = today.year;
  const month = today.month;
  const cells = useMemo(() => monthGrid(year, month), [year, month]);
  const { start: weekStart, end: weekEnd } = useMemo(() => weekRange(today), [today]);

  const appointmentsByDay = useMemo(() => {
    const map = new Map<string, AppointmentItem[]>();
    for (const a of monthAppointments) {
      const d = ymdFromDateInBogota(a.scheduledAt);
      const key = ymdString(d.year, d.month, d.day);
      const list = map.get(key) ?? [];
      list.push(a);
      map.set(key, list);
    }
    return map;
  }, [monthAppointments]);

  const selectedKey = ymdString(selectedDay.year, selectedDay.month, selectedDay.day);
  const selectedAppointments = appointmentsByDay.get(selectedKey) ?? [];
  const defaultDateTime = useMemo(() => {
    return bogotaDateTimeLocalValueFromYmd(selectedDay.year, selectedDay.month, selectedDay.day, 9, 0);
  }, [selectedDay]);

  const minValue = bogotaDateTimeLocalValueFromYmd(today.year, today.month, today.day, 0, 0);
  const err = state?.fieldErrors ?? {};

  return (
    <div className="admin-calendar">
      <div className="admin-calendar__layout">
        <section className="admin-card admin-calendar__panel" aria-labelledby="calendar-month">
          <div className="admin-calendar__header">
            <div>
              <p className="admin-calendar__month" id="calendar-month">
                {MONTHS[month - 1]} {year}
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
          <div className="admin-calendar__grid" role="grid" aria-label={`Calendario de ${MONTHS[month - 1]} ${year}`}>
            {cells.map((day, i) => {
              if (!day) return <div key={`e-${i}`} className="admin-calendar__cell admin-calendar__cell--empty" aria-hidden="true" />;
              const isToday = sameYmd(day, today);
              const isSelected = sameYmd(day, selectedDay);
              const inCurrentWeek = inRange(day, weekStart, weekEnd);
              const isPast = compareYmd(day, today) < 0;
              const key = ymdString(day.year, day.month, day.day);
              const count = appointmentsByDay.get(key)?.length ?? 0;
              const className = [
                "admin-calendar__cell",
                isToday ? "is-today" : "",
                isSelected ? "is-selected" : "",
                inCurrentWeek ? "is-current-week" : "",
                isPast ? "is-past" : "",
              ].filter(Boolean).join(" ");
              return (
                <button
                  key={key}
                  type="button"
                  role="gridcell"
                  className={className}
                  aria-pressed={isSelected}
                  aria-label={`${formatLongDate(day)}${count ? `, ${count} cita(s)` : ""}`}
                  onClick={() => setSelectedDay(day)}
                >
                  <span className="admin-calendar__daynum">{day.day}</span>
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
                  <span className="field-hint">Hora de Colombia (GMT-5). Solo fechas desde hoy en adelante.</span>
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
