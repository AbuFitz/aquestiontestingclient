'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function StudioNav({ owner }: { owner: boolean }) {
  const path = usePathname();
  const links = [
    { href: '/studio', label: 'Diary', exact: true },
    { href: '/studio/customers', label: 'Customers' },
    { href: '/studio/emails', label: 'Emails' },
    ...(owner ? [{ href: '/studio/time-off', label: 'Time off' }, { href: '/studio/settings', label: 'Settings' }] : []),
  ];
  return (
    <nav className="studio-nav" aria-label="Studio">
      {links.map((l) => {
        const on = l.exact ? path === l.href : path.startsWith(l.href);
        return <Link key={l.href} href={l.href} aria-current={on ? 'page' : undefined}>{l.label}</Link>;
      })}
    </nav>
  );
}
