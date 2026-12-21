# MyPDF Tools

Everyday PDF tools that run entirely in the browser — merge, split, compress,
convert, edit, sign, protect and OCR your PDFs without uploading them anywhere.

## Run locally

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build && pnpm start
```

## Tests

```bash
npm run test:tools   # 20 end-to-end checks of the core PDF operations
```

See `BUILD-REPORT.md` for the tool-by-tool status and test results.

## Configuration

- Site name, tagline and pricing: `lib/site.js` (one place — `SITE_NAME`).
- Tool registry (names, categories, copy): `lib/tools.js`.

## Admin panel

`/admin` — sign in with the admin password to change the site name,
homepage wording, Premium pricing and which tools are live or
Premium-gated, without touching code. Set the password with the
`ADMIN_PASSWORD` environment variable (see `.env.example`). There is
no default password: if it is not set, admin login is disabled. Settings save to
Supabase when it is connected, otherwise to `data/settings.json`. Full
details in `BUILD-REPORT.md` → "Admin panel".

## Deploy

Push to GitHub, then import the repo in Vercel (Next.js preset). Push using the
per-repo deploy key over the SSH-over-443 route:

```bash
GIT_SSH_COMMAND='ssh -i ~/.ssh/id_ed25519_mypdftools -o IdentitiesOnly=yes -o ProxyCommand="python3 ~/workspace/4b-traders/ssh_proxy.py %h %p"' git push -u origin main
```

## Layout

- `app/` — homepage, `/premium`, `/tools/[slug]` pages
- `components/` — header/footer, tool shell, and one component per tool
- `lib/` — `pdfops.js` (core PDF operations), `pdfjs.js` (render/extract),
  `qpdf.js` (encryption engine), `docx.js` (DOCX writer), `tools.js`, `site.js`
- `public/qpdf.wasm` — qpdf WebAssembly binary for Protect/Unlock
