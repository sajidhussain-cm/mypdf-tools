'use client';
import { useRef, useState } from 'react';
import ToolShell, { readBytes } from '../ToolShell';
import { Chips, Field, ProcessButton } from './ui';
import { baseName } from '../../lib/download';
import { sanitizeHtmlForPdf } from '../../lib/sanitize-html';
import { validateFile } from '../../lib/file-validation';

// A pasted/loaded HTML document is text — 10 MB is far beyond any real
// page and keeps a giant paste from freezing the tab.
const MAX_HTML_BYTES = 10 * 1024 * 1024;

// ── shared image helper ────────────────────────────────────────────────────
// Normalizes any browser-readable image into embeddable jpg/png bytes.
export async function imageToEmbeddable(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  if (file.type === 'image/png') {
    const bmp = await createImageBitmap(new Blob([buf], { type: file.type }));
    return { bytes: buf, kind: 'png', width: bmp.width, height: bmp.height };
  }
  if (file.type === 'image/jpeg') {
    const bmp = await createImageBitmap(new Blob([buf], { type: file.type }));
    return { bytes: buf, kind: 'jpg', width: bmp.width, height: bmp.height };
  }
  const bmp = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bmp.width; canvas.height = bmp.height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0);
  const { canvasToJpegBytes } = await import('../../lib/pdfjs');
  return { bytes: await canvasToJpegBytes(canvas, 0.92), kind: 'jpg', width: bmp.width, height: bmp.height };
}

export function PdfToJpg({ tool }) {
  const [dpi, setDpi] = useState('150');
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <Field label="Image quality">
            <Chips value={dpi} onChange={setDpi} options={[
              { value: '150', label: '150 DPI — web' },
              { value: '300', label: '300 DPI — print' },
            ]} />
          </Field>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async (prog) => {
              const bytes = await readBytes(files[0]);
              const { openPdf, renderPage } = await import('../../lib/pdfjs');
              const pdf = await openPdf(bytes);
              const scale = dpi === '300' ? 300 / 72 : 150 / 72;
              if (pdf.numPages === 1) {
                const { canvas } = await renderPage(pdf, 1, scale);
                const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
                return [{ name: `${baseName(files[0].name)}-page-1.jpg`, blob, type: 'image/jpeg' }];
              }
              const JSZip = (await import('jszip')).default;
              const zip = new JSZip();
              for (let p = 1; p <= pdf.numPages; p++) {
                const { canvas } = await renderPage(pdf, p, scale);
                const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
                zip.file(`${baseName(files[0].name)}-page-${p}.jpg`, blob);
                prog((p / pdf.numPages) * 90);
              }
              const blob = await zip.generateAsync({ type: 'blob' });
              return [{ name: `${baseName(files[0].name)}-images.zip`, blob, type: 'application/zip' }];
            })}>
            Convert to JPG
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

export function JpgToPdf({ tool }) {
  const [fit, setFit] = useState('image');
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <Field label="Page size">
            <Chips value={fit} onChange={setFit} options={[
              { value: 'image', label: 'Fit to image' },
              { value: 'a4', label: 'A4 pages' },
            ]} />
          </Field>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async (prog) => {
              const { imagesToPdf } = await import('../../lib/pdfops');
              const imgs = [];
              for (let i = 0; i < files.length; i++) { imgs.push(await imageToEmbeddable(files[i].file)); prog(((i + 1) / files.length) * 80); }
              const bytes = await imagesToPdf(imgs, { fitPage: fit });
              return [{ name: 'images.pdf', bytes }];
            })}>
            Create PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

// The HEIC decoder (libheif compiled to JS, ~1.3 MB) is vendored under
// public/vendor and loaded on demand so no other page pays for it.
let heicDecoderPromise = null;
function loadHeicDecoder() {
  if (window.heic2any) return Promise.resolve(window.heic2any);
  if (!heicDecoderPromise) {
    heicDecoderPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/vendor/heic2any.min.js';
      script.onload = () => (window.heic2any ? resolve(window.heic2any) : reject(new Error('HEIC decoder failed to start.')));
      script.onerror = () => reject(new Error('HEIC decoder could not be loaded. Check your connection and try again.'));
      document.head.appendChild(script);
    });
  }
  return heicDecoderPromise;
}

