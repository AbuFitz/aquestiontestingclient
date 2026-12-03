'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Thumb-reach booking action on phones. Hidden where it would duplicate the page's own action.
const HIDE = ['/book', '/booking', '/sign-in', '/account', '/gate', '/demo', '/studio'];
export function MobileBookBar() {
  const path = usePathname();
  if (HIDE.some((p) => path === p || path.startsWith(`${p}/`))) return null;
  return (
    <div className="mobile-bar">
      <Link href="/book" className="btn btn-primary">Book a cut</Link>
    </div>
  );
}
