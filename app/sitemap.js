// ── Sitemap ────────────────────────────────────────────────────────────────
// Homepage, Pro page and every tool page. Admin and API routes are left out
// on purpose — they are not public content.
import { SITE_URL } from '../lib/site';
import { TOOLS } from '../lib/tools';

export const revalidate = 3600;

export default function sitemap() {
  const now = new Date();
  const staticRoutes = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/premium`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
  ];
  const toolRoutes = TOOLS.map((tool) => ({
    url: `${SITE_URL}/tools/${tool.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.9,
  }));
  return [...staticRoutes, ...toolRoutes];
}
