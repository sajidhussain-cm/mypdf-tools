/** @type {import('next').NextConfig} */

// Content-Security-Policy, tuned to what the tools actually use:
// - 'unsafe-inline' scripts/styles: Next.js hydration payloads, the
//   JSON-LD blocks and React inline styles.
// - 'wasm-unsafe-eval': qpdf (Protect/Unlock) and Tesseract OCR compile
//   WebAssembly in the browser.
// - cdn.jsdelivr.net: Tesseract downloads its worker, core and language
//   packs from there on first OCR use (see components/tools/intelligence.js).
// - worker-src blob: Tesseract spawns its worker from a blob URL;
//   pdf.js uses a same-origin worker chunk.
// - img-src https:/data:/blob: page images, canvas snapshots, download
//   blobs, and images inside HTML converted with the HTML-to-PDF tool.
// - frame-src 'self': html2canvas renders its clone in an about:blank
//   iframe; no external framing is needed anywhere.
// Everything else stays locked to this origin, and objects/plugins,
// foreign form posts and base-tag hijacking are denied outright.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://cdn.jsdelivr.net",
  "worker-src 'self' blob:",
  "media-src 'self' blob:",
  "manifest-src 'self'",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
    // Heavy tool engines (HEIC decoder, qpdf wasm) never change in
    // place, so browsers may keep them for a year after first use.
    { source: "/vendor/:path*", headers: [
      { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
    ]},
    { source: "/qpdf.wasm", headers: [
      { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
    ]},
    { source: "/mp-desk-4q8z2m7/:path*", headers: [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ]},
    { source: "/:path*", headers: [
      { key: "Content-Security-Policy", value: contentSecurityPolicy },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      // camera=(self): the Scan to PDF tool uses the visitor's own camera;
      // camera=() would block it entirely. Everything else stays off.
      { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
    ]}];
  },

  webpack: (config, { isServer }) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
    };
    if (!isServer) {
      // Emscripten (qpdf-wasm) and pdf.js probe for Node builtins that the
      // browser builds never actually call.
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false, path: false, os: false, crypto: false,
        stream: false, buffer: false, util: false, process: false,
      };
    }
    return config;
  },
};
module.exports = nextConfig;
