import type { CSSProperties } from 'react';
import { siInstagram, siTiktok } from 'simple-icons';
import { business } from '@/lib/business';
import { tiktok, tiktokTiles, tiktokUrl } from '@/lib/tiktok';

// Ported from the Graceful Divine Melts "Instagram + TikTok" section (sections/media-rail.liquid): one continuous, seamless
// CSS marquee with no hover pause, no dragging, no third-party script. Two identical groups; the second is aria-hidden + inert
// so keyboard and screen-reader users meet each tile once. Reduced motion: static, horizontally scrollable single set.
// Images load eagerly (lazy images in a moving track never load on iOS Safari). Covers are local files, never hotlinked.
// Instagram tiles are the five public reel thumbnails shown on @rephair_'s profile page (read 13 Dec 2026), stored locally and
// linking to the profile (individual reel URLs are not exposed to logged-out visitors), interleaved with Jack's TikTok covers
// and one profile card. Alt text describes only what is visible in each frame.
const ig = business.social.find((x) => x.key === 'instagram')!;
const IG_STATS = { followers: '621', bio: 'REPHAIR YOUR IMAGE', clips: '5 clips' };
const IG_REELS = [
  { file: 'ig-1.jpg', alt: 'Close skin fade on a seated client, shot from above in the REPHAIR studio' },
  { file: 'ig-2.jpg', alt: 'Side profile of a textured taper in front of the REPHAIR Barber Studio wall sign' },
  { file: 'ig-3.jpg', alt: 'Short textured crop with a fade, front three-quarter view under the REPHAIR sign' },
  { file: 'ig-4.jpg', alt: 'Long curly mullet seen from the side, finished in the REPHAIR studio' },
  { file: 'ig-5.jpg', alt: 'The white building that houses REPHAIR, seen from the road' },
];
type Item = { kind: 'tt'; t: (typeof tiktokTiles)[number] } | { kind: 'ig'; n: number } | { kind: 'igr'; n: number };
export function SocialMarquee() {
  const items: Item[] = [];
  tiktokTiles.forEach((t, i) => {
    if (i === 1) items.push({ kind: 'ig', n: i });
    items.push({ kind: 'tt', t });
    if (i < IG_REELS.length) items.push({ kind: 'igr', n: i });
  });
  const tiles = items;
  return (
    <div className="marquee" style={{ '--n': tiles.length } as CSSProperties} role="region" aria-label="REPHAIR on Instagram and Jack Gunner on TikTok">
      <div className="marquee__track">
        {[1, 2].map((pass) => (
          <div key={pass} className="marquee__group" {...(pass === 2 ? { 'aria-hidden': true, inert: true } : {})}>
            {tiles.map((it) => it.kind === 'igr' ? (
              <a key={`igr${it.n}`} className="marquee__item" href={ig.url} target="_blank" rel="noopener noreferrer" tabIndex={pass === 2 ? -1 : undefined}
                aria-label={`${IG_REELS[it.n].alt}. From ${ig.handle} on Instagram. Opens Instagram in a new tab`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/assets/instagram/${IG_REELS[it.n].file}`} alt="" width={360} height={640} loading="eager" decoding="async" draggable={false} />
                <span className="marquee__badge" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={siInstagram.path} /></svg></span>
                <span className="marquee__cap" aria-hidden="true">{ig.handle}</span>
              </a>
            ) : it.kind === 'ig' ? (
              <a key={`ig${it.n}`} className="marquee__item marquee__ig" href={ig.url} target="_blank" rel="noopener noreferrer" tabIndex={pass === 2 ? -1 : undefined}
                aria-label={`${business.brand} on Instagram, ${ig.handle}, ${IG_STATS.followers} followers. Opens Instagram in a new tab`}>
                <span className="marquee__badge" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={siInstagram.path} /></svg></span>
                <span className="ig-body" aria-hidden="true"><strong>{ig.handle}</strong><span>{IG_STATS.bio}</span><span>{IG_STATS.followers} followers · {IG_STATS.clips}</span><em>Open Instagram →</em></span>
              </a>
            ) : (() => { const t = it.t; return (
              <a
                key={t.id} className="marquee__item" href={tiktokUrl(t)} target="_blank" rel="noopener noreferrer"
                tabIndex={pass === 2 ? -1 : undefined}
                aria-label={`${t.alt}. ${t.views} views. Opens TikTok in a new tab`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/assets/tiktok/${t.file}`} alt="" width={540} height={960} loading="eager" decoding="async" draggable={false} />
                <span className="marquee__play" aria-hidden="true"><span><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg></span></span>
                <span className="marquee__badge" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={siTiktok.path} /></svg></span>
                <span className="marquee__cap" aria-hidden="true">{t.views} views</span>
              </a>
            ); })())}
          </div>
        ))}
      </div>
    </div>
  );
}

export function TikTokFollow({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  return (
    <a className={`btn ${tone === 'dark' ? 'btn-primary' : 'btn-ghost'}`} href={tiktok.profileUrl} target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d={siTiktok.path} /></svg>
      Follow Jack on TikTok<span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
