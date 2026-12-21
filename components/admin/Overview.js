"use client";
import Link from "next/link";
import { useSettings, SOURCE_LABELS } from "./useSettings";
import { TOOLS } from "../../lib/tools";

export default function Overview() {
  const { settings, meta, loadError } = useSettings();

  if (loadError) return <div className="padm-error">{loadError}</div>;
  if (!settings) return <p className="padm-loading">Loading the control room…</p>;

  const flags = Object.values(settings.tools || {});
  const liveCount = flags.filter((f) => f.enabled !== false).length;
  const premiumCount = TOOLS.filter((t) => {
    const f = (settings.tools || {})[t.slug];
    return t.premiumOnly || f?.premium;
  }).length;
  const pro = settings.pricing.tiers.find((t) => t.id === "pro") || settings.pricing.tiers[1];

  return (
    <div className="padm-page">
      <p className="padm-eyebrow">Admin</p>
      <h1 className="padm-title">Overview</h1>
      <p className="padm-lede">
        Everything on {settings.siteName} that visitors see is set here: the name, the homepage
        words, the prices and which tools are live. Changes appear on
        the public site within about a minute.
      </p>

      {meta && !meta.adminPasswordConfigured && (
        <div className="padm-warn" role="note">
          <b>Admin login is disabled.</b> Set <code>ADMIN_PASSWORD</code> in
          the site&apos;s environment variables (locally, in a{" "}
          <code>.env.local</code> file) and restart or redeploy. There is no
          default password.
        </div>
      )}

      <div className="padm-stats">
        <div className="padm-stat">
          <div className="padm-stat-num">{liveCount} / {TOOLS.length}</div>
          <div className="padm-stat-label">Tools live</div>
          <div className="padm-stat-note">
            {TOOLS.length - liveCount === 0
              ? "Every tool is switched on."
              : `${TOOLS.length - liveCount} switched off right now.`}
          </div>
        </div>
        <div className="padm-stat">
          <div className="padm-stat-num">{premiumCount}</div>
          <div className="padm-stat-label">Premium-gated</div>
          <div className="padm-stat-note">Tools that show the Premium upgrade screen.</div>
        </div>
        <div className="padm-stat">
          <div className="padm-stat-num">
            {pro ? `${settings.pricing.currencySymbol} ${Number(pro.monthly).toLocaleString()}` : "Not set"}
          </div>
          <div className="padm-stat-label">{pro ? `${pro.name} plan / month` : "Pricing"}</div>
          <div className="padm-stat-note">
            {settings.pricing.tiers.length} tiers, priced in {settings.pricing.currency}.
          </div>
        </div>
        <div className="padm-stat">
          <div className="padm-stat-num" style={{ fontSize: "1.25rem", lineHeight: 1.35 }}>
            {meta ? SOURCE_LABELS[meta.source] || meta.source : "Not set"}
          </div>
          <div className="padm-stat-label">Settings storage</div>
          <div className="padm-stat-note">
            Connect Supabase to store settings in the database instead of a local file.
          </div>
        </div>
      </div>

      <div className="padm-quick">
        <Link href="/mp-desk-4q8z2m7/site">
          <h3>Site and content</h3>
          <p>Site name, tagline, the homepage hero and the Premium section wording.</p>
        </Link>
        <Link href="/mp-desk-4q8z2m7/pricing">
          <h3>Pricing</h3>
          <p>The three Premium tiers: names, monthly prices in PKR and feature lists.</p>
        </Link>
        <Link href="/mp-desk-4q8z2m7/tools">
          <h3>Tools</h3>
          <p>Switch any of the {TOOLS.length} tools on or off, and choose which are Premium-gated.</p>
        </Link>
      </div>
    </div>
  );
}
