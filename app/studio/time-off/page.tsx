import type { Metadata } from 'next';
import { RemoveTimeOff, TimeOffForm } from '@/components/studio/TimeOffForm';
import { appNow } from '@/lib/clock';
import { dayShort, timeLabel, ymd } from '@/lib/format';
import { supabaseServer } from '@/lib/supabase/server';
import { requireOwner } from '@/lib/viewer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Time off' };

const KIND: Record<string, string> = { time_off: 'Time off', holiday: 'Holiday', studio_closure: 'Studio closure' };

export default async function TimeOff() {
  await requireOwner('/studio/time-off');
  const sb = await supabaseServer();
  const today = ymd(await appNow());
  const [{ data: barbers }, { data: ex }] = await Promise.all([
    sb.from('barbers').select('id, name').eq('active', true).order('sort_order'),
    sb.from('schedule_exceptions').select('id, barber_id, kind, reason, during').order('created_at', { ascending: false }),
  ]);
  const name = (id: string | null) => (id ? barbers?.find((b) => b.id === id)?.name ?? 'Barber' : 'Whole studio');
  const range = (r: string) => { const m = /^[\[(]"?([^",]+)"?,"?([^",\])]+)"?[\])]$/.exec(r); return m ? { a: new Date(m[1]), b: new Date(m[2]) } : null; };

  return (
    <div className="container wide" style={{ maxWidth: 900 }}>
      <p className="eyebrow">Owner</p>
      <h1 className="display h-lg">Time off</h1>
      <p className="muted" style={{ margin: '10px 0 20px' }}>Time off removes those hours from online booking at once. Bookings that are already in the diary are listed first so nothing is lost.</p>
      <TimeOffForm barbers={barbers ?? []} today={today} />
      <h2 className="display h-md" style={{ marginTop: 40 }}>Scheduled</h2>
      {(ex ?? []).length === 0 ? <p className="muted empty-line">Nothing scheduled.</p> : (
        <ul className="agenda" style={{ marginTop: 12 }}>
          {(ex ?? []).map((e) => {
            const r = range(e.during as unknown as string);
            return (
              <li key={e.id}><div className="ag ag-block" style={{ gridTemplateColumns: '1fr auto' }}>
                <span className="ag-body"><strong>{name(e.barber_id)} · {KIND[e.kind]}</strong>
                  <span>{r ? `${dayShort(r.a)} ${timeLabel(r.a)} → ${dayShort(r.b)} ${timeLabel(r.b)}` : ''}{e.reason ? ` · ${e.reason}` : ''}</span></span>
                <RemoveTimeOff id={e.id} />
              </div></li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
