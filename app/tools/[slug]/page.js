import { notFound } from 'next/navigation';
import Link from 'next/link';
import ToolPageClient from '../../../components/ToolPageClient';
import PremiumGate from '../../../components/PremiumGate';
import { toolBySlug, TOOLS, categoryLabel } from '../../../lib/tools';
import { SITE_NAME } from '../../../lib/site';

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export function generateMetadata({ params }) {
  const tool = toolBySlug(params.slug);
  if (!tool) return {};
  return { title: `${tool.name} — Free Online | ${SITE_NAME}`, description: tool.blurb };
}

export default function ToolPage({ params }) {
  const tool = toolBySlug(params.slug);
  if (!tool) notFound();
  const related = TOOLS.filter((t) => t.category === tool.category && t.slug !== tool.slug).slice(0, 4);
  return (
    <div className="wrap">
      <section className="tool-head">
        <span className="cat-label">{categoryLabel(tool.category)}{tool.premium ? ' · Pro' : ''}</span>
        <h1>{tool.name}</h1>
        <p>{tool.blurb}</p>
      </section>
      {tool.premiumOnly ? <PremiumGate tool={tool} /> : <ToolPageClient tool={tool} />}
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
