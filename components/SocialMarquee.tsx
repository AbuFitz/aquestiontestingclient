import type { CSSProperties } from 'react';
import { siTiktok } from 'simple-icons';
import { tiktok, tiktokTiles, tiktokUrl } from '@/lib/tiktok';

// Ported from the Graceful Divine Melts "Instagram + TikTok" section (sections/media-rail.liquid): one continuous, seamless
// CSS marquee with no hover pause, no dragging, no third-party script. Two identical groups; the second is aria-hidden + inert
// so keyboard and screen-reader users meet each tile once. Reduced motion: static, horizontally scrollable single set.
// Images load eagerly (lazy images in a moving track never load on iOS Safari). Covers are local files, never hotlinked.
export function SocialMarquee() {
  const tiles = tiktokTiles;
  return (
    <div className="marquee" style={{ '--n': tiles.length } as CSSProperties} role="region" aria-label={`${tiktok.displayName} on TikTok`}>
      <div className="marquee__track">
        {[1, 2].map((pass) => (
          <div key={pass} className="marquee__group" {...(pass === 2 ? { 'aria-hidden': true, inert: true } : {})}>
            {tiles.map((t) => (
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
            ))}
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
