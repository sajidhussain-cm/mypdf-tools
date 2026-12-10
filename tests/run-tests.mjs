// End-to-end tests for the core PDF operations, run in Node against the same
// lib/pdfops.js the browser tools use. Run: npm run test:tools
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import JSZip from 'jszip';
import {
  mergePdfs, splitPdf, organizePdf, rotatePdf, cropPdf, repairPdf,
  compressStructure, addPageNumbers, addTextWatermark, imagesToPdf,
  addTextItems, addShapes, placeSignature, redactCover, imagesPdfFromJpegs,
  listFormFields, fillFormFields, createFormFields, loadPdfLenient,
  detectSmartSplitPoints, slugifyTitle,
} from '../lib/pdfops.js';
import { buildDocx } from '../lib/docx.js';

let pass = 0, fail = 0;
const failures = [];
async function test(name, fn) {
  try { await fn(); pass++; console.log(`  PASS  ${name}`); }
  catch (e) { fail++; failures.push(`${name}: ${e.message}`); console.log(`  FAIL  ${name} — ${e.message}`); }
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg || 'assertion failed'); };

async function makePdf(texts, widths) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  texts.forEach((t, i) => {
    const w = widths ? widths[i] : 595;
    const page = doc.addPage([w, 842]);
    page.drawText(t, { x: 50, y: 700, size: 16, font, color: rgb(0, 0, 0) });
  });
  return new Uint8Array(await doc.save());
}

