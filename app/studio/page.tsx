import type { Metadata } from 'next';
import Link from 'next/link';
import { Agenda, DayGrid } from '@/components/studio/Diary';
import { ApptActions } from '@/components/studio/ApptActions';
import { BlockForm } from '@/components/studio/BlockForm';
import { NewBooking } from '@/components/studio/NewBooking';
import { appNow } from '@/lib/clock';
import { addDays, dateTimeLabel, dayLabel, dayShort, money, timeLabel, weekdayOf, ymd } from '@/lib/format';
import { supabaseServer } from '@/lib/supabase/server';
import { loadDiary, mondayOf, periodsFor, statusLabel, type DiaryAppt } from '@/lib/studio';
import { requireStaff } from '@/lib/viewer';
import { localDayStart } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Studio diary' };

const EVENT_LABEL: Record<string, string> = {
  booked: 'Booked', rescheduled: 'Moved', cancelled: 'Cancelled', completed: 'Completed', no_show: 'No-show', late_review_requested: 'Customer asked to move (inside notice window)',
  late_request_declined: 'Late request declined', late_override: 'Late change approved by staff', fee_waived: 'Fee waived', fee_applied: 'Simulated fee applied', created_by_staff: 'Booked by the studio',
  email_queued: 'Email queued',
};

type SP = { date?: string; view?: string; barber?: string; appt?: string; panel?: string };

