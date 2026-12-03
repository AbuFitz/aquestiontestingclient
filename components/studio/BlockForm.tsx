'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { blockAction } from '@/lib/actions/studio';

export function BlockForm({ barbers, day, defaultBarber, hours }: { barbers: { id: string; name: string }[]; day: string; defaultBarber?: string; hours: { from: string; to: string } }) {
  const router = useRouter();
  const [barber, setBarber] = useState(defaultBarber ?? barbers[0]?.id ?? '');
  const [date, setDate] = useState(day);
  const [from, setFrom] = useState('13:00'); const [to, setTo] = useState('14:00');
  const [reason, setReason] = useState('Break');
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await blockAction({ barberId: barber, day: date, from, to, reason });
    setBusy(false);
    if (r.ok) { setMsg({ ok: true, text: 'Blocked. That time is no longer offered online.' }); router.refresh(); } else setMsg({ ok: false, text: r.message });
  };
  return (
    <form className="panel" onSubmit={save} aria-label="Block time">
      <p className="small muted">Blocks remove the time from online booking straight away. Existing appointments are never moved silently: if there is a booking in the window, you’ll be asked to deal with it first. Studio hours today: {hours.from}–{hours.to}.</p>
      <div className="two">
        <div className="field"><label htmlFor="bl-barber">Barber</label><select id="bl-barber" value={barber} onChange={(e) => setBarber(e.target.value)}>{barbers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
        <div className="field"><label htmlFor="bl-day">Date</label><input id="bl-day" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></div>
      </div>
      <div className="two">
        <div className="field"><label htmlFor="bl-from">From</label><input id="bl-from" type="time" step={900} required value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div className="field"><label htmlFor="bl-to">Until</label><input id="bl-to" type="time" step={900} required value={to} onChange={(e) => setTo(e.target.value)} /></div>
      </div>
      <div className="field"><label htmlFor="bl-why">Reason <span className="muted">(only staff see this)</span></label><input id="bl-why" maxLength={120} value={reason} onChange={(e) => setReason(e.target.value)} /></div>
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={msg.ok ? 'notice' : 'field-error'}>{msg.text}</p>}
      <div className="manage-actions"><button className="btn btn-primary btn-sm" disabled={busy || !barber}>{busy ? 'Blocking…' : 'Block this time'}</button></div>
    </form>
  );
}
