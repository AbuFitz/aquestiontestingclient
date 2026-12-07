import type { Metadata } from 'next';
import Link from 'next/link';
import { Hero, type HeroSlide } from '@/components/hero/Hero';
import { MenuBoard } from '@/components/MenuBoard';
import { TeamRows } from '@/components/TeamRows';
import { Directions } from '@/components/Directions';
import { ChairsBoard } from '@/components/ChairsBoard';
import { Faq } from '@/components/Faq';
import { addressFull, business } from '@/lib/business';
import { getMenu, nextFreeByBarber, bookHref } from '@/lib/menu';
import { appNow, whenLabel } from '@/lib/clock';
import { duration, money } from '@/lib/format';
import { SocialMarquee, TikTokFollow } from '@/components/SocialMarquee';
import { tiktok } from '@/lib/tiktok';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: { absolute: 'REPHAIR Barber Studio · Barber in Hemel Hempstead, Marlowes 77' },
  description: 'Haircuts and beard work in Hemel Hempstead. Choose Sean, Craig or Jack, see the price and length, and book ahead. Rear entrance at Marlowes 77, HP1 1LF.',
};

export default async function Home() {
  const [menu, now] = await Promise.all([getMenu(), appNow()]);
  const next = await nextFreeByBarber(menu);
  const find = (b: string, s: string) => {
    const bar = menu.find((x) => x.slug === b)!;
    return { bar, off: bar.offerings.find((o) => o.slug === s)! };
  };
  const jack = find('jack', 'haircut');
  const nextOf = (b: string) => (next[b] ? whenLabel(next[b]!, now) : null);

  const slides: HeroSlide[] = [
    {
      key: 'haircut',
      thumb: { label: 'Haircut with Jack', sub: `${money(jack.off.price_minor)} · ${duration(jack.off.duration_min!)}` },
      caption: { title: 'Haircut with Jack', meta: `${money(jack.off.price_minor)} · ${duration(jack.off.duration_min!)}${nextOf('jack') ? ` · next free ${nextOf('jack')}` : ''}` },
      action: { label: 'Book this cut', href: bookHref('jack', 'haircut') },
      image: { src: '/assets/rephair/cut-jack.jpg', alt: 'A fresh haircut seen from the side, the client wearing a REPHAIR cape', position: '50% 30%' },
      chip: `${money(jack.off.price_minor)} · ${duration(jack.off.duration_min!)}`,
      announce: `Slide 1 of 3: Haircut with Jack, ${money(jack.off.price_minor)}, ${jack.off.duration_min} minutes. Book this cut.`,
    },
    {
      key: 'studio',
      thumb: { label: 'The studio', sub: 'Marlowes 77' },
      caption: { title: business.name, meta: `Marlowes 77, ${business.locality}` },
      action: { label: 'See the studio', href: '/about' },
      image: { src: '/assets/rephair/studio.jpg', alt: 'The studio: a barber chair, a mirror and a wooden counter in a white room', position: '50% 40%' },
      announce: `Slide 2 of 3: ${business.name}. See the studio.`,
    },
    {
      key: 'entrance',
      thumb: { label: 'Rear entrance', sub: business.address.postcode },
      caption: { title: 'Rear entrance', meta: `Marlowes 77 · ${business.address.postcode}` },
      action: { label: 'Find the studio', href: '/visit#rear-entrance' },
      image: { src: '/assets/rephair/building.jpg', alt: 'The Marlowes 77 building from the street', position: '50% 35%' },
      announce: 'Slide 3 of 3: the rear entrance at Marlowes 77. Find the studio.',
    },
  ];

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1 id="hero-title" className="display hero-title">{business.name}</h1>
            <p className="lede">{business.tagline}</p>
            <div className="hero-actions">
              <Link href="/book" className="btn btn-primary">Book a cut</Link>
              <Link href="/services" className="btn btn-ghost">Prices &amp; barbers</Link>
            </div>
            <ChairsBoard menu={menu} next={next} now={now} />
            <ul className="hero-proof" aria-label="At a glance">
              <li>{business.reputation.rating.toFixed(1)} · {business.reputation.reviews} reviews on Booksy</li>
              <li>Walk-ins welcome, appointments advised</li>
              <li>Rear entrance, Marlowes 77</li>
            </ul>
          </div>
          <Hero slides={slides} />
        </div>
      </section>

      <section className="section section-paper" aria-labelledby="menu-h">
        <div className="container">
          <div className="section-head">
            <h2 id="menu-h" className="display h-xl">Choose your barber</h2>
            <p className="lede">Each barber has their own menu. See the price and the length of your appointment before you book.</p>
          </div>
          <MenuBoard menu={menu} compact />
          <p style={{ marginTop: 36 }}><Link href="/services" className="link-arrow">See every service and price <span aria-hidden="true">→</span></Link></p>
        </div>
      </section>

      <section className="section" aria-labelledby="team-h">
        <div className="container">
          <div className="section-head">
            <h2 id="team-h" className="display h-xl">The team</h2>
          </div>
          <TeamRows menu={menu} next={next} now={now} />
        </div>
      </section>

      <section className="section section-ink social" aria-labelledby="tt-h">
        <div className="container section-head social-head">
          <div>
            <p className="eyebrow">From the chair</p>
            <h2 id="tt-h" className="display h-xl">Jack on TikTok</h2>
            <p className="lede" style={{ marginTop: 14 }}>The studio, the fit-out and the cuts, from {tiktok.displayName}’s own account. {tiktok.followers} followers.</p>
          </div>
          <TikTokFollow />
        </div>
        <SocialMarquee />
        <p className="container small muted social-note">TikTok covers from {tiktok.handle}, captured {tiktok.capturedOn}; each opens the post. The Instagram cards link to the studio’s own @rephair_ account (follower count read from its public page on 7 Dec 2026); Instagram photos are not copied because the platform blocks it.</p>
      </section>

      <section className="section section-taupe" aria-labelledby="rep-h">
        <div className="container reputation">
          <p className="rep-score" aria-hidden="true">{business.reputation.rating.toFixed(1)}</p>
          <div className="rep-text">
            <h2 id="rep-h" className="display h-lg">{business.reputation.rating.toFixed(1)} from {business.reputation.reviews} reviews on Booksy</h2>
            <p>Rating shown as at {business.hours.asOf}. Read the reviews in full on Booksy.</p>
            <p><a className="link-arrow" href={business.reputation.url} target="_blank" rel="noopener noreferrer">Reviews on Booksy<span className="sr-only"> (opens in a new tab)</span> <span aria-hidden="true">→</span></a></p>
          </div>
        </div>
      </section>

      <section className="section section-paper" id="rear-entrance" aria-labelledby="dir-h">
        <div className="container">
          <div className="section-head">
            <h2 id="dir-h" className="display h-xl">Find the rear entrance</h2>
            <p className="lede">{addressFull}.</p>
          </div>
          <Directions />
        </div>
      </section>

      <section className="section" aria-labelledby="faq-h">
        <div className="container split">
          <h2 id="faq-h" className="display h-xl">Before you book</h2>
          <Faq />
        </div>
      </section>
    </>
  );
}
