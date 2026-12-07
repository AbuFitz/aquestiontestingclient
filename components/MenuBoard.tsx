import Link from 'next/link';
import { CATEGORY_LABEL, CATEGORY_ORDER, bookHref, type MenuBarber, type Offering } from '@/lib/menu';
import { duration, money } from '@/lib/format';

function Row({ b, o }: { b: MenuBarber; o: Offering }) {
  const bookable = o.status === 'active' && o.duration_min != null;
  const inner = (
    <>
      <span className="menu-name">{o.name}{o.age_band ? <small>{o.age_band}</small> : null}</span>
      <span className="menu-dots" aria-hidden="true" />
      <span className="menu-price">{money(o.price_minor)}</span>
      <span className="menu-min">{bookable ? duration(o.duration_min!) : 'Length TBC'}</span>
    </>
  );
  return (
    <li>
      {bookable ? (
        <Link className="menu-row" href={bookHref(b.slug, o.slug)} aria-label={`Book ${o.name} with ${b.name}, ${money(o.price_minor)}, ${o.duration_min} minutes`}>{inner}</Link>
      ) : (
        <div className="menu-row menu-row-pending" title="Not yet bookable online">{inner}</div>
      )}
    </li>
  );
}

// Barber-led menu. `compact` = homepage preview (headline services); otherwise the full menu grouped by category.
export function MenuBoard({ menu, compact = false }: { menu: MenuBarber[]; compact?: boolean }) {
  return (
    <div className={`menu-board ${compact ? 'is-compact' : ''}`}>
      {menu.map((b) => {
        const active = b.offerings.filter((o) => o.status === 'active');
        const preview = active.filter((o) => o.category !== 'age_banded').slice(0, 5);
        return (
          <section key={b.id} id={b.slug} className="menu-col" aria-labelledby={`menu-${b.slug}`}>
            <header>
              <h3 id={`menu-${b.slug}`} className="display h-lg">{b.name}</h3>
              <p className="muted">{b.bio_line}</p>
              {active.length > 0 && (
                <div className="menu-tile">
                  <span className="menu-from"><small>From</small>{money(Math.min(...active.map((o) => o.price_minor)))}</span>
                  <Link className="btn btn-primary" href={`/book?barber=${b.slug}`}>Book with {b.name.split(' ')[0]}</Link>
                </div>
              )}
            </header>
            {compact ? (
              <ul>{preview.map((o) => (<Row key={o.id} b={b} o={o} />))}</ul>
            ) : (
              CATEGORY_ORDER.map((c) => {
                const list = b.offerings.filter((o) => o.category === c);
                if (!list.length) return null;
                return (
                  <div key={c} className="menu-group">
                    <h4>{CATEGORY_LABEL[c]}</h4>
                    <ul>{list.map((o) => (<Row key={o.id} b={b} o={o} />))}</ul>
                  </div>
                );
              })
            )}
            <div className="menu-foot">
              <Link href={`/team/${b.slug}`} className="link-arrow">{compact ? `Full menu for ${b.name.split(' ')[0]}` : `Book with ${b.name.split(' ')[0]}`} <span aria-hidden="true">→</span></Link>
            </div>
          </section>
        );
      })}
    </div>
  );
}
