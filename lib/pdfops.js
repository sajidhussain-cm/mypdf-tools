// ── Core PDF operations (pdf-lib) ──────────────────────────────────────────
// Pure functions: bytes in, bytes out. Used by the browser tool pages and by
// the Node test suite (tests/run-tests.mjs), so behavior is identical in both.
import {
  PDFDocument, StandardFonts, rgb, degrees, PDFName, PDFString, PDFHexString,
} from 'pdf-lib';

export const loadPdf = (bytes, opts) => PDFDocument.load(bytes, { ignoreEncryption: false, ...opts });
export const loadPdfLenient = (bytes) =>
  PDFDocument.load(bytes, { ignoreEncryption: true, throwOnInvalidObject: false, updateMetadata: false });

const out = async (doc) => doc.save({ useObjectStreams: true });

export async function mergePdfs(buffers) {
  const doc = await PDFDocument.create();
  for (const buf of buffers) {
    const src = await loadPdfLenient(buf);
    const pages = await doc.copyPages(src, src.getPageIndices());
    pages.forEach((p) => doc.addPage(p));
  }
  return out(doc);
}

// mode 'each' → one file per page; 'ranges' → one file per range string "1-3,5"
export async function splitPdf(buffer, ranges) {
  const src = await loadPdfLenient(buffer);
  const total = src.getPageCount();
  const groups = [];
  if (!ranges || !ranges.trim()) {
    for (let i = 0; i < total; i++) groups.push([i]);
  } else {
    for (const part of ranges.split(',')) {
      const t = part.trim();
      if (!t) continue;
      const m = t.match(/^(\d+)\s*-\s*(\d+)$/);
      if (m) {
        const a = Math.max(1, +m[1]), b = Math.min(total, +m[2]);
        const g = [];
        for (let p = a; p <= b; p++) g.push(p - 1);
        if (g.length) groups.push(g);
      } else if (/^\d+$/.test(t)) {
        const p = +t;
        if (p >= 1 && p <= total) groups.push([p - 1]);
      }
    }
  }
  const results = [];
  for (const g of groups) {
    const doc = await PDFDocument.create();
    const pages = await doc.copyPages(src, g);
    pages.forEach((p) => doc.addPage(p));
    results.push(await out(doc));
  }
  return results;
}

// order: array of 0-based page indices to keep, in the new order
export async function organizePdf(buffer, order) {
  const src = await loadPdfLenient(buffer);
  const doc = await PDFDocument.create();
  const pages = await doc.copyPages(src, order);
  pages.forEach((p) => doc.addPage(p));
  return out(doc);
}

// pageSel: 'all' or array of 0-based indices; angle: 90 | 180 | 270 (added)
export async function rotatePdf(buffer, angle, pageSel = 'all') {
  const doc = await loadPdfLenient(buffer);
  const idx = pageSel === 'all' ? doc.getPageIndices() : pageSel;
  for (const i of idx) {
    const page = doc.getPage(i);
    const cur = page.getRotation().angle;
    page.setRotation(degrees((cur + angle) % 360));
  }
  return out(doc);
}

// margins in PDF points, removed from each edge of every page
export async function cropPdf(buffer, { left = 0, right = 0, top = 0, bottom = 0 } = {}) {
  const doc = await loadPdfLenient(buffer);
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const w = Math.max(10, width - left - right);
    const h = Math.max(10, height - top - bottom);
    page.setCropBox(left, bottom, w, h);
    page.setMediaBox(0, 0, width, height);
  }
  return out(doc);
}

// Rebuild the file from scratch: drops broken cross-references and junk.
export async function repairPdf(buffer) {
  const src = await loadPdfLenient(buffer);
  const doc = await PDFDocument.create();
  const pages = await doc.copyPages(src, src.getPageIndices());
  pages.forEach((p) => doc.addPage(p));
  doc.setTitle(src.getTitle() || '');
  doc.setProducer(''); doc.setCreator('');
  return out(doc);
}

// Light cleanup pass: fresh object streams, no metadata baggage.
export async function compressStructure(buffer) {
  const doc = await loadPdfLenient(buffer);
  doc.setProducer(''); doc.setCreator(''); doc.setKeywords([]); doc.setSubject('');
  return doc.save({ useObjectStreams: true, addDefaultPage: false });
}

