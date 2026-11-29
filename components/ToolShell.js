'use client';
import { useCallback, useRef, useState } from 'react';
import ToolIcon from './ToolIcon';
import { downloadBytes, formatSize } from '../lib/download';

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
    const incoming = [...fileList];
    setFiles((prev) => {
      const base = tool.multiple ? prev : [];
      const next = [...base];
      for (const f of incoming) {
        next.push({ id: ++idRef.current, file: f, name: f.name, size: f.size });
        if (!tool.multiple) break;
      }
      return next;
    });
    setOutputs([]); setError('');
  }, [tool.multiple]);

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
          className={`dropzone${drag ? ' drag' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
          onClick={() => inputRef.current?.click()}
          role="button" tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter') inputRef.current?.click(); }}
        >
          <div className="dz-ic"><ToolIcon path={tool.icon} size={28} /></div>
          <h2>Drop your {tool.multiple ? 'files' : 'file'} here</h2>
          <p>or click to browse — everything is processed on this device, nothing is uploaded.</p>
          <span className="btn btn-primary">Select {tool.multiple ? 'files' : 'a file'}</span>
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
              <span className="fname">{f.name}</span>
              <span className="fsize">{formatSize(f.size)}</span>
              {tool.multiple && files.length > 1 && (
                <>
                  <button className="mini" aria-label="Move up" onClick={() => moveFile(f.id, -1)}>↑</button>
                  <button className="mini" aria-label="Move down" onClick={() => moveFile(f.id, 1)}>↓</button>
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

function friendlyError(e) {
  const msg = String(e?.message || e || '');
  if (/password|encrypted/i.test(msg)) return 'This PDF is password-protected. Unlock it first with the Unlock PDF tool, then try again.';
  if (/InvalidPDF|Failed to parse/i.test(msg)) return 'That file could not be read as a PDF. If it is damaged, try the Repair PDF tool first.';
  return msg || 'Something went wrong while processing this file.';
}

export async function readBytes(fileEntry) {
  return new Uint8Array(await fileEntry.file.arrayBuffer());
}
