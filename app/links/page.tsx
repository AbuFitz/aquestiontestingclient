import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, ChevronRight, MapPin, Scissors, Store, UserRound } from 'lucide-react';
import './links.css';
import { Wordmark } from '@/components/Wordmark';
import { SocialIcons } from '@/components/SocialIcons';
import { business, addressOneLine } from '@/lib/business';
import { env } from '@/lib/env';
import { getMenu, nextFreeByBarber } from '@/lib/menu';
import { appNow, whenLabel } from '@/lib/clock';
import { tiktok } from '@/lib/tiktok';

export const dynamic = 'force-dynamic';

// Local-search friendly title; the preview itself stays noindex via the root layout.
export const metadata: Metadata = {
  title: { absolute: 'Book a cut, prices and directions · REPHAIR Barber Studio, Hemel Hempstead' },
  description: `Book a haircut, see prices and barbers, and find the rear entrance at ${addressOneLine}.`,
  alternates: { canonical: '/links' },
  openGraph: { title: 'REPHAIR Barber Studio · Hemel Hempstead', description: 'Book a cut, see prices and barbers, get directions.', url: '/links', type: 'website', siteName: business.name },
  twitter: { card: 'summary_large_image', title: 'REPHAIR Barber Studio · Hemel Hempstead' },
};

// One screen for an Instagram bio. The booking destination comes from the shared record (the first-party flow in the demo).
export default async function Links() {
  const menu = await getMenu().catch(() => []);
  const free = menu.length ? await nextFreeByBarber(menu).catch(() => ({})) : {};
  const soonest = Object.entries(free as Record<string, string | null>).filter(([, v]) => v).sort(([, a], [, b]) => a!.localeCompare(b!))[0];
  const now = await appNow();
  const who = soonest ? menu.find((b) => b.slug === soonest[0])?.name.split(' ')[0] : null;

  return (
    <div className="links theme-dark">
      <main id="main" className="links-in">
        <header className="links-head">
          <Wordmark />
          <h1>{business.name} <span>· {business.locality}</span></h1>
        </header>

        <ul className="links-list">
          <li><Link className="link-row primary" href={business.booking.demoPath}>
            <CalendarDays aria-hidden="true" />
            <span>Book a cut{soonest && <small>Next free: {whenLabel(soonest[1]!, now)} with {who}</small>}</span>
            <ChevronRight className="go" aria-hidden="true" />
          </Link></li>
          <li><Link className="link-row" href="/services">
            <Scissors aria-hidden="true" /><span>Prices &amp; barbers</span><ChevronRight className="go" aria-hidden="true" />
          </Link></li>
          <li><Link className="link-row" href="/visit#rear-entrance">
            <MapPin aria-hidden="true" /><span>Get directions<small>{addressOneLine}</small></span><ChevronRight className="go" aria-hidden="true" />
          </Link></li>
          <li><Link className="link-row" href="/account">
            <UserRound aria-hidden="true" /><span>My bookings</span><ChevronRight className="go" aria-hidden="true" />
          </Link></li>
          <li><Link className="link-row" href="/">
            <Store aria-hidden="true" /><span>View full website</span><ChevronRight className="go" aria-hidden="true" />
          </Link></li>
        </ul>

        <a className="link-card" href={tiktok.profileUrl} target="_blank" rel="noopener noreferrer">
          <span className="link-card-covers" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/tiktok/studio.jpg" alt="" width={46} height={64} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/tiktok/haircut.jpg" alt="" width={46} height={64} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/tiktok/building.jpg" alt="" width={46} height={64} />
          </span>
          <span><strong>Jack on TikTok</strong><small>Barber and co-founder · {tiktok.followers} followers</small></span>
          <ChevronRight className="go" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>

        <footer className="links-foot">
          <SocialIcons />
          <p className="links-note">OneSimpleSite concept preview · sample data · <Link href="/terms">Terms</Link>{env.demoMode() ? <> · <Link href="/demo">Walkthrough</Link></> : null}</p>
        </footer>
      </main>
    </div>
  );
}