export default async function Diary({ searchParams }: { searchParams: Promise<SP> }) {
  const viewer = await requireStaff('/studio');
  const sp = await searchParams;
  const sb = await supabaseServer();
  const now = await appNow();
  const today = ymd(now);

  const [{ data: barberRows }, { data: offerRows }, { data: hoursRows }] = await Promise.all([
    sb.from('barbers').select('id, slug, name, active, sort_order').order('sort_order'),
    sb.from('service_offerings').select('id, barber_id, name, price_minor, duration_min, status').eq('status', 'active').order('sort_order'),
    sb.from('studio_hours').select('weekday, opens, closes'),
  ]);
  const barbers = (barberRows ?? []).filter((b) => b.active);
  const visible = viewer.role === 'owner' ? barbers : barbers.filter((b) => b.id === viewer.barberId);
  const picked = viewer.role === 'owner' ? visible.find((b) => b.slug === sp.barber) ?? null : visible[0] ?? null;
  const cols = (picked ? [picked] : visible).map((b) => ({ id: b.id, name: b.name }));
  const nameOf = (id: string) => barberRows?.find((b) => b.id === id)?.name ?? '';

  // a selected appointment (by reference) decides which day to show unless a date is given
  const ref = sp.appt && /^[A-Z0-9-]{6,20}$/.test(sp.appt) ? sp.appt : undefined;
  const SEL = 'id, reference, starts_at, ends_at, status, service_name, price_minor, duration_min, buffer_min, barber_id, offering_id, source, booked_for, dependant_label, customer_note, late_review_to, fee_simulated_minor, fee_waived, cancel_reason, policy, customers(id, full_name, phone, email, kind)';
  const { data: selRow } = ref ? await sb.from('appointments').select(SEL).eq('reference', ref).maybeSingle() : { data: null };
  const sel = selRow as unknown as (DiaryAppt & { cancel_reason: string | null }) | null;

  const day = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? '') ? sp.date! : sel ? ymd(sel.starts_at) : today;
  const view = sp.view === 'week' ? 'week' : 'day';
  const from = view === 'week' ? mondayOf(day) : day;
  const to = addDays(from, view === 'week' ? 7 : 1);
  const scopeBarber = picked?.id ?? (viewer.role === 'barber' ? viewer.barberId : null);

  const [diary, countsRes, requestsRes] = await Promise.all([
    loadDiary(from, to, scopeBarber),
    sb.rpc('studio_counts', { p_from: localDayStart(from).toISOString(), p_to: localDayStart(to).toISOString(), p_barber: scopeBarber ?? undefined }),
    sb.from('appointments').select('id, reference, starts_at, late_review_to, service_name, barber_id, customers(full_name)').eq('status', 'booked').not('late_review_to', 'is', null).order('starts_at'),
  ]);
  const counts = countsRes.data?.[0];
  const requests = (requestsRes.data ?? []) as unknown as { reference: string; starts_at: string; late_review_to: string; service_name: string; barber_id: string; customers: { full_name: string } | null }[];

  const q = (o: Partial<SP>) => {
    const p = new URLSearchParams();
    const m = { date: day, view, barber: picked?.slug, ...o };
    for (const [k, v] of Object.entries(m)) if (v && !(k === 'view' && v === 'day') && !(k === 'date' && v === today)) p.set(k, String(v));
    const s = p.toString();
    return `/studio${s ? `?${s}` : ''}`;
  };
  const href = (r: string) => q({ appt: r });

  const wd = weekdayOf(day);
  const hrs = hoursRows?.find((h) => h.weekday === wd);
  const closed = !hrs?.opens;
  const hm = (t: string | null) => (t ? t.slice(0, 5) : '');
  const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const dayAppts = diary.appts.filter((a) => ymd(a.starts_at) === day);
  const dayBlocks = diary.blocks.filter((b) => ymd(b.starts_at) === day);
  let gFrom = hrs?.opens ? toMin(hrs.opens) : 10 * 60, gTo = hrs?.closes ? toMin(hrs.closes) : 19 * 60;
  for (const a of dayAppts) { gFrom = Math.min(gFrom, Math.floor(toMinIso(a.starts_at) / 60) * 60); gTo = Math.max(gTo, Math.ceil((toMinIso(a.ends_at) || 1440) / 60) * 60); }
  const periods = periodsFor(day, diary.periods);
  const dayPeriods = periods.filter((p) => cols.some((c) => c.id === p.barber_id));

  const scopeLabel = counts?.scope ?? (scopeBarber ? 'Your appointments' : 'Studio');
  const periodLabel = view === 'week' ? `Week of ${dayShort(`${from}T12:00:00Z`)}` : dayLabel(`${day}T12:00:00Z`);

  // selected appointment details
  let events: { id: number; at: string; actor_role: string; event: string; detail: Record<string, unknown> | null; staff_only: boolean }[] = [];
  let note = '';
  let mails: { id: string; template: string; status: string; rendered_subject: string | null }[] = [];
  if (sel) {
    const [ev, nt, ml] = await Promise.all([
      sb.from('appointment_events').select('id, at, actor_role, event, detail, staff_only').eq('appointment_id', sel.id).order('at'),
      sb.from('appointment_staff_notes').select('note').eq('appointment_id', sel.id).maybeSingle(),
      sb.from('email_outbox').select('id, template, status, rendered_subject').eq('appointment_id', sel.id).order('created_at'),
    ]);
    events = (ev.data ?? []) as typeof events; note = nt.data?.note ?? ''; mails = ml.data ?? [];
  }
  const policy = sel?.policy ?? { cutoff_minutes: 120 };
  const late = sel ? new Date(sel.starts_at).getTime() - now.getTime() < policy.cutoff_minutes * 60000 : false;

  const bookable = barbers.filter((b) => viewer.role === 'owner' || b.id === viewer.barberId).map((b) => ({
    id: b.id, name: b.name,
    offerings: (offerRows ?? []).filter((o) => o.barber_id === b.id && o.duration_min).map((o) => ({ id: o.id, name: o.name, price: o.price_minor, minutes: o.duration_min! })),
  }));
  const blockHours = { from: hm(hrs?.opens ?? null) || 'closed', to: hm(hrs?.closes ?? null) || '' };

  const days = view === 'week' ? Array.from({ length: 7 }, (_, i) => addDays(from, i)) : [];

  return (
    <div className="container wide">
      <div className="studio-head">
        <div>
          <p className="eyebrow">{scopeLabel}</p>
          <h1 className="display h-lg">{periodLabel}</h1>
          <p className="small muted">Studio time now: {dateTimeLabel(now)}{process.env.DEMO_MODE === '1' ? ' (preview clock)' : ''}</p>
        </div>
        <nav className="date-nav" aria-label="Change date">
          <Link className="btn btn-sm btn-ghost" href={q({ date: addDays(day, view === 'week' ? -7 : -1), appt: undefined })}>Previous</Link>
          <Link className="btn btn-sm btn-ghost" href={q({ date: today, appt: undefined })}>Today</Link>
          <Link className="btn btn-sm btn-ghost" href={q({ date: addDays(day, view === 'week' ? 7 : 1), appt: undefined })}>Next</Link>
        </nav>
      </div>

      <div className="studio-filters">
        <div className="seg" role="group" aria-label="View">
          <Link href={q({ view: 'day', appt: undefined })} aria-current={view === 'day' ? 'true' : undefined}>Day</Link>
          <Link href={q({ view: 'week', appt: undefined })} aria-current={view === 'week' ? 'true' : undefined}>Week</Link>
        </div>
        {viewer.role === 'owner' && (
          <div className="seg" role="group" aria-label="Barber">
            <Link href={q({ barber: undefined, appt: undefined })} aria-current={!picked ? 'true' : undefined}>Everyone</Link>
            {visible.map((b) => <Link key={b.id} href={q({ barber: b.slug, appt: undefined })} aria-current={picked?.id === b.id ? 'true' : undefined}>{b.name.split(' ')[0]}</Link>)}
          </div>
        )}
        <div className="studio-add">
          <Link className="btn btn-sm btn-primary" href={q({ panel: sp.panel === 'new' ? undefined : 'new', appt: undefined })} aria-expanded={sp.panel === 'new'}>New booking</Link>
          <Link className="btn btn-sm btn-ghost-dark" href={q({ panel: sp.panel === 'block' ? undefined : 'block', appt: undefined })} aria-expanded={sp.panel === 'block'}>Block time</Link>
        </div>
      </div>

      {sp.panel === 'new' && <section aria-labelledby="new-h"><h2 id="new-h" className="display h-md">New booking</h2><NewBooking barbers={bookable} today={today} defaultBarber={picked?.id ?? viewer.barberId ?? undefined} /></section>}
      {sp.panel === 'block' && <section aria-labelledby="blk-h"><h2 id="blk-h" className="display h-md">Block time</h2><BlockForm barbers={bookable.map((b) => ({ id: b.id, name: b.name }))} day={day} defaultBarber={picked?.id ?? viewer.barberId ?? undefined} hours={blockHours} /></section>}

      <dl className="counts" aria-label={`${scopeLabel}, ${periodLabel}`}>
        <div><dt>Booked</dt><dd>{counts?.booked ?? 0}</dd></div>
        <div><dt>Completed</dt><dd>{counts?.completed ?? 0}</dd></div>
        <div><dt>No-shows</dt><dd>{counts?.no_show ?? 0}</dd></div>
        <div><dt>Cancelled</dt><dd>{counts?.cancelled ?? 0}</dd></div>
        <div><dt>Simulated fees</dt><dd>{money(counts?.fees_simulated_minor ?? 0)}</dd></div>
      </dl>

      {requests.length > 0 && (
        <section aria-labelledby="req-h" className="requests">
          <h2 id="req-h" className="display h-md">Needs a decision</h2>
          <ul>
            {requests.filter((r) => !scopeBarber || r.barber_id === scopeBarber).map((r) => (
              <li key={r.reference}><Link href={href(r.reference)}><strong>{r.customers?.full_name}</strong> wants to move {dateTimeLabel(r.starts_at)} to {dateTimeLabel(r.late_review_to)}</Link></li>
            ))}
          </ul>
        </section>
      )}

      <div className={`diary-layout${sel ? ' has-panel' : ''}`}>
        <div className="diary-main">
          {view === 'day' ? (
            <>
              <div className="only-wide"><DayGrid day={day} cols={cols} appts={dayAppts} blocks={dayBlocks} off={diary.off} periods={dayPeriods} from={gFrom} to={gTo} href={href} selected={ref} closed={closed} /></div>
              <div className="only-narrow">
                {closed && <p className="notice">The studio is closed on this day.</p>}
                {diary.off.length > 0 && <p className="notice">{diary.off.map((o) => `${o.kind === 'studio_closure' ? 'Studio closed' : 'Time off'}${o.reason ? `: ${o.reason}` : ''}`).join(' · ')}</p>}
                <Agenda appts={dayAppts} blocks={dayBlocks} barberName={nameOf} href={href} selected={ref} showBarber={cols.length > 1} empty="Nothing in the diary for this day." />
              </div>
            </>
          ) : (
            <div className="week">
              {days.map((d) => (
                <section key={d} aria-labelledby={`wk-${d}`} className="week-day">
                  <h2 id={`wk-${d}`} className="display h-md"><Link href={q({ view: 'day', date: d, appt: undefined })}>{dayShort(`${d}T12:00:00Z`)}</Link>{d === today && <span className="tag"> Today</span>}</h2>
                  <Agenda appts={diary.appts.filter((a) => ymd(a.starts_at) === d)} blocks={diary.blocks.filter((b) => ymd(b.starts_at) === d)} barberName={nameOf} href={href} selected={ref} showBarber={cols.length > 1}
                    empty={hoursRows?.find((h) => h.weekday === weekdayOf(d))?.opens ? 'Nothing booked.' : 'Closed.'} />
                </section>
              ))}
            </div>
          )}
        </div>

        {sel && (
          <aside className="detail" aria-labelledby="detail-h">
            <div className="detail-top">
              <p className="eyebrow">Reference {sel.reference}</p>
              <Link href={q({ appt: undefined })} className="link-btn" scroll={false}>Close<span className="sr-only"> appointment</span></Link>
            </div>
            <h2 id="detail-h" className="display h-md">{sel.customers?.full_name}</h2>
            <p><span className={`tag tag-${sel.status}`}>{statusLabel(sel.status)}</span> {sel.source !== 'web' && <span className="tag">{sel.source === 'phone' ? 'Phone booking' : 'Walk-in'}</span>}</p>
            <dl className="facts-list">
              <div><dt>When</dt><dd>{dateTimeLabel(sel.starts_at)}</dd></div>
              <div><dt>Service</dt><dd>{sel.service_name} · {sel.duration_min} min · {money(sel.price_minor)}</dd></div>
              <div><dt>Barber</dt><dd>{nameOf(sel.barber_id)}</dd></div>
              {sel.booked_for === 'dependant' && <div><dt>For</dt><dd>{sel.dependant_label} (booked by {sel.customers?.full_name})</dd></div>}
              {sel.customers?.phone && <div><dt>Phone</dt><dd>{sel.customers.phone}</dd></div>}
              {sel.customers?.email && <div><dt>Email</dt><dd>{sel.customers.email}</dd></div>}
              {sel.customer_note && <div><dt>Customer note</dt><dd>{sel.customer_note}</dd></div>}
              {sel.fee_simulated_minor > 0 && <div><dt>Simulated fee</dt><dd>{money(sel.fee_simulated_minor)} (nothing charged)</dd></div>}
              {sel.fee_waived && <div><dt>Fee</dt><dd>Waived</dd></div>}
              {sel.cancel_reason && <div><dt>Cancel reason</dt><dd>{sel.cancel_reason}</dd></div>}
            </dl>
            <ApptActions key={`${sel.id}-${sel.starts_at}-${sel.status}-${sel.late_review_to}`} id={sel.id} offeringId={sel.offering_id} today={today} startsAt={sel.starts_at} status={sel.status}
              started={new Date(sel.starts_at) <= now} late={late} cutoffHours={policy.cutoff_minutes / 60} lateReviewTo={sel.late_review_to} price={sel.price_minor} lateFeeQuote={0} note={note} />
            {sel.customers && <p className="small"><Link href={`/studio/customers/${sel.customers.id}`}>Customer record</Link></p>}
            <h3 className="eyebrow" style={{ marginTop: 22 }}>History</h3>
            <ol className="timeline">
              {events.map((e) => (
                <li key={e.id}><strong>{EVENT_LABEL[e.event] ?? e.event.replaceAll('_', ' ')}</strong>{e.staff_only && <em className="tag"> staff only</em>}<span className="small muted"> · {dateTimeLabel(e.at)} · {e.actor_role}</span>
                  {e.event === 'rescheduled' && e.detail && <span className="small"> {timeLabel(String(e.detail.from))} → {timeLabel(String(e.detail.to))}</span>}
                  {typeof e.detail?.reason === 'string' && e.detail.reason && <span className="small"> “{e.detail.reason}”</span>}
                </li>
              ))}
            </ol>
            {mails.length > 0 && (<>
              <h3 className="eyebrow" style={{ marginTop: 22 }}>Emails</h3>
              <ul className="mail-list">{mails.map((m) => <li key={m.id}><Link href={`/studio/emails?id=${m.id}`}>{m.rendered_subject ?? m.template}</Link> <span className="tag">{m.status}</span></li>)}</ul>
            </>)}
          </aside>
        )}
      </div>
    </div>
  );
}

function toMinIso(iso: string) { const [h, m] = timeLabel(iso).split(':').map(Number); return h * 60 + m; }
