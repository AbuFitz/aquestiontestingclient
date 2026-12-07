import type { CSSProperties } from 'react';
import { siInstagram, siTiktok } from 'simple-icons';
import { business } from '@/lib/business';
import { tiktok, tiktokTiles, tiktokUrl } from '@/lib/tiktok';

// Ported from the Graceful Divine Melts "Instagram + TikTok" section (sections/media-rail.liquid): one continuous, seamless
// CSS marquee with no hover pause, no dragging, no third-party script. Two identical groups; the second is aria-hidden + inert
// so keyboard and screen-reader users meet each tile once. Reduced motion: static, horizontally scrollable single set.
// Images load eagerly (lazy images in a moving track never load on iOS Safari). Covers are local files, never hotlinked.
// Instagram is login-walled, so no Instagram photos are copied. The studio's own account appears as profile cards (handle, bio,
// follower count as read from the public page on 7 Dec 2026), interleaved with Jack's TikTok covers.
const ig = business.social.find((x) => x.key === 'instagram')!;
const IG_STATS = { followers: '620', bio: 'REPHAIR YOUR IMAGE', clips: '5 clips' };
type Item = { kind: 'tt'; t: (typeof tiktokTiles)[number] } | { kind: 'ig'; n: number };
export function SocialMarquee() {
  const items: Item[] = [];
  tiktokTiles.forEach((t, i) => { if (i === 1 || i === 6) items.push({ kind: 'ig', n: i }); items.push({ kind: 'tt', t }); });
  const tiles = items;
  return (
    <div className="marquee" style={{ '--n': tiles.length } as CSSProperties} role="region" aria-label="REPHAIR on Instagram and Jack Gunner on TikTok">
      <div className="marquee__track">
        {[1, 2].map((pass) => (
          <div key={pass} className="marquee__group" {...(pass === 2 ? { 'aria-hidden': true, inert: true } : {})}>
            {tiles.map((it) => it.kind === 'ig' ? (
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
