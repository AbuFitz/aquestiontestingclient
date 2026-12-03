import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Directions } from '@/components/Directions';
import { supabaseServer } from '@/lib/supabase/server';
import { requireViewer } from '@/lib/viewer';
import { dateTimeLabel, duration, money } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Booking confirmed' };

export default async function Confirmation({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  await requireViewer(`/booking/confirmation/${reference}`);
  const sb = await supabaseServer();
  // Row-level security: only the booking's customer (or staff on that lane) can read this row.
  const { data: a } = await sb.from('appointments').select('id, reference, service_name, price_minor, duration_min, starts_at, status, barber_id, booked_for, dependant_label, customer_id').eq('reference', reference).maybeSingle();
  if (!a) notFound();
  const [{ data: b }, { data: mail }, { data: c }] = await Promise.all([
    sb.from('barbers').select('name, slug').eq('id', a.barber_id).single(),
    sb.from('email_outbox').select('id, rendered_subject, rendered_html, rendered_text, status').eq('appointment_id', a.id).eq('template', 'confirmed').order('created_at').limit(1).maybeSingle(),
    sb.from('customers').select('email').eq('id', a.customer_id).maybeSingle(),
  ]);
  return (
    <div className="theme-paper">
      <div className="container" style={{ paddingBlock: 'clamp(40px, 6vw, 80px)' }}>
        <p className="eyebrow">Reference {a.reference}</p>
        <h1 className="display h-hero" style={{ margin: '12px 0 24px' }}>You’re booked in.</h1>
        <div className="split">
          <div>
            <dl className="summary" style={{ borderTop: '2px solid var(--black)' }}>
              {[['Service', a.service_name], ['Barber', b?.name ?? ''], ['When', dateTimeLabel(a.starts_at)], ['Length', duration(a.duration_min)], ['Price', money(a.price_minor)],
                ...(a.booked_for === 'dependant' ? [['Booked for', a.dependant_label ?? '']] : [])].map(([k, v]) => (
                <div key={k} style={{ display: 'grid', gridTemplateColumns: '7rem 1fr', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--line-dark)' }}><dt className="muted">{k}</dt><dd style={{ fontWeight: 700 }}>{v}</dd></div>
              ))}
            </dl>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
              <Link className="btn btn-primary" href="/account">Manage booking</Link>
              <a className="btn btn-ghost" href={`/api/calendar/${a.reference}`}>Add to calendar</a>
            </div>
            <p className="small muted" style={{ marginTop: 18 }}>Preview booking: nothing is reserved at the real studio and no payment is taken.</p>
          </div>
          <div>
            <h2 className="display h-md" style={{ marginBottom: 14 }}>Finding us</h2>
            <Directions full />
          </div>
        </div>

        {mail?.rendered_html && (
          <section style={{ marginTop: 56 }} aria-labelledby="mail-h">
            <h2 id="mail-h" className="display h-md">Your confirmation email</h2>
            <p className="muted small" style={{ margin: '6px 0 14px' }}>Sent to {c?.email ?? 'your address'} · captured in the preview sandbox · {mail.rendered_subject}</p>
            <iframe title="Confirmation email preview" sandbox="" srcDoc={mail.rendered_html} style={{ width: '100%', maxWidth: 620, height: 880, border: '2px solid var(--black)', background: '#fff' }} />
          </section>
        )}
      </div>
    </div>
  );
}
