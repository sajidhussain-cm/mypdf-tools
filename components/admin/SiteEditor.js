"use client";
import { useSettings } from "./useSettings";
import SaveBar from "./SaveBar";

function Field({ label, hint, children }) {
  return (
    <div className="padm-field">
      <label>{label}</label>
      {children}
      {hint && <span className="padm-hint">{hint}</span>}
    </div>
  );
}

export default function SiteEditor() {
  const s = useSettings();
  const { settings, setSettings, loadError } = s;
  if (loadError) return <div className="padm-error">{loadError}</div>;
  if (!settings) return <p className="padm-loading">Loading site settings…</p>;

  const set = (key) => (e) => setSettings({ ...settings, [key]: e.target.value });

  return (
    <div className="padm-page">
      <p className="padm-eyebrow">Admin · Site</p>
      <h1 className="padm-title">Site &amp; content</h1>
      <p className="padm-lede">
        The words that frame the whole site. The site name flows into the header,
        footer, page titles and the Premium pages automatically.
      </p>

      <div className="padm-card">
        <h2>Brand</h2>
        <p className="padm-card-sub">Shown in the header, footer and browser titles.</p>
        <div className="padm-fields two">
          <Field label="Site name">
            <input type="text" value={settings.siteName} onChange={set("siteName")} />
          </Field>
          <Field label="Tagline">
            <input type="text" value={settings.tagline} onChange={set("tagline")} />
          </Field>
        </div>
        <div className="padm-fields" style={{ marginTop: 16 }}>
          <Field label="Site description" hint="Used in search results and social shares (the meta description).">
            <textarea value={settings.description} onChange={set("description")} style={{ minHeight: 64 }} />
          </Field>
        </div>
      </div>

      <div className="padm-card">
        <h2>Homepage hero</h2>
        <p className="padm-card-sub">The big headline at the top of the homepage.</p>
        <div className="padm-fields two">
          <Field label="Headline">
            <input type="text" value={settings.heroHeadline} onChange={set("heroHeadline")} />
          </Field>
          <Field label="Headline accent" hint="The italic, coloured second half of the headline.">
            <input type="text" value={settings.heroAccent} onChange={set("heroAccent")} />
          </Field>
        </div>
        <div className="padm-fields" style={{ marginTop: 16 }}>
          <Field label="Subtext" hint="The paragraph under the headline, above the tool search.">
            <textarea value={settings.heroSubtext} onChange={set("heroSubtext")} />
          </Field>
        </div>
      </div>

      <div className="padm-card">
        <h2>Premium section</h2>
        <p className="padm-card-sub">The dark band on the homepage and the intro on the Premium page.</p>
        <div className="padm-fields">
          <Field label="Band headline">
            <input type="text" value={settings.premiumHeadline} onChange={set("premiumHeadline")} />
          </Field>
          <Field label="Band text">
            <textarea value={settings.premiumText} onChange={set("premiumText")} />
          </Field>
          <Field label="Premium page intro" hint="The paragraph at the top of /premium, above the price cards.">
            <textarea value={settings.premiumIntro} onChange={set("premiumIntro")} />
          </Field>
        </div>
      </div>

      <SaveBar {...s} onSave={s.save} onReset={s.reset} />
    </div>
  );
}
