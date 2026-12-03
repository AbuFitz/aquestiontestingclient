import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';

export const metadata: Metadata = { title: 'Privacy · REPHAIR booking preview' };

export default function Privacy() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Privacy" />
      <section className="section section-paper"><div className="container prose">
        <p>The OneSimpleSite preview uses sample customer and appointment records. If you are issued a preview login, its sign-in information is used to authenticate your access. Booking notifications are captured within the preview. Please use sample details in demo forms. Use the preview invitation contact for questions about your access or information.</p>
        <h2>What this preview stores</h2>
        <ul>
          <li>The access code you enter to open the preview, kept as a signed cookie for 12 hours.</li>
          <li>If you sign in or book: your email address, name, optional phone number and your bookings, so My bookings and the studio diary can show them.</li>
          <li>Messages you send through the contact form, kept in the preview’s sandbox.</li>
          <li>Emails the booking system would send, rendered and kept in the sandbox. Nothing is delivered to a real inbox.</li>
        </ul>
        <h2>What it doesn’t do</h2>
        <ul>
          <li>No advertising, analytics or tracking scripts, and no third-party fonts or embedded maps.</li>
          <li>No payments are taken. Cancellation and no-show amounts are simulated.</li>
        </ul>
        <p>Storage used is listed on the <Link href="/cookies">cookies page</Link>.</p>
        <p className="small muted">Before a live launch this page needs a real privacy notice: verified operator identity and contact details, controller and processor information, purposes and lawful bases, retention, rights and the studio’s actual suppliers.</p>
      </div></section>
    </>
  );
}
