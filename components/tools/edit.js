'use client';
import { useEffect, useRef, useState } from 'react';
import ToolShell, { readBytes } from '../ToolShell';
import { Chips, Field, ProcessButton, ProNote } from './ui';
import { baseName } from '../../lib/download';
import { validateFile } from '../../lib/file-validation';

// ── Edit PDF: click-to-place text & rectangles on a rendered page ─────────
export function EditPdf({ tool }) {
  const [pageIdx, setPageIdx] = useState(0);
  const [numPages, setNumPages] = useState(0);
  const [items, setItems] = useState([]); // {kind:'text'|'rect', page, xPct, yPct, ...}
  const [mode, setMode] = useState('text');
  const [text, setText] = useState('');
  const [textSize, setTextSize] = useState(16);
  const canvasWrapRef = useRef(null);
  const pdfRef = useRef(null);
  const loadedFor = useRef(null);
  const dragStart = useRef(null);
  const [, force] = useState(0);

  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => {
        const file = files[0];
        useEffect(() => {
          if (!file || loadedFor.current === file.id) return;
          loadedFor.current = file.id;
          setItems([]); setPageIdx(0);
          (async () => {
            const { openPdf, renderPage } = await import('../../lib/pdfjs');
            const pdf = await openPdf(await readBytes(file));
            pdfRef.current = pdf;
            setNumPages(pdf.numPages);
            const { canvas } = await renderPage(pdf, 1, 1.4);
            if (canvasWrapRef.current) {
              canvasWrapRef.current.innerHTML = '';
              canvas.style.width = '100%'; canvas.style.borderRadius = '8px';
              canvasWrapRef.current.appendChild(canvas);
            }
          })().catch(() => {});
        }, [file]);

        useEffect(() => {
          if (!pdfRef.current || !file) return;
          (async () => {
            const { renderPage } = await import('../../lib/pdfjs');
            const { canvas } = await renderPage(pdfRef.current, pageIdx + 1, 1.4);
            if (canvasWrapRef.current) {
              canvasWrapRef.current.innerHTML = '';
              canvas.style.width = '100%'; canvas.style.borderRadius = '8px';
              canvasWrapRef.current.appendChild(canvas);
            }
          })();
        }, [pageIdx]); // eslint-disable-line react-hooks/exhaustive-deps

        const relPos = (e) => {
          const rect = canvasWrapRef.current.getBoundingClientRect();
          return {
            xPct: Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)),
            yPct: Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100)),
          };
        };

        const onCanvasClick = (e) => {
          if (!file) return;
          const pos = relPos(e);
          if (mode === 'text') {
            if (!text.trim()) return;
            setItems((prev) => [...prev, { kind: 'text', page: pageIdx, ...pos, text, size: textSize }]);
            setText('');
          } else {
            if (!dragStart.current) { dragStart.current = pos; return; }
            const a = dragStart.current; dragStart.current = null;
            setItems((prev) => [...prev, {
              kind: 'rect', page: pageIdx,
              xPct: Math.min(a.xPct, pos.xPct), yPct: Math.min(a.yPct, pos.yPct),
              wPct: Math.abs(pos.xPct - a.xPct), hPct: Math.abs(pos.yPct - a.yPct),
            }]);
          }
        };

        return (
          <div className="panel">
            {!file && <p style={{ margin: 0, color: 'var(--ink-soft)' }}>Add a PDF, then click on the page to place additions.</p>}
            {file && (
              <>
                <Field label="What to add">
                  <Chips value={mode} onChange={(v) => { setMode(v); dragStart.current = null; }} options={[
                    { value: 'text', label: 'Text — click to place' },
                    { value: 'rect', label: 'Rectangle — click two corners' },
                  ]} />
                </Field>
                {mode === 'text' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 12 }}>
                    <Field label="Text">
                      <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type, then click the page" />
                    </Field>
                    <Field label="Size (pt)">
                      <input type="number" min="6" max="72" value={textSize} onChange={(e) => setTextSize(+e.target.value)} />
                    </Field>
                  </div>
                )}
                {numPages > 1 && (
                  <Field label={`Page (${pageIdx + 1} of ${numPages})`}>
                    <input type="range" min="0" max={numPages - 1} value={pageIdx}
                      onChange={(e) => setPageIdx(+e.target.value)} style={{ width: '100%' }} />
                  </Field>
                )}
                <div ref={canvasWrapRef} onClick={onCanvasClick}
                  style={{ cursor: 'crosshair', border: '1px solid var(--line)', borderRadius: 12, overflow: 'hidden', background: '#fff' }} />
                {items.length > 0 && (
                  <div className="file-list">
                    {items.map((it, i) => (
                      <div key={i} className="file-row">
                        <span className="fname">{it.kind === 'text' ? `Text: “${it.text}”` : 'Rectangle'} — page {it.page + 1}</span>
                        <button aria-label="Remove item" onClick={() => setItems((p) => p.filter((_, k) => k !== i))}>×</button>
                      </div>
                    ))}
                  </div>
                )}
                <ProcessButton working={working} disabled={!items.length}
                  onClick={() => run(async () => {
                    const bytes = await readBytes(files[0]);
                    const { loadPdfLenient, addTextItems, addShapes } = await import('../../lib/pdfops');
                    const doc = await loadPdfLenient(bytes);
                    const texts = [], shapes = [];
                    for (const it of items) {
                      const { width, height } = doc.getPage(it.page).getSize();
                      if (it.kind === 'text') {
                        texts.push({ page: it.page, x: (it.xPct / 100) * width, y: height - (it.yPct / 100) * height - it.size, text: it.text, size: it.size });
                      } else {
                        shapes.push({
                          page: it.page, kind: 'rect',
                          x: (it.xPct / 100) * width, y: height - (it.yPct / 100) * height - (it.hPct / 100) * height,
                          w: (it.wPct / 100) * width, h: (it.hPct / 100) * height,
                          color: [0.09, 0.19, 0.18], opacity: 0.9,
                        });
                      }
                    }
                    let outBytes = bytes;
                    if (texts.length) outBytes = await addTextItems(outBytes, texts);
                    if (shapes.length) outBytes = await addShapes(outBytes, shapes);
                    void force;
                    return [{ name: `${baseName(files[0].name)}-edited.pdf`, bytes: outBytes }];
                  })}>
                  Apply edits
                </ProcessButton>
              </>
            )}
          </div>
        );
      }}
    </ToolShell>
  );
}

