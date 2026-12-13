import type { MetadataRoute } from 'next';
// The preview is noindex; nothing is offered to crawlers and there is no sitemap.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } };
}
