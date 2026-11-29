import Link from 'next/link';
import { SITE_NAME, PRICING } from '../../lib/site';

export const metadata = { title: `Premium — ${SITE_NAME}` };

export default function PremiumPage() {
  return (
    <div className="wrap">
      <section className="tool-head">
        <h1>{SITE_NAME} Premium</h1>
        <p>
          The everyday tools stay free. Premium unlocks the advanced shelf — OCR, AI help,
          document compare, archiving — plus bigger files and batch processing.
        </p>
      </section>
      <div className="price-grid">
        {PRICING.tiers.map((tier) => (
          <article key={tier.id} className={`price-card${tier.featured ? ' featured' : ''}`}>
            <h3>{tier.name}</h3>
            <div className="amount">
              {tier.monthly === 0 ? 'Free' : `${PRICING.currencySymbol} ${tier.monthly.toLocaleString()}`}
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
