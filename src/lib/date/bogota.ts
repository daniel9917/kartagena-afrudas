export const BOGOTA_TZ = "America/Bogota";

type DateParts = { year: number; month: number; day: number };

function partsFromFormatter(date: Date, timeZone: string): DateParts {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = fmt.formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

export function getBogotaYmd(date: Date = new Date()): DateParts {
  return partsFromFormatter(date, BOGOTA_TZ);
}

export function bogotaYmdString(date: Date = new Date()): string {
  const { year, month, day } = getBogotaYmd(date);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function bogotaTodayYmd(now: Date = new Date()): string {
  return bogotaYmdString(now);
}

// Bogota is fixed UTC-5 (no DST). Midnight in Bogota = 05:00:00 UTC of the same calendar day.
export function bogotaDateStartUtc(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day, 5, 0, 0, 0));
}

export function bogotaDateEndUtc(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day + 1, 4, 59, 59, 999));
}

export function bogotaTodayStartUtc(now: Date = new Date()): Date {
  const { year, month, day } = getBogotaYmd(now);
  return bogotaDateStartUtc(year, month, day);
}

export function parseBogotaDateTimeLocal(value: string): Date | null {
  // value comes from <input type="datetime-local"> as "YYYY-MM-DDTHH:mm" (wall clock, no TZ)
  // Interpret it as Bogota wall-clock time (UTC-5, fixed).
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, ys, ms, ds, hs, mins] = match;
  const year = Number(ys);
  const month = Number(ms);
  const day = Number(ds);
  const hour = Number(hs);
  const minute = Number(mins);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }
  // Bogota wall time -> UTC by adding 5 hours (fixed UTC-5, no DST).
  const date = new Date(Date.UTC(year, month - 1, day, hour + 5, minute, 0, 0));
  // Reject impossible calendar dates (e.g. 2026-02-31).
  const dayCheck = new Date(Date.UTC(year, month - 1, day));
  if (dayCheck.getUTCFullYear() !== year || dayCheck.getUTCMonth() !== month - 1 || dayCheck.getUTCDate() !== day) {
    return null;
  }
  return date;
}

export function formatBogotaDateTime(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: BOGOTA_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export function formatBogotaLongDate(date: Date): string {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: BOGOTA_TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatBogotaLongDateFromYmd(year: number, month: number, day: number): string {
  // Use noon UTC of the Bogota day to get a stable calendar-day representation.
  const anchor = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return formatBogotaLongDate(anchor);
}

export function toBogotaDateTimeLocalValue(date: Date): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: BOGOTA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = fmt.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export function bogotaDateTimeLocalValueFromYmd(year: number, month: number, day: number, hour = 9, minute = 0): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}`;
}

export function ymdFromBogotaDate(date: Date): { year: number; month: number; day: number } {
  return getBogotaYmd(date);
}
