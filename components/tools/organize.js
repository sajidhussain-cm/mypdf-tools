'use client';
import { useEffect, useRef, useState } from 'react';
import ToolShell, { readBytes } from '../ToolShell';
import { Chips, Field, ProcessButton } from './ui';
import {
  mergePdfs, splitPdf, organizePdf, rotatePdf, cropPdf, repairPdf,
  compressStructure, detectSmartSplitPoints, slugifyTitle,
} from '../../lib/pdfops';
import { baseName } from '../../lib/download';

export function MergePdf({ tool }) {
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
            Files merge top-to-bottom in the order listed. Use the arrows on each row to rearrange.
          </p>
          <ProcessButton working={working} disabled={files.length < 2}
            onClick={() => run(async (prog) => {
              const bufs = [];
              for (let i = 0; i < files.length; i++) { bufs.push(await readBytes(files[i])); prog(((i + 1) / files.length) * 80); }
              const bytes = await mergePdfs(bufs);
              prog(100);
              return [{ name: 'merged.pdf', bytes }];
            })}>
            Merge {files.length || ''} PDFs
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

export function SplitPdf({ tool }) {
  const [mode, setMode] = useState('each');
  const [ranges, setRanges] = useState('');
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <Field label="How to split">
            <Chips value={mode} onChange={setMode} options={[
              { value: 'each', label: 'Every page separately' },
              { value: 'ranges', label: 'By page ranges' },
            ]} />
          </Field>
          {mode === 'ranges' && (
            <Field label="Ranges, for example 1-3, 5, 8-10">
              <input type="text" value={ranges} onChange={(e) => setRanges(e.target.value)} placeholder="1-3, 5, 8-10" />
            </Field>
          )}
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async () => {
              const bytes = await readBytes(files[0]);
              const parts = await splitPdf(bytes, mode === 'ranges' ? ranges : '');
              if (!parts.length) throw new Error('No pages matched those ranges.');
              const JSZip = (await import('jszip')).default;
              if (parts.length === 1) return [{ name: `${baseName(files[0].name)}-pages.pdf`, bytes: parts[0] }];
              const zip = new JSZip();
              parts.forEach((p, i) => zip.file(`${baseName(files[0].name)}-part-${i + 1}.pdf`, p));
              const blob = await zip.generateAsync({ type: 'blob' });
              return [{ name: `${baseName(files[0].name)}-split.zip`, blob, type: 'application/zip' }];
            })}>
            Split PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

export function SmartSplit({ tool }) {
  const [sections, setSections] = useState(null); // null = analyzing, [] = none found
  const [total, setTotal] = useState(0);
  const [checked, setChecked] = useState({});
  const [everyN, setEveryN] = useState(10);
  const [srcName, setSrcName] = useState('');
  const loadedFor = useRef(null);

  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => {
        const file = files[0];
        // Read headings when a new file arrives
        useEffect(() => {
          if (!file || loadedFor.current === file.id) return;
          loadedFor.current = file.id;
          setSrcName(file.name);
          setSections(null); setTotal(0); setChecked({});
          (async () => {
            const { extractText } = await import('../../lib/pdfjs');
            const bytes = await readBytes(file);
            const { pages, numPages } = await extractText(bytes);
            const pts = detectSmartSplitPoints(pages.map((p) => ({ page: p.page, text: p.text })));
            setTotal(numPages);
            setSections(pts);
            setChecked(Object.fromEntries(pts.map((p) => [p.startPage, true])));
          })().catch(() => { setSections([]); });
        }, [file]);

        const chosen = (sections || []).filter((s) => checked[s.startPage])
          .map((s) => s.startPage).sort((a, b) => a - b);

        const splitInto = async () => {
          const bytes = await readBytes(files[0]);
          let starts;
          let names;
          if (sections && sections.length && chosen.length) {
            starts = [1, ...chosen.filter((p) => p > 1)];
            names = starts.map((st, i) => {
              if (i === 0) return '01-start';
              const sec = sections.find((s) => s.startPage === st);
              return `${String(i + 1).padStart(2, '0')}-${slugifyTitle(sec ? sec.title : 'section')}`;
            });
          } else {
            // Fallback: no headings found — split every N pages.
            const n = Math.max(1, everyN || 10);
            starts = [];
            for (let p = 1; p <= total; p += n) starts.push(p);
            names = starts.map((_, i) => `${String(i + 1).padStart(2, '0')}-pages`);
          }
          const ranges = [];
          for (let i = 0; i < starts.length; i++) {
            const a = starts[i];
            const b = i + 1 < starts.length ? starts[i + 1] - 1 : total;
            if (a <= b) ranges.push(a === b ? `${a}` : `${a}-${b}`);
          }
          if (!ranges.length) throw new Error('Nothing to split. This file has a single page.');
          const parts = await splitPdf(bytes, ranges.join(','));
          if (!parts.length) throw new Error('No sections matched.');
          const base = baseName(srcName);
          if (parts.length === 1) return [{ name: `${base}-${names[0]}.pdf`, bytes: parts[0] }];
          const JSZip = (await import('jszip')).default;
          const zip = new JSZip();
          parts.forEach((p, i) => zip.file(`${base}-${names[i] || `part-${i + 1}`}.pdf`, p));
          const blob = await zip.generateAsync({ type: 'blob' });
          return [{ name: `${base}-smart-split.zip`, blob, type: 'application/zip' }];
        };

        return (
          <div className="panel">
            {!file && <p style={{ margin: 0, color: 'var(--ink-soft)' }}>Add a PDF. Its chapters and headings are read on your device, nothing is uploaded.</p>}
            {file && sections === null && <p style={{ margin: 0, color: 'var(--ink-soft)' }}>Reading headings…</p>}
            {file && sections && sections.length === 0 && (
              <>
                <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
                  No chapter or heading breaks were found in this file. It may be scanned images
                  or use plain formatting. You can still split it into even chunks:
                </p>
                <Field label="Split every N pages">
                  <input type="number" min="1" max={Math.max(1, total)} value={everyN} onChange={(e) => setEveryN(Math.max(1, +e.target.value || 1))} />
                </Field>
              </>
            )}
            {file && sections && sections.length > 0 && (
              <>
                <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
                  Found {sections.length} section{sections.length === 1 ? '' : 's'} in {total} pages. Untick any break you do not want:
                </p>
                <div style={{ display: 'grid', gap: 6 }}>
                  {sections.map((s) => (
                    <label key={s.startPage} style={{ display: 'flex', gap: 10, alignItems: 'baseline', fontSize: '.93rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={!!checked[s.startPage]}
                        onChange={(e) => setChecked((c) => ({ ...c, [s.startPage]: e.target.checked }))} />
                      <span style={{ color: 'var(--ink-soft)', minWidth: 52 }}>Page {s.startPage}</span>
                      <span>{s.title}</span>
                    </label>
                  ))}
                </div>
              </>
            )}
            <ProcessButton working={working} disabled={!files.length || (sections !== null && sections.length > 0 && !chosen.length)}
              onClick={() => run(splitInto)}>
              {sections && sections.length > 0 ? `Split into ${Math.max(1, chosen.length + (chosen[0] > 1 ? 1 : 0))} file${chosen.length > 0 ? 's' : ''}` : 'Split PDF'}
            </ProcessButton>
          </div>
        );
      }}
    </ToolShell>
  );
}

