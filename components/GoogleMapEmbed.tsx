'use client';
import { useState } from 'react';

// Google's map is a third-party frame, so it loads only after a tap: nothing is sent to Google until the visitor asks for it.
export function GoogleMapEmbed({ lat, lng, name, directionsUrl }: { lat: number; lng: number; name: string; directionsUrl: string }) {
  const [on, setOn] = useState(false);
  const src = `https://www.google.com/maps?q=${lat},${lng}&z=18&output=embed`;
  return (
    <div className="gmap">
      {on ? (
        <iframe title={`Google Map showing ${name}`} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
      ) : (
        <div className="gmap-gate">
          <p><strong>Google Maps</strong></p>
          <p className="small muted">Loads a map from Google. Nothing is sent until you tap.</p>
          <button type="button" className="btn btn-ghost" onClick={() => setOn(true)}>Show the Google map</button>
        </div>
      )}
      <a className="link-arrow" href={directionsUrl} target="_blank" rel="noopener noreferrer">Open directions in Google Maps<span className="sr-only"> (opens in a new tab)</span> <span aria-hidden="true">→</span></a>
    </div>
  );
}
