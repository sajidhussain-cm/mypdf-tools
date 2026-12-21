// ── HTML sanitizer for the HTML-to-PDF tool ────────────────────────────────
// Pasted/loaded HTML is rendered in a real DOM node so it can be
// photographed into a PDF. That markup must never run code in this site's
// origin: a shared .html file could otherwise carry an event handler
// (e.g. <img onerror>) that fires for whoever converts it.
//
// The markup is parsed with DOMParser (inert — nothing executes or loads
// while parsing), dangerous elements/attributes are stripped from the
// parsed tree, and only the cleaned body markup is handed back for
// rendering. Normal content — headings, text, tables, images, inline
// styles and <style> blocks — is preserved.

// Elements removed entirely, with their contents.
const REMOVE_ELEMENTS = new Set([
  'script', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet',
  'base', 'meta', 'link', 'title', 'noscript', 'template', 'xmp',
  'noembed', 'noframes', 'foreignobject', 'math', 'annotation-xml',
  'mtext', 'mglyph', 'malignmark',
]);

// Elements unwrapped: the tag goes, its children stay. A <form> around
// content the user wants in the PDF should not delete that content, but
// the form itself (action, submission) must not survive.
const UNWRAP_ELEMENTS = new Set(['form']);

// Attributes whose value is a URL and must not carry a script scheme.
const URL_ATTRIBUTES = new Set([
  'href', 'src', 'action', 'formaction', 'xlink:href', 'poster',
  'background', 'cite', 'data', 'ping', 'manifest', 'longdesc', 'usemap',
]);

// Attributes removed outright wherever they appear.
const REMOVE_ATTRIBUTES = new Set(['srcdoc', 'ping']);

function isDangerousUrl(value) {
  // Browsers ignore whitespace/control characters inside the scheme, so
  // strip them before checking ("java\tscript:" still executes).
  const normalized = String(value || '').replace(/[\u0000-\u0020\u007f]/g, '').toLowerCase();
  return normalized.startsWith('javascript:')
    || normalized.startsWith('vbscript:')
    || normalized.startsWith('data:text/html')
    || normalized.startsWith('data:application/xhtml+xml');
}

function cleanStyleText(css) {
  // Keep ordinary styling; drop constructs that load or execute things.
  return String(css || '')
    .replace(/@import[^;]+;/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/url\(\s*['"]?\s*(?:javascript|vbscript):[^)]*\)/gi, 'url()')
    .replace(/behavior\s*:[^;]+;?/gi, '')
    .replace(/-moz-binding\s*:[^;]+;?/gi, '');
}

function cleanElement(el) {
  for (const attr of [...el.attributes]) {
    const name = attr.name.toLowerCase();
    if (name.startsWith('on') || REMOVE_ATTRIBUTES.has(name)) {
      el.removeAttribute(attr.name);
    } else if (URL_ATTRIBUTES.has(name) && isDangerousUrl(attr.value)) {
      el.removeAttribute(attr.name);
    } else if (name === 'style') {
      el.setAttribute(attr.name, cleanStyleText(attr.value));
    }
  }
  if (el.tagName.toLowerCase() === 'style') {
    el.textContent = cleanStyleText(el.textContent);
  }
}

// Sanitize user HTML and return clean body markup ready to render.
// Full documents are reduced to their body; a bare fragment works too.
export function sanitizeHtmlForPdf(html) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
  const body = doc.body;
  if (!body) return '';

  // Walk a static list: removing/unwrapping while iterating a live
  // collection would skip siblings.
  for (const el of [...body.querySelectorAll('*')]) {
    if (!el.isConnected) continue; // already removed with an ancestor
    const tag = el.tagName.toLowerCase();
    if (REMOVE_ELEMENTS.has(tag)) {
      el.remove();
    } else if (UNWRAP_ELEMENTS.has(tag)) {
      cleanElement(el);
      el.replaceWith(...el.childNodes);
    } else {
      cleanElement(el);
    }
  }
  return body.innerHTML;
}
