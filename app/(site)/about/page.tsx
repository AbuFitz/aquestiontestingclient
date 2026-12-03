import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { TeamRows } from '@/components/TeamRows';
import { Directions } from '@/components/Directions';
import { business } from '@/lib/business';
import { getMenu, nextFreeByBarber } from '@/lib/menu';
import { appNow } from '@/lib/clock';
import { SocialMarquee, TikTokFollow } from '@/components/SocialMarquee';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'About the studio · Barbers at Marlowes 77, Hemel Hempstead',
  description: 'REPHAIR is a barber studio at Marlowes 77 in Hemel Hempstead. Sean Thomas, Craig Lowe and Jack Gunner each have their own service menu.',
};

export default async function About() {
  const [menu, now] = await Promise.all([getMenu(), appNow()]);
  const next = await nextFreeByBarber(menu);
  return (
    <>
      <PageHero eyebrow={business.name} title="About the studio">
        <p className="lede">REPHAIR is a barber studio at Marlowes 77 in Hemel Hempstead. Sean Thomas, Craig Lowe and Jack Gunner each have their own service menu, so you can choose your barber and see the price and length of your appointment before you book.</p>
        <p style={{ marginTop: 24 }}><Link href="/book" className="btn btn-primary">Book a cut</Link></p>
      </PageHero>
      <section className="section" aria-labelledby="team-h">
        <div className="container">
          <div className="section-head"><h2 id="team-h" className="display h-xl">The barbers</h2></div>
          <TeamRows menu={menu} next={next} now={now} />
        </div>
      </section>
      <section className="section section-paper" aria-labelledby="story-h">
        <div className="container split">
          <div>
            <h2 id="story-h" className="display h-xl">The studio</h2>
            <div className="prose" style={{ marginTop: 22 }}>
              <p>REPHAIR is an independent barber studio in Hemel Hempstead town centre, at the rear of the Marlowes 77 building. Jack Gunner is a co-founder, and the studio’s barbers are Sean Thomas, Craig Lowe and Jack Gunner.</p>
              <p>{business.walkIns}</p>
              <p className="small muted">The studio’s own history will be added here in its own words once REPHAIR shares it.</p>
            </div>
          </div>
          <div className="about-photos">
            <figure className="photo-card"><img src="/assets/rephair/studio.jpg" alt="The studio: a barber chair, a mirror and a wooden counter in a white room" width={1080} height={1549} loading="lazy" decoding="async" /></figure>
            <figure className="photo-card"><img src="/assets/rephair/cut-jack.jpg" alt="A fresh haircut seen from the side, the client wearing a REPHAIR cape" width={1080} height={1549} loading="lazy" decoding="async" /></figure>
          </div>
        </div>
      </section>
      <section className="section section-ink social" aria-labelledby="tt-h">
        <div className="container section-head social-head">
          <div>
            <p className="eyebrow">From the chair</p>
            <h2 id="tt-h" className="display h-xl">Jack on TikTok</h2>
          </div>
          <TikTokFollow />
        </div>
        <SocialMarquee />
      </section>
      <section className="section" id="rear-entrance" aria-labelledby="dir-h">
        <div className="container">
          <div className="section-head"><h2 id="dir-h" className="display h-xl">Find the rear entrance</h2></div>
          <Directions />
        </div>
      </section>
    </>
  );
}
