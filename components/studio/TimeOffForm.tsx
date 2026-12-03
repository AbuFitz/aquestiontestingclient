'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addTimeOffAction, removeTimeOffAction, timeOffPreviewAction, type Conflict } from '@/lib/actions/studio';
import { dateTimeLabel } from '@/lib/format';

// Adding time off never hides bookings: the form shows who is affected first, and saving with bookings inside needs an explicit tick.
export function TimeOffForm({ barbers, today }: { barbers: { id: string; name: string }[]; today: string }) {
  const router = useRouter();
  const [barberId, setBarberId] = useState(barbers[0]?.id ?? '');
  const [kind, setKind] = useState<'time_off' | 'holiday' | 'studio_closure'>('time_off');
  const [fromDay, setFrom] = useState(today); const [toDay, setTo] = useState(today);
  const [part, setPart] = useState(false); const [fromTime, setFT] = useState('09:00'); const [toTime, setTT] = useState('12:00');
  const [reason, setReason] = useState('');
  const [conf, setConf] = useState<Conflict[] | null>(null); const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const input = () => ({ barberId, kind, fromDay, toDay: part ? fromDay : toDay, fromTime: part ? fromTime : undefined, toTime: part ? toTime : undefined, reason, acknowledge: ack });
  const check = async () => {
    setBusy(true); setMsg(null); setAck(false);
    const r = await timeOffPreviewAction(input());
    setBusy(false);
    if (!r.ok) { setMsg({ ok: false, text: r.message }); setConf(null); return; }
    setConf(r.conflicts);
    if (r.conflicts.length === 0) setMsg({ ok: true, text: 'No bookings are inside that period.' });
  };
  const save = async () => {
    setBusy(true); setMsg(null);
    const r = await addTimeOffAction(input());
    setBusy(false);
    if (!r.ok) { setMsg({ ok: false, text: r.message }); return; }
    setMsg({ ok: true, text: r.conflicts ? `Saved. ${r.conflicts} existing booking${r.conflicts > 1 ? 's' : ''} still need${r.conflicts > 1 ? '' : 's'} to be moved or cancelled.` : 'Saved. Those times are no longer offered online.' });
    setConf(null); router.refresh();
  };

  return (
    <form className="panel" onSubmit={(e) => { e.preventDefault(); void (conf ? save() : check()); }} aria-label="Add time off">
      <div className="two">
        <div className="field"><label htmlFor="to-b">Whose time off</label><select id="to-b" value={barberId} onChange={(e) => { setBarberId(e.target.value); setConf(null); }}>{barbers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
        <div className="field"><label htmlFor="to-k">Type</label><select id="to-k" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}><option value="time_off">Time off</option><option value="holiday">Holiday</option><option value="studio_closure">Studio closure</option></select></div>
      </div>
      <label className="check"><input type="checkbox" checked={part} onChange={(e) => { setPart(e.target.checked); setConf(null); }} /> Part of one day only</label>
      <div className="two">
        <div className="field"><label htmlFor="to-f">{part ? 'Date' : 'From (first day)'}</label><input id="to-f" type="date" required value={fromDay} onChange={(e) => { setFrom(e.target.value); if (toDay < e.target.value) setTo(e.target.value); setConf(null); }} /></div>
        {!part && <div className="field"><label htmlFor="to-t">Until (last day, included)</label><input id="to-t" type="date" required min={fromDay} value={toDay} onChange={(e) => { setTo(e.target.value); setConf(null); }} /></div>}
      </div>
      {part && <div className="two"><div className="field"><label htmlFor="to-ft">From</label><input id="to-ft" type="time" step={900} value={fromTime} onChange={(e) => { setFT(e.target.value); setConf(null); }} /></div><div className="field"><label htmlFor="to-tt">Until</label><input id="to-tt" type="time" step={900} value={toTime} onChange={(e) => { setTT(e.target.value); setConf(null); }} /></div></div>}
      <div className="field"><label htmlFor="to-r">Note <span className="muted">(staff only)</span></label><input id="to-r" maxLength={120} value={reason} onChange={(e) => setReason(e.target.value)} /></div>

      {conf && conf.length > 0 && (
        <div className="notice notice-bad" role="alert">
          <p><strong>{conf.length} booking{conf.length > 1 ? 's are' : ' is'} inside this period.</strong> They stay booked until you move or cancel them.</p>
          <ul>{conf.map((c) => <li key={c.reference}>{dateTimeLabel(c.at)} · {c.customer} · {c.service} ({c.reference})</li>)}</ul>
          <label className="check"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} /> I understand. Save the time off and I’ll deal with these bookings.</label>
        </div>
      )}
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={msg.ok ? 'notice' : 'field-error'}>{msg.text}</p>}
      <div className="manage-actions">
        {conf ? <button className="btn btn-primary btn-sm" disabled={busy || (conf.length > 0 && !ack)}>{busy ? 'Saving…' : 'Save time off'}</button> : <button className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Checking…' : 'Check for bookings'}</button>}
      </div>
    </form>
  );
}

export function RemoveTimeOff({ id }: { id: string }) {
  const router = useRouter(); const [busy, setBusy] = useState(false);
  return <button type="button" className="link-btn" disabled={busy} onClick={async () => { setBusy(true); await removeTimeOffAction(id); setBusy(false); router.refresh(); }}>{busy ? 'Removing…' : 'Remove'}</button>;
}
