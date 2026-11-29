'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import ToolIcon from '../components/ToolIcon';
import { TOOLS, CATEGORIES, categoryLabel } from '../lib/tools';
import { SITE_NAME, PRICING } from '../lib/site';

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('all');

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((t) =>
      (cat === 'all' || t.category === cat) &&
      (!q || t.name.toLowerCase().includes(q) || t.blurb.toLowerCase().includes(q)));
  }, [query, cat]);

  const pro = PRICING.tiers.find((t) => t.id === 'pro');

  return (
    <div className="wrap">
      <section className="hero">
        <h1>Every PDF task, <em>one quiet little nest</em> for them all</h1>
        <p>
          Merge, split, compress, convert and polish your PDFs in seconds.
          Everything runs right here in your browser — your files never leave your device.
        </p>
        <div className="hero-search">
          <input
            type="search" placeholder="Search tools — try “merge” or “sign”"
            value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search tools"
          />
          <a className="btn btn-primary" href="#tools">Find a tool</a>
        </div>
        <div className="hero-points">
          <span>No sign-up to start</span>
          <span>Files stay on your device</span>
          <span>Free everyday tools</span>
        </div>
      </section>

      <section id="tools">
        <div className="tabs" role="tablist">
          {CATEGORIES.map((c) => (
            <button key={c.id} role="tab" aria-selected={cat === c.id}
              className={`tab${cat === c.id ? ' active' : ''}`} onClick={() => setCat(c.id)}>
              {c.label}
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <p className="empty-note">No tool matches “{query}” yet — try a shorter word.</p>
        ) : (
          <div className="tool-grid">
            {shown.map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}`} className="tool-card">
                <span className="tool-ic"><ToolIcon path={t.icon} size={25} /></span>
                <h3>{t.name}{t.premium && <span className="badge-pro">Pro</span>}</h3>
                <p>{t.blurb}</p>
                <span className="cat-label">{categoryLabel(t.category)}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="premium-band">
        <div>
          <h2>Do more with {SITE_NAME} Pro</h2>
          <p>
            Unlock the heavy lifters — OCR for scanned pages, side-by-side document compare,
            Markdown export, form building and bigger files with batch processing.
          </p>
          <Link href="/premium" className="btn btn-amber btn-big">
            See Pro — {PRICING.currencySymbol} {pro.monthly}/month
          </Link>
        </div>
        <ul>
          <li><b>OCR PDF</b> — make scanned pages searchable</li>
          <li><b>Compare PDF</b> — spot every change between versions</li>
          <li><b>AI Summarizer &amp; Translate</b> — understand long documents fast</li>
          <li><b>PDF/A archiving</b> — files that stay readable for decades</li>
        </ul>
      </section>

      <section id="features">
        <h2 className="section-title">Built to be trusted with real documents</h2>
        <p className="section-sub">
          Contracts, invoices, theses, visa forms — the files people bring here matter.
          The site is designed around that.
        </p>
        <div className="features">
          <div className="feature">
            <h3>Private by design</h3>
            <p>Processing happens on your own machine, in your browser. There is no upload queue and no copy of your document on a server.</p>
          </div>
          <div className="feature">
            <h3>Honest tools</h3>
            <p>Every button does real work. Where a conversion is a best-effort approximation, the tool page says so before you start.</p>
          </div>
          <div className="feature">
            <h3>Fast, even on big files</h3>
            <p>No waiting rooms. Pages are processed locally, so a 200-page report is usually done before a server upload would even finish.</p>
          </div>
          <div className="feature">
            <h3>Made for daily work</h3>
            <p>One consistent flow for every tool: drop a file, pick your options, download the result. Nothing new to learn each time.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
