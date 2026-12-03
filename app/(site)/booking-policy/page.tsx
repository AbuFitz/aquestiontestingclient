import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { business } from '@/lib/business';
import { getPolicy } from '@/lib/policy';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Cancellations and no-shows · REPHAIR Barber Studio' };

export default async function BookingPolicy() {
  const p = await getPolicy();
  const hours = p.cutoff / 60;
  return (
    <>
      <PageHero eyebrow="Legal" title="Cancellations and no-shows" />
      <section className="section section-paper"><div className="container prose">
        <p>Your chosen barber, service, price and appointment time are shown before confirmation. You can manage your visit from <Link href="/account">My bookings</Link>. REPHAIR’s published policy states a {p.late}% charge for cancellations within {hours === 2 ? 'two hours' : `${hours} hours`} and {p.noShow}% for no-shows. This demo simulates those amounts and takes no payment.</p>
        <h2>The rules in this preview</h2>
        <ul>
          <li>Cancel or move an appointment <strong>{hours === 2 ? 'two hours' : `${hours} hours`} or more</strong> before it starts and there is no charge. Exactly {hours === 2 ? 'two hours' : `${hours} hours`} before still counts as free.</li>
          <li>Cancel <strong>inside {hours === 2 ? 'two hours' : `${hours} hours`}</strong> and the simulated charge is {p.late}% of the price.</li>
          <li>If you don’t arrive, the simulated charge is {p.noShow}% of the price.</li>
          <li>Inside the notice window you can ask to move an appointment, but the studio decides. Your original time stays booked until they confirm.</li>
          <li>The studio can waive a charge, and must record a reason when it does.</li>
          <li>The policy that applied when you booked is the one that applies to that booking, even if the studio changes it later.</li>
        </ul>
        <h2>Source</h2>
        <p>The percentages and the {hours === 2 ? 'two-hour' : `${hours}-hour`} window come from the studio’s listing on <a href={business.booking.booksyListing} target="_blank" rel="noopener noreferrer">Booksy<span className="sr-only"> (opens in a new tab)</span></a> (checked {business.hours.asOf}). The exact cut-off wording needs confirming with the studio before launch.</p>
      </div></section>
    </>
  );
}
