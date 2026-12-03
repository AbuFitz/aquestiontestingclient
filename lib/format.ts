// All studio-facing dates are rendered in Europe/London regardless of the server or browser zone.
export const TZ = 'Europe/London';

const parts = (d: Date, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...opts }).format(d);

export const money = (minor: number) =>
  minor % 100 === 0 ? `£${minor / 100}` : `£${(minor / 100).toFixed(2)}`;

export const timeLabel = (iso: string | Date) => parts(new Date(iso), { hour: '2-digit', minute: '2-digit', hour12: false });
export const dayLabel = (iso: string | Date) => parts(new Date(iso), { weekday: 'long', day: 'numeric', month: 'long' });
export const dayShort = (iso: string | Date) => parts(new Date(iso), { weekday: 'short', day: 'numeric', month: 'short' });
export const dateTimeLabel = (iso: string | Date) => `${dayLabel(iso)} at ${timeLabel(iso)}`;
export const ymd = (iso: string | Date) => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
  return p; // YYYY-MM-DD
};
export const duration = (mins: number) => `${mins} min`;

// Add whole calendar days to a YYYY-MM-DD string (no timezone arithmetic involved).
export function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const weekdayOf = (day: string) => { const w = new Date(`${day}T12:00:00Z`).getUTCDay(); return w === 0 ? 7 : w; };

// Start-of-local-day as an instant (DST safe), found by probing the offset.
export function localDayStart(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  const guess = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
  const offsetMin = tzOffsetMinutes(guess);
  const start = new Date(guess.getTime() - offsetMin * 60000);
  // re-check in case the offset changed between the guess and the actual midnight
  const off2 = tzOffsetMinutes(start);
  return off2 === offsetMin ? start : new Date(guess.getTime() - off2 * 60000);
}
function tzOffsetMinutes(at: Date) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, timeZoneName: 'longOffset' }).formatToParts(at).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(f);
  if (!m) return 0;
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
}

// A local wall-clock time on a given day as an instant (DST safe). Returns null for times that do not exist (spring-forward gap).
export function localInstant(day: string, hhmm: string): Date | null {
  const [y, m, d] = day.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm, 0);
  for (const off of [tzOffsetMinutes(new Date(wall - 3600000)), tzOffsetMinutes(new Date(wall + 3600000))]) {
    const t = new Date(wall - off * 60000);
    if (timeLabel(t) === hhmm && ymd(t) === day) return t;
  }
  return null;
}
export const hhmm = (iso: string | Date) => timeLabel(iso);
