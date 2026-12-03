'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  saveTemplateAction, setPolicyAction, updateBarberAction, updateHoursAction, updateServiceAction, updateStudioAction,
} from '@/lib/actions/studio';
import type { ActionResult } from '@/lib/errors';

function useSave() {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>, okText = 'Saved.') => start(async () => {
    setMsg(null); const r = await fn();
    setMsg(r.ok ? { ok: true, text: okText } : { ok: false, text: r.message });
    if (r.ok) router.refresh();
  });
  const note = msg && <p role={msg.ok ? 'status' : 'alert'} className={msg.ok ? 'small' : 'field-error'}>{msg.text}</p>;
  return { run, pending, note };
}

export function ServiceRow({ s }: { s: { id: string; name: string; price: number; duration: number; buffer: number; status: 'active' | 'pending' | 'retired'; barber: string } }) {
  const [price, setPrice] = useState(String(s.price / 100)); const [dur, setDur] = useState(String(s.duration)); const [buf, setBuf] = useState(String(s.buffer)); const [status, setStatus] = useState(s.status);
  const { run, pending, note } = useSave();
  const id = `svc-${s.id}`;
  return (
    <form className="inline-form" onSubmit={(e) => { e.preventDefault(); run(() => updateServiceAction({ id: s.id, price: Number(price), duration: Number(dur), buffer: Number(buf), status })); }} aria-label={`${s.barber}: ${s.name}`}>
      <div><strong>{s.name}</strong><br /><span className="small muted">{s.barber}</span></div>
      <div className="field"><label htmlFor={`${id}-p`}>Price (£)</label><input id={`${id}-p`} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></div>
      <div className="field"><label htmlFor={`${id}-d`}>Minutes</label><input id={`${id}-d`} inputMode="numeric" value={dur} onChange={(e) => setDur(e.target.value)} /></div>
      <div className="field"><label htmlFor={`${id}-b`}>Buffer</label><input id={`${id}-b`} inputMode="numeric" value={buf} onChange={(e) => setBuf(e.target.value)} /></div>
      <div className="field"><label htmlFor={`${id}-s`}>Status</label><select id={`${id}-s`} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}><option value="active">Bookable</option><option value="retired">Hidden</option></select></div>
      <div><button className="btn btn-sm btn-ghost" disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>{note}</div>
    </form>
  );
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export function HoursForm({ hours }: { hours: { weekday: number; opens: string | null; closes: string | null }[] }) {
  const [rows, setRows] = useState(DAYS.map((_, i) => { const h = hours.find((x) => x.weekday === i + 1); return { weekday: i + 1, open: !!h?.opens, opens: h?.opens?.slice(0, 5) ?? '10:00', closes: h?.closes?.slice(0, 5) ?? '19:00' }; }));
  const { run, pending, note } = useSave();
  const set = (i: number, patch: Partial<(typeof rows)[number]>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <form onSubmit={(e) => { e.preventDefault(); run(() => updateHoursAction(rows.map((r) => ({ weekday: r.weekday, opens: r.open ? r.opens : null, closes: r.open ? r.closes : null })))); }}>
      <p className="small muted">Studio opening hours bound what can be booked. Each barber’s own shifts sit inside them.</p>
      {rows.map((r, i) => (
        <div key={r.weekday} className="inline-form">
          <strong>{DAYS[i]}</strong>
          <label className="check"><input type="checkbox" checked={r.open} onChange={(e) => set(i, { open: e.target.checked })} /> Open</label>
          <div className="field"><label htmlFor={`h-o-${i}`}>Opens</label><input id={`h-o-${i}`} type="time" disabled={!r.open} value={r.opens} onChange={(e) => set(i, { opens: e.target.value })} /></div>
          <div className="field"><label htmlFor={`h-c-${i}`}>Closes</label><input id={`h-c-${i}`} type="time" disabled={!r.open} value={r.closes} onChange={(e) => set(i, { closes: e.target.value })} /></div>
        </div>
      ))}
      <div className="manage-actions"><button className="btn btn-primary btn-sm" disabled={pending}>{pending ? 'Saving…' : 'Save hours'}</button></div>{note}
    </form>
  );
}

