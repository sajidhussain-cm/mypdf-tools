'use client';
import { useState } from 'react';
import ToolShell, { readBytes } from '../ToolShell';
import { Field, ProcessButton, ProNote } from './ui';
import { baseName } from '../../lib/download';

// ── OCR: tesseract.js in a worker, text layer baked into a new PDF ────────
export function OcrPdf({ tool }) {
  const [lang, setLang] = useState('eng');
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <ProNote />
          <Field label="Document language">
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="eng">English</option>
              <option value="urd">Urdu</option>
              <option value="ara">Arabic</option>
              <option value="fra">French</option>
              <option value="deu">German</option>
              <option value="spa">Spanish</option>
              <option value="hin">Hindi</option>
            </select>
          </Field>
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.92rem' }}>
            Each page is recognized with on-device OCR and rebuilt with an invisible text layer,
            so the result can be searched, selected and copied. You also get the plain text.
            The language pack downloads once from a CDN on first use.
          </p>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async (prog) => {
              const bytes = await readBytes(files[0]);
              const { openPdf, renderPage, canvasToJpegBytes } = await import('../../lib/pdfjs');
              const { PDFDocument, StandardFonts } = await import('pdf-lib');
              const Tesseract = (await import('tesseract.js')).default;
              const pdf = await openPdf(bytes);
              const worker = await Tesseract.createWorker(lang);
              const doc = await PDFDocument.create();
              const font = await doc.embedFont(StandardFonts.Helvetica);
              let allText = '';
              try {
                for (let p = 1; p <= pdf.numPages; p++) {
                  const { canvas, widthPt, heightPt } = await renderPage(pdf, p, 2);
                  const { data } = await worker.recognize(canvas);
                  const img = await doc.embedJpg(await canvasToJpegBytes(canvas, 0.9));
                  const page = doc.addPage([widthPt, heightPt]);
                  page.drawImage(img, { x: 0, y: 0, width: widthPt, height: heightPt });
                  const sx = widthPt / canvas.width, sy = heightPt / canvas.height;
                  for (const line of data.lines || []) {
                    const text = (line.text || '').trim();
                    if (!text) continue;
                    const size = Math.max(4, (line.bbox.y1 - line.bbox.y0) * sy * 0.85);
                    try {
                      page.drawText(text, {
                        x: line.bbox.x0 * sx,
                        y: heightPt - line.bbox.y1 * sy,
                        size, font, opacity: 0,
                      });
                    } catch { /* unsupported glyphs — skip line */ }
                  }
                  allText += `\n--- Page ${p} ---\n${data.text}`;
                  prog((p / pdf.numPages) * 92);
                }
              } finally { await worker.terminate(); }
              const outBytes = await doc.save();
              return [
                { name: `${baseName(files[0].name)}-searchable.pdf`, bytes: outBytes },
                { name: `${baseName(files[0].name)}-ocr.txt`, bytes: new TextEncoder().encode(allText.trim()), type: 'text/plain' },
              ];
            })}>
            Run OCR
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

