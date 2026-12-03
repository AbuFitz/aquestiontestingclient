import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { TeamRows } from '@/components/TeamRows';
import { Directions } from '@/components/Directions';
import { business } from '@/lib/business';
import { getMenu, nextFreeByBarber } from '@/lib/menu';
import { appNow } from '@/lib/clock';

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
          <h2 id="story-h" className="display h-xl">The studio’s story</h2>
          <div className="prose">
            <p>We’ll add the studio’s own history here, in its own words, once REPHAIR has shared it for this site. Nothing about the studio’s background is written here that hasn’t been confirmed.</p>
            <p>Portraits of the team will appear alongside each barber when REPHAIR has approved the photography. Until then the team is shown as text.</p>
          </div>
        </div>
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
