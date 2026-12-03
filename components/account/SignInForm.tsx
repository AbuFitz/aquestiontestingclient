'use client';
import { useState } from 'react';
import { sendSignInLink } from '@/lib/actions/booking';

export function SignInForm({ next, demoMailbox }: { next: string; demoMailbox: string | null }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (sent) {
    return (
      <div className="notice" role="status">
        <p><strong>Check your email for a sign-in link.</strong></p>
        <p className="small" style={{ marginTop: 6 }}>It was sent to {email}. The link works once and expires soon.</p>
        {demoMailbox && <p className="small" style={{ marginTop: 6 }}>Preview only: <a href={demoMailbox} target="_blank" rel="noopener noreferrer">open the sandbox mailbox</a> to read it.</p>}
      </div>
    );
  }
  return (
    <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(null); const r = await sendSignInLink(email, next); setBusy(false); if (r.ok) setSent(true); else setErr(r.message); }} style={{ display: 'grid', gap: 16 }}>
      <div className="field"><label htmlFor="email">Email address</label><input id="email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby={err ? 'si-err' : undefined} /></div>
      {err && <p id="si-err" role="alert" className="field-error">{err}</p>}
      <button type="submit" className="btn btn-primary" disabled={busy} style={{ justifySelf: 'start' }}>{busy ? 'Sending…' : 'Email me a sign-in link'}</button>
    </form>
  );
}