export function OrganizePdf({ tool }) {
  const [pages, setPages] = useState([]); // [{ idx, thumb }]
  const [srcName, setSrcName] = useState('');
  const loadedFor = useRef(null);

  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => {
        const file = files[0];
        // Load thumbnails when a new file arrives
        useEffect(() => {
          if (!file || loadedFor.current === file.id) return;
          loadedFor.current = file.id;
          setSrcName(file.name);
          (async () => {
            const { openPdf, renderPage } = await import('../../lib/pdfjs');
            const bytes = await readBytes(file);
            const pdf = await openPdf(bytes);
            const thumbs = [];
            for (let p = 1; p <= pdf.numPages; p++) {
              const { canvas } = await renderPage(pdf, p, 0.35);
              thumbs.push({ idx: p - 1, thumb: canvas.toDataURL('image/jpeg', 0.7) });
            }
            setPages(thumbs);
          })().catch(() => setPages([]));
        }, [file]);

        const move = (i, dir) => setPages((prev) => {
          const j = i + dir;
          if (j < 0 || j >= prev.length) return prev;
          const next = [...prev]; [next[i], next[j]] = [next[j], next[i]]; return next;
        });

        return (
          <div className="panel">
            {!file && <p style={{ margin: 0, color: 'var(--ink-soft)' }}>Add a PDF to see its pages here.</p>}
            {file && pages.length === 0 && <p style={{ margin: 0, color: 'var(--ink-soft)' }}>Rendering pages…</p>}
            {pages.length > 0 && (
              <>
                <div className="thumb-grid">
                  {pages.map((p, i) => (
                    <div key={p.idx} className="thumb">
                      <img src={p.thumb} alt={`Page ${p.idx + 1}`} />
                      <div>Page {p.idx + 1}</div>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center', marginTop: 4 }}>
                        <button className="mini" aria-label="Move page earlier" onClick={() => move(i, -1)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
                        <button className="mini" aria-label="Move page later" onClick={() => move(i, 1)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></button>
                        <button className="mini" onClick={() => setPages((prev) => prev.filter((_, k) => k !== i))}>Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
                <ProcessButton working={working} disabled={!pages.length}
                  onClick={() => run(async () => {
                    const bytes = await readBytes(files[0]);
                    const outBytes = await organizePdf(bytes, pages.map((p) => p.idx));
                    return [{ name: `${baseName(srcName)}-organized.pdf`, bytes: outBytes }];
                  })}>
                  Save organized PDF
                </ProcessButton>
              </>
            )}
          </div>
        );
      }}
    </ToolShell>
  );
}

export function RotatePdf({ tool }) {
  const [angle, setAngle] = useState(90);
  const [scope, setScope] = useState('all');
  const [pageNum, setPageNum] = useState(1);
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <Field label="Rotate by">
            <Chips value={angle} onChange={setAngle} options={[
              { value: 90, label: '90° clockwise' },
              { value: 270, label: '90° counter-clockwise' },
              { value: 180, label: '180°' },
            ]} />
          </Field>
          <Field label="Apply to">
            <Chips value={scope} onChange={setScope} options={[
              { value: 'all', label: 'All pages' },
              { value: 'one', label: 'One page' },
            ]} />
          </Field>
          {scope === 'one' && (
            <Field label="Page number">
              <input type="number" min="1" value={pageNum} onChange={(e) => setPageNum(+e.target.value)} />
            </Field>
          )}
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async () => {
              const bytes = await readBytes(files[0]);
              const outBytes = await rotatePdf(bytes, angle, scope === 'all' ? 'all' : [pageNum - 1]);
              return [{ name: `${baseName(files[0].name)}-rotated.pdf`, bytes: outBytes }];
            })}>
            Rotate PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

export function CropPdf({ tool }) {
  const [unit, setUnit] = useState('pct');
  const [vals, setVals] = useState({ left: 5, right: 5, top: 5, bottom: 5 });
  const set = (k) => (e) => setVals((v) => ({ ...v, [k]: Math.max(0, +e.target.value || 0) }));
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <Field label="Trim measured in">
            <Chips value={unit} onChange={setUnit} options={[
              { value: 'pct', label: 'Percent of page' },
              { value: 'pt', label: 'Points (1/72 in)' },
            ]} />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {['left', 'right', 'top', 'bottom'].map((side) => (
              <Field key={side} label={`Trim ${side}`}>
                <input type="number" min="0" value={vals[side]} onChange={set(side)} />
              </Field>
            ))}
          </div>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async () => {
              const bytes = await readBytes(files[0]);
              let margins = vals;
              if (unit === 'pct') {
                const { loadPdfLenient } = await import('../../lib/pdfops');
                const doc = await loadPdfLenient(bytes);
                const { width, height } = doc.getPage(0).getSize();
                margins = {
                  left: (vals.left / 100) * width, right: (vals.right / 100) * width,
                  top: (vals.top / 100) * height, bottom: (vals.bottom / 100) * height,
                };
              }
              const outBytes = await cropPdf(bytes, margins);
              return [{ name: `${baseName(files[0].name)}-cropped.pdf`, bytes: outBytes }];
            })}>
            Crop PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

const COMPRESS_LEVELS = {
  screen: { scale: 1.15, quality: 0.58, label: 'Smallest: screen & email' },
  ebook: { scale: 1.7, quality: 0.76, label: 'Balanced: reading' },
  print: { scale: 2.4, quality: 0.88, label: 'High quality: print' },
};

export function CompressPdf({ tool }) {
  const [level, setLevel] = useState('ebook');
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <Field label="Compression level">
            <Chips value={level} onChange={setLevel}
              options={Object.entries(COMPRESS_LEVELS).map(([v, l]) => ({ value: v, label: l.label }))} />
          </Field>
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.92rem' }}>
            Pages are re-rendered as optimized images at the chosen quality. That is the honest way to
            shrink scan-heavy PDFs. Text in the result is image-based, so pick “Balanced” or
            “High quality” for documents you still need to read closely. If a file comes back
            larger (rare, for tiny text-only PDFs), you get a structure-cleaned copy instead.
          </p>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async (prog) => {
              const bytes = await readBytes(files[0]);
              const { openPdf, renderPage, canvasToJpegBytes } = await import('../../lib/pdfjs');
              const { imagesPdfFromJpegs } = await import('../../lib/pdfops');
              const cfg = COMPRESS_LEVELS[level];
              const pdf = await openPdf(bytes);
              const jpegs = [];
              for (let p = 1; p <= pdf.numPages; p++) {
                const { canvas, widthPt, heightPt } = await renderPage(pdf, p, cfg.scale);
                jpegs.push({ bytes: await canvasToJpegBytes(canvas, cfg.quality), widthPt, heightPt });
                prog((p / pdf.numPages) * 85);
              }
              let outBytes = await imagesPdfFromJpegs(jpegs);
              if (outBytes.length >= bytes.length) outBytes = await compressStructure(bytes);
              prog(100);
              return [{ name: `${baseName(files[0].name)}-compressed.pdf`, bytes: outBytes }];
            })}>
            Compress PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

export function RepairPdf({ tool }) {
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.93rem' }}>
            The document is rebuilt page by page into a brand-new file, so broken cross-references,
            corrupt object tables and leftover junk are left behind. Pages that are readable are
            kept; pages whose content streams are destroyed cannot be invented back.
          </p>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async () => {
              const bytes = await readBytes(files[0]);
              const outBytes = await repairPdf(bytes);
              return [{ name: `${baseName(files[0].name)}-repaired.pdf`, bytes: outBytes }];
            })}>
            Repair PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}
