'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SlotPicker } from '@/components/account/SlotPicker';
import { createBookingAction } from '@/lib/actions/studio';
import { dateTimeLabel, duration, money } from '@/lib/format';

type Off = { id: string; name: string; price: number; minutes: number };
type B = { id: string; name: string; offerings: Off[] };

// Phone or walk-in booking made by staff. Times come from the same availability the website shows,
// and the database re-checks the slot when it is saved.
export function NewBooking({ barbers, today, defaultBarber }: { barbers: B[]; today: string; defaultBarber?: string }) {
  const router = useRouter();
  const [barberId, setBarberId] = useState(defaultBarber ?? barbers[0]?.id ?? '');
  const barber = barbers.find((b) => b.id === barberId);
  const [offeringId, setOfferingId] = useState('');
  const offering = useMemo(() => barber?.offerings.find((o) => o.id === offeringId) ?? null, [barber, offeringId]);
  const [slot, setSlot] = useState<string | null>(null);
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [email, setEmail] = useState('');
  const [source, setSource] = useState<'phone' | 'walk_in'>('phone'); const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offering || !slot) return;
    setBusy(true); setErr(null);
    const r = await createBookingAction({ offeringId: offering.id, start: slot, name, phone, email, source, note });
    setBusy(false);
    if (!r.ok) { setErr(r.message); if (r.code === 'slot_taken') setSlot(null); return; }
    router.push(`/studio?appt=${r.reference}`); router.refresh();
  };

  return (
    <form className="panel" onSubmit={save} aria-label="New booking">
      <div className="two">
        <div className="field"><label htmlFor="nb-barber">Barber</label>
          <select id="nb-barber" value={barberId} onChange={(e) => { setBarberId(e.target.value); setOfferingId(''); setSlot(null); }}>
            {barbers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select></div>
        <div className="field"><label htmlFor="nb-svc">Service</label>
          <select id="nb-svc" value={offeringId} onChange={(e) => { setOfferingId(e.target.value); setSlot(null); }}>
            <option value="">Choose a service</option>
            {barber?.offerings.map((o) => <option key={o.id} value={o.id}>{o.name} · {money(o.price)} · {duration(o.minutes)}</option>)}
          </select></div>
      </div>
      {offering && <div><p className="eyebrow" style={{ marginBottom: 8 }}>Time</p><SlotPicker key={offering.id} offeringId={offering.id} today={today} value={slot} onChange={setSlot} /></div>}
      <div className="two">
        <div className="field"><label htmlFor="nb-name">Customer name</label><input id="nb-name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" /></div>
        <div className="field"><label htmlFor="nb-phone">Phone <span className="muted">(optional)</span></label><input id="nb-phone" inputMode="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="off" /></div>
      </div>
      <div className="field"><label htmlFor="nb-email">Email <span className="muted">(optional, sends the branded confirmation)</span></label><input id="nb-email" type="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" /></div>
      <fieldset className="who-set"><legend className="small">How did they book?</legend>
        <label className="check"><input type="radio" name="src" checked={source === 'phone'} onChange={() => setSource('phone')} /> Phone</label>
        <label className="check"><input type="radio" name="src" checked={source === 'walk_in'} onChange={() => setSource('walk_in')} /> Walk-in</label>
      </fieldset>
      <div className="field"><label htmlFor="nb-note">Note <span className="muted">(optional)</span></label><input id="nb-note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></div>
      {err && <p role="alert" className="field-error">{err}</p>}
      <div className="manage-actions"><button className="btn btn-primary btn-sm" disabled={busy || !offering || !slot || !name.trim()}>{busy ? 'Saving…' : slot ? `Book ${dateTimeLabel(slot)}` : 'Choose a time'}</button></div>
    </form>
  );
}
