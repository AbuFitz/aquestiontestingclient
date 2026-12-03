import fs from 'node:fs';
import path from 'node:path';
import Link from 'next/link';
import { business } from '@/lib/business';
import { env } from '@/lib/env';

// The supplied wordmark is used only when the owner has approved it (WORDMARK_APPROVED=1) and the git-ignored file
// is present. Otherwise: plain type. The mark is never redrawn or imitated.
const file = path.join(process.cwd(), 'public/assets/brand/wordmark.png');
const useImage = () => env.wordmarkApproved() && fs.existsSync(file);

export function Wordmark({ href = '/', sub = true, onLight = false }: { href?: string; sub?: boolean; onLight?: boolean }) {
  const img = useImage();
  return (
    <Link href={href} className="wordmark" aria-label={`${business.name}, home`}>
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/assets/brand/wordmark.png" alt="" width={118} height={34} style={onLight ? { filter: 'invert(1)' } : undefined} />
      ) : (
        <>
          <span className="wordmark-text" aria-hidden="true">{business.brand}</span>
          {sub && <span className="wordmark-sub" aria-hidden="true">Barber Studio</span>}
        </>
      )}
    </Link>
  );
}
