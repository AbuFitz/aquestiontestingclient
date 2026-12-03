import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { business } from '@/lib/business';

export const metadata: Metadata = { title: 'Accessibility · REPHAIR booking preview' };

export default function Accessibility() {
  return (
    <>
      <PageHero eyebrow="Accessibility" title="Using this site" />
      <section className="section section-paper"><div className="container prose">
        <h2>Booking with a keyboard or screen reader</h2>
        <ul>
          <li>Every step of <Link href="/book">booking</Link> works with the keyboard: Tab to move, Enter or Space to choose a barber, service, day or time.</li>
          <li>Days and times are buttons with full names, such as “Friday 4 December, 16 times”. A day with no times is marked as full and can’t be chosen.</li>
          <li>If a time is taken while you’re choosing, you’re told in plain words and keep everything you’ve already entered.</li>
          <li>The sign-in link is sent by email, so there is no password to remember.</li>
        </ul>
        <h2>Moving content</h2>
        <ul>
          <li>The home page slideshow changes every 6.5 seconds. Pause and Play are real buttons, and it also pauses when you hover, focus inside it, choose a slide yourself or switch tabs.</li>
          <li>If your device asks for reduced motion or data saving, the slideshow starts paused and slides change without fading.</li>
          <li>Next and Previous buttons, the slide thumbnails and the left and right arrow keys all work.</li>
        </ul>
        <h2>The building</h2>
        <p>{business.entrance.access} If you need to talk about access before you visit, use a channel on the <Link href="/contact">contact page</Link>.</p>
        <h2>Reporting a barrier</h2>
        <p>If something on this site doesn’t work for you, tell the studio through a channel on the <Link href="/contact">contact page</Link> and say which page and device you were using. In this preview, accessibility questions can also go to whoever sent you the preview invitation.</p>
        <p className="small muted">This statement describes what has been built and tested in the preview. It is not a full independent audit. The site is built to meet WCAG 2.2 AA and is checked with automated tests and keyboard testing; a live launch should add a manual audit and the studio’s verified contact details.</p>
      </div></section>
    </>
  );
}