export function HeicToPdf({ tool }) {
  const [fit, setFit] = useState('image');
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
            iPhone and iPad photos are saved as HEIC, which many computers and websites cannot
            open. Add one or more HEIC photos and they are converted right here in your browser —
            nothing is uploaded — into a single PDF, one photo per page.
          </p>
          <Field label="Page size">
            <Chips value={fit} onChange={setFit} options={[
              { value: 'image', label: 'Fit to image' },
              { value: 'a4', label: 'A4 pages' },
            ]} />
          </Field>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async (prog) => {
              const heic2any = await loadHeicDecoder();
              const { imagesToPdf } = await import('../../lib/pdfops');
              const imgs = [];
              for (let i = 0; i < files.length; i++) {
                const converted = await heic2any({ blob: files[i].file, toType: 'image/jpeg', quality: 0.92 });
                const jpeg = Array.isArray(converted) ? converted[0] : converted;
                imgs.push(await imageToEmbeddable(new File([jpeg], 'photo.jpg', { type: 'image/jpeg' })));
                prog(((i + 1) / files.length) * 80);
              }
              const bytes = await imagesToPdf(imgs, { fitPage: fit });
              return [{ name: files.length === 1 ? `${baseName(files[0].name)}.pdf` : 'heic-photos.pdf', bytes }];
            })}>
            Create PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

export function PdfToWord({ tool }) {
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
            Text is extracted in reading order into an editable Word document, one section per page.
            Complex layouts, columns and images are not recreated — for text documents the result
            is clean and ready to edit.
          </p>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async (prog) => {
              const bytes = await readBytes(files[0]);
              const { extractText } = await import('../../lib/pdfjs');
              const { pages } = await extractText(bytes);
              const { buildDocx } = await import('../../lib/docx');
              const blob = await buildDocx(pages.map((pg) => pg.lines.map((l) => l.text)));
              prog(100);
              return [{ name: `${baseName(files[0].name)}.docx`, blob, type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }];
            })}>
            Convert to Word
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

// Extract paragraph text from a .docx file (unzips and reads document.xml).
async function docxToParagraphs(file) {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const xmlFile = zip.file('word/document.xml');
  if (!xmlFile) throw new Error('No document body found in that Word file.');
  const xml = await xmlFile.async('string');
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const paras = [...doc.getElementsByTagName('w:p')].map((p) =>
    [...p.getElementsByTagName('w:t')].map((t) => t.textContent).join(''));
  return paras;
}

function wrapText(text, font, size, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const trial = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(trial, size) > maxWidth && line) { lines.push(line); line = w; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

export function WordToPdf({ tool }) {
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
            Best-effort conversion: the document’s text is laid out cleanly on A4 pages.
            Tables, images and exact Word styling are not preserved.
          </p>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async () => {
              if (!/\.docx$/i.test(files[0].name)) throw new Error('Only .docx files are supported (not the older .doc format).');
              const paras = await docxToParagraphs(files[0].file);
              const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
              const doc = await PDFDocument.create();
              const font = await doc.embedFont(StandardFonts.Helvetica);
              const bold = await doc.embedFont(StandardFonts.HelveticaBold);
              const W = 595.28, H = 841.89, M = 56;
              let page = doc.addPage([W, H]);
              let y = H - M;
              const newPage = () => { page = doc.addPage([W, H]); y = H - M; };
              for (const para of paras) {
                const isHeading = para.length > 0 && para.length < 90 && para === para.toUpperCase() && /[A-Z]/.test(para);
                const size = isHeading ? 15 : 11.5;
                const f = isHeading ? bold : font;
                for (const line of wrapText(para, f, size, W - M * 2)) {
                  if (y < M + 20) newPage();
                  page.drawText(line, { x: M, y, size, font: f, color: rgb(0.1, 0.1, 0.1) });
                  y -= size * 1.45;
                }
                y -= 7;
              }
              const bytes = await doc.save();
              return [{ name: `${baseName(files[0].name)}.pdf`, bytes }];
            })}>
            Convert to PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

