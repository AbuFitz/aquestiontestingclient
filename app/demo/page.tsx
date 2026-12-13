import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import '../site.css';
import personas from '@/lib/demo/personas.json';
import { enterAs, setClock } from '@/lib/actions/demo';
import { CLOCK_PRESETS } from '@/lib/demo/clock-presets';
import { appNow } from '@/lib/clock';
import { dateTimeLabel } from '@/lib/format';
import { env } from '@/lib/env';
import { getViewer } from '@/lib/viewer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Walkthrough', robots: { index: false, follow: false } };

export default async function Demo({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!env.demoMode()) notFound();
  const { error } = await searchParams;
  const [now, viewer] = await Promise.all([appNow(), getViewer()]);
  return (
    <div className="theme-paper">
      <div className="container" style={{ paddingBlock: 'clamp(32px, 5vw, 72px)' }}>
        <p className="eyebrow">OneSimpleSite concept preview</p>
        <h1 className="display h-xl" style={{ margin: '10px 0 16px' }}>Walkthrough</h1>
        <p className="lede">Everything here is sample data. Pick a role to see the same studio from each side. Roles exist only in this preview.</p>
        {error && <div className="notice notice-bad" role="alert" style={{ marginTop: 16 }}>{error === 'nokey' ? 'Persona sign-in needs SUPABASE_SERVICE_ROLE_KEY on this deployment. Add it in the host’s environment settings and redeploy.' : 'Couldn’t start that session. Try again.'}</div>}
        {viewer && <p className="muted" style={{ marginTop: 14 }}>Signed in as {viewer.email} ({viewer.role}).</p>}

        <section style={{ marginTop: 40 }} aria-labelledby="roles-h">
          <h2 id="roles-h" className="display h-md">View as</h2>
          <form action={enterAs} className="demo-roles">
            {personas.personas.map((p) => (
              <button key={p.key} name="persona" value={p.key} className="demo-role" type="submit">
                <span className="display">{p.label}</span>
                <span className="small muted">{p.role === 'customer' ? 'My bookings' : p.role === 'owner' ? 'Whole studio, settings' : 'Own diary only'}</span>
              </button>
            ))}
          </form>
        </section>

        <section style={{ marginTop: 44 }} aria-labelledby="clock-h">
          <h2 id="clock-h" className="display h-md">Studio clock</h2>
          <p>The preview runs on a fixed clock so the walkthrough is repeatable. It is now <strong>{dateTimeLabel(now)}</strong>.</p>
          <form action={setClock} className="demo-clock">
            {CLOCK_PRESETS.map((c) => (<button key={c.key} name="clock" value={c.key} className="btn btn-sm btn-ghost" type="submit">{c.label}</button>))}
            <button name="clock" value="real" className="btn btn-sm btn-ghost" type="submit">Real time</button>
          </form>
        </section>

        <section style={{ marginTop: 44 }}>
          <h2 className="display h-md">Walkthrough route</h2>
          <ol className="walk">
            <li><Link href="/">Storefront</Link>: hero, menu, team, rear entrance.</li>
            <li><Link href="/links">/links</Link>: the Instagram-bio page, at phone width.</li>
            <li><Link href="/book?barber=jack&service=haircut">Book Jack’s haircut</Link>, confirm, read the confirmation.</li>
            <li>Move it from <Link href="/account">My bookings</Link>.</li>
            <li>Open <Link href="/studio">the studio diary</Link> as Jack or the owner and see the same booking.</li>
            <li>Block Jack’s break, then re-check the booking page: the slot is gone.</li>
            <li>Read the emails in <Link href="/studio/emails">the sandbox outbox</Link>.</li>
          </ol>
        </section>
      </div>
    </div>
  );
}
