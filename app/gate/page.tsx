import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { GATE_COOKIE, issueGateToken, passcodeMatches } from '@/lib/gate';
import { env } from '@/lib/env';

export const metadata = { title: 'Preview access', robots: { index: false, follow: false } };

async function enter(formData: FormData) {
  'use server';
  const code = String(formData.get('passcode') ?? '');
  const next = String(formData.get('next') ?? '/');
  if (!passcodeMatches(code)) redirect(`/gate?error=1&next=${encodeURIComponent(next)}`);
  (await cookies()).set(GATE_COOKIE, await issueGateToken(), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 12,
  });
  redirect(next.startsWith('/') && !next.startsWith('//') ? next : '/');
}

export default async function Gate({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next = '/', error } = await searchParams;
  return (
    <main className="gate">
      <form action={enter} className="gate-card">
        <p className="eyebrow">OneSimpleSite concept preview</p>
        <h1 className="display">REPHAIR<br />Barber Studio</h1>
        <p>This preview uses sample customers and appointments. Enter the access code from your invitation.</p>
        <label htmlFor="passcode">Access code</label>
        <input id="passcode" name="passcode" type="password" autoComplete="off" required autoFocus aria-describedby={error ? 'gate-err' : undefined} />
        <input type="hidden" name="next" value={next} />
        {error && <p id="gate-err" role="alert" className="field-error">That code didn’t work. Check your invitation and try again.</p>}
        <button className="btn btn-primary" type="submit">Open preview</button>
        {env.demoMode() && <p className="muted small">Local development: the code is in .env.local.</p>}
      </form>
    </main>
  );
}
