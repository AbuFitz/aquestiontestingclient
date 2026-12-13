'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarCheck, House, MapPin, Scissors, UserRound } from 'lucide-react';

// Phone tab bar: the way people already move around apps. Book is the centre action. Hidden inside the booking flow, which has its own steps.
const HIDE = ['/book', '/booking', '/sign-in', '/gate', '/demo', '/studio'];
const TABS = [
  { href: '/', label: 'Home', Icon: House, exact: true },
  { href: '/services', label: 'Prices', Icon: Scissors },
  { href: '/book', label: 'Book', Icon: CalendarCheck, primary: true },
  { href: '/visit', label: 'Visit', Icon: MapPin },
  { href: '/account', label: 'Mine', Icon: UserRound },
];
export function MobileBookBar() {
  const path = usePathname();
  if (HIDE.some((p) => path === p || path.startsWith(`${p}/`))) return null;
  return (
    <>
    <div className="tabbar-scrim" aria-hidden="true" />
    <nav className="tabbar" aria-label="Quick">
      {TABS.map(({ href, label, Icon, exact, primary }) => {
        const on = exact ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} className={primary ? 'tab tab-primary' : 'tab'} aria-current={on ? 'page' : undefined}>
            <Icon aria-hidden="true" size={21} strokeWidth={1.9} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
    </>
  );
}
