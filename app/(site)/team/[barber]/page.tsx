import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHero } from '@/components/PageHero';
import { MenuBoard } from '@/components/MenuBoard';
import { getMenu, nextFreeByBarber } from '@/lib/menu';
import { appNow, whenLabel } from '@/lib/clock';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ barber: string }> }): Promise<Metadata> {
  const { barber } = await params;
  const b = (await getMenu()).find((x) => x.slug === barber);
  return b ? { title: `Book with ${b.name} · REPHAIR Barber Studio, Hemel Hempstead`, description: `${b.bio_line} See ${b.name.split(' ')[0]}’s prices and appointment lengths and book online.` } : { title: 'Barber not found' };
}

export default async function Barber({ params }: { params: Promise<{ barber: string }> }) {
  const { barber } = await params;
  const [menu, now] = await Promise.all([getMenu(), appNow()]);
  const b = menu.find((x) => x.slug === barber);
  if (!b) notFound();
  const next = await nextFreeByBarber([b]);
  const first = b.name.split(' ')[0];
  return (
    <>
      <PageHero eyebrow="Team" title={`Book with ${b.name}`}>
        <p className="lede">{b.bio_line}</p>
        <p style={{ marginTop: 14 }} className="muted">{next[b.slug] ? `Next free time: ${whenLabel(next[b.slug]!, now)}` : 'No free times in the next two weeks.'}</p>
        <p style={{ marginTop: 24 }}><Link href={`/book?barber=${b.slug}`} className="btn btn-primary">Book with {first}</Link></p>
      </PageHero>
      <section className="section section-paper" aria-label={`${b.name}’s menu`}>
        <div className="container"><MenuBoard menu={[b]} /></div>
      </section>
      <section className="section" aria-label="Other barbers">
        <div className="container"><p className="eyebrow" style={{ marginBottom: 14 }}>Prefer someone else?</p>
          <div className="chips">{menu.filter((x) => x.id !== b.id).map((x) => <Link key={x.id} className="chip" href={`/team/${x.slug}`}>{x.name}</Link>)}<Link className="chip" href="/book">Any available barber</Link></div></div>
      </section>
    </>
  );
}
