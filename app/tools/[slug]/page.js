import { notFound } from 'next/navigation';
import Link from 'next/link';
import ToolPageClient from '../../../components/ToolPageClient';
import PremiumGate from '../../../components/PremiumGate';
import ToolIcon from '../../../components/ToolIcon';
import { toolBySlug, TOOLS, categoryLabel } from '../../../lib/tools';
import { getSettings, mergeTools } from '../../../lib/settings';

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }) {
  const tool = toolBySlug(params.slug);
  if (!tool) return {};
  const settings = await getSettings();
  return { title: `${tool.name} — Free Online | ${settings.siteName}`, description: tool.blurb };
}

export default async function ToolPage({ params }) {
  const base = toolBySlug(params.slug);
  if (!base) notFound();
  const settings = await getSettings();
  const merged = mergeTools(settings);
  const tool = merged.find((t) => t.slug === params.slug);
  const related = merged
    .filter((t) => t.enabled && t.category === tool.category && t.slug !== tool.slug)
    .slice(0, 4);
  const isPremium = tool.premium || tool.premiumOnly;
  const gated = Boolean(tool.premiumOnly || tool.premium);

  return (
    <div className="wrap">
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
            toolbox is open — everything else still runs free, right in your browser.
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
