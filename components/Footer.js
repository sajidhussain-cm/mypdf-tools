import Link from 'next/link';
import { SITE_NAME, SITE_TAGLINE } from '../lib/site';
import { TOOLS, CATEGORIES } from '../lib/tools';

export default function Footer() {
  const popular = TOOLS.slice(0, 6);
  const cats = CATEGORIES.filter((c) => c.id !== 'all').slice(0, 5);
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-in">
          <div>
            <Link href="/" className="logo">
              <span className="logo-mark">M</span>
              <span>{SITE_NAME}</span>
            </Link>
            <p>{SITE_TAGLINE}. Files are processed on your own device — nothing is uploaded to a server.</p>
          </div>
          <div>
            <h4>Popular tools</h4>
            {popular.map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}`}>{t.name}</Link>
            ))}
          </div>
          <div>
            <h4>Categories</h4>
            {cats.map((c) => (
              <Link key={c.id} href={`/#tools`}>{c.label}</Link>
            ))}
          </div>
          <div>
            <h4>Company</h4>
            <Link href="/premium">Premium</Link>
            <Link href="/premium">Pricing</Link>
            <Link href="/#features">Why {SITE_NAME}</Link>
            <Link href="/#tools">All tools</Link>
          </div>
        </div>
        <div className="footer-base">
          <span>© {new Date().getFullYear()} {SITE_NAME}. Made for people who work with PDFs every day.</span>
          <span>Private by design — processing happens in your browser.</span>
        </div>
      </div>
    </footer>
  );
}
