import type { MetadataRoute } from 'next';
// The preview is gated and noindex; nothing is offered to crawlers and there is no sitemap.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } };
}
