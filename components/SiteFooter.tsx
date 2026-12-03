import Link from 'next/link';
import { addressFull, business, groupedHours } from '@/lib/business';
import { Wordmark } from './Wordmark';
import { SocialIcons } from './SocialIcons';

const groups = [
  { title: 'Book', links: [['/book', 'Book a cut'], ['/account', 'My bookings'], ['/services', 'Services']] },
  { title: 'Studio', links: [['/about', 'About'], ['/work', 'Work'], ['/visit', 'Visit'], ['/contact', 'Contact']] },
  { title: 'Small print', links: [['/booking-policy', 'Booking policy'], ['/terms', 'Terms'], ['/privacy', 'Privacy'], ['/cookies', 'Cookies'], ['/accessibility', 'Accessibility']] },
] as const;

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Wordmark />
            <p style={{ marginTop: 16, maxWidth: '30ch' }}>{addressFull}. Rear entrance.</p>
            <ul className="small" style={{ marginTop: 12 }}>
              {groupedHours().map((h) => (<li key={h.days}>{h.days} {h.hours}</li>))}
            </ul>
            <div style={{ marginTop: 18 }}><SocialIcons /></div>
          </div>
          {groups.map((g) => (
            <nav key={g.title} aria-label={g.title}>
              <h2>{g.title}</h2>
              <ul>{g.links.map(([href, label]) => (<li key={href}><Link href={href}>{label}</Link></li>))}</ul>
            </nav>
          ))}
        </div>
        <div className="footer-meta">
          <span>© {business.name}. Concept preview built by OneSimpleSite.</span>
          <span>Sample customers and appointments. No payments are taken.</span>
        </div>
      </div>
    </footer>
  );
}
