// ── Sitemap ────────────────────────────────────────────────────────────────
// Homepage, Premium, Privacy, Terms and every tool page. Admin and API
// routes are left out on purpose — they are not public content.
// No lastModified: per-page edit dates are not tracked, and stamping
// "now" on every regeneration would be a false freshness signal.
import { SITE_URL } from '../lib/site';
import { TOOLS } from '../lib/tools';

export const revalidate = 3600;

export default function sitemap() {
  const staticRoutes = [
    { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/premium`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.4 },
  ];
  const toolRoutes = TOOLS.map((tool) => ({
    url: `${SITE_URL}/tools/${tool.slug}`,
    changeFrequency: 'monthly',
    priority: 0.9,
  }));
  return [...staticRoutes, ...toolRoutes];
}
