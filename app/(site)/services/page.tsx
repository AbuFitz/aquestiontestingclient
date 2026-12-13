import type { Metadata } from 'next';
import { PageHero } from '@/components/PageHero';
import { MenuBoard } from '@/components/MenuBoard';
import { getMenu } from '@/lib/menu';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Find your cut · Prices and barbers, Hemel Hempstead',
  description: 'Choose Sean, Craig or Jack to see their full menu, prices and appointment lengths at REPHAIR Barber Studio, Hemel Hempstead.',
};

export default async function Services() {
  const menu = await getMenu();
  const pending = menu.flatMap((b) => b.offerings.filter((o) => o.status === 'pending').map((o) => ({ b, o })));
  return (
    <>
      <PageHero eyebrow="Services" title="Find your cut">
        <p className="lede">Choose your barber to see their full menu, prices and appointment lengths.</p>
        <nav className="chips chips-even" aria-label="Jump to a barber" style={{ marginTop: 24 }}>
          {menu.map((b) => <a key={b.id} className="chip" href={`#${b.slug}`}>{b.name}</a>)}
        </nav>
      </PageHero>
      <section className="section section-paper" aria-label="Full menu">
        <div className="container">
          <MenuBoard menu={menu} />
          {pending.length > 0 && <p className="small muted" style={{ marginTop: 32, maxWidth: '62ch' }}>{pending.map(({ b, o }) => `${o.name} with ${b.name.split(' ')[0]} is listed but can’t be booked online yet: its appointment length hasn’t been confirmed.`).join(' ')}</p>}
          <p className="small muted" style={{ marginTop: 16 }}>Prices and lengths are shown as listed by the studio on Booksy and may change. You always see the price and length before you confirm.</p>
        </div>
      </section>
    </>
  );
}
