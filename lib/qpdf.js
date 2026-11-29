// ── qpdf (WebAssembly) loader ──────────────────────────────────────────────
// Real PDF encryption/decryption, running locally. The wasm binary is served
// from /qpdf.wasm (public/). Same binary and arguments verified in Node.
let qpdfPromise = null;

export async function getQpdf() {
  if (!qpdfPromise) {
    qpdfPromise = (async () => {
      const createModule = (await import('@neslinesli93/qpdf-wasm/dist/qpdf.js')).default;
      return createModule({ locateFile: () => '/qpdf.wasm', noInitialRun: true });
    })();
  }
  return qpdfPromise;
}

export async function qpdfRun(bytes, args) {
  const qpdf = await getQpdf();
  qpdf.FS.writeFile('/in.pdf', bytes);
  const code = qpdf.callMain(['/in.pdf', ...args, '/out.pdf']);
  if (code !== 0) {
    try { qpdf.FS.unlink('/in.pdf'); } catch { /* ignore */ }
    throw new Error(`qpdf failed (exit ${code})`);
  }
  const out = qpdf.FS.readFile('/out.pdf');
  try { qpdf.FS.unlink('/in.pdf'); qpdf.FS.unlink('/out.pdf'); } catch { /* ignore */ }
  return out;
}

export const encryptPdf = (bytes, userPassword, ownerPassword) =>
  qpdfRun(bytes, ['--encrypt', userPassword, ownerPassword || userPassword, '256', '--']);

export async function decryptPdf(bytes, password) {
  const attempts = password
    ? [[`--password=${password}`, '--decrypt', '--'], ['--decrypt', '--']]
    : [['--decrypt', '--']];
  let lastErr;
  for (const args of attempts) {
    try { return await qpdfRun(bytes, args); } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('Could not decrypt this PDF.');
}