export function PolicyForm({ cutoff, late, noShow }: { cutoff: number; late: number; noShow: number }) {
  const [c, setC] = useState(String(cutoff / 60)); const [l, setL] = useState(String(late)); const [n, setN] = useState(String(noShow)); const [why, setWhy] = useState('');
  const { run, pending, note } = useSave();
  return (
    <form className="panel" onSubmit={(e) => { e.preventDefault(); run(() => setPolicyAction({ cutoff: Math.round(Number(c) * 60), late: Number(l), noShow: Number(n), note: why }), 'New policy saved. It applies to bookings made from now on; existing bookings keep the policy they were made under.'); }}>
      <div className="two">
        <div className="field"><label htmlFor="po-c">Free cancellation until (hours before)</label><input id="po-c" inputMode="decimal" value={c} onChange={(e) => setC(e.target.value)} /></div>
        <div className="field"><label htmlFor="po-l">Late cancellation fee (% of price)</label><input id="po-l" inputMode="numeric" value={l} onChange={(e) => setL(e.target.value)} /></div>
      </div>
      <div className="two">
        <div className="field"><label htmlFor="po-n">No-show fee (% of price)</label><input id="po-n" inputMode="numeric" value={n} onChange={(e) => setN(e.target.value)} /></div>
        <div className="field"><label htmlFor="po-w">Note for the record <span className="muted">(optional)</span></label><input id="po-w" maxLength={200} value={why} onChange={(e) => setWhy(e.target.value)} /></div>
      </div>
      <p className="small muted">In this preview fees are simulated: nothing is ever charged.</p>
      <div className="manage-actions"><button className="btn btn-primary btn-sm" disabled={pending}>{pending ? 'Saving…' : 'Save as new version'}</button></div>{note}
    </form>
  );
}

export function TemplateForm({ t }: { t: { key: string; subject: string; heading: string; intro: string } }) {
  const [subject, setS] = useState(t.subject); const [heading, setH] = useState(t.heading); const [intro, setI] = useState(t.intro);
  const { run, pending, note } = useSave();
  return (
    <form className="panel" onSubmit={(e) => { e.preventDefault(); run(() => saveTemplateAction({ key: t.key, subject, heading, intro })); }} aria-label={`Email: ${t.key}`}>
      <p className="eyebrow">{t.key.replace('_', ' ')}</p>
      <div className="field"><label htmlFor={`t-s-${t.key}`}>Subject</label><input id={`t-s-${t.key}`} value={subject} onChange={(e) => setS(e.target.value)} /></div>
      <div className="field"><label htmlFor={`t-h-${t.key}`}>Heading</label><input id={`t-h-${t.key}`} value={heading} onChange={(e) => setH(e.target.value)} /></div>
      <div className="field"><label htmlFor={`t-i-${t.key}`}>Opening line</label><textarea id={`t-i-${t.key}`} value={intro} onChange={(e) => setI(e.target.value)} /></div>
      <p className="small muted">Placeholders: {'{{service}} {{barber}} {{date}} {{time}} {{reference}} {{when}}'}. The address, directions and layout are fixed.</p>
      <div className="manage-actions"><button className="btn btn-ghost btn-sm" disabled={pending}>{pending ? 'Saving…' : 'Save email'}</button></div>{note}
    </form>
  );
}

export function BarberRow({ b }: { b: { id: string; name: string; bio: string; active: boolean } }) {
  const [bio, setBio] = useState(b.bio); const [active, setActive] = useState(b.active);
  const { run, pending, note } = useSave();
  return (
    <form className="inline-form" onSubmit={(e) => { e.preventDefault(); run(() => updateBarberAction({ id: b.id, active, bio })); }} aria-label={b.name}>
      <strong>{b.name}</strong>
      <div className="field" style={{ gridColumn: 'span 2' }}><label htmlFor={`b-${b.id}`}>Line on the website</label><input id={`b-${b.id}`} value={bio} maxLength={200} onChange={(e) => setBio(e.target.value)} /></div>
      <label className="check"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Taking bookings</label>
      <div><button className="btn btn-sm btn-ghost" disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>{note}</div>
    </form>
  );
}

export function StudioRules({ lead, horizon, step }: { lead: number; horizon: number; step: number }) {
  const [l, setL] = useState(String(lead)); const [h, setH] = useState(String(horizon)); const [s, setS] = useState(String(step));
  const { run, pending, note } = useSave();
  return (
    <form className="panel" onSubmit={(e) => { e.preventDefault(); run(() => updateStudioAction({ lead: Number(l), horizon: Number(h), step: Number(s) })); }}>
      <div className="two">
        <div className="field"><label htmlFor="sr-l">Shortest notice for online booking (minutes)</label><input id="sr-l" inputMode="numeric" value={l} onChange={(e) => setL(e.target.value)} /></div>
        <div className="field"><label htmlFor="sr-h">How far ahead people can book (days)</label><input id="sr-h" inputMode="numeric" value={h} onChange={(e) => setH(e.target.value)} /></div>
      </div>
      <div className="field"><label htmlFor="sr-s">Start times every (minutes)</label><select id="sr-s" value={s} onChange={(e) => setS(e.target.value)}>{[5, 10, 15, 20, 30].map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
      <div className="manage-actions"><button className="btn btn-primary btn-sm" disabled={pending}>{pending ? 'Saving…' : 'Save booking rules'}</button></div>{note}
    </form>
  );
}
