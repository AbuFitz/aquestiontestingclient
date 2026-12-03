import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';

export const metadata: Metadata = { title: 'Booking terms · REPHAIR Barber Studio' };

export default function Terms() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Booking terms" />
      <section className="section section-paper"><div className="container prose">
        <p>This preview demonstrates the REPHAIR booking experience. A demonstration booking does not reserve a real studio appointment. Use REPHAIR’s official booking channel to arrange a real appointment.</p>
        <h2>How booking works</h2>
        <p>Your chosen barber, service, price and appointment time are shown before confirmation. You can manage your visit from <Link href="/account">My bookings</Link>.</p>
        <h2>Cancellations and no-shows</h2>
        <p>See <Link href="/booking-policy">Cancellations and no-shows</Link>. In this preview those amounts are simulated and no payment is taken.</p>
        <h2>About this preview</h2>
        <p>The customers, appointments and emails in this preview are sample data. Please use sample details in any form.</p>
        <p className="small muted">Before a live launch these terms need REPHAIR’s verified operator identity and contact details, and a review by the studio’s adviser.</p>
      </div></section>
    </>
  );
}