// ── Compare: line-level diff of two PDFs' extracted text ──────────────────
function diffLines(a, b) {
  // Classic LCS on lines — fine for document-sized inputs.
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const left = [], right = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { left.push({ t: a[i], k: 'same' }); right.push({ t: b[j], k: 'same' }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { left.push({ t: a[i], k: 'del' }); i++; }
    else { right.push({ t: b[j], k: 'add' }); j++; }
  }
  while (i < n) left.push({ t: a[i++], k: 'del' });
  while (j < m) right.push({ t: b[j++], k: 'add' });
  return { left, right };
}

export function ComparePdf({ tool }) {
  const [result, setResult] = useState(null);
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <ProNote />
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
            Add exactly two PDFs — original first, revised second. Their text is compared line by
            line: red lines were removed, green lines were added.
          </p>
          <ProcessButton working={working} disabled={files.length !== 2}
            onClick={() => run(async (prog) => {
              const { extractText } = await import('../../lib/pdfjs');
              const a = await extractText(await readBytes(files[0]));
              prog(45);
              const b = await extractText(await readBytes(files[1]));
              prog(80);
              const linesA = a.pages.flatMap((p) => p.lines.map((l) => l.text)).filter(Boolean);
              const linesB = b.pages.flatMap((p) => p.lines.map((l) => l.text)).filter(Boolean);
              const d = diffLines(linesA, linesB);
              setResult({
                ...d,
                added: d.right.filter((l) => l.k === 'add').length,
                removed: d.left.filter((l) => l.k === 'del').length,
                nameA: files[0].name, nameB: files[1].name,
              });
              return [];
            })}>
            Compare documents
          </ProcessButton>
          {result && (
            <>
              <div className="alert alert-ok">
                {result.added} line{result.added === 1 ? '' : 's'} added · {result.removed} line{result.removed === 1 ? '' : 's'} removed
              </div>
              <div className="diff-out">
                <div className="diff-col">
                  <b>{result.nameA}</b>{'\n'}
                  {result.left.map((l, i) => (
                    <span key={i} className={l.k === 'del' ? 'diff-del' : undefined}>{l.t}{'\n'}</span>
                  ))}
                </div>
                <div className="diff-col">
                  <b>{result.nameB}</b>{'\n'}
                  {result.right.map((l, i) => (
                    <span key={i} className={l.k === 'add' ? 'diff-add' : undefined}>{l.t}{'\n'}</span>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </ToolShell>
  );
}

// ── PDF to Markdown ────────────────────────────────────────────────────────
export function PdfToMarkdown({ tool }) {
  const [preview, setPreview] = useState('');
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <ProNote />
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
            Text is extracted and structured with Markdown heuristics — larger lines become
            headings, bullets and numbered lines become lists.
          </p>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async (prog) => {
              const bytes = await readBytes(files[0]);
              const { openPdf } = await import('../../lib/pdfjs');
              const pdfjs = await (await import('../../lib/pdfjs')).getPdfjs();
              void pdfjs;
              const pdf = await openPdf(bytes);
              const mdPages = [];
              for (let p = 1; p <= pdf.numPages; p++) {
                const page = await pdf.getPage(p);
                const tc = await page.getTextContent();
                const byLine = new Map();
                for (const item of tc.items) {
                  if (!item.str) continue;
                  const y = Math.round(item.transform[5]);
                  if (!byLine.has(y)) byLine.set(y, []);
                  byLine.get(y).push({ x: item.transform[4], str: item.str, size: Math.abs(item.transform[3]) || item.height || 10 });
                }
                const lines = [...byLine.entries()].sort((a, b) => b[0] - a[0]).map(([, items]) => {
                  const sorted = items.sort((a, b) => a.x - b.x);
                  return {
                    text: sorted.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim(),
                    size: Math.max(...sorted.map((i) => i.size)),
                  };
                }).filter((l) => l.text);
                const sizes = lines.map((l) => l.size).sort((a, b) => a - b);
                const median = sizes[Math.floor(sizes.length / 2)] || 10;
                const out = [];
                for (const l of lines) {
                  if (l.size > median * 1.7 && l.text.length < 110) out.push(`# ${l.text}`);
                  else if (l.size > median * 1.35 && l.text.length < 110) out.push(`## ${l.text}`);
                  else if (l.size > median * 1.15 && l.text.length < 110) out.push(`### ${l.text}`);
                  else if (/^[•·▪◦-]\s/.test(l.text)) out.push(`- ${l.text.replace(/^[•·▪◦-]\s/, '')}`);
                  else if (/^\d+[.)]\s/.test(l.text)) out.push(l.text);
                  else out.push(l.text);
                }
                mdPages.push(out.join('\n\n'));
                prog((p / pdf.numPages) * 90);
              }
              const md = mdPages.join('\n\n---\n\n');
              setPreview(md.slice(0, 4000));
              return [{ name: `${baseName(files[0].name)}.md`, bytes: new TextEncoder().encode(md), type: 'text/markdown' }];
            })}>
            Convert to Markdown
          </ProcessButton>
          {preview && (
            <div className="field">
              <label>Preview</label>
              <pre className="diff-col mono" style={{ maxHeight: 300 }}>{preview}</pre>
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
}
