import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { CATEGORY_LABEL, CATEGORY_ORDER, bookHref, getMenu } from '@/lib/menu';
import { duration, money } from '@/lib/format';
import { SocialMarquee, TikTokFollow } from '@/components/SocialMarquee';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Cuts from the studio · REPHAIR Barber Studio, Hemel Hempstead' };

export default async function Work() {
  const menu = await getMenu();
  const rows = CATEGORY_ORDER.map((c) => {
    const items = menu.flatMap((b) => b.offerings.filter((o) => o.category === c && o.status === 'active').map((o) => ({ b, o })));
    return { c, items };
  }).filter((r) => r.items.length);
  return (
    <>
      <PageHero eyebrow="Work" title="Cuts from the studio">
        <p className="lede">Cuts and the studio, from Jack’s own TikTok, then an index of what each barber cuts with the price and length of every service.</p>
      </PageHero>
      <section className="section section-ink social" aria-labelledby="tt-h">
        <div className="container section-head social-head">
          <h2 id="tt-h" className="display h-xl">Jack on TikTok</h2>
          <TikTokFollow />
        </div>
        <SocialMarquee />
      </section>
      <section className="section section-paper" aria-label="Cut index">
        <div className="container">
          <ol className="cut-index" style={{ listStyle: 'none', padding: 0, marginTop: 0, display: 'grid', gap: 40 }}>
            {rows.map(({ c, items }) => (
              <li key={c} style={{ display: 'block', padding: 0, border: 0 }}>
                <h2 className="display h-lg" style={{ marginBottom: 12 }}>{CATEGORY_LABEL[c]}</h2>
                <ul style={{ listStyle: 'none', padding: 0 }}>
                  {items.map(({ b, o }) => (
                    <li key={o.id} className="work-row">
                      <span><strong>{o.name}</strong>{o.age_band ? <span className="muted"> · {o.age_band}</span> : null}</span>
                      <span className="muted">{b.name} · {money(o.price_minor)} · {o.duration_min ? duration(o.duration_min) : ''}</span>
                      <Link className="link-arrow" href={bookHref(b.slug, o.slug)}>Book<span className="sr-only"> {o.name} with {b.name}</span></Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
