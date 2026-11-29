"use client";
import { useSettings } from "./useSettings";
import SaveBar from "./SaveBar";
import Toggle from "./Toggle";

export default function PricingEditor() {
  const s = useSettings();
  const { settings, setSettings, loadError } = s;
  if (loadError) return <div className="padm-error">{loadError}</div>;
  if (!settings) return <p className="padm-loading">Loading pricing…</p>;

  const pricing = settings.pricing;
  const setPricing = (patch) => setSettings({ ...settings, pricing: { ...pricing, ...patch } });
  const setTier = (i, patch) => {
    const tiers = pricing.tiers.map((t, j) => (j === i ? { ...t, ...patch } : t));
    setPricing({ tiers });
  };
  const setFeatured = (i) => {
    const tiers = pricing.tiers.map((t, j) => ({ ...t, featured: j === i }));
    setPricing({ tiers });
  };

  return (
    <div className="padm-page">
      <p className="padm-eyebrow">Admin · Pricing</p>
      <h1 className="padm-title">Pricing</h1>
      <p className="padm-lede">
        The Premium tiers shown on the homepage band and the /premium page. Prices are
        monthly, in Pakistani rupees.
      </p>

      <div className="padm-card">
        <h2>Currency</h2>
        <p className="padm-card-sub">Shown next to every price on the site.</p>
        <div className="padm-fields two">
          <div className="padm-field">
            <label>Currency code</label>
            <input
              type="text"
              value={pricing.currency}
              onChange={(e) => setPricing({ currency: e.target.value })}
            />
          </div>
          <div className="padm-field">
            <label>Currency symbol</label>
            <input
              type="text"
              value={pricing.currencySymbol}
              onChange={(e) => setPricing({ currencySymbol: e.target.value })}
            />
          </div>
        </div>
      </div>

      {pricing.tiers.map((tier, i) => (
        <div className="padm-card" key={tier.id}>
          <div className="padm-tier-head">
            <h2>{tier.name || `Tier ${i + 1}`}</h2>
            {tier.featured && <span className="padm-badge-featured">Featured</span>}
            <span className="padm-tier-price">
              {tier.monthly === 0
                ? "Free"
                : `${pricing.currencySymbol} ${Number(tier.monthly).toLocaleString()} / mo`}
            </span>
          </div>
          <p className="padm-card-sub">Tier {i + 1} of {pricing.tiers.length} — id <span className="padm-tool-slug">{tier.id}</span></p>
          <div className="padm-fields two">
            <div className="padm-field">
              <label>Plan name</label>
              <input type="text" value={tier.name} onChange={(e) => setTier(i, { name: e.target.value })} />
            </div>
            <div className="padm-field">
              <label>Monthly price ({pricing.currency})</label>
              <input
                type="number"
                min="0"
                step="1"
                value={tier.monthly}
                onChange={(e) => setTier(i, { monthly: e.target.value === "" ? 0 : Number(e.target.value) })}
              />
            </div>
            <div className="padm-field">
              <label>Blurb</label>
              <input type="text" value={tier.blurb} onChange={(e) => setTier(i, { blurb: e.target.value })} />
            </div>
            <div className="padm-field">
              <label>Button text</label>
              <input type="text" value={tier.cta} onChange={(e) => setTier(i, { cta: e.target.value })} />
            </div>
          </div>
          <div className="padm-fields" style={{ marginTop: 16 }}>
            <div className="padm-field">
              <label>Features — one per line</label>
              <textarea
                value={tier.features.join("\n")}
                onChange={(e) =>
                  setTier(i, { features: e.target.value.split("\n").map((f) => f.trim()).filter(Boolean) })
                }
                style={{ minHeight: 120 }}
              />
            </div>
            <label className="padm-check">
              <Toggle
                checked={Boolean(tier.featured)}
                onChange={() => setFeatured(i)}
                label={`Feature the ${tier.name} tier`}
              />
              Featured tier (highlighted on the pricing page)
            </label>
          </div>
        </div>
      ))}

      <SaveBar {...s} onSave={s.save} onReset={s.reset} />
    </div>
  );
}
