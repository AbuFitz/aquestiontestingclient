import { siFacebook, siInstagram } from 'simple-icons';
import { business } from '@/lib/business';

const icons = { instagram: siInstagram, facebook: siFacebook } as const;

// Verified studio-owned channels only (see lib/business.ts). Jack Gunner's personal accounts are deliberately absent.
export function SocialIcons() {
  return (
    <ul className="social-icons" style={{ display: 'flex', gap: 10 }}>
      {business.social.map((s) => (
        <li key={s.key}>
          <a className="icon-link" href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${business.brand} on ${s.name} (opens in a new tab)`}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={icons[s.key as keyof typeof icons].path} /></svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
