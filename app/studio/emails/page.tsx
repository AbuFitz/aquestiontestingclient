import type { Metadata } from 'next';
import Link from 'next/link';
import { dateTimeLabel } from '@/lib/format';
import { supabaseServer } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/viewer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Email outbox (sandbox)' };

const NAMES: Record<string, string> = { confirmed: 'Confirmation', rescheduled: 'Moved', cancelled: 'Cancelled', reminder: 'Reminder', review_request: 'Late request', late_review: 'Late request' };

export default async function Emails({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const v = await requireStaff('/studio/emails');
  const { id } = await searchParams;
  const sb = await supabaseServer();
  const { data } = await sb.from('email_outbox').select('id, template, to_email, status, rendered_subject, rendered_html, rendered_text, send_after, captured_at, superseded_reason, created_at').order('created_at', { ascending: false }).limit(60);
  const rows = data ?? [];
  const { data: enq } = v.role === 'owner' ? await sb.from('contact_enquiries').select('id, name, email, message, created_at').order('created_at', { ascending: false }).limit(20) : { data: [] };
  const open = rows.find((r) => r.id === id) ?? rows.find((r) => r.rendered_html) ?? null;

  return (
    <div className="container wide">
      <p className="eyebrow">Sandbox outbox</p>
      <h1 className="display h-lg">Emails</h1>
      <p className="notice" style={{ margin: '14px 0 22px' }}><strong>Nothing leaves this preview.</strong> Emails are rendered with the real branded templates and captured here. A live studio would send them through a transactional provider after the sending domain is approved.</p>
      {rows.length === 0 ? <p className="muted">No emails yet. Book an appointment to see one.</p> : (
        <div className="mail-view">
          <ul className="mail-items" aria-label="Emails">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/studio/emails?id=${r.id}`} aria-current={open?.id === r.id ? 'true' : undefined}>
                  <strong>{NAMES[r.template] ?? r.template}</strong> · {r.status}
                  <small>{r.to_email}</small>
                  <small>{r.status === 'queued' ? `Scheduled ${dateTimeLabel(r.send_after)}` : r.captured_at ? dateTimeLabel(r.captured_at) : ''}{r.superseded_reason ? ` · ${r.superseded_reason}` : ''}</small>
                </Link>
              </li>
            ))}
          </ul>
          <section aria-label="Preview">
            {open?.rendered_html ? (
              <>
                <p className="small"><strong>{open.rendered_subject}</strong> · to {open.to_email}</p>
                <iframe className="mail-frame" title="Email preview" sandbox="" srcDoc={open.rendered_html} />
                <details style={{ marginTop: 12 }}><summary>Plain-text version</summary><pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>{open.rendered_text}</pre></details>
              </>
            ) : <p className="muted">{open ? 'This email is scheduled and has not been rendered yet. Reminders are produced just before they are due and replaced if the appointment moves.' : 'Choose an email.'}</p>}
          </section>
        </div>
      )}
      {v.role === 'owner' && (
        <section className="set" aria-labelledby="enq-h">
          <h2 id="enq-h" className="display h-md">Contact form messages</h2>
          {(enq ?? []).length === 0 ? <p className="muted">None yet.</p> : (
            <ul className="agenda">{(enq ?? []).map((e) => <li key={e.id}><div className="ag" style={{ gridTemplateColumns: '1fr' }}><span className="ag-body"><strong>{e.name} · {e.email}</strong><span>{e.message}</span><span className="small muted">{dateTimeLabel(e.created_at)}</span></span></div></li>)}</ul>
          )}
        </section>
      )}
    </div>
  );
}
