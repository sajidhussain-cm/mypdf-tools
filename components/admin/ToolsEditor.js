"use client";
import { useMemo, useState } from "react";
import { useSettings } from "./useSettings";
import SaveBar from "./SaveBar";
import Toggle from "./Toggle";
import { TOOLS, CATEGORIES, categoryLabel } from "../../lib/tools";

export default function ToolsEditor() {
  const s = useSettings();
  const { settings, setSettings, loadError } = s;
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter(
      (t) =>
        (cat === "all" || t.category === cat) &&
        (!q || t.name.toLowerCase().includes(q) || t.slug.includes(q))
    );
  }, [query, cat]);

  if (loadError) return <div className="padm-error">{loadError}</div>;
  if (!settings) return <p className="padm-loading">Loading tools…</p>;

  const flags = settings.tools || {};
  const liveCount = TOOLS.filter((t) => flags[t.slug]?.enabled !== false).length;
  const premiumCount = TOOLS.filter((t) => t.premiumOnly || flags[t.slug]?.premium).length;

  const setFlag = (slug, patch) =>
    setSettings({
      ...settings,
      tools: { ...flags, [slug]: { enabled: true, premium: false, ...(flags[slug] || {}), ...patch } },
    });

  return (
    <div className="padm-page">
      <p className="padm-eyebrow">Admin · Tools</p>
      <h1 className="padm-title">Tools</h1>
      <p className="padm-lede">
        {liveCount} of {TOOLS.length} tools are live and {premiumCount} are Premium-gated.
        A switched-off tool disappears from the homepage and its page shows a short
        “switched off” notice. A Premium-gated tool shows the upgrade screen instead of
        running. Server-only tools (AI Summarizer, Translate, PDF/A) are always gated.
      </p>

      <div className="padm-tools-tools">
        <input
          type="search"
          placeholder="Search tools, for example merge or ocr"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search tools"
        />
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category">
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <table className="padm-table">
        <thead>
          <tr>
            <th>Tool</th>
            <th>Category</th>
            <th>Live</th>
            <th>Premium</th>
            <th>Visitor sees</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((t) => {
            const f = flags[t.slug] || { enabled: true, premium: Boolean(t.premium) };
            const gated = t.premiumOnly || f.premium;
            return (
              <tr key={t.slug} className={f.enabled === false ? "off" : ""}>
                <td>
                  <span className="padm-tool-name">{t.name}</span>
                  <span className="padm-tool-slug">/tools/{t.slug}</span>
                  {t.premiumOnly && (
                    <span className="padm-lock-note">Server-only, always Premium-gated</span>
                  )}
                </td>
                <td>
                  <span className="padm-cat">{categoryLabel(t.category)}</span>
                </td>
                <td>
                  <Toggle
                    checked={f.enabled !== false}
                    onChange={(v) => setFlag(t.slug, { enabled: v })}
                    label={`${t.name} live`}
                  />
                </td>
                <td>
                  <Toggle
                    tone="accent"
                    checked={Boolean(f.premium)}
                    onChange={(v) => setFlag(t.slug, { premium: v })}
                    label={`${t.name} premium`}
                  />
                </td>
                <td>
                  <span className="padm-row-state">
                    {f.enabled === false ? "Hidden, off notice shown" : gated ? "Upgrade screen" : "Runs free"}
                  </span>
                </td>
              </tr>
            );
          })}
          {shown.length === 0 && (
            <tr>
              <td colSpan={5} style={{ color: "#47635c" }}>
                No tool matches “{query}”.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <SaveBar {...s} onSave={s.save} onReset={s.reset} />
    </div>
  );
}
