'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ToolIcon from './ToolIcon';
import { CATEGORIES, categoryLabel } from '../lib/tools';

// The homepage body. All copy, pricing and the tool list come from the
// site settings (see lib/settings.js) via the server page, so edits made
// in /admin show up here without a code change.
export default function HomeClient({ tools, settings }) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('all');

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((t) =>
      (cat === 'all' || t.category === cat) &&
      (!q || t.name.toLowerCase().includes(q) || t.blurb.toLowerCase().includes(q)));
  }, [tools, query, cat]);

  const pricing = settings.pricing;
  const pro = pricing.tiers.find((t) => t.id === 'pro') || pricing.tiers[1];
  const mergeTool = tools.find((t) => t.slug === 'merge-pdf');
  const freeCount = tools.filter((t) => !t.premium && !t.premiumOnly).length;

  const quickSearch = (word) => {
    setQuery(word);
    document.getElementById('tools')?.scrollIntoView();
  };

  // Header and footer category links arrive as /#convert, /#edit and so
  // on. Read the hash on arrival and whenever it changes, select that
  // category and bring the toolbox into view. /#tools means all tools.
  useEffect(() => {
    const applyHash = () => {
      const id = window.location.hash.replace('#', '');
      if (id === 'tools') {
        setCat('all');
      } else if (CATEGORIES.some((c) => c.id === id)) {
        setCat(id);
        document.getElementById('tools')?.scrollIntoView();
      }
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);

  return (
    <div className="wrap">
      <section className="hero">
        <span className="hero-eyebrow"><i />{tools.length} tools · {freeCount} free · Free tools run in your browser</span>
        <h1>{settings.heroHeadline} <em>{settings.heroAccent}</em></h1>
        <p>{settings.heroSubtext}</p>
        <div className="hero-search">
          <input
            type="search" placeholder="Search tools, for example merge or sign"
            value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search tools"
          />
          <a className="btn btn-primary" href="#tools">Find a tool</a>
        </div>
        <div className="hero-quick">
          <span>Try:</span>
          {['Merge', 'Compress', 'Sign', 'OCR'].map((w) => (
            <button key={w} type="button" onClick={() => quickSearch(w.toLowerCase())}>{w}</button>
          ))}
        </div>
        <div className="hero-points">
          <span>No sign-up to start</span>
          <span>Files stay on your device</span>
          <span>{freeCount} free everyday tools</span>
        </div>

        <div className="hero-frame-zone">
          <span className="frame-badge b1">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 11h12v10H6zM9 11V7a3 3 0 0 1 6 0v4M12 15v3" /></svg>
            Nothing is uploaded
          </span>
          <span className="frame-badge b2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 2 4.5 13.5H11L9.8 22 19 10h-6.5L13 2Z" /></svg>
            No account needed
          </span>
          <div className="app-frame" role="img" aria-label="Preview of the Merge PDF tool: three PDF files combined into one merged file, ready to download.">
            <div className="app-frame-bar" aria-hidden="true">
              <span className="dot" style={{ background: '#e9dee4' }} />
              <span className="dot" style={{ background: '#e9dee4' }} />
              <span className="dot" style={{ background: '#f6c9da' }} />
              <span className="app-frame-title">
                {mergeTool && <span className="tool-ic"><ToolIcon path={mergeTool.icon} size={15} /></span>}
                Merge PDF
              </span>
              <span className="app-frame-live"><i />In-browser</span>
            </div>
            <div className="app-frame-body" aria-hidden="true">
              <span className="doc-page">
                <span className="ln" /><span className="ln mid" /><span className="ln" /><span className="ln short" />
                <span className="fname">contract.pdf</span><span className="fmeta">12 pages</span>
              </span>
              <span className="frame-op">+</span>
              <span className="doc-page">
                <span className="ln" /><span className="ln short" /><span className="ln mid" /><span className="ln" />
                <span className="fname">invoice.pdf</span><span className="fmeta">2 pages</span>
              </span>
              <span className="frame-op">+</span>
              <span className="doc-page">
                <span className="ln mid" /><span className="ln" /><span className="ln short" /><span className="ln mid" />
                <span className="fname">annex.pdf</span><span className="fmeta">5 pages</span>
              </span>
              <span className="frame-arrow">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15m-6-7 7 7-7 7" /></svg>
              </span>
              <span className="doc-page out">
                <span className="ln" /><span className="ln mid" /><span className="ln" /><span className="ln mid" /><span className="ln short" />
                <span className="fname">merged.pdf</span><span className="fmeta">19 pages · one file</span>
              </span>
            </div>
            <div className="app-frame-foot" aria-hidden="true">
              <div className="progress"><i style={{ width: '100%' }} /></div>
              <span className="ready">Ready, processed on this device</span>
              <span className="btn btn-primary">Download</span>
            </div>
          </div>
        </div>
      </section>

      <section id="tools">
        <div className="tools-head">
          <h2>The toolbox, <em>all {tools.length} of them</em></h2>
          <p>One tool per job. Pick a category, or search by name. Free tools all run in your browser.</p>
        </div>
        <div className="tabs" role="tablist">
          {CATEGORIES.map((c) => (
            <button key={c.id} role="tab" aria-selected={cat === c.id}
              className={`tab${cat === c.id ? ' active' : ''}`} onClick={() => setCat(c.id)}>
              {c.label}
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <p className="empty-note">No tool matches “{query}”. Try a shorter word.</p>
        ) : (
          <div className="tool-grid">
            {shown.map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}`} className="tool-card">
                <span className="tool-ic"><ToolIcon path={t.icon} size={25} /></span>
                <h3>{t.name}{(t.premium || t.premiumOnly) && <span className="badge-pro">Pro</span>}</h3>
                <p>{t.blurb}</p>
                <span className="cat-label">{categoryLabel(t.category)}</span>
                <span className="card-arrow" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15m-6-7 7 7-7 7" /></svg>
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section id="how">
        <h2 className="section-title">How it works: <em>the same three steps, every time</em></h2>
        <p className="section-sub">Learn one tool and you have learned them all.</p>
        <div className="steps">
          <div className="step">
            <span className="step-num">1</span>
            <div>
              <h3>Drop your file</h3>
              <p>Drag a PDF onto the tool page, or click to browse. It opens on your device and is never uploaded anywhere.</p>
            </div>
          </div>
          <div className="step">
            <span className="step-num">2</span>
            <div>
              <h3>Pick your options</h3>
              <p>Pages, quality, position and password: only the choices that matter for that job, in plain words.</p>
            </div>
          </div>
          <div className="step">
            <span className="step-num">3</span>
            <div>
              <h3>Download the result</h3>
              <p>Download the finished file from the same page. Close the tab and nothing of your document stays behind.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="premium-band">
        <div>
          <h2>{settings.premiumHeadline}</h2>
          <p>{settings.premiumText}</p>
          {pro && (
            <Link href="/premium" className="btn btn-white btn-big">
              See {pro.name}: {pricing.currencySymbol} {Number(pro.monthly).toLocaleString()}/month
            </Link>
          )}
        </div>
        <ul>
          <li><b>OCR PDF</b>: make scanned pages searchable</li>
          <li><b>Compare PDF</b>: spot every change between versions</li>
          <li><b>AI Summarizer and Translate</b>: summarise and translate long documents</li>
          <li><b>PDF/A archiving</b>: archive-grade files for long-term storage</li>
        </ul>
      </section>

      <section id="features">
        <h2 className="section-title">Built for <em>real documents</em></h2>
        <p className="section-sub">
          Contracts, invoices, theses and visa forms are the files people bring here.
          The site is designed around keeping them on your device.
        </p>
        <div className="features">
          <div className="feature">
            <span className="tool-ic"><ToolIcon path="M12 3l7 3v5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6zM9 11.8l2.2 2.2 4-4.2" size={24} /></span>
            <h3>Private by design</h3>
            <p>Processing happens on your own machine, in your browser. There is no upload queue and no copy of your document on a server.</p>
          </div>
          <div className="feature">
            <span className="tool-ic"><ToolIcon path="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8.5 12.2l2.4 2.4 4.6-5" size={24} /></span>
            <h3>Honest tools</h3>
            <p>Where a conversion is a best-effort approximation, the tool page says so before you start, not after you download.</p>
          </div>
          <div className="feature">
            <span className="tool-ic"><ToolIcon path="M13 2 4.5 13.5H11L9.8 22 19 10h-6.5L13 2Z" size={24} /></span>
            <h3>No upload wait</h3>
            <p>Free tools process pages locally, so there is no upload queue to wait in. Speed depends on your device and the file.</p>
          </div>
          <div className="feature">
            <span className="tool-ic"><ToolIcon path="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2M20 3v5h-5M4 21v-5h5" size={24} /></span>
            <h3>Made for daily work</h3>
            <p>One consistent flow for every tool: drop a file, pick your options, download the result. Nothing new to learn each time.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
