import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { ContactForm } from '@/components/ContactForm';
import { SocialIcons } from '@/components/SocialIcons';
import { business } from '@/lib/business';

export const metadata: Metadata = { title: 'Contact the studio · REPHAIR Barber Studio, Hemel Hempstead' };

export default function Contact() {
  return (
    <>
      <PageHero eyebrow="Contact" title="Contact the studio">
        <p className="lede">For an appointment you’ve already made, open <Link href="/account">My bookings</Link>. For studio enquiries, use an official contact channel below.</p>
      </PageHero>
      <section className="section section-paper" aria-label="Ways to get in touch">
        <div className="container contact-grid">
          <div>
            <h2 className="display h-lg" style={{ marginBottom: 14 }}>Official channels</h2>
            <ul style={{ display: 'grid', gap: 10, listStyle: 'none', padding: 0 }}>
              {business.social.map((s) => <li key={s.key}><a className="link-arrow" href={s.url} target="_blank" rel="noopener noreferrer">{s.name}: {s.handle}<span className="sr-only"> (opens in a new tab)</span></a></li>)}
              <li><a className="link-arrow" href={business.officialSite} target="_blank" rel="noopener noreferrer">{business.officialSite.replace('https://', '')}<span className="sr-only"> (opens in a new tab)</span></a></li>
            </ul>
            <p className="small muted" style={{ margin: '14px 0 18px' }}>The studio’s phone number and email address have not been confirmed for this preview, so none is shown.</p>
            <SocialIcons />
            <p style={{ marginTop: 28 }}>Visiting? <Link href="/visit#rear-entrance">Find the rear entrance</Link>.</p>
          </div>
          <div>
            <h2 className="display h-lg" style={{ marginBottom: 14 }}>Send a message</h2>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
