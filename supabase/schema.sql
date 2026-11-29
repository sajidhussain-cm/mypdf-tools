-- MyPDF Tools — Supabase schema
-- Run this once in the Supabase SQL Editor when connecting the site to
-- Supabase (see BUILD-REPORT.md, "Admin panel").
--
-- One table:
--   site_settings — key/value settings the owner changes from /admin.
--                   The app stores a single row: key "site.settings",
--                   value = the whole settings document as JSON
--                   (brand text, hero copy, pricing tiers, tool flags).
--                   Settings are shown on the public website, so reads
--                   are open; writes only happen through the site's
--                   server using the service-role key, which bypasses
--                   row level security — there is deliberately no
--                   public write policy.

create table if not exists public.site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

-- Settings are displayed on the public website, so reads are open.
drop policy if exists "settings: anyone can read" on public.site_settings;
create policy "settings: anyone can read"
  on public.site_settings for select
  to anon, authenticated
  using (true);

-- No insert/update/delete policies on purpose: the public can never
-- write settings. Saves from /admin go through the site's API route
-- with the service-role key.
