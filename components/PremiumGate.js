import Link from 'next/link';
import { SITE_NAME } from '../lib/site';

export default function PremiumGate({ tool, siteName = SITE_NAME }) {
  return (
    <div className="gate">
      <div className="lock-ic">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <path d="M6 11h12v10H6zM9 11V7a3 3 0 0 1 6 0v4M12 15v3" />
        </svg>
      </div>
      <h2>{tool.name} is a Premium tool</h2>
      <p>
        {tool.blurb} This one runs on {siteName} Premium — it needs server-grade AI and
        conversion engines, so it is not part of the free in-browser set.
      </p>
      <Link href="/premium" className="btn btn-violet btn-big">See Premium plans</Link>
      <p style={{ marginTop: 16, fontSize: '.88rem' }}>
        Meanwhile, every Organize, Optimize, Convert, Edit and Security basic stays free.
      </p>
    </div>
  );
}
