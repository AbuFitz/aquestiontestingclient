'use client';
import { useState } from 'react';
import { contactAction } from '@/lib/actions/contact';

export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const [v, setV] = useState({ name: '', email: '', message: '', website: '' });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setState(null);
    const r = await contactAction(v);
    setBusy(false);
    if (r.ok) { setState({ ok: true, text: 'Thanks. In this preview your message is kept in the sandbox only. Nothing has been sent to the studio.' }); setV({ name: '', email: '', message: '', website: '' }); }
    else setState({ ok: false, text: r.message });
  };
  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      <p className="small muted">Preview form: use sample details. Messages are stored in the demo outbox, not emailed.</p>
      <div className="field"><label htmlFor="c-name">Your name</label><input id="c-name" autoComplete="name" required maxLength={80} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></div>
      <div className="field"><label htmlFor="c-email">Email</label><input id="c-email" type="email" autoComplete="email" required maxLength={254} value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></div>
      <div className="field"><label htmlFor="c-msg">Message</label><textarea id="c-msg" required maxLength={1500} value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} /></div>
      <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px' }}><label>Leave empty<input tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => setV({ ...v, website: e.target.value })} /></label></div>
      {state && <p role={state.ok ? 'status' : 'alert'} className={state.ok ? 'notice' : 'field-error'}>{state.text}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
    </form>
  );
}
