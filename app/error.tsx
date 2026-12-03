'use client';
import Link from 'next/link';

// Retry state for failed loads. Nothing here claims a booking was made or changed.
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="container" style={{ minHeight: '70dvh', display: 'grid', alignContent: 'center', gap: 18, padding: '48px 0' }}>
      <p className="eyebrow">Something went wrong</p>
      <h1 className="display h-xl">That didn’t load.</h1>
      <p className="lede">Nothing has been booked or changed. Try again, or head back.</p>
      <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary" onClick={reset}>Try again</button>
        <Link href="/" className="btn btn-ghost">Home</Link>
        <Link href="/book" className="btn btn-ghost">Book a cut</Link>
      </p>
    </main>
  );
}