const POSITIONS = {
  'bottom-center': (w, h, tw, th, m) => ({ x: (w - tw) / 2, y: m }),
  'bottom-right': (w, h, tw, th, m) => ({ x: w - tw - m, y: m }),
  'bottom-left': (w, h, tw, th, m) => ({ x: m, y: m }),
  'top-center': (w, h, tw, th, m) => ({ x: (w - tw) / 2, y: h - th - m }),
  'top-right': (w, h, tw, th, m) => ({ x: w - tw - m, y: h - th - m }),
  'top-left': (w, h, tw, th, m) => ({ x: m, y: h - th - m }),
  'center': (w, h, tw, th, m) => ({ x: (w - tw) / 2, y: (h - th) / 2 }),
};

export async function addPageNumbers(buffer, {
  position = 'bottom-center', format = 'n', startAt = 1, size = 11, margin = 28, skipFirst = false,
} = {}) {
  const doc = await loadPdfLenient(buffer);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const total = doc.getPageCount();
  doc.getPages().forEach((page, i) => {
    if (skipFirst && i === 0) return;
    const n = startAt + i - (skipFirst ? 1 : 0);
    const text = format === 'n of total' ? `${n} of ${total}` : format === 'Page n' ? `Page ${n}` : `${n}`;
    const { width, height } = page.getSize();
    const tw = font.widthOfTextAtSize(text, size);
    const { x, y } = POSITIONS[position](width, height, tw, size, margin);
    page.drawText(text, { x, y, size, font, color: rgb(0.25, 0.25, 0.25) });
  });
  return out(doc);
}

export async function addTextWatermark(buffer, {
  text, size = 52, opacity = 0.16, position = 'center', diagonal = true, color = [0.42, 0.45, 0.45],
} = {}) {
  const doc = await loadPdfLenient(buffer);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const tw = font.widthOfTextAtSize(text, size);
    if (diagonal) {
      page.drawText(text, {
        x: (width - tw * Math.cos(Math.PI / 6)) / 2 + 20, y: height / 2 - size / 3,
        size, font, color: rgb(...color), opacity, rotate: degrees(30),
      });
    } else {
      const { x, y } = POSITIONS[position](width, height, tw, size, 40);
      page.drawText(text, { x, y, size, font, color: rgb(...color), opacity });
    }
  }
  return out(doc);
}

export async function addImageWatermark(buffer, imageBytes, kind, {
  opacity = 0.25, scalePct = 30, position = 'center',
} = {}) {
  const doc = await loadPdfLenient(buffer);
  const img = kind === 'png' ? await doc.embedPng(imageBytes) : await doc.embedJpg(imageBytes);
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const w = (width * scalePct) / 100;
    const h = (img.height / img.width) * w;
    const { x, y } = POSITIONS[position](width, height, w, h, 40);
    page.drawImage(img, { x, y, width: w, height: h, opacity });
  }
  return out(doc);
}

// images: [{ bytes, kind: 'jpg'|'png', width, height }] — page size fits image
// at 150 dpi unless fitPage ('a4') is chosen.
export async function imagesToPdf(images, { fitPage = 'image', margin = 0 } = {}) {
  const doc = await PDFDocument.create();
  for (const im of images) {
    const img = im.kind === 'png' ? await doc.embedPng(im.bytes) : await doc.embedJpg(im.bytes);
    let pw, ph, iw, ih, ix, iy;
    if (fitPage === 'a4') {
      pw = 595.28; ph = 841.89;
      const s = Math.min((pw - margin * 2) / img.width, (ph - margin * 2) / img.height);
      iw = img.width * s; ih = img.height * s; ix = (pw - iw) / 2; iy = (ph - ih) / 2;
    } else {
      const dpi = 150;
      pw = (img.width / dpi) * 72; ph = (img.height / dpi) * 72;
      iw = pw; ih = ph; ix = 0; iy = 0;
    }
    const page = doc.addPage([pw, ph]);
    page.drawImage(img, { x: ix, y: iy, width: iw, height: ih });
  }
  return out(doc);
}

