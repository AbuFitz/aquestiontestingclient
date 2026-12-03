import Link from 'next/link';
import { Wordmark } from './Wordmark';
import { MenuSheet } from './MenuSheet';

export const mainLinks = [
  { href: '/services', label: 'Services' },
  { href: '/about', label: 'Studio' },
  { href: '/work', label: 'Work' },
  { href: '/visit', label: 'Visit' },
  { href: '/account', label: 'My bookings' },
];

export function SiteHeader() {
  const desktop = mainLinks.filter((l) => l.href !== '/work');
  return (
    <header className="site-header">
      <div className="container">
        <Wordmark />
        <nav className="nav" aria-label="Main">
          {desktop.map((l) => (<Link key={l.href} href={l.href}>{l.label}</Link>))}
          <Link href="/book" className="btn btn-primary">Book a cut</Link>
        </nav>
        <div className="header-actions">
          <Link href="/book" className="btn btn-primary btn-mobile">Book a cut</Link>
          <MenuSheet links={[{ href: '/', label: 'Home' }, ...mainLinks]} bookHref="/book" />
        </div>
      </div>
    </header>
  );
}
