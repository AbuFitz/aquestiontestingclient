import Link from 'next/link';
import './hero.css';

export type HeroSlide = {
  key: string;
  thumb: { label: string; sub: string };
  caption: { title: string; meta: string };
  action: { label: string; href: string };
  image: { src: string; alt: string; position: string };
  chip?: string;
  announce: string;
};

/** Static photo mosaic: one lead tile (a cut, with a price pill and a book action) and two supporting tiles.
 *  No autoplay, no controls, no JavaScript. Every tile is an ordinary link. */
export function Hero({ slides }: { slides: HeroSlide[] }) {
  const [lead, ...rest] = slides;
  return (
    <div className="mosaic" role="group" aria-label="At REPHAIR">
      <figure className="tile tile-lead">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={lead.image.src} alt={lead.image.alt} width={1080} height={1549} style={{ objectPosition: lead.image.position }} loading="eager" fetchPriority="high" decoding="async" />
        {lead.chip && <p className="tile-chip">{lead.chip}</p>}
        <figcaption className="tile-cap">
          <span>
            <strong>{lead.caption.title}</strong>
            <span>{lead.caption.meta}</span>
          </span>
          <Link href={lead.action.href} className="tile-go">{lead.action.label} <span aria-hidden="true">→</span></Link>
        </figcaption>
      </figure>
      {rest.map((s) => (
        <Link key={s.key} href={s.action.href} className="tile tile-sub" aria-label={`${s.caption.title}. ${s.action.label}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.image.src} alt={s.image.alt} width={540} height={540} style={{ objectPosition: s.image.position }} loading="eager" decoding="async" />
          <span className="tile-label">
            <strong>{s.thumb.label}</strong>
            <span>{s.thumb.sub}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