// ── Watermark ──────────────────────────────────────────────────────────────
export function WatermarkPdf({ tool }) {
  const [kind, setKind] = useState('text');
  const [text, setText] = useState('CONFIDENTIAL');
  const [opacity, setOpacity] = useState(16);
  const [diagonal, setDiagonal] = useState(true);
  const [imgFile, setImgFile] = useState(null);
  const [imgError, setImgError] = useState('');
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <Field label="Watermark type">
            <Chips value={kind} onChange={setKind} options={[
              { value: 'text', label: 'Text' }, { value: 'image', label: 'Image / logo' },
            ]} />
          </Field>
          {kind === 'text' ? (
            <>
              <Field label="Watermark text">
                <input type="text" value={text} onChange={(e) => setText(e.target.value)} />
              </Field>
              <label className="check">
                <input type="checkbox" checked={diagonal} onChange={(e) => setDiagonal(e.target.checked)} />
                Diagonal across the page
              </label>
            </>
          ) : (
            <Field label="Watermark image (PNG or JPG)">
              <input type="file" accept="image/png,image/jpeg" onChange={(e) => {
                const f = e.target.files[0] || null;
                const problem = f ? validateFile(f, 'image/png,image/jpeg') : '';
                setImgError(problem || '');
                setImgFile(problem ? null : f);
              }} />
              {imgError && <span className="alert alert-error" role="alert">{imgError}</span>}
            </Field>
          )}
          <Field label={`Transparency — ${opacity}% visible`}>
            <input type="range" min="5" max="80" value={opacity} onChange={(e) => setOpacity(+e.target.value)} style={{ width: '100%' }} />
          </Field>
          <ProcessButton working={working} disabled={!files.length || (kind === 'text' ? !text.trim() : !imgFile)}
            onClick={() => run(async () => {
              const bytes = await readBytes(files[0]);
              const ops = await import('../../lib/pdfops');
              let outBytes;
              if (kind === 'text') {
                outBytes = await ops.addTextWatermark(bytes, { text, opacity: opacity / 100, diagonal });
              } else {
                const { imageToEmbeddable } = await import('./convert');
                const img = await imageToEmbeddable(imgFile);
                outBytes = await ops.addImageWatermark(bytes, img.bytes, img.kind, { opacity: opacity / 100 });
              }
              return [{ name: `${baseName(files[0].name)}-watermarked.pdf`, bytes: outBytes }];
            })}>
            Add watermark
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

// ── Page numbers ───────────────────────────────────────────────────────────
export function PageNumbers({ tool }) {
  const [position, setPosition] = useState('bottom-center');
  const [format, setFormat] = useState('n');
  const [skipFirst, setSkipFirst] = useState(false);
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <Field label="Position">
            <Chips value={position} onChange={setPosition} options={[
              { value: 'bottom-center', label: 'Bottom center' },
              { value: 'bottom-right', label: 'Bottom right' },
              { value: 'bottom-left', label: 'Bottom left' },
              { value: 'top-center', label: 'Top center' },
              { value: 'top-right', label: 'Top right' },
            ]} />
          </Field>
          <Field label="Style">
            <Chips value={format} onChange={setFormat} options={[
              { value: 'n', label: '3' },
              { value: 'n of total', label: '3 of 12' },
              { value: 'Page n', label: 'Page 3' },
            ]} />
          </Field>
          <label className="check">
            <input type="checkbox" checked={skipFirst} onChange={(e) => setSkipFirst(e.target.checked)} />
            Skip the first page (cover page)
          </label>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async () => {
              const bytes = await readBytes(files[0]);
              const { addPageNumbers } = await import('../../lib/pdfops');
              const outBytes = await addPageNumbers(bytes, { position, format, skipFirst });
              return [{ name: `${baseName(files[0].name)}-numbered.pdf`, bytes: outBytes }];
            })}>
            Add page numbers
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

