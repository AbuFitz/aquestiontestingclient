import Link from 'next/link';
import type { MenuBarber } from '@/lib/menu';
import { whenLabel } from '@/lib/clock';

// Text-led team entries: no portraits until REPHAIR clears photography.
export function TeamRows({ menu, next, now }: { menu: MenuBarber[]; next: Record<string, string | null>; now: Date }) {
  return (
    <ol className="team-rows">
      {menu.map((b, i) => {
        const first = b.name.split(' ')[0];
        const active = b.offerings.filter((o) => o.status === 'active');
        const prices = active.map((o) => o.price_minor);
        const from = Math.min(...prices);
        return (
          <li key={b.id} className="team-row">
            <span className="team-n display" aria-hidden="true">0{i + 1}</span>
            <div className="team-name">
              <h3 className="display h-xl"><Link href={`/team/${b.slug}`}>{b.name}</Link></h3>
              <p className="lede">{b.bio_line}</p>
            </div>
            <dl className="team-facts">
              <div><dt>Services</dt><dd>{active.length} from £{from / 100}</dd></div>
              <div><dt>Next free time</dt><dd>{next[b.slug] ? whenLabel(next[b.slug]!, now) : 'None in the next two weeks'}</dd></div>
            </dl>
            <Link href={`/book?barber=${b.slug}`} className="btn btn-primary team-cta">Book with {first}</Link>
          </li>
        );
      })}
    </ol>
  );
}
