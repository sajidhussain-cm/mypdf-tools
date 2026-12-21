// ── Site settings ──────────────────────────────────────────────────────────
// Everything the owner can change from /admin lives in one settings
// document: brand text, homepage hero copy, Premium section copy, the
// pricing tiers, and a per-tool on/off + Premium flag map.
//
// Storage follows the same pattern as the owner's other sites:
//   1. Supabase `site_settings` table (one row, key "site.settings",
//      value = the whole document as JSON) when the Supabase env vars
//      are set — reads use the anon key, writes the service-role key.
//   2. A local JSON file (data/settings.json) when Supabase is absent
//      or unreachable, so the panel works immediately, everywhere.
//   3. The built-in defaults from lib/site.js + lib/tools.js when
//      neither store has anything yet.
//
// This module is server-only (it reads files and env secrets). Client
// components receive settings as plain props or through /api/admin.
import { promises as fs } from "fs";
import path from "path";
import { cache } from "react";
import { SITE_NAME, SITE_TAGLINE, SITE_DESCRIPTION, PRICING } from "./site";
import { TOOLS } from "./tools";
import {
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY,
  isSupabaseConfigured,
  hasServiceRole,
} from "./supabase/config";

export const SETTINGS_KEY = "site.settings";
const LOCAL_FILE = path.join(process.cwd(), "data", "settings.json");

const clone = (v) => JSON.parse(JSON.stringify(v));

// ── Defaults (the site exactly as originally built) ────────────────────────
export function defaultSettings() {
  return {
    siteName: SITE_NAME,
    tagline: SITE_TAGLINE,
    description: SITE_DESCRIPTION,
    heroHeadline: "Merge, split and fix PDFs",
    heroAccent: "right in your browser",
    heroSubtext:
      "For students, offices and anyone with a document to sort: " +
      "compress, convert, sign and polish PDFs without uploading them. " +
      "No sign-up to start, and your files never leave your device.",
    premiumHeadline: `Do more with ${SITE_NAME} Pro`,
    premiumText:
      "Premium adds OCR for scanned pages, side-by-side document compare, " +
      "Markdown export, form building and bigger files with batch processing.",
    premiumIntro:
      "The everyday tools stay free. Premium adds OCR, AI summarising and translation, " +
      "document compare and PDF/A archiving, plus bigger files and batch processing.",
    pricing: clone(PRICING),
    tools: Object.fromEntries(
      TOOLS.map((t) => [t.slug, { enabled: true, premium: Boolean(t.premium) }])
    ),
  };
}

// ── Sanitising / merging ───────────────────────────────────────────────────
const str = (v, fallback, max = 300) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fallback;

function cleanTier(raw, fallback) {
  const base = fallback || {
    id: "tier",
    name: "Tier",
    monthly: 0,
    blurb: "",
    features: [],
    cta: "Choose",
  };
  const features = Array.isArray(raw?.features)
    ? raw.features.map((f) => String(f).trim()).filter(Boolean).slice(0, 12)
    : base.features;
  return {
    id: str(raw?.id, base.id, 40).toLowerCase().replace(/[^a-z0-9-]/g, "-"),
    name: str(raw?.name, base.name, 60),
    monthly: Math.max(0, Math.round(Number(raw?.monthly) || 0)),
    blurb: str(raw?.blurb, base.blurb, 160),
    featured: Boolean(raw?.featured ?? base.featured),
    features,
    cta: str(raw?.cta, base.cta, 60),
  };
}

