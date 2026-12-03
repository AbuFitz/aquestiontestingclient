import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, CalendarPlus, Clock, Ban } from 'lucide-react';
import { appNow } from '@/lib/clock';
import { dayLabel, dateTimeLabel, money, timeLabel, weekdayOf, ymd, addDays } from '@/lib/format';
import { supabaseServer } from '@/lib/supabase/server';
import { loadDiary, minutesOfDay, statusLabel } from '@/lib/studio';
import { requireStaff } from '@/lib/viewer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Today' };

const EVENT: Record<string, string> = { booked: 'Booked', rescheduled: 'Moved', cancelled: 'Cancelled', completed: 'Completed', no_show: 'No-show', created_by_staff: 'Booked by the studio', fee_applied: 'Simulated fee', fee_waived: 'Fee waived', late_review_requested: 'Asked to move', late_override: 'Late change approved' };

export default async function Today() {
  const viewer = await requireStaff('/studio/today');
  const sb = await supabaseServer();
  const now = await appNow();
  const day = ymd(now);
  const scope = viewer.role === 'owner' ? null : viewer.barberId;
  const [{ data: barbers }, { data: hours }, diary, evRes, reqRes] = await Promise.all([
    sb.from('barbers').select('id, name, active, sort_order').order('sort_order'),
    sb.from('studio_hours').select('weekday, opens, closes'),
    loadDiary(day, addDays(day, 1), scope),
    sb.from('appointment_events').select('id, at, event, staff_only, appointments(reference, service_name, customers(full_name))').order('at', { ascending: false }).limit(7),
    sb.from('appointments').select('reference, starts_at, late_review_to, customers(full_name)').eq('status', 'booked').not('late_review_to', 'is', null).order('starts_at'),
  ]);
  const team = (barbers ?? []).filter((b) => b.active && (!scope || b.id === scope));
  const today = diary.appts.filter((a) => ymd(a.starts_at) === day);
  const live = today.filter((a) => a.status !== 'cancelled');
  const nowMin = minutesOfDay(now.toISOString());
  const upcoming = live.filter((a) => a.status === 'booked' && new Date(a.ends_at) > now);
  const next = upcoming[0];
  const h = hours?.find((x) => x.weekday === weekdayOf(day));
  const toMin = (t: string) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
  const open = h?.opens ? toMin(h.opens) : 0, close = h?.closes ? toMin(h.closes) : 0;
  const span = Math.max(close - open, 1);
  const name = (id: string) => barbers?.find((b) => b.id === id)?.name.split(' ')[0] ?? '';
  const count = (s: string) => today.filter((a) => a.status === s).length;
  const events = (evRes.data ?? []) as unknown as { id: number; at: string; event: string; appointments: { reference: string; service_name: string; customers: { full_name: string } | null } | null }[];
  const reqs = ((reqRes.data ?? []) as unknown as { reference: string; starts_at: string; late_review_to: string; customers: { full_name: string } | null }[]);
  const revenue = live.filter((a) => a.status !== 'no_show').reduce((s, a) => s + a.price_minor, 0);

  return (
    <div className="container wide">
      <div className="studio-head">
        <div>
          <p className="eyebrow">{viewer.role === 'owner' ? 'Whole studio' : 'Your day'}</p>
          <h1 className="display h-lg">Today</h1>
          <p className="small muted">{dayLabel(now)} · {h?.opens ? `Open ${h.opens.slice(0, 5)}–${h.closes!.slice(0, 5)}` : 'Closed'}{process.env.DEMO_MODE === '1' ? ' · preview clock' : ''}</p>
        </div>
        <div className="quick">
          <Link className="btn btn-sm btn-primary" href="/studio?panel=new"><CalendarPlus size={16} aria-hidden="true" /> New booking</Link>
          <Link className="btn btn-sm btn-ghost" href="/studio?panel=block"><Ban size={16} aria-hidden="true" /> Block time</Link>
        </div>
      </div>

      <div className="widgets">
        <section className="widget w-next" aria-labelledby="w-next">
          <h2 id="w-next" className="eyebrow">Up next</h2>
          {next ? (
            <>
              <p className="w-big">{timeLabel(next.starts_at)}</p>
              <p className="w-line"><strong>{next.customers?.full_name}</strong> · {next.service_name}</p>
              <p className="small muted">With {name(next.barber_id)} · {next.duration_min} min · {money(next.price_minor)}</p>
              <Link className="btn btn-sm btn-primary" href={`/studio?appt=${next.reference}`}>Open appointment <ArrowUpRight size={16} aria-hidden="true" /></Link>
            </>
          ) : <p className="w-line muted">{h?.opens ? 'Nothing else booked today.' : 'The studio is closed today.'}</p>}
        </section>

        <section className="widget w-stats" aria-label="Today in numbers">
          <dl className="stat-grid">
            <div><dt>Booked</dt><dd>{live.length}</dd></div>
            <div><dt>Done</dt><dd>{count('completed')}</dd></div>
            <div><dt>No-shows</dt><dd>{count('no_show')}</dd></div>
            <div><dt>Booked value</dt><dd>{money(revenue)}</dd></div>
          </dl>
        </section>

        <section className="widget w-chairs" aria-labelledby="w-ch">
          <h2 id="w-ch" className="eyebrow">Chairs today</h2>
          <ul className="chairs">
            {team.map((b) => {
              const mine = live.filter((a) => a.barber_id === b.id);
              const busy = mine.reduce((s, a) => s + a.duration_min, 0);
              const pct = Math.min(100, Math.round((busy / span) * 100));
              const nx = mine.find((a) => a.status === 'booked' && new Date(a.ends_at) > now);
              return (
                <li key={b.id}>
                  <div className="chair-top"><strong>{b.name}</strong><span className="small muted">{mine.length} booked · {pct}% full</span></div>
                  <div className="meter" role="img" aria-label={`${b.name} is ${pct}% booked today`}><span style={{ width: `${pct}%` }} /></div>
                  <p className="small muted">{nx ? `Next: ${timeLabel(nx.starts_at)} ${nx.customers?.full_name ?? ''}` : 'No more bookings today'}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="widget w-time" aria-labelledby="w-tl">
          <h2 id="w-tl" className="eyebrow">The day</h2>
          {h?.opens ? (
            <ol className="rail">
              {live.slice(0, 6).map((a) => {
                const past = new Date(a.ends_at) <= now;
                return (
                  <li key={a.id} data-state={a.status === 'completed' || past ? 'past' : 'ahead'}>
                    <time>{timeLabel(a.starts_at)}</time>
                    <Link href={`/studio?appt=${a.reference}`}><strong>{a.customers?.full_name}</strong><span className="small muted"> · {a.service_name} · {name(a.barber_id)}</span></Link>
                    <span className={`tag tag-${a.status}`}>{statusLabel(a.status)}</span>
                  </li>
                );
              })}
              {live.length === 0 && <li className="muted">Nothing booked yet.</li>}
            </ol>
          ) : <p className="muted">Closed today.</p>}
          {live.length > 6 && <p className="small"><Link href="/studio">See all {live.length} in the diary</Link></p>}
        </section>

        <section className="widget w-decide" aria-labelledby="w-dec">
          <h2 id="w-dec" className="eyebrow">Needs a decision</h2>
          {reqs.length ? (
            <ul className="plain">{reqs.map((r) => <li key={r.reference}><Link href={`/studio?appt=${r.reference}`}><strong>{r.customers?.full_name}</strong> wants to move {dateTimeLabel(r.starts_at)}</Link></li>)}</ul>
          ) : <p className="muted"><Clock size={16} aria-hidden="true" /> Nothing waiting.</p>}
        </section>

        <section className="widget w-activity" aria-labelledby="w-act">
          <h2 id="w-act" className="eyebrow">Recent activity</h2>
          <ul className="plain">
            {events.map((e) => (
              <li key={e.id}><strong>{EVENT[e.event] ?? e.event.replaceAll('_', ' ')}</strong>{e.appointments && <> · {e.appointments.customers?.full_name} · {e.appointments.service_name}</>}<span className="small muted"> · {dateTimeLabel(e.at)}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
