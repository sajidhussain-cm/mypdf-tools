import Link from 'next/link';
import { getSettings } from '../../lib/settings';
import { SITE_URL } from '../../lib/site';

export async function generateMetadata() {
  const settings = await getSettings();
  const description = `Go beyond the free tools: OCR, Compare PDF, AI Summarizer, Translate PDF, PDF/A archiving, form building and bigger files with batch processing on ${settings.siteName}.`;
  return {
    title: 'Premium',
    description,
    alternates: { canonical: `${SITE_URL}/premium` },
    openGraph: { title: `Premium | ${settings.siteName}`, description, url: `${SITE_URL}/premium`, type: 'website', siteName: settings.siteName, locale: 'en_US', images: [{ url: '/opengraph-image', width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', images: ['/twitter-image'], title: `Premium | ${settings.siteName}`, description },
  };
}

export default async function PremiumPage() {
  const settings = await getSettings();
  const PRICING = settings.pricing;
  return (
    <div className="wrap">
      <section className="tool-head">
        <h1>{settings.siteName} Premium</h1>
        <p>{settings.premiumIntro}</p>
      </section>
      <div className="price-grid">
        {PRICING.tiers.map((tier) => (
          <article key={tier.id} className={`price-card${tier.featured ? ' featured' : ''}`}>
            {tier.featured && <span className="price-flag">Premium tools included</span>}
            <h3>{tier.name}</h3>
            <div className="amount">
              {tier.monthly === 0 ? 'Free' : `${PRICING.currencySymbol} ${Number(tier.monthly).toLocaleString()}`}
              {tier.monthly > 0 && <small> / month</small>}
            </div>
            <p style={{ margin: 0, color: 'var(--ink-soft)' }}>{tier.blurb}</p>
            <ul>{tier.features.map((f) => <li key={f}>{f}</li>)}</ul>
            <Link href="/#tools" className={`btn ${tier.featured ? 'btn-primary' : 'btn-ghost'}`}>{tier.cta}</Link>
          </article>
        ))}
      </div>
      <p style={{ textAlign: 'center', color: 'var(--ink-soft)', paddingBottom: 60 }}>
        Prices are introductory placeholders in {PRICING.currency}. Checkout opens with the public launch.
      </p>
    </div>
  );
}
