import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { MenuBarber } from '@/lib/menu';
import { whenLabel } from '@/lib/clock';
import { business } from '@/lib/business';
import { timeLabel, weekdayOf, ymd } from '@/lib/format';

// "Chairs today": who is in, when they are next free, one tap to book with them. The pattern comes from the free Framer barber
// templates (Strop's chairs board, Calder's "Book with" buttons), built here on live availability, not placeholder rows.
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export function studioStatus(now: Date) {
  const day = business.hours.days.find((d) => d.weekday === weekdayOf(ymd(now)));
  const [h, m] = timeLabel(now).split(':').map(Number);
  const at = h * 60 + m;
  if (!day?.open || !day.close) return { open: false, line: 'Closed today' };
  if (at < toMin(day.open)) return { open: false, line: `Opens today at ${day.open}` };
  if (at >= toMin(day.close)) return { open: false, line: 'Closed for today' };
  return { open: true, line: `Open now · until ${day.close}` };
}

export function ChairsBoard({ menu, next, now }: { menu: MenuBarber[]; next: Record<string, string | null>; now: Date }) {
  const st = studioStatus(now);
  return (
    <section className="chairs-board" aria-labelledby="cb-h">
      <header className="cb-head">
        <h2 id="cb-h" className="cb-title">Chairs today</h2>
        <p className={`pill-status${st.open ? ' on' : ''}`}><span aria-hidden="true" />{st.line}</p>
      </header>
      <ol className="cb-list">
        {menu.map((b, i) => {
          const first = b.name.split(' ')[0];
          const nx = next[b.slug];
          return (
            <li key={b.id}>
              <span className="cb-n" aria-hidden="true">0{i + 1}</span>
              <span className="cb-who"><strong>{b.name}</strong><small>{b.bio_line}</small></span>
              <span className="cb-next"><small>Next free</small>{nx ? whenLabel(nx, now) : 'Fully booked'}</span>
              <Link href={`/book?barber=${b.slug}`} className="cb-book" aria-label={`Book with ${first}`}>Book <ArrowUpRight size={16} aria-hidden="true" /></Link>
            </li>
          );
        })}
      </ol>
      <p className="cb-foot"><Link href="/book?barber=any">Any available barber, first suitable time <ArrowUpRight size={14} aria-hidden="true" /></Link></p>
    </section>
  );
}
