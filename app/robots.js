// ── Robots ─────────────────────────────────────────────────────────────────
// Everything public is crawlable, including by AI answer-engine crawlers
// (GEO); the admin panel and API stay out of search for every bot.
import { SITE_URL } from '../lib/site';

const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'meta-externalagent',
];

export default function robots() {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/admin', '/api'] },
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: '/',
        disallow: ['/admin', '/api'],
      })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
