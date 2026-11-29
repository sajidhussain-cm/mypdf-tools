# Build Report — MyPDF Tools

Date: 2026-11-29 · Stack: Next.js 14 (App Router), all processing client-side in the browser.

## What was built

A complete PDF tools website in the spirit of the reference tool hub — original
brand (MyPDF Tools), original copy, original hand-drawn SVG icons, original
deep-teal + warm-paper design. One config value (`lib/site.js` → `SITE_NAME`)
drives the name everywhere; pricing lives in the same file.

- **Homepage**: hero with live tool search, category tabs (Organize, Optimize,
  Convert, Edit, Security, Intelligence), 31 tool cards, Premium band,
  trust/features section, footer.
- **Every tool page** shares one flow: dropzone → file list → options →
  progress → download. Files never leave the device.
- **Premium**: `/premium` page with 3 placeholder PKR tiers; Premium badges on
  advanced tools; tools that need server AI (AI Summarizer, Translate PDF,
  PDF/A) show an honest upgrade screen instead of a fake tool.

## Tool-by-tool status

| Tool | Status | Notes |
|---|---|---|
| Merge PDF | ✅ Working | Order adjustable; tested |
| Split PDF | ✅ Working | Per-page or ranges; multi-part results as ZIP; tested |
| Organize PDF | ✅ Working | Thumbnail grid, reorder/delete; tested (ops) |
| Rotate PDF | ✅ Working | All pages or one; tested |
| Crop PDF | ✅ Working | % or points per edge; tested |
| Compress PDF | ✅ Working | Page re-render at 3 quality levels + structure-cleanup fallback if larger |
| Repair PDF | ✅ Working | Full rebuild into a fresh file; tested |
| PDF to JPG | ✅ Working | 150/300 DPI; ZIP for multi-page |
| JPG to PDF | ✅ Working | Any image type normalized; fit-to-image or A4; tested (ops) |
| PDF to Word | ✅ Working | Text → DOCX (own minimal DOCX writer, `lib/docx.js`); tested |
| Word to PDF | ✅ Best effort | .docx text laid out on A4; tables/images/styling not preserved (stated on page) |
| PDF to Excel | ✅ Best effort | Lines → rows, columns from spacing; one sheet per page |
| Excel to PDF | ✅ Working | First sheet as a table on landscape A4 |
| PDF to PowerPoint | ✅ Working | One full-slide image per page, deck matches page aspect |
| PowerPoint to PDF | ✅ Best effort | Slide text composed onto 16:9 pages; animations/notes not preserved (stated) |
| HTML to PDF | ✅ Best effort | Paste or upload HTML, rendered locally; external assets may not load (stated) |
| PDF to PDF/A | 🔒 Premium-gated | Upgrade screen — needs a conformance engine |
| Scan to PDF | ✅ Working | Camera capture (getUserMedia) + photo upload → A4 PDF |
| Edit PDF | ✅ Working | Click-to-place text & rectangles on a rendered page preview |
| Watermark | ✅ Working | Text (diagonal/flat) or image, adjustable opacity; tested (ops) |
| Page Numbers | ✅ Working | 5 positions, 3 styles, skip-cover option; tested |
| Sign PDF | ✅ Working | Draw-on-pad signature, placed on first/last page; tested (ops) |
| PDF Forms | ✅ Working (Pro) | Lists & fills real AcroForm fields; creates text/checkbox fields; tested |
| Redact PDF | ✅ Working | Drag-to-mark areas; pages re-rendered with boxes baked in = true removal; output image-based (stated) |
| Protect PDF | ✅ Working | **Real AES-256 encryption** via qpdf-wasm; round-trip tested |
| Unlock PDF | ✅ Working | **Real decryption** via qpdf-wasm (password you know); content preserved exactly; tested |
| OCR PDF | ✅ Working (Pro) | Tesseract.js on-device; searchable PDF (invisible text layer) + .txt; language pack downloads once from CDN |
| Compare PDF | ✅ Working (Pro) | Line-level text diff, side-by-side with add/remove highlighting |
| AI Summarizer | 🔒 Premium-gated | Upgrade screen — needs a server AI key |
| Translate PDF | 🔒 Premium-gated | Upgrade screen — needs a translation engine |
| PDF to Markdown | ✅ Working (Pro) | Headings/lists from font-size & bullet heuristics; live preview |

## Tests (tests/run-tests.mjs — `npm run test:tools`)

20/20 passed, exercising the same `lib/pdfops.js` the browser uses:
merge (3+2=5 pp), split (each + ranges), organize (reverse + delete, verified
by page geometry), rotate (angle verified), crop (crop-box verified),
compress-structure, repair, page numbers, watermark, JPG→PDF, edit text/shape,
sign placement, redact cover, image-PDF builder, forms (create → list → fill →
value verified), qpdf protect→unlock round trip (AES-256; file refuses to open
without the password), PDF→Word DOCX content check, pdf.js text extraction.

