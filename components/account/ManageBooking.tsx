'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { cancelAction, cancelPreviewAction, rescheduleAction } from '@/lib/actions/booking';
import { SlotPicker } from './SlotPicker';
import { dateTimeLabel, money } from '@/lib/format';

type Props = { id: string; offeringId: string | null; today: string; startsAt: string; late: boolean; cutoffHours: number; staff?: boolean };

// Reschedule and cancel for one appointment. Used on My bookings and, with staff = true, in the studio diary.
export function ManageBooking({ id, offeringId, today, startsAt, late, cutoffHours, staff = false }: Props) {
  const router = useRouter();
  const [panel, setPanel] = useState<null | 'move' | 'cancel'>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null);
  const [preview, setPreview] = useState<{ late: boolean; fee: number; pct: number; cutoff: number } | null>(null);
  const [waive, setWaive] = useState(false);

  const openCancel = async () => {
    setPanel('cancel'); setMsg(null); setPreview(null);
    const r = await cancelPreviewAction(id);
    if (r.ok) setPreview({ late: r.late, fee: r.fee, pct: r.pct, cutoff: r.cutoff }); else setMsg({ kind: 'bad', text: r.message });
  };
  const move = async () => {
    if (!slot) return;
    setBusy(true); setMsg(null);
    const r = await rescheduleAction({ id, start: slot, reason: reason || undefined });
    setBusy(false);
    if (!r.ok) { setMsg({ kind: 'bad', text: `${r.message} Your original appointment is still booked.` }); if (r.code === 'slot_taken') setSlot(null); return; }
    if (r.outcome === 'review_requested') { setMsg({ kind: 'ok', text: 'Request sent. The studio will review it and confirm. Your original appointment is still booked.' }); setPanel(null); router.refresh(); return; }
    setMsg({ kind: 'ok', text: `Moved to ${dateTimeLabel(slot)}. We’ve emailed the new time.` }); setPanel(null); router.refresh();
  };
  const cancel = async () => {
    setBusy(true); setMsg(null);
    const r = await cancelAction({ id, reason: reason || undefined, waive: staff && waive, waiveReason: staff && waive ? reason : undefined });
    setBusy(false);
    if (!r.ok) { setMsg({ kind: 'bad', text: r.message }); return; }
    setMsg({ kind: 'ok', text: r.fee > 0 ? `Cancelled. Simulated late-cancellation amount: ${money(r.fee)} (nothing is charged in this preview).` : 'Cancelled. No fee applies.' }); setPanel(null); router.refresh();
  };

  return (
    <div className="manage">
      <div className="manage-actions">
        <button type="button" className="btn btn-sm btn-ghost" disabled={!offeringId} aria-expanded={panel === 'move'} onClick={() => { setPanel(panel === 'move' ? null : 'move'); setMsg(null); setSlot(null); }}>{staff ? 'Reschedule' : 'Reschedule'}</button>
        <button type="button" className="btn btn-sm btn-ghost" aria-expanded={panel === 'cancel'} onClick={() => (panel === 'cancel' ? setPanel(null) : void openCancel())}>Cancel</button>
      </div>
      {msg && <p role={msg.kind === 'bad' ? 'alert' : 'status'} className={msg.kind === 'bad' ? 'field-error' : 'notice'} style={{ marginTop: 12 }}>{msg.text}</p>}

      {panel === 'move' && offeringId && (
        <div className="panel">
          <h3 className="display h-md">Choose a new time</h3>
          <p className="small muted">Currently {dateTimeLabel(startsAt)}.</p>
          {late && !staff && <div className="notice"><strong>This appointment is inside {cutoffHours} hours.</strong> You can request a new time and the studio will review it. Your current time stays booked until they confirm.</div>}
          {late && staff && <div className="field"><label htmlFor={`r-${id}`}>Reason for moving inside the notice window (kept in the audit log)</label><input id={`r-${id}`} type="text" value={reason} onChange={(e) => setReason(e.target.value)} /></div>}
          <SlotPicker offeringId={offeringId} today={today} value={slot} onChange={setSlot} />
          <div className="manage-actions">
            <button type="button" className="btn btn-primary btn-sm" disabled={!slot || busy || (staff && late && !reason.trim())} onClick={() => void move()}>
              {busy ? 'Saving…' : late && !staff ? 'Send request' : slot ? `Move to ${dateTimeLabel(slot)}` : 'Pick a time'}
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPanel(null)}>Keep my time</button>
          </div>
        </div>
      )}

      {panel === 'cancel' && (
        <div className="panel">
          <h3 className="display h-md">Cancel this appointment?</h3>
          {!preview && !msg && <p className="muted" aria-busy="true">Checking the cancellation policy…</p>}
          {preview && (preview.late
            ? <div className="notice notice-bad"><strong>Inside {preview.cutoff / 60} hours.</strong> The published policy is {preview.pct}% of the price: <strong>{money(preview.fee)}</strong>. In this preview that amount is simulated and nothing is charged.</div>
            : <div className="notice">Free to cancel. You’re outside the {preview.cutoff / 60}-hour window.</div>)}
          <div className="field"><label htmlFor={`c-${id}`}>{staff && waive ? 'Reason for waiving the fee (kept in the audit log)' : 'Reason (optional)'}</label><input id={`c-${id}`} type="text" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          {staff && preview?.late && <label className="check"><input type="checkbox" checked={waive} onChange={(e) => setWaive(e.target.checked)} /> Waive the simulated fee</label>}
          <div className="manage-actions">
            <button type="button" className="btn btn-primary btn-sm" disabled={busy || !preview || (staff && waive && !reason.trim())} onClick={() => void cancel()}>{busy ? 'Cancelling…' : 'Yes, cancel it'}</button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPanel(null)}>Keep it</button>
          </div>
        </div>
      )}
    </div>
  );
}