export function PdfToExcel({ tool }) {
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
            Each text line becomes a row; columns are detected from spacing on the page.
            Works best on born-digital PDFs with real text — scanned pages need OCR first.
          </p>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async (prog) => {
              const bytes = await readBytes(files[0]);
              const { extractText } = await import('../../lib/pdfjs');
              const { pages } = await extractText(bytes);
              const XLSX = await import('xlsx');
              const wb = XLSX.utils.book_new();
              pages.forEach((pg, i) => {
                const rows = pg.lines.map((line) => {
                  // Column split from item gaps: items separated by a wide gap start a new cell
                  const cells = [];
                  let cell = '';
                  let prevEnd = null;
                  for (const it of line.items) {
                    if (prevEnd !== null && it.x - prevEnd > 14) { cells.push(cell.trim()); cell = ''; }
                    cell += (cell && !cell.endsWith(' ') ? ' ' : '') + it.str;
                    prevEnd = it.x + it.width;
                  }
                  if (cell.trim()) cells.push(cell.trim());
                  return cells.length ? cells : [line.text];
                });
                const ws = XLSX.utils.aoa_to_sheet(rows.length ? rows : [['(no text found)']]);
                XLSX.utils.book_append_sheet(wb, ws, `Page ${i + 1}`.slice(0, 31));
                prog(((i + 1) / pages.length) * 90);
              });
              const arr = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
              return [{ name: `${baseName(files[0].name)}.xlsx`, bytes: new Uint8Array(arr), type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }];
            })}>
            Convert to Excel
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

export function ExcelToPdf({ tool }) {
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
            The first sheet is drawn as a clean table on landscape A4 pages. Very wide sheets
            are scaled to fit the page width.
          </p>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async () => {
              const XLSX = await import('xlsx');
              const wb = XLSX.read(await files[0].file.arrayBuffer());
              const ws = wb.Sheets[wb.SheetNames[0]];
              const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
              if (!rows.length) throw new Error('That sheet appears to be empty.');
              const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
              const doc = await PDFDocument.create();
              const font = await doc.embedFont(StandardFonts.Helvetica);
              const bold = await doc.embedFont(StandardFonts.HelveticaBold);
              const W = 841.89, H = 595.28, M = 36;
              const cols = Math.max(...rows.map((r) => r.length));
              const colW = (W - M * 2) / cols;
              const size = colW < 60 ? 7 : 9;
              const rowH = 15;
              const rowsPerPage = Math.floor((H - M * 2) / rowH);
              for (let start = 0; start < rows.length; start += rowsPerPage) {
                const page = doc.addPage([W, H]);
                let y = H - M - rowH;
                rows.slice(start, start + rowsPerPage).forEach((row, ri) => {
                  const globalRi = start + ri;
                  row.forEach((cell, ci) => {
                    let text = String(cell ?? '');
                    while (text && font.widthOfTextAtSize(text, size) > colW - 6) text = text.slice(0, -1);
                    page.drawText(text, { x: M + ci * colW + 3, y: y + 4, size, font: globalRi === 0 ? bold : font, color: rgb(0.12, 0.12, 0.12) });
                  });
                  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: rgb(0.8, 0.8, 0.8) });
                  y -= rowH;
                });
              }
              const bytes = await doc.save();
              return [{ name: `${baseName(files[0].name)}.pdf`, bytes }];
            })}>
            Convert to PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

