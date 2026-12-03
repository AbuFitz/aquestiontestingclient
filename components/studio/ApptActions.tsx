'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ManageBooking } from '@/components/account/ManageBooking';
import { declineLateAction, markAction, saveNoteAction } from '@/lib/actions/studio';
import { rescheduleAction } from '@/lib/actions/booking';
import { dateTimeLabel, money } from '@/lib/format';

type P = {
  id: string; offeringId: string | null; today: string; startsAt: string; status: string; started: boolean; late: boolean; cutoffHours: number;
  lateReviewTo: string | null; price: number; lateFeeQuote: number; note: string;
};

// Staff controls for one appointment: outcome, move/cancel (with override reasons), late requests and a private note.
export function ApptActions(p: P) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [waive, setWaive] = useState(false); const [waiveWhy, setWaiveWhy] = useState('');
  const [note, setNote] = useState(p.note); const [noteMsg, setNoteMsg] = useState<string | null>(null);
  const [why, setWhy] = useState('');
  const open = p.status === 'booked';

  const mark = async (outcome: 'completed' | 'no_show') => {
    setBusy(true); setMsg(null);
    const r = await markAction({ id: p.id, outcome, waive: outcome === 'no_show' && waive, waiveReason: outcome === 'no_show' && waive ? waiveWhy : undefined });
    setBusy(false);
    if (!r.ok) { setMsg({ ok: false, text: r.message }); return; }
    setMsg({ ok: true, text: outcome === 'completed' ? 'Marked as completed.' : r.fee ? `Marked as no-show. Simulated fee ${money(r.fee)} (nothing is charged in this preview).` : 'Marked as no-show. Fee waived.' });
    router.refresh();
  };
  const approve = async () => {
    if (!p.lateReviewTo) return;
    setBusy(true); setMsg(null);
    const r = await rescheduleAction({ id: p.id, start: p.lateReviewTo, reason: why || 'Approved customer request inside the notice window' });
    setBusy(false);
    if (!r.ok) { setMsg({ ok: false, text: `${r.message} The original time is unchanged.` }); return; }
    setMsg({ ok: true, text: `Moved to ${dateTimeLabel(p.lateReviewTo)}. The customer has been emailed.` }); router.refresh();
  };
  const decline = async () => {
    setBusy(true); setMsg(null);
    const r = await declineLateAction(p.id, why);
    setBusy(false);
    if (!r.ok) { setMsg({ ok: false, text: r.message }); return; }
    setMsg({ ok: true, text: 'Request declined. The booking stays where it was.' }); router.refresh();
  };
  const saveNote = async () => {
    setNoteMsg(null);
    const r = await saveNoteAction(p.id, note);
    setNoteMsg(r.ok ? 'Saved. Only staff can see this.' : r.message);
  };

  return (
    <div className="actions">
      {p.lateReviewTo && open && (
        <div className="notice notice-bad" role="group" aria-label="Late reschedule request">
          <p><strong>The customer asked to move this to {dateTimeLabel(p.lateReviewTo)}</strong> inside the {p.cutoffHours}-hour notice window.</p>
          <div className="field"><label htmlFor="late-why">Reason (kept in the audit log)</label><input id="late-why" value={why} onChange={(e) => setWhy(e.target.value)} /></div>
          <div className="manage-actions"><button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={approve}>Approve the move</button><button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={decline}>Decline</button></div>
        </div>
      )}

      {open && p.started && (
        <div className="outcome">
          <p className="eyebrow">This appointment has started</p>
          <div className="manage-actions">
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => mark('completed')}>Mark completed</button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => mark('no_show')}>Mark no-show</button>
          </div>
          <label className="check"><input type="checkbox" checked={waive} onChange={(e) => setWaive(e.target.checked)} /> Waive the no-show fee ({money(p.price)} simulated)</label>
          {waive && <div className="field"><label htmlFor="waive-why">Reason for waiving (kept in the audit log)</label><input id="waive-why" value={waiveWhy} onChange={(e) => setWaiveWhy(e.target.value)} /></div>}
        </div>
      )}
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={msg.ok ? 'notice' : 'field-error'}>{msg.text}</p>}

      {open && <ManageBooking id={p.id} offeringId={p.offeringId} today={p.today} startsAt={p.startsAt} late={p.late} cutoffHours={p.cutoffHours} staff />}

      <div className="field" style={{ marginTop: 18 }}>
        <label htmlFor="staff-note">Private note <span className="muted">(staff only, never shown to the customer)</span></label>
        <textarea id="staff-note" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
        <div className="manage-actions"><button type="button" className="btn btn-ghost btn-sm" onClick={saveNote}>Save note</button></div>
        {noteMsg && <p role="status" className="small">{noteMsg}</p>}
      </div>
    </div>
  );
}
