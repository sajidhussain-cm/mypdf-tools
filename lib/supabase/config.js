// Supabase connection settings.
//
// These come from environment variables (see BUILD-REPORT.md, "Admin
// panel"). When they are not set, the site runs exactly as before:
// admin settings are kept in a local file (data/settings.json) and the
// built-in defaults in lib/site.js apply — nothing breaks, the shared
// database simply stays switched off.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

// Server-side only. The service-role key bypasses row level security, so
// it must NEVER be exposed to the browser — no NEXT_PUBLIC_ prefix, and
// it is only read by code that runs on the server (API routes and
// server components).
export const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function hasServiceRole() {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}
