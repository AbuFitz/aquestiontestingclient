import 'server-only';
import { supabaseServer } from '@/lib/supabase/server';
import { addDays, localDayStart, timeLabel, weekdayOf, ymd } from '@/lib/format';

export type DiaryAppt = {
  id: string; reference: string; starts_at: string; ends_at: string; status: 'booked' | 'completed' | 'cancelled' | 'no_show';
  service_name: string; price_minor: number; duration_min: number; buffer_min: number; barber_id: string; offering_id: string | null; source: string;
  booked_for: string; dependant_label: string | null; customer_note: string | null; late_review_to: string | null; fee_simulated_minor: number; fee_waived: boolean;
  policy: { cutoff_minutes: number };
  customers: { id: string; full_name: string; phone: string | null; email: string | null; kind: string } | null;
};
export type DiaryBlock = { id: string; barber_id: string; starts_at: string; ends_at: string; reason: string | null };
export type DiaryOff = { id: string; barber_id: string | null; kind: string; reason: string; from: string; to: string };
export type Period = { barber_id: string; starts: number; ends: number };

export const minutesOfDay = (iso: string) => { const [h, m] = timeLabel(iso).split(':').map(Number); return h * 60 + m; };
export function mondayOf(day: string) { return addDays(day, 1 - weekdayOf(day)); }

const SEL = 'id, reference, starts_at, ends_at, status, service_name, price_minor, duration_min, buffer_min, barber_id, offering_id, source, booked_for, dependant_label, customer_note, late_review_to, fee_simulated_minor, fee_waived, policy, customers(id, full_name, phone, email, kind)';

// Everything the diary needs for [fromDay, toDay): read under the staff member's own session, so RLS decides what comes back.
export async function loadDiary(fromDay: string, toDay: string, barberId: string | null) {
  const sb = await supabaseServer();
  const a = localDayStart(fromDay).toISOString(), b = localDayStart(toDay).toISOString();
  let ap = sb.from('appointments').select(SEL).gte('starts_at', a).lt('starts_at', b).order('starts_at');
  let bl = sb.from('diary_entries').select('id, barber_id, starts_at, ends_at, reason').eq('kind', 'block').eq('active', true).lt('starts_at', b).gt('ends_at', a).order('starts_at');
  if (barberId) { ap = ap.eq('barber_id', barberId); bl = bl.eq('barber_id', barberId); }
  const [apps, blocks, off, wp] = await Promise.all([
    ap, bl,
    sb.from('schedule_exceptions').select('id, barber_id, kind, reason, during').order('created_at'),
    sb.from('working_periods').select('barber_id, weekday, starts_at, ends_at, effective_from, effective_to'),
  ]);
  const parseRange = (r: string) => { const m = /^[\[(]"?([^",]+)"?,"?([^",\])]+)"?[\])]$/.exec(r); return m ? { from: new Date(m[1]).toISOString(), to: new Date(m[2]).toISOString() } : null; };
  const offs: DiaryOff[] = [];
  for (const e of off.data ?? []) {
    const r = parseRange(e.during as unknown as string);
    if (r && r.from < b && r.to > a && (!barberId || e.barber_id === null || e.barber_id === barberId)) offs.push({ id: e.id, barber_id: e.barber_id, kind: e.kind, reason: e.reason, ...r });
  }
  return {
    appts: (apps.data ?? []) as unknown as DiaryAppt[],
    blocks: (blocks.data ?? []) as DiaryBlock[],
    off: offs,
    periods: (wp.data ?? []) as { barber_id: string; weekday: number; starts_at: string; ends_at: string; effective_from: string; effective_to: string | null }[],
  };
}

export function periodsFor(day: string, wp: Awaited<ReturnType<typeof loadDiary>>['periods']): Period[] {
  const wd = weekdayOf(day);
  return wp.filter((p) => p.weekday === wd && p.effective_from <= day && (!p.effective_to || p.effective_to >= day))
    .map((p) => ({ barber_id: p.barber_id, starts: toMin(p.starts_at), ends: toMin(p.ends_at) }));
}
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

export const statusLabel = (s: DiaryAppt['status']) => ({ booked: 'Booked', completed: 'Completed', cancelled: 'Cancelled', no_show: 'No-show' }[s]);
export { ymd };
