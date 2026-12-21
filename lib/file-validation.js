// ── Client-side file checks ────────────────────────────────────────────────
// Every tool runs in the browser, so these checks are about safety and
// sanity, not billing: a wrong-type file gets a friendly message instead of
// a cryptic parser error, and a hard size ceiling stops a huge file from
// freezing the tab. The ceiling is deliberately generous (100 MB per file,
// 200 MB in total) so normal work is never blocked.

// 100 MB per file / 200 MB total hard caps (see header note).
export const MAX_FILE_BYTES = 100 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 200 * 1024 * 1024;

// Some operating systems report an empty or generic MIME type for these,
// so an extension match counts as well as a MIME match.
const EXTENSION_MIME = {
  pdf: ['application/pdf', 'application/x-pdf'],
  jpg: ['image/jpeg'], jpeg: ['image/jpeg'], png: ['image/png'],
  gif: ['image/gif'], webp: ['image/webp'], bmp: ['image/bmp'],
  svg: ['image/svg+xml'], avif: ['image/avif'], ico: ['image/x-icon'],
  tif: ['image/tiff'], tiff: ['image/tiff'],
  heic: ['image/heic'], heif: ['image/heif'],
  doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  xls: ['application/vnd.ms-excel'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  csv: ['text/csv'],
  ppt: ['application/vnd.ms-powerpoint'],
  pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  html: ['text/html'], htm: ['text/html'],
};

function extensionOf(name) {
  const m = /\.([a-z0-9]+)$/i.exec(String(name || '').trim());
  return m ? m[1].toLowerCase() : '';
}

// Does this file match an <input accept> string such as
// "application/pdf", "image/*" or ".doc,.docx,application/msword"?
export function fileMatchesAccept(file, accept) {
  if (!accept) return true;
  const ext = extensionOf(file?.name);
  const type = String(file?.type || '').toLowerCase();
  const tokens = accept.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
  for (const token of tokens) {
    if (token.startsWith('.')) {
      if (ext && token === `.${ext}`) return true;
    } else if (token.endsWith('/*')) {
      const prefix = token.slice(0, -1); // e.g. "image/"
      if (type.startsWith(prefix)) return true;
      // Empty/generic MIME type: fall back to the extension's known types.
      if (ext && (EXTENSION_MIME[ext] || []).some((m) => m.startsWith(prefix))) return true;
    } else {
      if (type === token) return true;
      if (ext && (EXTENSION_MIME[ext] || []).includes(token)) return true;
    }
  }
  return false;
}

export function formatLimit(bytes) {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

// Validate one file against an accept string and a size cap.
// Returns null when the file is fine, otherwise a friendly reason.
export function validateFile(file, accept, maxBytes = MAX_FILE_BYTES) {
  if (!file) return 'No file was selected.';
  if (file.size === 0) return `"${file.name}" is empty (0 bytes), so there is nothing to process.`;
  if (file.size > maxBytes) {
    return `"${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)} MB, which is larger than the ${formatLimit(maxBytes)} safety limit for in-browser processing. Please use a smaller file.`;
  }
  if (!fileMatchesAccept(file, accept)) {
    return `"${file.name}" is not a supported file type for this tool. Please choose ${describeAccept(accept)}.`;
  }
  return null;
}

export function describeAccept(accept) {
  if (!accept) return 'a supported file';
  if (accept === 'application/pdf') return 'a PDF file';
  if (accept.startsWith('image/')) return 'an image file (JPG, PNG, WebP and similar)';
  if (accept.includes('wordprocessingml') || accept.includes('.doc')) return 'a Word document (.doc or .docx)';
  if (accept.includes('spreadsheetml') || accept.includes('.xls')) return 'a spreadsheet (.xls, .xlsx or .csv)';
  if (accept.includes('presentationml') || accept.includes('.pptx')) return 'a PowerPoint file (.pptx)';
  if (accept.includes('text/html')) return 'an HTML file (.html or .htm)';
  if (accept.includes('heic')) return 'a HEIC photo (.heic or .heif)';
  return 'a supported file for this tool';
}