// 1x1 white JPEG and PNG fixtures
const JPEG_1PX = new Uint8Array(Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwEf/9k=', 'base64'));
const PNG_1PX = new Uint8Array(Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'));

const pdfA = await makePdf(['Alpha page one', 'Alpha page two', 'Alpha page three'], [300, 400, 500]);
const pdfB = await makePdf(['Beta page one', 'Beta page two']);

console.log('\nCore tool tests\n────────────────');

await test('merge: 3 + 2 pages = 5', async () => {
  const merged = await mergePdfs([pdfA, pdfB]);
  const doc = await loadPdfLenient(merged);
  assert(doc.getPageCount() === 5, `got ${doc.getPageCount()}`);
});

await test('split: every page separately', async () => {
  const parts = await splitPdf(pdfA, '');
  assert(parts.length === 3, `got ${parts.length} parts`);
  for (const p of parts) assert((await loadPdfLenient(p)).getPageCount() === 1);
});

await test('split: range 1-2', async () => {
  const parts = await splitPdf(pdfA, '1-2');
  assert(parts.length === 1 && (await loadPdfLenient(parts[0])).getPageCount() === 2);
});

await test('organize: reverse order by page width', async () => {
  const outBytes = await organizePdf(pdfA, [2, 1, 0]);
  const doc = await loadPdfLenient(outBytes);
  const widths = doc.getPages().map((p) => Math.round(p.getSize().width));
  assert(widths.join(',') === '500,400,300', `widths ${widths}`);
});

await test('organize: delete a page', async () => {
  const outBytes = await organizePdf(pdfA, [0, 2]);
  assert((await loadPdfLenient(outBytes)).getPageCount() === 2);
});

await test('rotate: all pages 90°', async () => {
  const outBytes = await rotatePdf(pdfA, 90, 'all');
  const doc = await loadPdfLenient(outBytes);
  assert(doc.getPage(0).getRotation().angle === 90, `angle ${doc.getPage(0).getRotation().angle}`);
});

await test('crop: trims width', async () => {
  const outBytes = await cropPdf(pdfA, { left: 30, right: 30, top: 0, bottom: 0 });
  const doc = await loadPdfLenient(outBytes);
  const box = doc.getPage(0).getCropBox();
  assert(Math.round(box.width) === 240, `crop width ${box.width}`);
});

await test('compress (structure): valid, same pages', async () => {
  const outBytes = await compressStructure(pdfA);
  assert((await loadPdfLenient(outBytes)).getPageCount() === 3);
});

await test('repair: rebuild keeps pages', async () => {
  const outBytes = await repairPdf(pdfA);
  assert((await loadPdfLenient(outBytes)).getPageCount() === 3);
});

await test('page numbers: applies without error', async () => {
  const outBytes = await addPageNumbers(pdfA, { format: 'n of total' });
  const doc = await loadPdfLenient(outBytes);
  assert(doc.getPageCount() === 3 && outBytes.length > pdfA.length);
});

await test('watermark: text stamp applies', async () => {
  const outBytes = await addTextWatermark(pdfA, { text: 'DRAFT' });
  assert((await loadPdfLenient(outBytes)).getPageCount() === 3 && outBytes.length > pdfA.length);
});

await test('jpg to pdf: images become pages', async () => {
  const outBytes = await imagesToPdf([
    { bytes: JPEG_1PX, kind: 'jpg', width: 1, height: 1 },
    { bytes: PNG_1PX, kind: 'png', width: 1, height: 1 },
  ]);
  assert((await loadPdfLenient(outBytes)).getPageCount() === 2);
});

await test('edit: add text + shape', async () => {
  let outBytes = await addTextItems(pdfA, [{ page: 0, x: 60, y: 600, text: 'Added note', size: 14 }]);
  outBytes = await addShapes(outBytes, [{ page: 0, kind: 'rect', x: 40, y: 40, w: 120, h: 30, color: [1, 0, 0] }]);
  assert((await loadPdfLenient(outBytes)).getPageCount() === 3);
});

await test('sign: signature placed', async () => {
  const outBytes = await placeSignature(pdfA, PNG_1PX, { page: 2 });
  assert((await loadPdfLenient(outBytes)).getPageCount() === 3 && outBytes.length > pdfA.length);
});

await test('redact (cover): boxes drawn', async () => {
  const outBytes = await redactCover(pdfA, [{ page: 0, xPct: 5, yPct: 10, wPct: 40, hPct: 8 }]);
  assert((await loadPdfLenient(outBytes)).getPageCount() === 3);
});

await test('imagesPdfFromJpegs: builds image PDF', async () => {
  const outBytes = await imagesPdfFromJpegs([{ bytes: JPEG_1PX, widthPt: 300, heightPt: 300 }]);
  assert((await loadPdfLenient(outBytes)).getPageCount() === 1);
});

await test('forms: create field, list it, fill it', async () => {
  const withField = await createFormFields(pdfA, [
    { name: 'fullName', kind: 'text', page: 0, xPct: 10, yPct: 10, wPct: 40, hPct: 5 },
    { name: 'agree', kind: 'check', page: 0, xPct: 10, yPct: 20, wPct: 5, hPct: 3 },
  ]);
  const doc = await loadPdfLenient(withField);
  const names = listFormFields(doc).map((f) => f.name);
  assert(names.includes('fullName') && names.includes('agree'), `fields: ${names}`);
  const filled = await fillFormFields(withField, { fullName: 'Test Person', agree: true });
  const doc2 = await loadPdfLenient(filled);
  const val = doc2.getForm().getTextField('fullName').getText();
  assert(val === 'Test Person', `value: ${val}`);
});

await test('protect + unlock: qpdf AES-256 round trip', async () => {
  const { default: createModule } = await import('@neslinesli93/qpdf-wasm/dist/qpdf.js');
  const { createRequire } = await import('module');
  const req = createRequire(import.meta.url);
  const wasmPath = req.resolve('@neslinesli93/qpdf-wasm/dist/qpdf.wasm');
  const qpdf = await createModule({ locateFile: () => wasmPath, noInitialRun: true });
  qpdf.FS.writeFile('/in.pdf', pdfA);
  assert(qpdf.callMain(['/in.pdf', '--encrypt', 'open123', 'own456', '256', '--', '/enc.pdf']) === 0, 'encrypt exit');
  const enc = qpdf.FS.readFile('/enc.pdf');
  let threw = false;
  try { await PDFDocument.load(enc); } catch { threw = true; }
  assert(threw, 'encrypted file must not open without password');
  qpdf.FS.writeFile('/enc.pdf', enc);
  assert(qpdf.callMain(['--password=open123', '--decrypt', '/enc.pdf', '/dec.pdf']) === 0, 'decrypt exit');
  const dec = qpdf.FS.readFile('/dec.pdf');
  assert((await PDFDocument.load(dec)).getPageCount() === 3, 'decrypted pages');
});

await test('pdf to word: DOCX contains the text', async () => {
  const blob = await buildDocx([['Alpha page one', 'Alpha page two'], ['Beta page one']]);
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const xml = await zip.file('word/document.xml').async('string');
  assert(xml.includes('Alpha page one') && xml.includes('Beta page one'), 'docx text missing');
});

await test('text extraction (pdf.js): reads sample text', async () => {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.js');
  const pdf = await getDocument({ data: pdfA.slice(0) }).promise;
  assert(pdf.numPages === 3);
  const page = await pdf.getPage(1);
  const tc = await page.getTextContent();
  const text = tc.items.map((i) => i.str).join(' ');
  assert(text.includes('Alpha page one'), `extracted: ${text.slice(0, 60)}`);
});

await test('smart split: chapter + numbered + caps headings detected', async () => {
  const pages = [
    { page: 1, text: 'My Book\nContents\n1 Introduction 3' },
    { page: 2, text: 'Introduction\nSome body text here.\nMore body text.' },
    { page: 3, text: 'Body continues.\nStill the same chapter.' },
    { page: 4, text: 'Chapter 2 Methods\nHow we did it.' },
    { page: 5, text: '2.1 Data collection\nDetails follow here.' },
    { page: 6, text: 'RESULTS\nThe numbers came out well.' },
    { page: 7, text: 'Conclusion\nWrapping up now.' },
  ];
  const pts = detectSmartSplitPoints(pages);
  assert(pts.length === 3, `got ${pts.length}: ${JSON.stringify(pts)}`);
  assert(pts[0].startPage === 4 && pts[0].title === 'Chapter 2 Methods', `first: ${JSON.stringify(pts[0])}`);
  assert(pts[1].startPage === 5 && pts[1].title === '2.1 Data collection', `second: ${JSON.stringify(pts[1])}`);
  assert(pts[2].startPage === 6 && pts[2].title === 'Results', `third: ${JSON.stringify(pts[2])}`);
});

await test('smart split: no headings means no breaks', async () => {
  const pages = [
    { page: 1, text: 'Once upon a time there was a long report.' },
    { page: 2, text: 'The story continues with plain body text.' },
    { page: 3, text: 'And it ends here without any headings at all.' },
  ];
  assert(detectSmartSplitPoints(pages).length === 0, 'expected no breaks');
});

await test('smart split: ranges from detected breaks split a real PDF', async () => {
  const pages = [
    { page: 1, text: 'Cover page' },
    { page: 2, text: 'Chapter 1 Start\nBody.' },
    { page: 3, text: 'Body.' },
    { page: 4, text: 'Chapter 2 Next\nBody.' },
  ];
  const pts = detectSmartSplitPoints(pages);
  assert(pts.length === 2, `got ${pts.length}`);
  const starts = [1, ...pts.map((p) => p.startPage)];
  const ranges = starts.map((a, i) => {
    const b = i + 1 < starts.length ? starts[i + 1] - 1 : 4;
    return a === b ? `${a}` : `${a}-${b}`;
  }).join(',');
  const doc = await makePdf(['p1', 'p2', 'p3', 'p4']);
  const parts = await splitPdf(new Uint8Array(await doc), ranges);
  assert(parts.length === 3, `got ${parts.length} parts`);
  assert((await loadPdfLenient(parts[0])).getPageCount() === 1);
  assert((await loadPdfLenient(parts[1])).getPageCount() === 2);
  assert((await loadPdfLenient(parts[2])).getPageCount() === 1);
});

await test('smart split: slugifyTitle', async () => {
  assert(slugifyTitle('2.1 Data Collection!') === '2-1-data-collection');
  assert(slugifyTitle('Chapter 2 Methods') === 'chapter-2-methods');
  assert(slugifyTitle('') === 'section');
});

console.log(`\n${pass} passed, ${fail} failed`);
if (failures.length) { console.log(failures.map((f) => ` - ${f}`).join('\n')); process.exit(1); }
