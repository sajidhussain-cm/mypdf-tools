import Link from 'next/link';
import { SITE_NAME } from '../lib/site';

export default function Header({ siteName = SITE_NAME }) {
  return (
    <header className="site-header">
      <div className="wrap header-in">
        <Link href="/" className="logo" aria-label={`${siteName} home`}>
          <img src="/logo.svg" alt="" className="logo-img" width={38} height={38} />
          <span>{siteName}</span>
        </Link>
        <nav className="main-nav">
          <Link href="/#tools">All tools</Link>
          <Link href="/#convert">Convert</Link>
          <Link href="/#edit">Edit</Link>
          <Link href="/premium">Pricing</Link>
        </nav>
        <details className="mobile-menu">
          <summary aria-label="Open menu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            Menu
          </summary>
          <nav className="mobile-menu-panel" aria-label="Site">
            <Link href="/#tools">All tools</Link>
            <Link href="/premium">Pricing</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </nav>
        </details>
        <div className="header-actions">
          <Link href="/premium" className="btn btn-deep">Go Premium</Link>
        </div>
      </div>
    </header>
  );
}
