'use client';
import { useCallback, useRef, useState } from 'react';
import ToolIcon from './ToolIcon';
import { downloadBytes, formatSize } from '../lib/download';
import { MAX_TOTAL_BYTES, formatLimit, validateFile } from '../lib/file-validation';

// Shared shell for every tool page: dropzone → file list → (tool controls)
// → progress → results with download buttons. Tool-specific UI is rendered
// via the children render-prop: ({ files, run, working, addFiles }).
export default function ToolShell({ tool, children, hideDropzone = false }) {
  const [files, setFiles] = useState([]); // [{ id, file, name, size }]
  const [drag, setDrag] = useState(false);
  const [working, setWorking] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [outputs, setOutputs] = useState([]);
  const inputRef = useRef(null);
  const idRef = useRef(0);

  const addFiles = useCallback((fileList) => {
    // Type + size are checked here so drag-and-drop gets the same
    // protection as the file picker (whose accept filter a drop bypasses).
    // Accepted files are still added when others are rejected, and every
    // rejection is explained in plain words.
    const incoming = [...fileList];
    const accepted = [];
    const problems = [];
    for (const f of incoming) {
      const problem = validateFile(f, tool.accept);
      if (problem) problems.push(problem);
      else accepted.push(f);
      if (!tool.multiple && accepted.length) break;
    }
    if (accepted.length) {
      const base = tool.multiple ? files : [];
      let total = base.reduce((sum, f) => sum + f.size, 0);
      const next = [...base];
      for (const f of accepted) {
        if (total + f.size > MAX_TOTAL_BYTES) {
          problems.push(`"${f.name}" was not added. Together these files would pass the ${formatLimit(MAX_TOTAL_BYTES)} safety limit for in-browser processing.`);
          continue;
        }
        total += f.size;
        next.push({ id: ++idRef.current, file: f, name: f.name, size: f.size });
      }
      if (next.length !== base.length) { setFiles(next); setOutputs([]); }
    }
    setError(problems.join(' '));
  }, [tool.multiple, tool.accept, files]);

  const removeFile = (id) => setFiles((prev) => prev.filter((f) => f.id !== id));
  const moveFile = (id, dir) => setFiles((prev) => {
    const i = prev.findIndex((f) => f.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= prev.length) return prev;
    const next = [...prev];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });

  const run = useCallback(async (fn) => {
    setWorking(true); setError(''); setOutputs([]); setProgress(0);
    try {
      const result = await fn((p) => setProgress(Math.max(0, Math.min(100, Math.round(p)))));
      const outs = (Array.isArray(result) ? result : [result]).filter(Boolean);
      setOutputs(outs);
      setProgress(100);
    } catch (e) {
      console.error(e);
      setError(friendlyError(e));
    } finally {
      setWorking(false);
    }
  }, []);

  return (
    <div className="tool-shell">
      {!hideDropzone && (
        <div
          className={`dropzone${drag ? ' drag' : ''}${files.length > 0 ? ' has-files' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
          onClick={() => inputRef.current?.click()}
          role="button" tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
        >
          <div className="dz-ic"><ToolIcon path={tool.icon} size={28} /></div>
          <h2>Drop your {tool.multiple ? 'files' : 'file'} here</h2>
          <p>or click to browse. Everything is processed on this device, nothing is uploaded.</p>
          <span className="btn btn-primary">Select {tool.multiple ? 'files' : 'a file'}</span>
          <span className="dz-formats">{formatHint(tool.accept)}</span>
          <input
            ref={inputRef} type="file" hidden accept={tool.accept}
            multiple={tool.multiple}
            onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
          />
        </div>
      )}

      {files.length > 0 && (
        <div className="file-list">
          {files.map((f) => (
            <div key={f.id} className="file-row">
              <span className="file-ic">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2h8l4 4v16H6zM14 2v4h4" /></svg>
              </span>
              <span className="fname">{f.name}</span>
              <span className="fsize">{formatSize(f.size)}</span>
              {tool.multiple && files.length > 1 && (
                <>
                  <button className="mini" aria-label="Move up" onClick={() => moveFile(f.id, -1)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 15 7-7 7 7" /></svg></button>
                  <button className="mini" aria-label="Move down" onClick={() => moveFile(f.id, 1)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg></button>
                </>
              )}
              <button aria-label={`Remove ${f.name}`} onClick={() => removeFile(f.id)}>×</button>
            </div>
          ))}
        </div>
      )}

      {children({ files, run, working, addFiles, setFiles })}

      {working && (
        <div className="action-bar" aria-live="polite">
          <div className="progress"><i style={{ width: `${progress}%` }} /></div>
          <span>{progress}%</span>
        </div>
      )}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {outputs.length > 0 && (
        <div className="results">
          {outputs.map((o, i) => (
            <div key={i} className="result-row">
              <span className="ok-ic">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 12.5 10 18 19.5 6.5" /></svg>
              </span>
              <span className="fname">{o.name}</span>
              <span className="fsize">{formatSize(o.bytes?.length ?? o.blob?.size)}</span>
              <span style={{ marginLeft: 'auto' }}>
                <button className="btn btn-primary" onClick={() => downloadBytes(o.blob || o.bytes, o.name, o.type)}>
                  Download
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function formatHint(accept) {
  if (!accept) return '';
  if (accept === 'application/pdf') return 'PDF files';
  if (accept.startsWith('image/')) return 'Image files: JPG, PNG, WebP and more';
  if (accept.includes('wordprocessingml') || accept.includes('.doc')) return 'Word documents: .doc and .docx';
  if (accept.includes('spreadsheetml') || accept.includes('.xls')) return 'Spreadsheets: .xls, .xlsx and .csv';
  if (accept.includes('presentationml') || accept.includes('.pptx')) return 'Presentations: .pptx';
  if (accept.includes('text/html')) return 'HTML files: .html and .htm';
  return 'Supported files for this tool';
}

function friendlyError(e) {
  const msg = String(e?.message || e || '');
  if (/password|encrypted/i.test(msg)) return 'This PDF is password-protected. Unlock it first with the Unlock PDF tool, then try again.';
  if (/InvalidPDF|Failed to parse/i.test(msg)) return 'That file could not be read as a PDF. If it is damaged, try the Repair PDF tool first.';
  return msg || 'Something went wrong while processing this file.';
}

export async function readBytes(fileEntry) {
  return new Uint8Array(await fileEntry.file.arrayBuffer());
}
