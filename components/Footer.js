import Link from 'next/link';
import { SITE_NAME, SITE_TAGLINE } from '../lib/site';
import { TOOLS, CATEGORIES } from '../lib/tools';

export default function Footer({ siteName = SITE_NAME, tagline = SITE_TAGLINE, tools = TOOLS }) {
  const popular = tools.filter((t) => t.enabled !== false).slice(0, 6);
  const cats = CATEGORIES.filter((c) => c.id !== 'all');
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-in">
          <div>
            <Link href="/" className="logo">
              <img src="/logo.svg" alt="" className="logo-img" width={38} height={38} loading="lazy" decoding="async" />
              <span>{siteName}</span>
            </Link>
            <p>{tagline}. Free tools process files on your own device, so nothing is uploaded to a server.</p>
          </div>
          <div>
            <h4>Everyday tools</h4>
            {popular.map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}`}>{t.name}</Link>
            ))}
          </div>
          <div>
            <h4>Categories</h4>
            {cats.map((c) => (
              <Link key={c.id} href={`/#${c.id}`}>{c.label}</Link>
            ))}
          </div>
          <div>
            <h4>Company</h4>
            <Link href="/premium">Premium</Link>
            <Link href="/premium">Pricing</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Use</Link>
            <Link href="/#features">Why {siteName}</Link>
            <Link href="/#tools">All tools</Link>
          </div>
        </div>
        <div className="footer-base">
          <span>© {new Date().getFullYear()} {siteName}. Made for people who work with PDFs every day.</span>
          <span>Private by design: free tools process files in your browser.</span>
        </div>
      </div>
    </footer>
  );
}