// ── Sign PDF ───────────────────────────────────────────────────────────────
export function SignPdf({ tool }) {
  const padRef = useRef(null);
  const drawing = useRef(false);
  const [hasSig, setHasSig] = useState(false);
  const [pageChoice, setPageChoice] = useState('last');
  const [pos, setPos] = useState('bottom-right');

  const posMap = {
    'bottom-right': { xPct: 62, yPct: 80 },
    'bottom-left': { xPct: 8, yPct: 80 },
    'bottom-center': { xPct: 36, yPct: 80 },
    'top-right': { xPct: 62, yPct: 6 },
  };

  const draw = (e) => {
    if (!drawing.current) return;
    const canvas = padRef.current;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.strokeStyle = '#16302c';
    ctx.lineTo(x, y); ctx.stroke();
    setHasSig(true);
  };

  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <Field label="Draw your signature">
            <canvas ref={padRef} className="sig-pad" width={640} height={180}
              onPointerDown={(e) => { drawing.current = true; const c = padRef.current.getContext('2d'); const r = padRef.current.getBoundingClientRect(); c.beginPath(); c.moveTo(((e.clientX - r.left) / r.width) * 640, ((e.clientY - r.top) / r.height) * 180); }}
              onPointerMove={draw}
              onPointerUp={() => { drawing.current = false; }}
              onPointerLeave={() => { drawing.current = false; }} />
          </Field>
          <div className="action-bar">
            <button type="button" className="btn btn-ghost"
              onClick={() => { const c = padRef.current; c.getContext('2d').clearRect(0, 0, c.width, c.height); setHasSig(false); }}>
              Clear
            </button>
          </div>
          <Field label="Place on">
            <Chips value={pageChoice} onChange={setPageChoice} options={[
              { value: 'last', label: 'Last page' }, { value: 'first', label: 'First page' },
            ]} />
          </Field>
          <Field label="Position">
            <Chips value={pos} onChange={setPos} options={Object.keys(posMap).map((k) => ({ value: k, label: k.replace('-', ' ') }))} />
          </Field>
          <ProcessButton working={working} disabled={!files.length || !hasSig}
            onClick={() => run(async () => {
              const { placeSignature, loadPdfLenient } = await import('../../lib/pdfops');
              const bytes = await readBytes(files[0]);
              const doc = await loadPdfLenient(bytes);
              const page = pageChoice === 'last' ? doc.getPageCount() - 1 : 0;
              const png = await new Promise((res) => padRef.current.toBlob(async (b) => res(new Uint8Array(await b.arrayBuffer())), 'image/png'));
              const outBytes = await placeSignature(bytes, png, { page, ...posMap[pos], wPct: 26 });
              return [{ name: `${baseName(files[0].name)}-signed.pdf`, bytes: outBytes }];
            })}>
            Sign PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

// ── PDF Forms ──────────────────────────────────────────────────────────────
export function PdfForms({ tool }) {
  const [mode, setMode] = useState('fill');
  const [fields, setFields] = useState([]);
  const [values, setValues] = useState({});
  const [defs, setDefs] = useState([{ name: 'field1', kind: 'text', page: 0, xPct: 10, yPct: 10, wPct: 40, hPct: 5 }]);
  const loadedFor = useRef(null);

  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => {
        const file = files[0];
        useEffect(() => {
          if (!file || loadedFor.current === file.id) return;
          loadedFor.current = file.id;
          (async () => {
            const { loadPdfLenient, listFormFields } = await import('../../lib/pdfops');
            const doc = await loadPdfLenient(await readBytes(file));
            setFields(listFormFields(doc));
          })().catch(() => setFields([]));
        }, [file]);

        return (
          <div className="panel">
            <ProNote />
            <Field label="Mode">
              <Chips value={mode} onChange={setMode} options={[
                { value: 'fill', label: 'Fill an existing form' },
                { value: 'create', label: 'Add new fields' },
              ]} />
            </Field>
            {mode === 'fill' && (
              <>
                {file && fields.length === 0 && (
                  <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
                    No fillable fields were found in this PDF. Switch to “Add new fields” to create some.
                  </p>
                )}
                {fields.map((f) => (
                  <Field key={f.name} label={`${f.name} (${f.type})`}>
                    {f.type === 'CheckBox' ? (
                      <input type="checkbox" checked={!!values[f.name]}
                        onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.checked }))} />
                    ) : (
                      <input type="text" value={values[f.name] || ''}
                        onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))} />
                    )}
                  </Field>
                ))}
                <ProcessButton working={working} disabled={!file || !fields.length}
                  onClick={() => run(async () => {
                    const { fillFormFields } = await import('../../lib/pdfops');
                    const outBytes = await fillFormFields(await readBytes(files[0]), values);
                    return [{ name: `${baseName(files[0].name)}-filled.pdf`, bytes: outBytes }];
                  })}>
                  Save filled form
                </ProcessButton>
              </>
            )}
            {mode === 'create' && (
              <>
                {defs.map((d, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '1.2fr .8fr .6fr .6fr .6fr .6fr auto', gap: 8, alignItems: 'end' }}>
                    <Field label="Name">
                      <input type="text" value={d.name} onChange={(e) => setDefs((p) => p.map((x, k) => k === i ? { ...x, name: e.target.value } : x))} />
                    </Field>
                    <Field label="Type">
                      <select value={d.kind} onChange={(e) => setDefs((p) => p.map((x, k) => k === i ? { ...x, kind: e.target.value } : x))}>
                        <option value="text">Text</option>
                        <option value="check">Checkbox</option>
                      </select>
                    </Field>
                    {['xPct', 'yPct', 'wPct', 'hPct'].map((k) => (
                      <Field key={k} label={`${k.replace('Pct', '')} %`}>
                        <input type="number" value={d[k]} onChange={(e) => setDefs((p) => p.map((x, j) => j === i ? { ...x, [k]: +e.target.value } : x))} />
                      </Field>
                    ))}
                    <Field label="Page">
                      <input type="number" min="1" value={(d.page || 0) + 1}
                        onChange={(e) => setDefs((p) => p.map((x, k) => k === i ? { ...x, page: Math.max(0, +e.target.value - 1) } : x))} />
                    </Field>
                    <button className="btn btn-ghost" onClick={() => setDefs((p) => p.filter((_, k) => k !== i))}>×</button>
                  </div>
                ))}
                <div className="action-bar">
                  <button type="button" className="btn btn-ghost"
                    onClick={() => setDefs((p) => [...p, { name: `field${p.length + 1}`, kind: 'text', page: 0, xPct: 10, yPct: 10 + p.length * 8, wPct: 40, hPct: 5 }])}>
                    + Add field
                  </button>
                </div>
                <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.9rem' }}>
                  Positions are percentages of the page: x/y from the top-left corner, w/h the field size.
                </p>
                <ProcessButton working={working} disabled={!file || !defs.length}
                  onClick={() => run(async () => {
                    const { createFormFields } = await import('../../lib/pdfops');
                    const outBytes = await createFormFields(await readBytes(files[0]), defs);
                    return [{ name: `${baseName(files[0].name)}-form.pdf`, bytes: outBytes }];
                  })}>
                  Create form
                </ProcessButton>
              </>
            )}
          </div>
        );
      }}
    </ToolShell>
  );
}

