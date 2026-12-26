import { notFound } from 'next/navigation';
import Link from 'next/link';
import ToolPageClient from '../../../components/ToolPageClient';
import PremiumGate from '../../../components/PremiumGate';
import ToolIcon from '../../../components/ToolIcon';
import { toolBySlug, TOOLS, categoryLabel } from '../../../lib/tools';
import { getSettings, mergeTools } from '../../../lib/settings';
import { SITE_URL } from '../../../lib/site';

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }) {
  const tool = toolBySlug(params.slug);
  if (!tool) return {};
  const settings = await getSettings();
  const premium = tool.premium || tool.premiumOnly;
  const title = premium ? `${tool.name} Online` : `${tool.name}: Free Online`;
  const description = premium
    ? `${tool.blurb} Part of ${settings.siteName} Premium, with bigger files and batch processing.`
    : `${tool.blurb} Free, no sign-up, on ${settings.siteName}. It runs entirely in your browser, so your files never leave your device.`;
  const url = `${SITE_URL}/tools/${tool.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${title} | ${settings.siteName}`, description, url, type: 'website', siteName: settings.siteName, locale: 'en_US', images: [{ url: '/opengraph-image', width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', images: ['/twitter-image'], title: `${title} | ${settings.siteName}`, description },
  };
}

export default async function ToolPage({ params }) {
  const base = toolBySlug(params.slug);
  if (!base) notFound();
  const settings = await getSettings();
  const merged = mergeTools(settings);
  const tool = merged.find((t) => t.slug === params.slug);
  const sameCategory = merged.filter(
    (t) => t.enabled && t.category === tool.category && t.slug !== tool.slug,
  );
  const fillers = merged.filter(
    (t) => t.enabled && t.category !== tool.category && t.slug !== tool.slug,
  );
  const related = [...sameCategory, ...fillers].slice(0, 4);
  const isPremium = tool.premium || tool.premiumOnly;
  const gated = Boolean(tool.premiumOnly || tool.premium);

  const pageUrl = `${SITE_URL}/tools/${tool.slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${pageUrl}#app`,
        name: `${tool.name}: ${settings.siteName}`,
        url: pageUrl,
        description: tool.blurb,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any (web browser)',
        browserRequirements: 'Requires JavaScript. Files are processed locally in the browser.',
        inLanguage: 'en',
        isAccessibleForFree: !isPremium,
        publisher: { '@id': `${SITE_URL}/#organization` },
        ...(isPremium
          ? {}
          : { offers: { '@type': 'Offer', price: '0', priceCurrency: 'PKR' } }),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: settings.siteName, item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'All tools', item: `${SITE_URL}/#tools` },
          { '@type': 'ListItem', position: 3, name: tool.name, item: pageUrl },
        ],
      },
    ],
  };

  return (
    <div className="wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Link href="/#tools" className="crumb">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12H5m6 7-7-7 7-7" /></svg>
        All tools
      </Link>
      <section className="tool-head">
        <span className="cat-label">{categoryLabel(tool.category)}{isPremium ? ' · Pro' : ''}</span>
        <span className="tool-ic"><ToolIcon path={tool.icon} size={30} /></span>
        <h1>{tool.name}</h1>
        <p>{tool.blurb}</p>
      </section>
      {!tool.enabled ? (
        <div className="gate">
          <div className="lock-ic" style={{ background: 'var(--brand-tint)', color: 'var(--brand)' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <path d="M9 5v14M15 5v14" />
            </svg>
          </div>
          <h2>This tool is switched off right now</h2>
          <p>
            {tool.name} is temporarily unavailable while we work on it. The rest of the
            toolbox is open, and the free tools still run right in your browser.
          </p>
          <Link href="/#tools" className="btn btn-primary btn-big">Browse the other tools</Link>
        </div>
      ) : gated ? (
        <PremiumGate tool={tool} siteName={settings.siteName} />
      ) : (
        <ToolPageClient tool={tool} />
      )}
      {related.length > 0 && (
        <div style={{ maxWidth: 860, margin: '0 auto 60px' }}>
          <h2 style={{ fontSize: '1.05rem', margin: '0 0 10px' }}>Related tools</h2>
          <div className="radio-row">
            {related.map((r) => (
              <Link key={r.slug} href={`/tools/${r.slug}`} className="chip">{r.name}</Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
