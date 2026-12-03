'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, CalendarOff, LayoutDashboard, Mail, Settings, Users } from 'lucide-react';

// One list, two presentations: a sidebar on desktop and a bottom tab bar on phones (the way people use a staff app).
export function StudioNav({ owner, variant }: { owner: boolean; variant: 'side' | 'tabs' }) {
  const path = usePathname();
  const all = [
    { href: '/studio/today', label: 'Today', Icon: LayoutDashboard, exact: true },
    { href: '/studio', label: 'Diary', Icon: CalendarDays, exact: true },
    { href: '/studio/customers', label: 'Customers', Icon: Users },
    { href: '/studio/emails', label: 'Emails', Icon: Mail },
    ...(owner ? [{ href: '/studio/time-off', label: 'Time off', Icon: CalendarOff }, { href: '/studio/settings', label: 'Settings', Icon: Settings }] : []),
  ];
  const links = variant === 'tabs' ? all.slice(0, 4).concat(owner ? [all[5]] : []) : all;
  return (
    <nav className={variant === 'side' ? 'studio-side-nav' : 'studio-tabs'} aria-label={variant === 'side' ? 'Studio' : 'Studio, mobile'}>
      {links.map(({ href, label, Icon, exact }) => {
        const on = exact ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? 'page' : undefined}>
            <Icon aria-hidden="true" size={variant === 'side' ? 18 : 22} strokeWidth={1.9} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
