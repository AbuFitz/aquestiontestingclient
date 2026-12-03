'use client';
import { useState } from 'react';
import { updateProfile } from '@/lib/actions/account';

export function ProfileForm({ name, phone, email }: { name: string; phone: string; email: string }) {
  const [n, setN] = useState(name), [p, setP] = useState(phone);
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); const r = await updateProfile({ name: n, phone: p }); setBusy(false); setState({ ok: r.ok, text: r.ok ? 'Saved.' : r.message }); }} style={{ display: 'grid', gap: 14, maxWidth: 460 }}>
      <div className="field"><label htmlFor="pn">Name</label><input id="pn" type="text" required maxLength={80} value={n} onChange={(e) => setN(e.target.value)} autoComplete="name" /></div>
      <div className="field"><label htmlFor="pp">Phone <span className="muted">(optional)</span></label><input id="pp" type="tel" maxLength={30} value={p} onChange={(e) => setP(e.target.value)} autoComplete="tel" /></div>
      <div className="field"><label htmlFor="pe">Email</label><input id="pe" type="email" value={email} readOnly aria-readonly="true" /><p className="small muted">Verified by your sign-in link.</p></div>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <button className="btn btn-primary btn-sm" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save profile'}</button>
        {state && <span role={state.ok ? 'status' : 'alert'} className={state.ok ? '' : 'field-error'}>{state.text}</span>}
      </div>
    </form>
  );
}
