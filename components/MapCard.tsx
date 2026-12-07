'use client';
import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';

type Props = { lat: number; lng: number; name: string; address: string; status: string; open: boolean; links: { google: string; apple: string; osm: string } };

// Interactive map in the Booksy pattern: map first, a floating place card over it, three one-tap direction links.
// Tiles are OpenStreetMap's (a third-party request, attributed). The map is progressive: the card and links work without it.
export function MapCard({ lat, lng, name, address, status, open, links }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let map: import('leaflet').Map | undefined;
    let dead = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (dead || !el.current) return;
      map = L.map(el.current, { center: [lat, lng], zoom: 17, scrollWheelZoom: false, zoomControl: false, attributionControl: true, tap: false } as import('leaflet').MapOptions);
      L.control.zoom({ position: 'topright' }).addTo(map);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
      const icon = L.divIcon({ className: 'map-pin', html: '<span></span>', iconSize: [44, 44], iconAnchor: [22, 44] });
      L.marker([lat, lng], { icon, title: name, keyboard: false }).addTo(map);
      map.once('load', () => setReady(true));
      setReady(true);
    })();
    return () => { dead = true; map?.remove(); };
  }, [lat, lng, name]);

  return (
    <div className="mapcard">
      <div className="map-wrap" data-ready={ready}>
        <div ref={el} className="map-el" role="region" aria-label={`Map showing ${name}, ${address}`} />
        {!ready && <p className="map-fallback">Loading map…</p>}
      </div>
      <div className="map-place">
        <p className={`pill-status ${open ? 'is-open' : ''}`}><span aria-hidden="true" />{status}</p>
        <h3 className="display map-name">{name}</h3>
        <p className="map-addr">{address}</p>
        <div className="map-actions">
          <a className="btn btn-primary" href={links.google} target="_blank" rel="noopener noreferrer">Directions<span className="sr-only"> in Google Maps (opens in a new tab)</span></a>
          <a className="btn btn-ghost" href={links.apple} target="_blank" rel="noopener noreferrer">Apple Maps<span className="sr-only"> (opens in a new tab)</span></a>
          <a className="btn btn-ghost" href={links.osm} target="_blank" rel="noopener noreferrer">OpenStreetMap<span className="sr-only"> (opens in a new tab)</span></a>
        </div>
      </div>
    </div>
  );
}
