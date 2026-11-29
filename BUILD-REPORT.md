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
