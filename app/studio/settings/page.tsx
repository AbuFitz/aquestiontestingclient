import type { Metadata } from 'next';
import { BarberRow, HoursForm, PolicyForm, ServiceRow, StudioRules, TemplateForm } from '@/components/studio/SettingsForms';
import { dateTimeLabel } from '@/lib/format';
import { supabaseServer } from '@/lib/supabase/server';
import { requireOwner } from '@/lib/viewer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Studio settings' };

export default async function Settings() {
  await requireOwner('/studio/settings');
  const sb = await supabaseServer();
  const [barbers, offers, hours, studio, policies, templates, audit] = await Promise.all([
    sb.from('barbers').select('id, name, bio_line, active, sort_order').order('sort_order'),
    sb.from('service_offerings').select('id, barber_id, name, price_minor, duration_min, buffer_after_min, status').in('status', ['active', 'retired']).order('sort_order'),
    sb.from('studio_hours').select('weekday, opens, closes').order('weekday'),
    sb.from('studio').select('lead_time_minutes, booking_horizon_days, slot_step_minutes').maybeSingle(),
    sb.from('policy_versions').select('id, effective_from, cutoff_minutes, late_cancel_fee_pct, no_show_fee_pct, source_note').order('effective_from', { ascending: false }),
    sb.from('email_templates').select('key, subject, heading, intro').order('key'),
    sb.from('audit_events').select('id, at, actor_role, action, entity, detail').order('at', { ascending: false }).limit(12),
  ]);
  const cur = policies.data?.[0];
  const bn = (id: string) => barbers.data?.find((b) => b.id === id)?.name ?? '';

  return (
    <div className="container wide" style={{ maxWidth: 980 }}>
      <p className="eyebrow">Owner</p>
      <h1 className="display h-lg">Settings</h1>
      <nav aria-label="On this page" className="small" style={{ margin: '10px 0' }}>
        <a href="#staff">Staff</a> · <a href="#services">Services</a> · <a href="#hours">Hours</a> · <a href="#rules">Booking rules</a> · <a href="#policy">Cancellation policy</a> · <a href="#emails">Emails</a> · <a href="#audit">Audit log</a>
      </nav>

      <section className="set" id="staff"><h2 className="display h-md">Staff</h2>
        {(barbers.data ?? []).map((b) => <BarberRow key={b.id} b={{ id: b.id, name: b.name, bio: b.bio_line ?? '', active: b.active }} />)}
        <p className="small muted">Staff sign-in and roles are managed in the account system. Barbers see only their own diary; the owner sees everyone.</p></section>

      <section className="set" id="services"><h2 className="display h-md">Services and prices</h2>
        {(offers.data ?? []).filter((o) => o.duration_min).map((o) => <ServiceRow key={o.id} s={{ id: o.id, name: o.name, price: o.price_minor, duration: o.duration_min!, buffer: o.buffer_after_min, status: o.status as 'active' | 'retired', barber: bn(o.barber_id) }} />)}
        <p className="small muted">Changes apply to new bookings. Existing appointments keep the price and length they were booked with.</p></section>

      <section className="set" id="hours"><h2 className="display h-md">Opening hours</h2><HoursForm hours={hours.data ?? []} /></section>

      <section className="set" id="rules"><h2 className="display h-md">Booking rules</h2>
        {studio.data && <StudioRules lead={studio.data.lead_time_minutes} horizon={studio.data.booking_horizon_days} step={studio.data.slot_step_minutes} />}</section>

      <section className="set" id="policy"><h2 className="display h-md">Cancellation policy</h2>
        {cur && <PolicyForm cutoff={cur.cutoff_minutes} late={cur.late_cancel_fee_pct} noShow={cur.no_show_fee_pct} />}
        <h3 className="eyebrow">Versions</h3>
        <ul className="mail-list">{(policies.data ?? []).map((p) => <li key={p.id}>{dateTimeLabel(p.effective_from)}: free until {p.cutoff_minutes / 60} h before · late {p.late_cancel_fee_pct}% · no-show {p.no_show_fee_pct}%{p.source_note ? ` · ${p.source_note}` : ''}</li>)}</ul></section>

      <section className="set" id="emails"><h2 className="display h-md">Email wording</h2>
        {(templates.data ?? []).filter((t) => t.key !== 'sign_in').map((t) => <TemplateForm key={t.key} t={t} />)}</section>

      <section className="set" id="audit"><h2 className="display h-md">Audit log</h2>
        <ul className="mail-list">{(audit.data ?? []).map((a) => <li key={a.id}><strong>{a.action.replaceAll('_', ' ')}</strong> · {a.actor_role} · <span className="muted small">{dateTimeLabel(a.at)}</span></li>)}</ul></section>
    </div>
  );
}