Browser-only paths (page rendering for Compress/PDF→JPG/Redact/Unlock fallback,
OCR, camera) share the same tested core functions; rendering itself is standard
pdf.js canvas work and could not be screenshot-tested on this headless VM.

## Production build & local verification

- `pnpm build` — succeeds; 36 routes prerendered (home, premium, 31 tool pages).
- `pnpm start` smoke test — `/`, `/premium`, tool pages, `/favicon.svg` and
  `/qpdf.wasm` all returned HTTP 200; brand name and Premium gate verified in HTML.

## Environment notes (this machine)

- npm/pnpm tar extraction hits an `EPERM chown` on this filesystem for some
  tarballs — the `docx` package was dropped for that reason (own DOCX writer
  instead), and pnpm prints a harmless ownership warning at the end of install.
  On Vercel's builders neither issue exists.
- `@cantoo/pdf-lib` remains in dependencies but is unused (its current version
  decrypts on load but cannot encrypt); encryption uses qpdf-wasm.

## Remaining steps (need the user's browser/accounts)

1. Create GitHub repo `sajidhussain-cm/mypdf-tools` and add the deploy key
   `~/.ssh/id_ed25519_mypdftools.pub` (Settings → Deploy keys, write access).
   Then: `git push -u origin main` with the SSH command in README.md.
   (This machine has no authenticated gh/API session, so the repo cannot be
   created from here.)
2. Import the repo in Vercel (framework: Next.js) — deploys automatically.
   The Vercel connector on this machine is not connected either.
3. Later: real domain + checkout for Premium.

## Admin panel (added 2026-11-29)

Every site gets its own panel; this one is styled independently of the
owner's other panels — a dark ink-teal sidebar "control room" with a warm
paper workspace, serif display headings, and amber reserved for Premium.
No top bar, no shared templates.

**Routes**

| Route | What it does |
|---|---|
| `/admin/login` | Password sign-in (the only public admin route) |
| `/admin` | Overview — live/premium tool counts, Pro price, settings storage, quick links |
| `/admin/site` | Site & content — site name, tagline, meta description, homepage hero headline/accent/subtext, Premium band headline/text, Premium page intro |
| `/admin/pricing` | The 3 Premium tiers — name, monthly price (PKR), blurb, button text, featured tier, feature list (one per line), plus currency code/symbol |
| `/admin/tools` | All 31 tools in one table — per-tool **Live** on/off and **Premium** gate toggles, with search + category filter and a "what the visitor sees" column |

**Sign-in & the password.** A single admin password guards the panel
(`middleware.js` redirects anyone without a valid session cookie to the
login page; the cookie is an HMAC token keyed by the password, so
changing the password signs everyone out). The password comes from the
**`ADMIN_PASSWORD`** environment variable — set it in `.env.local`
locally or in Vercel → Project → Settings → Environment Variables. Until
it is set, a documented local-development default (`mypdf-admin`) is
used so the panel works out of the box, and the Overview page shows a
warning banner until a real password is set. See `.env.example`.

**What it controls & how the site reads it.** All edits land in one
settings document (`lib/settings.js`): brand text, hero copy, Premium
copy, pricing, and per-tool `{ enabled, premium }` flags. The public
site reads settings server-side everywhere the values appear — root
layout/metadata, header, footer, homepage (now a server page feeding
`components/HomeClient.js`), `/premium`, and every tool page — with
`lib/site.js` values as the defaults, so the site renders identically
before anything is ever saved. Pages revalidate every 60s, so an admin
edit appears publicly within about a minute. A switched-off tool
disappears from the homepage/footer and its page shows a "switched off"
notice; a Premium-flagged tool shows the Premium upgrade gate (the three
server-only tools — AI Summarizer, Translate, PDF/A — are always gated).

**How settings persist** (same pattern as the owner's other sites):
Supabase first — one row (`key = "site.settings"`, value = JSON) in the
`site_settings` table from `supabase/schema.sql`, read with the anon key
and written from the API route with the service-role key when
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
`SUPABASE_SERVICE_ROLE_KEY` are set. Without Supabase (or if a write
fails), settings fall back to the local file `data/settings.json`, so
the panel works immediately with zero setup; connect Supabase later and
no code changes — the next save goes to the database.

**Verification.** `npm run build` succeeds (44 routes, including the 5
admin pages and 3 admin API routes; middleware compiled). Tool tests
still pass 20/20. A live smoke test against `next start` confirmed:
unauthenticated `/admin` redirects to login, wrong password → 401,
default-password login → session cookie, settings GET/PUT round-trip,
and — after saving a renamed site, a disabled tool, a Premium-gated tool
and a changed Pro price to the local store — all four changes appeared
on the public homepage, tool pages and /premium within ~60 seconds.
The test settings file was deleted afterwards; the site is back on its
built-in defaults and all admin-panel changes are **uncommitted** in the
working tree for the deploy step to pick up.
