'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { addDays, dateTimeLabel, dayLabel, dayShort, duration, money, timeLabel, ymd } from '@/lib/format';
import { bookAction, sendSignInLink } from '@/lib/actions/booking';
import './book.css';

export type BookOffering = { id: string; slug: string; name: string; price: number; minutes: number; category: string; ageBand: string | null; family: string | null };
export type BookBarber = { slug: string; name: string; focus: string; offerings: BookOffering[] };
type Viewer = { email: string } | null;
type Initial = { barber: string | null; service: string | null; day: string | null; slot: string | null; step: string | null };
type Picked = { offeringId: string; barber: string; barberSlug: string; service: string; price: number; minutes: number };

const FAMILIES: { key: string; label: string }[] = [
  { key: 'haircut', label: 'Haircut' }, { key: 'haircut_beard', label: 'Haircut and beard' }, { key: 'sides_only', label: 'Sides only' },
  { key: 'sides_beard', label: 'Sides and beard' }, { key: 'shape_up', label: 'Shape up' },
];
const CATS: Record<string, string> = { haircuts: 'Haircuts', sides_fades: 'Sides and fades', cut_beard: 'Cut and beard', shape_ups: 'Shape-ups', age_banded: 'Age-banded cuts' };
const CAT_ORDER = ['haircuts', 'sides_fades', 'cut_beard', 'shape_ups', 'age_banded'];

