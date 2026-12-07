import type { Metadata } from 'next';
import { PageHero } from '@/components/PageHero';

export const metadata: Metadata = { title: 'Cookies · REPHAIR booking preview' };

// Inventory verified against the running app (see docs/showcase/storage-inventory.md). Update both together.
const ITEMS = [
  { name: 'rph_gate', kind: 'Cookie', by: 'This site', purpose: 'Remembers that you entered the preview access code. HttpOnly.', life: '12 hours' },
  { name: 'sb-…-auth-token', kind: 'Cookie', by: 'This site (sign-in service)', purpose: 'Keeps you signed in to My bookings or the studio. Only set after you sign in.', life: 'Up to 1 week, or until you sign out' },
  { name: 'sb-…-auth-token-code-verifier', kind: 'Cookie', by: 'This site (sign-in service)', purpose: 'Completes the emailed sign-in link securely. Only set while signing in.', life: 'Short-lived, removed when the link is used' },
  { name: 'rph_draft', kind: 'Session storage', by: 'This site', purpose: 'Keeps your service and time choices if you leave the booking page to sign in.', life: 'Until the tab is closed' },
];

export default function Cookies() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Cookies" />
      <section className="section section-paper"><div className="container">
        <div className="prose"><p>The preview uses storage needed for sign-in and session security. Optional tracking is disabled.</p></div>
        <div className="tbl-wrap" style={{ marginTop: 28 }}>
          <table className="tbl">
            <caption className="sr-only">Storage used by this preview</caption>
            <thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Set by</th><th scope="col">Purpose</th><th scope="col">Lasts</th></tr></thead>
            <tbody>{ITEMS.map((i) => <tr key={i.name}><th scope="row" style={{ textTransform: 'none', letterSpacing: 0, fontSize: '0.9375rem', opacity: 1 }}><code>{i.name}</code></th><td data-l="Type">{i.kind}</td><td data-l="Set by">{i.by}</td><td data-l="Purpose">{i.purpose}</td><td data-l="Lasts">{i.life}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="prose" style={{ marginTop: 28 }}>
          <p>All of the above is strictly necessary to provide what you ask for, so there is no consent banner. No advertising, analytics or third-party cookies are set, and there are no third-party scripts, fonts or embedded maps.</p>
          <p className="small muted">Before a live launch this page must be re-checked against the deployed site’s real storage and scripts, including any analytics or booking widget the studio chooses to add.</p>
        </div>
      </div></section>
    </>
  );
}
