import type { Metadata } from 'next';
import Link from 'next/link';
import { dateTimeLabel } from '@/lib/format';
import { supabaseServer } from '@/lib/supabase/server';
import { requireStaff } from '@/lib/viewer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Customers' };

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const v = await requireStaff('/studio/customers');
  const { q } = await searchParams;
  const sb = await supabaseServer();
  // RLS: an owner sees everyone; a barber only sees customers who have booked with them.
  let query = sb.from('customers').select('id, full_name, email, phone, kind, appointments(starts_at, status)').order('full_name').limit(300);
  const term = (q ?? '').trim().slice(0, 60).replace(/[%,()]/g, '');
  if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  const { data } = await query;
  const rows = (data ?? []) as unknown as { id: string; full_name: string; email: string | null; phone: string | null; kind: string; appointments: { starts_at: string; status: string }[] }[];

  return (
    <div className="container wide">
      <p className="eyebrow">{v.role === 'owner' ? 'Everyone' : 'People who have booked with you'}</p>
      <h1 className="display h-lg">Customers</h1>
      <form className="studio-filters" role="search" style={{ marginTop: 18 }}>
        <div className="field" style={{ flex: '1 1 280px' }}><label htmlFor="cq">Search by name, email or phone</label><input id="cq" name="q" type="search" defaultValue={term} /></div>
        <button className="btn btn-primary btn-sm" style={{ alignSelf: 'end' }}>Search</button>
      </form>
      {rows.length === 0 ? <p className="muted empty-line">No customers match.</p> : (
        <div style={{ overflowX: 'auto' }}>
          <table className="rows rows-stack">
            <caption className="sr-only">Customers</caption>
            <thead><tr><th scope="col">Name</th><th scope="col">Contact</th><th scope="col">Booked how</th><th scope="col">Visits</th><th scope="col">Last</th></tr></thead>
            <tbody>
              {rows.map((c) => {
                const done = c.appointments.filter((a) => a.status === 'completed').length;
                const last = c.appointments.map((a) => a.starts_at).sort().at(-1);
                return (
                  <tr key={c.id}>
                    <th scope="row" style={{ opacity: 1, textTransform: 'none', letterSpacing: 0, fontSize: '1rem' }}><Link href={`/studio/customers/${c.id}`}>{c.full_name}</Link></th>
                    <td data-l="Contact"><span>{c.email ?? <span className="muted">no email</span>}<br /><span className="small muted">{c.phone ?? ''}</span></span></td>
                    <td data-l="Booked how">{c.kind === 'account' ? 'Account' : c.kind === 'phone' ? 'Phone' : 'Walk-in'}</td>
                    <td data-l="Visits">{done}</td>
                    <td data-l="Last">{last ? dateTimeLabel(last) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