export function BookFlow({ barbers, viewer, initial, today, policy, demoMailbox }: {
  barbers: BookBarber[]; viewer: Viewer; initial: Initial; today: string;
  policy: { cutoff: number; late: number; noShow: number }; demoMailbox: string | null;
}) {
  const router = useRouter();
  const [who, setWho] = useState<string | null>(initial.barber);               // 'any' | barber slug
  const [service, setService] = useState<string | null>(initial.service);       // offering slug, or family key when who === 'any'
  const [day, setDay] = useState<string | null>(initial.day);
  const [slot, setSlot] = useState<string | null>(initial.slot);
  const [confirming, setConfirming] = useState(initial.step === 'confirm' && !!initial.slot);
  const [starts, setStarts] = useState<string[] | null>(null);
  const [loadErr, setLoadErr] = useState(false);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [bookedFor, setBookedFor] = useState<'self' | 'dependant'>('self');
  const [dependant, setDependant] = useState('');
  const [note, setNote] = useState('');
  const [email, setEmail] = useState('');
  const [linkSent, setLinkSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const key = useRef<string>('');
  const heading = useRef<HTMLHeadingElement>(null);

  const barber = who && who !== 'any' ? barbers.find((b) => b.slug === who) ?? null : null;
  const offering = barber && service ? barber.offerings.find((o) => o.slug === service) ?? null : null;
  const family = who === 'any' ? service : null;
  const serviceChosen = !!(offering || (who === 'any' && FAMILIES.some((f) => f.key === family)));
  const step = !serviceChosen ? 1 : confirming && slot ? 3 : 2;

  // ---- URL is the draft: reload, back and the sign-in round trip all restore the same choices
  const sync = useCallback((next: Partial<Initial & { step: string | null }>) => {
    const p = new URLSearchParams();
    const v = { barber: who, service, day, slot, step: confirming ? 'confirm' : null, ...next };
    for (const [k, val] of Object.entries(v)) if (val) p.set(k, val);
    router.replace(`/book${p.size ? `?${p}` : ''}`, { scroll: false });
  }, [who, service, day, slot, confirming, router]);

  // Restore note / dependant across the sign-in round trip.
  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem('rph_draft') ?? 'null');
      if (d) { setNote(d.note ?? ''); setBookedFor(d.bookedFor ?? 'self'); setDependant(d.dependant ?? ''); }
    } catch { /* storage unavailable: the URL still carries the choices */ }
  }, []);
  useEffect(() => { try { sessionStorage.setItem('rph_draft', JSON.stringify({ note, bookedFor, dependant })); } catch { /* ignore */ } }, [note, bookedFor, dependant]);
  useEffect(() => { heading.current?.focus(); }, [step]);

  // ---- availability
  const [horizonFetched, setHorizonFetched] = useState(false);
  const load = useCallback(async (days: number) => {
    if (!serviceChosen) return;
    setLoadErr(false);
    const q = new URLSearchParams({ from: today, to: addDays(today, days - 1) });
    if (offering) q.set('offering', offering.id); else q.set('family', family!);
    try {
      const r = await fetch(`/api/availability?${q}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      const j = (await r.json()) as { starts: string[] };
      setStarts(j.starts);
    } catch { setLoadErr(true); }
  }, [serviceChosen, offering, family, today]);

  useEffect(() => { setStarts(null); setHorizonFetched(false); if (serviceChosen) void load(14); }, [serviceChosen, offering?.id, family, load]);

  const byDay = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const s of starts ?? []) { const d = ymd(s); (m.get(d) ?? m.set(d, []).get(d)!).push(s); }
    return m;
  }, [starts]);
  const dayList = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(today, i)), [today]);
  const firstWithTimes = dayList.find((d) => byDay.has(d)) ?? [...byDay.keys()].sort()[0] ?? null;
  useEffect(() => { if (starts && !day && firstWithTimes) { setDay(firstWithTimes); } }, [starts, day, firstWithTimes]);
  const times = day ? byDay.get(day) ?? [] : [];
  const nextAvailable = starts ? [...byDay.keys()].sort().find((d) => d > (day ?? today)) ?? null : null;

  // ---- who is it with? (specific barber, or the assignment for "any")
  useEffect(() => {
    setPicked(null);
    if (!slot || !serviceChosen) return;
    if (offering && barber) { setPicked({ offeringId: offering.id, barber: barber.name, barberSlug: barber.slug, service: offering.name, price: offering.price, minutes: offering.minutes }); return; }
    let live = true;
    void fetch(`/api/pick-any?${new URLSearchParams({ family: family!, start: slot })}`, { cache: 'no-store' }).then(async (r) => {
      if (!live) return;
      if (r.status === 409) { setNotice('That time has just been taken. Pick another time below.'); setSlot(null); setConfirming(false); void load(14); return; }
      const j = await r.json();
      setPicked({ offeringId: j.offeringId, barber: j.barber, barberSlug: j.barberSlug, service: j.service, price: j.price, minutes: j.minutes });
    }).catch(() => live && setLoadErr(true));
    return () => { live = false; };
  }, [slot, serviceChosen, offering, barber, family, load]);

  // ---- actions
  const chooseWho = (w: string) => { setWho(w); setService(null); setSlot(null); setDay(null); setConfirming(false); setNotice(null); sync({ barber: w, service: null, slot: null, day: null, step: null }); };
  const chooseService = (s: string) => { setService(s); setSlot(null); setDay(null); setConfirming(false); setNotice(null); sync({ service: s, slot: null, day: null, step: null }); };
  const chooseDay = (d: string) => { setDay(d); setSlot(null); setNotice(null); sync({ day: d, slot: null }); };
  const chooseSlot = (s: string) => { setSlot(s); setNotice(null); sync({ slot: s, day: ymd(s) }); };
  const back = (to: 1 | 2) => { setConfirming(false); setErr(null); if (to === 1) { setService(null); setSlot(null); setDay(null); sync({ service: null, slot: null, day: null, step: null }); } else sync({ step: null }); };
  const goConfirm = () => { setConfirming(true); setErr(null); key.current = crypto.randomUUID(); sync({ step: 'confirm' }); };

  const extendHorizon = async () => {
    if (horizonFetched) return;
    setHorizonFetched(true);
    const q = new URLSearchParams({ from: today, to: addDays(today, 27) });
    if (offering) q.set('offering', offering.id); else q.set('family', family!);
    const r = await fetch(`/api/availability?${q}`, { cache: 'no-store' });
    if (r.ok) { const j = (await r.json()) as { starts: string[] }; setStarts(j.starts); }
  };

  const confirm = async () => {
    if (!picked || !slot) return;
    if (bookedFor === 'dependant' && !dependant.trim()) { setErr('Add the first name of the person you are booking for.'); return; }
    setBusy(true); setErr(null);
    if (!key.current) key.current = crypto.randomUUID();
    const res = await bookAction({ offeringId: picked.offeringId, start: slot, key: key.current, bookedFor, dependant: dependant.trim() || undefined, note: note.trim() || undefined });
    if (res.ok) { try { sessionStorage.removeItem('rph_draft'); } catch { /* ignore */ } router.push(`/booking/confirmation/${res.reference}`); return; }
    setBusy(false);
    if (res.code === 'slot_taken' || res.code === 'too_soon') {
      // keep service, day and everything typed; just release the time and show what is left
      setNotice(res.message); setSlot(null); setConfirming(false); key.current = '';
      sync({ slot: null, step: null }); void load(14); return;
    }
    setErr(res.message);
  };

  const signIn = async () => {
    setBusy(true); setErr(null);
    const p = new URLSearchParams({ barber: who!, service: service!, slot: slot!, step: 'confirm' });
    if (day) p.set('day', day);
    const res = await sendSignInLink(email, `/book?${p}`);
    setBusy(false);
    if (res.ok) setLinkSent(true); else setErr(res.message);
  };

  // ---------------------------------------------------------------- render
  const summaryName = offering ? offering.name : FAMILIES.find((f) => f.key === family)?.label;
  const whoName = barber ? barber.name : 'Any available barber';

  return (
    <div className="book">
      <ol className="book-steps" aria-label="Booking steps">
        {['Choose a service', 'Choose a time', 'Confirm your booking'].map((t, i) => (
          <li key={t} aria-current={step === i + 1 ? 'step' : undefined} className={step > i + 1 ? 'done' : ''}><span>{i + 1}</span>{t}</li>
        ))}
      </ol>

      {notice && <div className="notice notice-bad" role="alert"><strong>{notice}</strong></div>}

      {step === 1 && (
        <section aria-labelledby="s1">
          <h2 id="s1" ref={heading} tabIndex={-1} className="display h-lg">Choose a service</h2>
          <fieldset className="who">
            <legend className="sr-only">Choose a barber</legend>
            {[{ slug: 'any', name: 'Any available barber', sub: 'First suitable time' }, ...barbers.map((b) => ({ slug: b.slug, name: b.name, sub: b.focus }))].map((b) => (
              <label key={b.slug} className="who-opt">
                <input type="radio" name="who" value={b.slug} checked={who === b.slug} onChange={() => chooseWho(b.slug)} />
                <span className="who-name">{b.name}</span><span className="who-sub">{b.sub}</span>
              </label>
            ))}
          </fieldset>

          {!who && <p className="muted">Choose a barber to see their menu, or pick “Any available barber”.</p>}
          {barber && (
            <div className="svc-list">
              {CAT_ORDER.map((c) => {
                const list = barber.offerings.filter((o) => o.category === c);
                if (!list.length) return null;
                return (
                  <div key={c}>
                    <h3>{CATS[c]}</h3>
                    <ul>{list.map((o) => (
                      <li key={o.id}><button type="button" className="svc" onClick={() => chooseService(o.slug)}>
                        <span className="svc-name">{o.name}{o.ageBand && <small>{o.ageBand}</small>}</span>
                        <span className="svc-min">{duration(o.minutes)}</span><span className="svc-price">{money(o.price)}</span>
                      </button></li>
                    ))}</ul>
                  </div>
                );
              })}
            </div>
          )}
          {who === 'any' && (
            <div className="svc-list">
              <p className="muted">We’ll show you who you’d be booked with, the price and the length before you confirm.</p>
              <ul>{FAMILIES.map((f) => {
                const opts = barbers.flatMap((b) => b.offerings.filter((o) => o.family === f.key));
                if (!opts.length) return null;
                const lo = Math.min(...opts.map((o) => o.price)), hi = Math.max(...opts.map((o) => o.price));
                const ml = Math.min(...opts.map((o) => o.minutes)), mh = Math.max(...opts.map((o) => o.minutes));
                return (
                  <li key={f.key}><button type="button" className="svc" onClick={() => chooseService(f.key)}>
                    <span className="svc-name">{f.label}<small>{opts.length} barbers</small></span>
                    <span className="svc-min">{ml === mh ? duration(ml) : `${ml}–${mh} min`}</span>
                    <span className="svc-price">{lo === hi ? money(lo) : `${money(lo)}–${money(hi)}`}</span>
                  </button></li>
                );
              })}</ul>
            </div>
          )}
        </section>
      )}

      {step === 2 && (
        <section aria-labelledby="s2">
          <h2 id="s2" ref={heading} tabIndex={-1} className="display h-lg">Choose a time</h2>
          <p className="sel-summary"><strong>{summaryName}</strong> with {whoName}{offering && <> · {money(offering.price)} · {duration(offering.minutes)}</>} <button type="button" className="link-btn" onClick={() => back(1)}>Change</button></p>

          {loadErr && <div className="notice notice-bad" role="alert"><p>We couldn’t load times. Nothing has been booked.</p><button type="button" className="btn btn-sm btn-ghost" onClick={() => void load(14)}>Try again</button></div>}
          {!starts && !loadErr && <div className="skeleton" aria-busy="true" aria-label="Loading times"><span /><span /><span /><span /></div>}

          {starts && (
            <>
              <div className="days" role="group" aria-label="Choose a day">
                {dayList.map((d) => {
                  const n = byDay.get(d)?.length ?? 0;
                  return (
                    <button key={d} type="button" className="day" aria-pressed={day === d} disabled={n === 0} onClick={() => chooseDay(d)}
                      aria-label={`${dayLabel(`${d}T12:00:00Z`)}, ${n ? `${n} times` : 'no times'}`}>
                      <span>{dayShort(`${d}T12:00:00Z`).split(' ')[0]}</span><b>{d.slice(8)}</b><i>{n ? `${n} times` : d === today ? 'None left' : 'Full'}</i>
                    </button>
                  );
                })}
              </div>
              <div className="slots" aria-live="polite">
                {day && times.length > 0 && (
                  <>
                    <h3>{dayLabel(`${day}T12:00:00Z`)}</h3>
                    <ul className="slot-grid">{times.map((s) => (
                      <li key={s}><button type="button" className="slot" aria-pressed={slot === s} onClick={() => chooseSlot(s)}>{timeLabel(s)}</button></li>
                    ))}</ul>
                  </>
                )}
                {(!day || times.length === 0) && (
                  <div className="empty">
                    <p className="display h-md">{day ? 'No times left that day.' : 'No times in the next two weeks.'}</p>
                    {nextAvailable ? (
                      <button type="button" className="btn btn-primary" onClick={() => chooseDay(nextAvailable)}>Next available: {dayLabel(`${nextAvailable}T12:00:00Z`)}</button>
                    ) : !horizonFetched ? (
                      <button type="button" className="btn btn-ghost" onClick={() => void extendHorizon()}>Look further ahead</button>
                    ) : <p className="muted">Nothing further ahead either. Try another barber or service.</p>}
                  </div>
                )}
              </div>
            </>
          )}

          <div className="book-bar">
            <div>{slot ? (<><strong>{dateTimeLabel(slot)}</strong><span>{picked ? `${picked.barber} · ${money(picked.price)} · ${duration(picked.minutes)}` : 'Checking…'}</span></>) : <span>Pick a time to continue</span>}</div>
            <button type="button" className="btn btn-primary" disabled={!slot || !picked} onClick={goConfirm}>Continue</button>
          </div>
        </section>
      )}

      {step === 3 && picked && slot && (
        <section aria-labelledby="s3">
          <h2 id="s3" ref={heading} tabIndex={-1} className="display h-lg">Confirm your booking</h2>
          <dl className="summary">
            <div><dt>Service</dt><dd>{picked.service}</dd></div>
            <div><dt>Barber</dt><dd>{picked.barber}</dd></div>
            <div><dt>When</dt><dd>{dateTimeLabel(slot)}</dd></div>
            <div><dt>Length</dt><dd>{duration(picked.minutes)}</dd></div>
            <div><dt>Price</dt><dd>{money(picked.price)}</dd></div>
            <div><dt>Where</dt><dd>Rear of Marlowes 77, HP1 1LF</dd></div>
          </dl>
          <p className="small"><button type="button" className="link-btn" onClick={() => back(2)}>Change time</button> · <button type="button" className="link-btn" onClick={() => back(1)}>Change service</button></p>

          <fieldset className="for">
            <legend>Who is this for?</legend>
            <label><input type="radio" name="for" checked={bookedFor === 'self'} onChange={() => setBookedFor('self')} /> Me</label>
            <label><input type="radio" name="for" checked={bookedFor === 'dependant'} onChange={() => setBookedFor('dependant')} /> Someone I’m booking for (child or dependant)</label>
            {bookedFor === 'dependant' && (
              <div className="field"><label htmlFor="dep">Their first name</label><input id="dep" type="text" maxLength={40} value={dependant} onChange={(e) => setDependant(e.target.value)} autoComplete="off" /><p className="small muted">First name only. We don’t ask for a date of birth.</p></div>
            )}
          </fieldset>
          <div className="field"><label htmlFor="note">Note for the barber <span className="muted">(optional)</span></label><textarea id="note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></div>

          <div className="notice">
            <p><strong>Cancellations and no-shows.</strong> Cancelling inside {policy.cutoff / 60} hours is {policy.late}% of the price; a no-show is {policy.noShow}%. In this preview those amounts are simulated and no payment is taken. <Link href="/booking-policy">Read the policy</Link></p>
          </div>

          {viewer ? (
            <div className="confirm-row">
              <p className="small">Booking as <strong>{viewer.email}</strong></p>
              <button type="button" className="btn btn-primary btn-lg" onClick={() => void confirm()} disabled={busy}>{busy ? 'Booking…' : `Confirm booking · ${money(picked.price)}`}</button>
            </div>
          ) : linkSent ? (
            <div className="notice" role="status">
              <p><strong>Check your email for a sign-in link.</strong> Open it on this device and you’ll come straight back here to confirm. Your choices are saved.</p>
              {demoMailbox && <p className="small">Preview only: <a href={demoMailbox} target="_blank" rel="noopener noreferrer">open the sandbox mailbox</a> to read it.</p>}
            </div>
          ) : (
            <form className="signin" onSubmit={(e) => { e.preventDefault(); void signIn(); }}>
              <div className="field"><label htmlFor="em">Your email</label><input id="em" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} /><p className="small muted">We email a sign-in link to verify it’s you. No password.</p></div>
              <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Sending…' : 'Email me a sign-in link'}</button>
            </form>
          )}
          {err && <p role="alert" className="field-error">{err}</p>}
        </section>
      )}
    </div>
  );
}
