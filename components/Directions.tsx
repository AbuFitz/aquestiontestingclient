import Link from 'next/link';
import { business, directions } from '@/lib/business';
import { GoogleMapEmbed } from '@/components/GoogleMapEmbed';

// Rear-entrance directions: the content pack's own words, shown the same way everywhere.
export function Directions({ full = false }: { full?: boolean }) {
  return (
    <div className="directions">
      <ol className="dir-steps">
        {business.entrance.steps.map((s, i) => (
          <li key={s}><span className="dir-n" aria-hidden="true">{i + 1}</span><span>{s}</span></li>
        ))}
      </ol>
      <div className="dir-side">
        <figure className="dir-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/rephair/rear-door.jpg" alt="The rear entrance: a white-painted wall with the REPHAIR Barber Studio sign beside an open doorway, reached across a dark decking landing" width={574} height={1020} loading="lazy" decoding="async" />
        </figure>
        <GoogleMapEmbed lat={business.coordinates.lat} lng={business.coordinates.lng} name={business.address.line} directionsUrl={directions.googleMaps} />
        <p><strong>{business.address.line}</strong><br />{business.address.locality}, {business.address.postcode}</p>
        <p className="small muted">{business.entrance.access}</p>
        <div className="dir-actions">
          <a className="btn btn-primary" href={directions.googleMaps} target="_blank" rel="noopener noreferrer">Get directions<span className="sr-only"> (opens Google Maps in a new tab)</span></a>
          {!full && <Link className="link-arrow" href="/visit#rear-entrance">Full directions <span aria-hidden="true">→</span></Link>}
        </div>
      </div>
    </div>
  );
}
