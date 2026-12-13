import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import './signin.css';
import { SignInPanel } from '@/components/account/SignInPanel';
import { Wordmark } from '@/components/Wordmark';
import { getViewer } from '@/lib/viewer';
import { env } from '@/lib/env';
import personas from '@/lib/demo/personas.json';
import { enterAs } from '@/lib/actions/demo';
import { dbAvailable } from '@/lib/clock';
import { OfflineNotice } from '@/components/OfflineNotice';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Sign in to My bookings' };

// The front door follows the True To Detail login: a dark hero that collapses into a rounded light sheet, a sliding pill switch,
// pill buttons. Same app, same brand as the site the customer just came from.
export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next = '/account', error } = await searchParams;
  const safe = next.startsWith('/') && !next.startsWith('//') ? next : '/account';
  if (!(await dbAvailable())) return <main id="main" className="theme-paper"><OfflineNotice what="Sign-in" /></main>;
  if (await getViewer()) redirect(safe);
  return (
    <div className="signin">
      <div className="preview-bar" role="note">OneSimpleSite concept preview · sample data · <Link href="/terms">Terms</Link></div>
      <main id="main" className="signin-main">
        <div className="signin-hero">
          <Wordmark />
          <p className="eyebrow signin-eyebrow">My bookings</p>
          <h1 className="display signin-title">Welcome<span className="signin-dot">.</span></h1>
        </div>
        <div className="signin-sheet theme-paper">
          <div className="signin-card">
            {error === 'link' && <div className="notice notice-bad" role="alert" style={{ marginBottom: 20 }}><strong>That sign-in link has expired or was already used.</strong> Request a new one below.</div>}
            <SignInPanel next={safe} demoMailbox={env.demoMode() && env.mailpitUrl() ? env.mailpitUrl() : null} />
            {env.demoMode() && (
              <section className="signin-demo" aria-labelledby="demo-h">
                <h2 id="demo-h" className="signin-demo-h">Open demo: jump in as anyone</h2>
                <p className="small muted">Sample accounts, no password needed. Customers see My bookings; staff see the studio.</p>
                <form action={enterAs} className="signin-demo-grid">
                  {personas.personas.map((x) => (
                    <button key={x.key} name="persona" value={x.key} type="submit" className="signin-demo-btn">
                      <span>{x.label}</span><small>{x.role === 'customer' ? 'My bookings' : x.role === 'owner' ? 'Whole studio' : 'Own diary'}</small>
                    </button>
                  ))}
                </form>
              </section>
            )}
            <p className="signin-legal small muted"><Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link> · <Link href="/booking-policy">Booking policy</Link></p>
          </div>
        </div>
      </main>
    </div>
  );
}
