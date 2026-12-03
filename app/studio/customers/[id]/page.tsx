import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { dateTimeLabel, money } from '@/lib/format';
import { statusLabel } from '@/lib/studio';
import { supabaseServer } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/viewer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Customer record' };

export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireStaff(`/studio/customers/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const sb = await supabaseServer();
  const { data: c } = await sb.from('customers').select('id, full_name, email, phone, kind, created_at').eq('id', id).maybeSingle();
  if (!c) notFound(); // RLS: not visible to this staff member counts as not found
  const { data: appts } = await sb.from('appointments')
    .select('id, reference, starts_at, status, service_name, price_minor, fee_simulated_minor, fee_waived, barbers(name), appointment_staff_notes(note)')
    .eq('customer_id', id).order('starts_at', { ascending: false });
  const rows = (appts ?? []) as unknown as { id: string; reference: string; starts_at: string; status: 'booked' | 'completed' | 'cancelled' | 'no_show'; service_name: string; price_minor: number; fee_simulated_minor: number; fee_waived: boolean; barbers: { name: string } | null; appointment_staff_notes: { note: string }[] | { note: string } | null }[];
  const noteOf = (r: (typeof rows)[number]) => (Array.isArray(r.appointment_staff_notes) ? r.appointment_staff_notes[0]?.note : r.appointment_staff_notes?.note);
  const count = (s: string) => rows.filter((r) => r.status === s).length;

  return (
    <div className="container wide" style={{ maxWidth: 900 }}>
      <p className="eyebrow"><Link href="/studio/customers">Customers</Link></p>
      <h1 className="display h-lg">{c.full_name}</h1>
      <dl className="facts-list" style={{ margin: '18px 0' }}>
        <div><dt>Email</dt><dd>{c.email ?? 'None on file'}</dd></div>
        <div><dt>Phone</dt><dd>{c.phone ?? 'None on file'}</dd></div>
        <div><dt>Booked how</dt><dd>{c.kind === 'account' ? 'Has an account' : c.kind === 'phone' ? 'By phone' : 'Walk-in'}</dd></div>
      </dl>
      <dl className="counts"><div><dt>Completed</dt><dd>{count('completed')}</dd></div><div><dt>Upcoming</dt><dd>{count('booked')}</dd></div><div><dt>Cancelled</dt><dd>{count('cancelled')}</dd></div><div><dt>No-shows</dt><dd>{count('no_show')}</dd></div></dl>
      <h2 className="display h-md">Appointments</h2>
      <ul className="agenda" style={{ marginTop: 12 }}>
        {rows.map((r) => (
          <li key={r.id}>
            <Link className={`ag ag-${r.status}`} href={`/studio?appt=${r.reference}`}>
              <span className="ag-time" style={{ fontSize: '1rem' }}>{r.reference.slice(-6)}</span>
              <span className="ag-body"><strong>{dateTimeLabel(r.starts_at)}</strong>
                <span>{r.service_name} with {r.barbers?.name} · {money(r.price_minor)}{r.fee_simulated_minor > 0 && <> · simulated fee {money(r.fee_simulated_minor)}</>}{r.fee_waived && ' · fee waived'}</span>
                {noteOf(r) && <span className="small"><em>Staff note:</em> {noteOf(r)}</span>}
              </span>
              <span className={`tag tag-${r.status}`}>{statusLabel(r.status)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="small muted" style={{ marginTop: 18 }}>Notes on this page are private to staff and never appear in the customer’s account or in emails.</p>
    </div>
  );
}