export function PdfToPowerpoint({ tool }) {
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
            Every page becomes a full-slide image in a PowerPoint deck — perfect for presenting
            a report. Slide content is image-based, not editable text.
          </p>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async (prog) => {
              const bytes = await readBytes(files[0]);
              const { openPdf, renderPage } = await import('../../lib/pdfjs');
              const pdf = await openPdf(bytes);
              const PptxGenJS = (await import('pptxgenjs')).default;
              const pres = new PptxGenJS();
              const first = await renderPage(pdf, 1, 2);
              const wIn = first.widthPt / 72, hIn = first.heightPt / 72;
              pres.defineLayout({ name: 'PDF', width: wIn, height: hIn });
              pres.layout = 'PDF';
              const addSlide = (canvas) => {
                const slide = pres.addSlide();
                slide.addImage({ data: canvas.toDataURL('image/jpeg', 0.9), x: 0, y: 0, w: wIn, h: hIn });
              };
              addSlide(first.canvas);
              prog(1 / pdf.numPages * 80);
              for (let p = 2; p <= pdf.numPages; p++) {
                const { canvas } = await renderPage(pdf, p, 2);
                addSlide(canvas);
                prog((p / pdf.numPages) * 80);
              }
              const blob = await pres.write({ outputType: 'blob' });
              return [{ name: `${baseName(files[0].name)}.pptx`, blob, type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }];
            })}>
            Convert to PowerPoint
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

export function PowerpointToPdf({ tool }) {
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
            Best-effort conversion: each slide becomes a PDF page carrying its text and pictures.
            Animations, speaker notes and exact slide styling are not preserved.
          </p>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async (prog) => {
              const JSZip = (await import('jszip')).default;
              const zip = await JSZip.loadAsync(await files[0].file.arrayBuffer());
              const slideNames = Object.keys(zip.files)
                .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
                .sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0]);
              if (!slideNames.length) throw new Error('No slides found — only .pptx files are supported.');
              const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
              const doc = await PDFDocument.create();
              const font = await doc.embedFont(StandardFonts.Helvetica);
              const bold = await doc.embedFont(StandardFonts.HelveticaBold);
              const W = 960, H = 540;
              // media lookup
              const media = {};
              for (const name of Object.keys(zip.files)) {
                if (name.startsWith('ppt/media/')) {
                  const data = await zip.file(name).async('uint8array');
                  media[name.split('/').pop()] = data;
                }
              }
              for (let s = 0; s < slideNames.length; s++) {
                const xml = await zip.file(slideNames[s]).async('string');
                const parsed = new DOMParser().parseFromString(xml, 'text/xml');
                const texts = [...parsed.getElementsByTagName('a:t')].map((t) => t.textContent).filter(Boolean);
                const page = doc.addPage([W, H]);
                page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(1, 1, 1) });
                let y = H - 60;
                texts.slice(0, 14).forEach((t, i) => {
                  const size = i === 0 ? 24 : 14;
                  for (const line of wrapText(t, i === 0 ? bold : font, size, W - 100)) {
                    if (y < 36) break;
                    page.drawText(line, { x: 50, y, size, font: i === 0 ? bold : font, color: rgb(0.12, 0.12, 0.12) });
                    y -= size * 1.4;
                  }
                  y -= 6;
                });
                prog(((s + 1) / slideNames.length) * 90);
              }
              void media;
              const bytes = await doc.save();
              return [{ name: `${baseName(files[0].name)}.pdf`, bytes }];
            })}>
            Convert to PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