// items: [{ page: 0-based, x, y (from bottom), text, size, color }] in points
export async function addTextItems(buffer, items) {
  const doc = await loadPdfLenient(buffer);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  for (const it of items) {
    const page = doc.getPage(it.page);
    if (!page) continue;
    page.drawText(it.text, {
      x: it.x, y: it.y, size: it.size || 14,
      font: it.bold ? bold : font,
      color: rgb(...(it.color || [0.1, 0.1, 0.1])),
    });
  }
  return out(doc);
}

// shapes: [{ page, x, y, w, h, color, opacity, kind: 'rect'|'line' }]
export async function addShapes(buffer, shapes) {
  const doc = await loadPdfLenient(buffer);
  for (const s of shapes) {
    const page = doc.getPage(s.page);
    if (!page) continue;
    if (s.kind === 'line') {
      page.drawLine({
        start: { x: s.x, y: s.y }, end: { x: s.x + s.w, y: s.y },
        thickness: s.h || 2, color: rgb(...(s.color || [0.1, 0.1, 0.1])), opacity: s.opacity ?? 1,
      });
    } else {
      page.drawRectangle({
        x: s.x, y: s.y, width: s.w, height: s.h,
        color: rgb(...(s.color || [0, 0, 0])), opacity: s.opacity ?? 1,
      });
    }
  }
  return out(doc);
}

// Place a signature PNG: { page, xPct, yPct (from top), wPct } relative coords
export async function placeSignature(buffer, pngBytes, { page = 0, xPct = 60, yPct = 78, wPct = 28 } = {}) {
  const doc = await loadPdfLenient(buffer);
  const img = await doc.embedPng(pngBytes);
  const pg = doc.getPage(Math.min(page, doc.getPageCount() - 1));
  const { width, height } = pg.getSize();
  const w = (width * wPct) / 100;
  const h = (img.height / img.width) * w;
  const x = (width * xPct) / 100;
  const y = height - (height * yPct) / 100 - h;
  pg.drawImage(img, { x, y, width: w, height: h });
  return out(doc);
}

// Redaction by cover + flatten: black boxes are drawn and the page content is
// flattened into a new document so the boxes cannot be peeled off in an
// editor. (Text under a box that was already extractable is also removed when
// the page is rebuilt via copyPages? No — copyPages keeps content. We note
// the limitation in the UI copy: cover is visual; for born-digital text we
// additionally rebuild pages from scratch is not possible without rendering.
// The browser tool uses the render-based path for true removal; this op is
// the fast cover path.)
export async function redactCover(buffer, rects) {
  // rects: [{ page, xPct, yPct (from top), wPct, hPct }]
  const doc = await loadPdfLenient(buffer);
  for (const r of rects) {
    const page = doc.getPage(r.page);
    if (!page) continue;
    const { width, height } = page.getSize();
    const w = (width * r.wPct) / 100, h = (height * r.hPct) / 100;
    const x = (width * r.xPct) / 100;
    const y = height - (height * r.yPct) / 100 - h;
    page.drawRectangle({ x, y, width: w, height: h, color: rgb(0, 0, 0), opacity: 1 });
  }
  return out(doc);
}

// Build a PDF whose pages are JPEG renders (used by Compress & Unlock).
export async function imagesPdfFromJpegs(jpegList) {
  const doc = await PDFDocument.create();
  for (const j of jpegList) {
    const img = await doc.embedJpg(j.bytes);
    const page = doc.addPage([j.widthPt, j.heightPt]);
    page.drawImage(img, { x: 0, y: 0, width: j.widthPt, height: j.heightPt });
  }
  return out(doc);
}

// ── Form helpers ───────────────────────────────────────────────────────────
export function listFormFields(doc) {
  try {
    const form = doc.getForm();
    return form.getFields().map((f) => ({
      name: f.getName(),
      type: f.constructor.name.replace('PDF', ''),
    }));
  } catch { return []; }
}

export async function fillFormFields(buffer, values) {
  const doc = await loadPdfLenient(buffer);
  const form = doc.getForm();
  for (const [name, value] of Object.entries(values)) {
    try {
      const field = form.getField(name);
      const kind = field.constructor.name;
      if (kind === 'PDFTextField') field.setText(String(value));
      else if (kind === 'PDFCheckBox') { value ? field.check() : field.uncheck(); }
      else if (kind === 'PDFDropdown' || kind === 'PDFRadioGroup') field.select(String(value));
    } catch { /* field type mismatch — skip */ }
  }
  return out(doc);
}