// Takes anything (stored JSON, admin form payload) and returns a complete,
// safe settings document — unknown fields dropped, missing fields filled
// from the defaults, tool flags limited to tools that actually exist.
export function sanitizeSettings(input) {
  const d = defaultSettings();
  if (!input || typeof input !== "object") return d;
  // Hero copy refresh (2026-12-21): stored settings still carrying the
  // exact previous default wording get the clearer headline; custom
  // admin wording is never overwritten.
  if (input.heroHeadline === "Every PDF task,") input = { ...input, heroHeadline: d.heroHeadline };
  if (input.heroAccent === "one quiet little nest for them all") input = { ...input, heroAccent: d.heroAccent };
  if (typeof input.heroSubtext === "string" && input.heroSubtext.startsWith("Merge, split, compress, convert and polish your PDFs in seconds.")) {
    input = { ...input, heroSubtext: d.heroSubtext };
  }
  // Copy cleanup (2026-12-21): stored settings still carrying the exact
  // previous default wording (em dashes, unverified speed claims) get
  // the cleaned-up copy. Custom admin wording is never overwritten.
  if (input.heroHeadline === "Merge, split and fix PDFs \u2014") input = { ...input, heroHeadline: d.heroHeadline };
  if (typeof input.heroSubtext === "string" && input.heroSubtext.includes("polish PDFs in seconds")) {
    input = { ...input, heroSubtext: d.heroSubtext };
  }
  if (typeof input.premiumText === "string" && input.premiumText.startsWith("Unlock the heavy lifters")) {
    input = { ...input, premiumText: d.premiumText };
  }
  if (typeof input.premiumIntro === "string" && input.premiumIntro.includes("advanced shelf")) {
    input = { ...input, premiumIntro: d.premiumIntro };
  }
  if (typeof input.description === "string" && input.description.includes("tools that run entirely in your browser. Your files never leave")) {
    input = { ...input, description: d.description };
  }
  const out = {
    siteName: str(input.siteName, d.siteName, 60),
    tagline: str(input.tagline, d.tagline, 160),
    description: str(input.description, d.description, 400),
    heroHeadline: str(input.heroHeadline, d.heroHeadline, 120),
    heroAccent: str(input.heroAccent, d.heroAccent, 120),
    heroSubtext: str(input.heroSubtext, d.heroSubtext, 400),
    premiumHeadline: str(input.premiumHeadline, d.premiumHeadline, 120),
    premiumText: str(input.premiumText, d.premiumText, 400),
    premiumIntro: str(input.premiumIntro, d.premiumIntro, 400),
    pricing: clone(d.pricing),
    tools: clone(d.tools),
  };
  if (input.pricing && typeof input.pricing === "object") {
    out.pricing.currency = str(input.pricing.currency, d.pricing.currency, 8).toUpperCase();
    out.pricing.currencySymbol = str(
      input.pricing.currencySymbol,
      d.pricing.currencySymbol,
      8
    );
    if (Array.isArray(input.pricing.tiers) && input.pricing.tiers.length) {
      out.pricing.tiers = input.pricing.tiers
        .slice(0, 6)
        .map((t, i) => cleanTier(t, d.pricing.tiers[i]));
    }
  }
  if (input.tools && typeof input.tools === "object") {
    for (const t of TOOLS) {
      const raw = input.tools[t.slug];
      if (raw && typeof raw === "object") {
        out.tools[t.slug] = {
          enabled: raw.enabled !== false,
          premium: Boolean(raw.premium),
        };
      }
    }
  }
  return out;
}

// ── Stores ─────────────────────────────────────────────────────────────────
async function readSupabaseRow(fresh) {
  const key = fresh && hasServiceRole() ? SUPABASE_SERVICE_ROLE_KEY : SUPABASE_ANON_KEY;
  const url =
    `${SUPABASE_URL}/rest/v1/site_settings` +
    `?key=eq.${encodeURIComponent(SETTINGS_KEY)}&select=value`;
  const res = await fetch(
    url,
    fresh
      ? {
          headers: { apikey: key, Authorization: `Bearer ${key}` },
          cache: "no-store",
        }
      : {
          headers: { apikey: key, Authorization: `Bearer ${key}` },
          // Owner edits show up on the public site within about a minute.
          next: { revalidate: 60 },
        }
  );
  if (!res.ok) throw new Error(`Supabase settings read failed: ${res.status}`);
  const rows = await res.json();
  return rows?.[0]?.value ?? null;
}

async function writeSupabaseRow(settings) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/site_settings?on_conflict=key`,
    {
      method: "POST",
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates",
      },
      body: JSON.stringify({
        key: SETTINGS_KEY,
        value: JSON.stringify(settings),
        updated_at: new Date().toISOString(),
      }),
      cache: "no-store",
    }
  );
  if (!res.ok) throw new Error(`Supabase settings write failed: ${res.status}`);
}

async function readLocalFile() {
  const raw = await fs.readFile(LOCAL_FILE, "utf8");
  return JSON.parse(raw);
}

async function writeLocalFile(settings) {
  await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await fs.writeFile(LOCAL_FILE, JSON.stringify(settings, null, 2) + "\n", "utf8");
}

// ── Public API ─────────────────────────────────────────────────────────────
async function loadSettings(fresh) {
  if (isSupabaseConfigured()) {
    try {
      const raw = await readSupabaseRow(fresh);
      if (raw) {
        return {
          settings: sanitizeSettings(JSON.parse(raw)),
          source: "supabase",
        };
      }
    } catch {
      // fall through to the local file
    }
  }
  try {
    const raw = await readLocalFile();
    return { settings: sanitizeSettings(raw), source: "local" };
  } catch {
    return { settings: defaultSettings(), source: "defaults" };
  }
}

// Cached per request — used by the public pages (ISR, revalidates ~60s).
export const getSettings = cache(async () => (await loadSettings(false)).settings);
export const getSettingsWithSource = cache(async () => loadSettings(false));

// Always-fresh read for the admin panel.
export async function getSettingsFresh() {
  return loadSettings(true);
}

// Saves a settings document (sanitised first). Writes to Supabase when the
// service-role key is available; otherwise — or if that write fails — to
// the local file, and reports which store actually took it.
export async function saveSettings(input) {
  const settings = sanitizeSettings(input);
  if (hasServiceRole()) {
    try {
      await writeSupabaseRow(settings);
      return { settings, source: "supabase" };
    } catch {
      // fall through to the local file so a save is never lost
    }
  }
  await writeLocalFile(settings);
  return { settings, source: "local" };
}

// Registry tools with the owner's on/off + Premium flags laid over them.
export function mergeTools(settings) {
  const map = settings?.tools || {};
  return TOOLS.map((t) => {
    const o = map[t.slug] || {};
    return {
      ...t,
      enabled: o.enabled !== false,
      premium: o.premium ?? Boolean(t.premium),
    };
  });
}