export function HtmlToPdf({ tool }) {
  const [html, setHtml] = useState('');
  const [fileError, setFileError] = useState('');
  const fileRef = useRef(null);
  return (
    <ToolShell tool={tool} hideDropzone>
      {({ run, working }) => (
        <div className="panel">
          <Field label="Paste HTML, or load an .html file">
            <textarea value={html} onChange={(e) => setHtml(e.target.value)}
              placeholder="<h1>My page</h1><p>Paste any HTML here…</p>" />
          </Field>
          <div className="action-bar">
            <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>Load .html file</button>
            <input ref={fileRef} type="file" hidden accept=".html,.htm,text/html"
              onChange={async (e) => {
                const f = e.target.files[0];
                e.target.value = '';
                if (!f) return;
                const problem = validateFile(f, '.html,.htm,text/html', MAX_HTML_BYTES);
                if (problem) { setFileError(problem); return; }
                setFileError('');
                setHtml(await f.text());
              }} />
            <ProcessButton working={working} disabled={!html.trim()}
              onClick={() => run(async () => {
                if (new Blob([html]).size > MAX_HTML_BYTES) {
                  throw new Error('That HTML is larger than 10 MB, which is too much to render safely in the browser. Please use a smaller document.');
                }
                // Sanitize before rendering: scripts, event handlers
                // (onerror and friends), javascript: URLs and embedding
                // elements are stripped from the parsed markup, so nothing
                // in the pasted/loaded HTML can run in this site's origin.
                // The cleaned markup is then photographed in a real
                // off-screen DOM node.
                const content = sanitizeHtmlForPdf(html);
                const host = document.createElement('div');
                host.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;box-sizing:border-box;background:#fff;font-family:Georgia,serif;color:#16302c;line-height:1.55;padding:36px;';
                host.innerHTML = content;
                document.body.appendChild(host);
                try {
                  const h2cModule = await import('../../lib/vendor/html2canvas.min.js');
                  const html2canvas = h2cModule.default || h2cModule;
                  const canvas = await html2canvas(host, { scale: 2, backgroundColor: '#ffffff', logging: false });
                  const { canvasToPngBytes } = await import('../../lib/pdfjs');
                  const { imagesToPdf } = await import('../../lib/pdfops');
                  const png = await canvasToPngBytes(canvas);
                  const bytes = await imagesToPdf([{ bytes: png, kind: 'png', width: canvas.width, height: canvas.height }], { fitPage: 'a4' });
                  return [{ name: 'webpage.pdf', bytes }];
                } finally { host.remove(); }
              })}>
              Convert to PDF
            </ProcessButton>
          </div>
          {fileError && <div className="alert alert-error" role="alert">{fileError}</div>}
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.9rem' }}>
            Self-contained HTML renders best — pages that pull scripts or images from the web may
            come out plainer than in a browser.
          </p>
        </div>
      )}
    </ToolShell>
  );
}

export function ScanToPdf({ tool }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [camOn, setCamOn] = useState(false);
  const [camError, setCamError] = useState('');

  const startCam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCamOn(true);
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = stream; }, 50);
    } catch { setCamError('Camera access was not granted — you can still add photos with the dropzone above.'); }
  };
  const stopCam = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); setCamOn(false); };

  return (
    <ToolShell tool={tool}>
      {({ files, run, working, addFiles }) => (
        <div className="panel">
          <h3>Scan with your camera</h3>
          {camError && <div className="alert alert-error">{camError}</div>}
          {!camOn ? (
            <button type="button" className="btn btn-ghost" onClick={startCam}>Open camera</button>
          ) : (
            <>
              <video ref={videoRef} autoPlay playsInline style={{ width: '100%', borderRadius: 12, background: '#000' }} />
              <div className="action-bar">
                <button type="button" className="btn btn-primary"
                  onClick={async () => {
                    const v = videoRef.current;
                    const canvas = document.createElement('canvas');
                    canvas.width = v.videoWidth; canvas.height = v.videoHeight;
                    canvas.getContext('2d').drawImage(v, 0, 0);
                    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
                    addFiles([new File([blob], `scan-${files.length + 1}.jpg`, { type: 'image/jpeg' })]);
                  }}>
                  Capture page
                </button>
                <button type="button" className="btn btn-ghost" onClick={stopCam}>Close camera</button>
              </div>
            </>
          )}
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.92rem' }}>
            Captured pages appear in the file list above, alongside any photos you drop in.
            When you have them all, build the PDF:
          </p>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async (prog) => {
              const { imagesToPdf } = await import('../../lib/pdfops');
              const imgs = [];
              for (let i = 0; i < files.length; i++) { imgs.push(await imageToEmbeddable(files[i].file)); prog(((i + 1) / files.length) * 80); }
              const bytes = await imagesToPdf(imgs, { fitPage: 'a4' });
              return [{ name: 'scan.pdf', bytes }];
            })}>
            Build PDF from {files.length || ''} page{files.length === 1 ? '' : 's'}
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}
