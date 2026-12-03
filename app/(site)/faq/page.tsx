import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { FAQ_ITEMS, Faq } from '@/components/Faq';

export const metadata: Metadata = { title: 'Questions before you book · REPHAIR Barber Studio, Hemel Hempstead' };

export default function FaqPage() {
  return (
    <>
      <PageHero eyebrow="FAQ" title="Before you book" />
      <section className="section section-paper" aria-label="Questions and answers">
        <div className="container" style={{ maxWidth: 860 }}>
          <Faq items={FAQ_ITEMS} />
          <p style={{ marginTop: 40 }}><Link href="/book" className="btn btn-primary">Book a cut</Link></p>
        </div>
      </section>
    </>
  );
}
