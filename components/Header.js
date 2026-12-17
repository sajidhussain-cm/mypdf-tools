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
          <Link href="/#tools">Convert</Link>
          <Link href="/#tools">Edit</Link>
          <Link href="/premium">Pricing</Link>
        </nav>
        <details className="mobile-menu">
          <summary aria-label="Open menu">☰ Menu</summary>
          <nav className="mobile-menu-panel" aria-label="Site">
            <Link href="/#tools">All tools</Link>
            <Link href="/premium">Pricing</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </nav>
        </details>
        <div className="header-actions">
          <Link href="/premium" className="btn btn-ghost">Sign in</Link>
          <Link href="/premium" className="btn btn-violet">Go Premium</Link>
        </div>
      </div>
    </header>
  );
}
