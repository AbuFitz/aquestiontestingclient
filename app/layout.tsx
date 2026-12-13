import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/outfit/index.css';
import '@fontsource-variable/figtree/index.css';
import './globals.css';
import { business } from '@/lib/business';
import { env } from '@/lib/env';

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl()),
  title: { default: `${business.name} · Barber in Hemel Hempstead`, template: `%s · ${business.name}` },
  description: `${business.tagline} Book with Sean, Craig or Jack at Marlowes 77, ${business.address.postcode}.`,
  // Gated concept preview: never indexed. Launch metadata (canonical, LocalBusiness) is added only after owner approval.
  robots: { index: false, follow: false, nocache: true },
  applicationName: business.name,
};
export const viewport: Viewport = { themeColor: '#0a0a0a', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