// ── Redact PDF: render-based, so covered content is genuinely gone ────────
export function RedactPdf({ tool }) {
  const [pageIdx, setPageIdx] = useState(0);
  const [numPages, setNumPages] = useState(0);
  const [rects, setRects] = useState([]);
  const wrapRef = useRef(null);
  const pdfRef = useRef(null);
  const loadedFor = useRef(null);
  const startRef = useRef(null);
  const [draft, setDraft] = useState(null);

  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => {
        const file = files[0];
        useEffect(() => {
          if (!file || loadedFor.current === file.id) return;
          loadedFor.current = file.id;
          setRects([]); setPageIdx(0);
          (async () => {
            const { openPdf, renderPage } = await import('../../lib/pdfjs');
            const pdf = await openPdf(await readBytes(file));
            pdfRef.current = pdf;
            setNumPages(pdf.numPages);
            const { canvas } = await renderPage(pdf, 1, 1.4);
            if (wrapRef.current) {
              wrapRef.current.innerHTML = '';
              canvas.style.width = '100%'; canvas.style.display = 'block';
              wrapRef.current.appendChild(canvas);
            }
          })().catch(() => {});
        }, [file]);

        useEffect(() => {
          if (!pdfRef.current || !file) return;
          (async () => {
            const { renderPage } = await import('../../lib/pdfjs');
            const { canvas } = await renderPage(pdfRef.current, pageIdx + 1, 1.4);
            if (wrapRef.current) {
              wrapRef.current.innerHTML = '';
              canvas.style.width = '100%'; canvas.style.display = 'block';
              wrapRef.current.appendChild(canvas);
            }
          })();
        }, [pageIdx]); // eslint-disable-line react-hooks/exhaustive-deps

        const rel = (e) => {
          const r = wrapRef.current.getBoundingClientRect();
          return {
            x: Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)),
            y: Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)),
          };
        };

        return (
          <div className="panel">
            {!file && <p style={{ margin: 0, color: 'var(--ink-soft)' }}>Add a PDF, then drag over anything sensitive to black it out.</p>}
            {file && (
              <>
                {numPages > 1 && (
                  <Field label={`Page (${pageIdx + 1} of ${numPages})`}>
                    <input type="range" min="0" max={numPages - 1} value={pageIdx}
                      onChange={(e) => setPageIdx(+e.target.value)} style={{ width: '100%' }} />
                  </Field>
                )}
                <div style={{ position: 'relative', border: '1px solid var(--line)', borderRadius: 12, overflow: 'hidden' }}
                  onPointerDown={(e) => { startRef.current = rel(e); setDraft(null); }}
                  onPointerMove={(e) => { if (startRef.current) setDraft({ a: startRef.current, b: rel(e) }); }}
                  onPointerUp={() => {
                    if (startRef.current && draft) {
                      const { a, b } = draft;
                      setRects((p) => [...p, {
                        page: pageIdx,
                        xPct: Math.min(a.x, b.x), yPct: Math.min(a.y, b.y),
                        wPct: Math.abs(b.x - a.x), hPct: Math.abs(b.y - a.y),
                      }]);
                    }
                    startRef.current = null; setDraft(null);
                  }}>
                  <div ref={wrapRef} />
                  {rects.filter((r) => r.page === pageIdx).map((r, i) => (
                    <div key={i} style={{
                      position: 'absolute', background: '#000',
                      left: `${r.xPct}%`, top: `${r.yPct}%`, width: `${r.wPct}%`, height: `${r.hPct}%`,
                    }} />
                  ))}
                  {draft && (
                    <div style={{
                      position: 'absolute', background: 'rgba(0,0,0,.75)',
                      left: `${Math.min(draft.a.x, draft.b.x)}%`, top: `${Math.min(draft.a.y, draft.b.y)}%`,
                      width: `${Math.abs(draft.b.x - draft.a.x)}%`, height: `${Math.abs(draft.b.y - draft.a.y)}%`,
                    }} />
                  )}
                </div>
                {rects.length > 0 && (
                  <div className="action-bar">
                    <span>{rects.length} redaction{rects.length === 1 ? '' : 's'} marked</span>
                    <button type="button" className="btn btn-ghost" onClick={() => setRects([])}>Clear all</button>
                  </div>
                )}
                <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.9rem' }}>
                  Pages are re-rendered as images with the black boxes baked in, so covered text is
                  genuinely removed — it cannot be copied back out. The output is image-based.
                </p>
                <ProcessButton working={working} disabled={!rects.length}
                  onClick={() => run(async (prog) => {
                    const bytes = await readBytes(files[0]);
                    const { openPdf, renderPage, canvasToJpegBytes } = await import('../../lib/pdfjs');
                    const { imagesPdfFromJpegs } = await import('../../lib/pdfops');
                    const pdf = await openPdf(bytes);
                    const jpegs = [];
                    for (let p = 1; p <= pdf.numPages; p++) {
                      const { canvas, widthPt, heightPt } = await renderPage(pdf, p, 2);
                      const ctx = canvas.getContext('2d');
                      ctx.fillStyle = '#000';
                      for (const r of rects.filter((x) => x.page === p - 1)) {
                        ctx.fillRect(
                          (r.xPct / 100) * canvas.width, (r.yPct / 100) * canvas.height,
                          (r.wPct / 100) * canvas.width, (r.hPct / 100) * canvas.height,
                        );
                      }
                      jpegs.push({ bytes: await canvasToJpegBytes(canvas, 0.9), widthPt, heightPt });
                      prog((p / pdf.numPages) * 90);
                    }
                    const outBytes = await imagesPdfFromJpegs(jpegs);
                    return [{ name: `${baseName(files[0].name)}-redacted.pdf`, bytes: outBytes }];
                  })}>
                  Apply redactions
                </ProcessButton>
              </>
            )}
          </div>
        );
      }}
    </ToolShell>
  );
}