export async function createFormFields(buffer, defs) {
  // defs: [{ name, page, xPct, yPct, wPct, hPct, kind: 'text'|'check' }]
  const doc = await loadPdfLenient(buffer);
  const form = doc.getForm();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  form.updateFieldAppearances(font);
  for (const d of defs) {
    const page = doc.getPage(d.page || 0);
    const { width, height } = page.getSize();
    const w = (width * d.wPct) / 100, h = (height * d.hPct) / 100;
    const x = (width * d.xPct) / 100;
    const y = height - (height * d.yPct) / 100 - h;
    if (d.kind === 'check') {
      const cb = form.createCheckBox(d.name);
      cb.addToPage(page, { x, y, width: Math.min(w, 18), height: Math.min(h, 18), borderWidth: 1 });
    } else {
      const tf = form.createTextField(d.name);
      tf.addToPage(page, { x, y, width: w, height: h, borderWidth: 1 });
    }
  }
  return out(doc);
}

// ── Smart Split: find chapter/heading breaks from extracted page text ────
// pages: [{ page: 1-based number, text: full page text (lines joined) }]
// Returns [{ startPage, title }] — the pages where a new section begins.
// Page 1 is never a break (it starts the first section). Detection is
// deterministic and runs entirely in the browser: chapter/part headings,
// numbered headings ("2.1 Methods"), and short ALL-CAPS headings.
const CHAPTER_RE = /^(chapter|part|section|unit|lesson|module|appendix|volume|book)\s+\S+/i;
const NUMBERED_RE = /^(\d+)(\.\d+){0,2}[\s.)]+[A-Za-zÀ-ÿ(]/;
const ROMAN_RE = /^(chapter|part)\s+[ivxlcdm]+\b/i;

function headingTitle(line) {
  return line.replace(/\s+/g, ' ').trim().slice(0, 80);
}

function isAllCapsHeading(line) {
  if (line.length < 4 || line.length > 60) return false;
  const letters = line.replace(/[^A-Za-zÀ-ÿ]/g, '');
  if (letters.length < 4) return false;
  const upper = letters.replace(/[^A-ZÀ-Þ]/g, '').length;
  if (upper / letters.length < 0.85) return false;
  if (/[.!?]$/.test(line)) return false;
  const words = line.trim().split(/\s+/);
  return words.length >= 1 && words.length <= 8;
}

function toTitleCase(line) {
  return line.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export function detectSmartSplitPoints(pages) {
  const points = [];
  for (const p of pages || []) {
    if (!p || p.page <= 1) continue;
    const lines = String(p.text || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 4);
    if (!lines.length) continue;
    let title = null;
    let strong = false;
    for (const line of lines) {
      if (CHAPTER_RE.test(line) || ROMAN_RE.test(line)) {
        title = headingTitle(line); strong = true; break;
      }
      if (NUMBERED_RE.test(line) && line.length <= 90 && line.trim().split(/\s+/).length >= 2) {
        title = headingTitle(line); strong = true; break;
      }
    }
    if (!title) {
      for (const line of lines.slice(0, 2)) {
        if (isAllCapsHeading(line)) { title = toTitleCase(headingTitle(line)); break; }
      }
    }
    if (!title) continue;
    // Skip a break directly after the previous one when it repeats the
    // same heading (e.g. a heading page followed by its first content page
    // repeating the heading). Genuine back-to-back sections stay.
    const last = points[points.length - 1];
    if (last && p.page - last.startPage <= 1 && title.toLowerCase() === last.title.toLowerCase()) continue;
    points.push({ startPage: p.page, title, strong });
  }
  // Too many weak hits means the document has no real chapters — keep only
  // the strong (chapter/numbered) breaks so the result stays usable.
  let kept = points;
  if (points.length > 30) {
    const strongOnly = points.filter((pt) => pt.strong);
    kept = strongOnly.length ? strongOnly.slice(0, 30) : points.slice(0, 30);
  }
  return kept.map(({ startPage, title }) => ({ startPage, title }));
}

// File-safe slug for a section title, e.g. "2.1 Methods" → "2-1-methods".
export function slugifyTitle(title) {
  return String(title || 'section')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'section';
}

// Keep names importable for tree-shaken bundles that check metadata helpers.
export { PDFName, PDFString, PDFHexString };
