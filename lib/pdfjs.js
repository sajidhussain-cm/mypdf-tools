// ── Browser-only PDF.js helpers ────────────────────────────────────────────
// Imported dynamically from tool components so PDF.js never enters the
// server bundle or the Node tests.
let pdfjsPromise = null;

export async function getPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.js', import.meta.url,
      ).toString();
      return pdfjs;
    })();
  }
  return pdfjsPromise;
}

export async function openPdf(bytes, password) {
  const pdfjs = await getPdfjs();
  return pdfjs.getDocument({ data: bytes.slice(0), password }).promise;
}

// Extract text page by page. Each item keeps its x/y so table-ish tools can
// reconstruct rows. Returns [{ page, width, height, lines: [{y, text, items}] , text }]
export async function extractText(bytes, password) {
  const pdf = await openPdf(bytes, password);
  const pages = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();
    const byLine = new Map();
    for (const item of tc.items) {
      if (!item.str) continue;
      const y = Math.round(item.transform[5]);
      if (!byLine.has(y)) byLine.set(y, []);
      byLine.get(y).push({ x: item.transform[4], str: item.str, width: item.width });
    }
    const lines = [...byLine.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([y, items]) => {
        const sorted = items.sort((a, b) => a.x - b.x);
        return { y, items: sorted, text: sorted.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim() };
      })
      .filter((l) => l.text);
    pages.push({
      page: p, width: viewport.width, height: viewport.height,
      lines, text: lines.map((l) => l.text).join('\n'),
    });
  }
  return { numPages: pdf.numPages, pages };
}

// Render one page to a canvas at the given scale.
export async function renderPage(pdf, pageNum, scale = 2) {
  const page = await pdf.getPage(pageNum);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;
  const base = page.getViewport({ scale: 1 });
  return { canvas, widthPt: base.width, heightPt: base.height };
}

export const canvasToJpegBytes = (canvas, quality = 0.82) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) return reject(new Error('Image encoding failed'));
      resolve(new Uint8Array(await blob.arrayBuffer()));
    }, 'image/jpeg', quality);
  });

export const canvasToPngBytes = (canvas) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) return reject(new Error('Image encoding failed'));
      resolve(new Uint8Array(await blob.arrayBuffer()));
    }, 'image/png');
  });
