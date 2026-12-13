'use client';
import { useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Native <dialog>: focus is trapped, Escape closes it and focus returns to the toggle, with no extra script.
export function MenuSheet({ links, bookHref }: { links: { href: string; label: string }[]; bookHref: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm menu-toggle" aria-haspopup="dialog" onClick={() => ref.current?.showModal()}>
        Menu
      </button>
      <dialog ref={ref} className="menu-sheet" aria-label="Site menu" onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
        <div className="menu-sheet-inner">
          <div className="menu-sheet-top">
            <span className="eyebrow">Menu</span>
            <button type="button" className="btn btn-ghost menu-close" onClick={() => ref.current?.close()}>Close</button>
          </div>
          <nav aria-label="Site">
            <div className="menu-links">
              {links.map((l) => (
                <Link key={l.href} href={l.href} aria-current={(l.href === '/' ? path === '/' : path.startsWith(l.href)) ? 'page' : undefined} onClick={() => ref.current?.close()}>{l.label}</Link>
              ))}
            </div>
          </nav>
          <Link href={bookHref} className="btn btn-primary menu-book" onClick={() => ref.current?.close()}>Book a cut</Link>
        </div>
      </dialog>
    </>
  );
}
