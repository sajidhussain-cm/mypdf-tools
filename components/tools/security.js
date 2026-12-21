'use client';
import { useState } from 'react';
import ToolShell, { readBytes } from '../ToolShell';
import { Field, ProcessButton } from './ui';
import { baseName } from '../../lib/download';

export function ProtectPdf({ tool }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [ownerPw, setOwnerPw] = useState('');
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <Field label="User password (needed to open the file)">
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
          </Field>
          <Field label="Repeat the password">
            <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
          </Field>
          <Field label="Owner password (optional, controls permissions)">
            <input type="password" value={ownerPw} onChange={(e) => setOwnerPw(e.target.value)} autoComplete="new-password" />
          </Field>
          {pw && pw2 && pw !== pw2 && <div className="alert alert-error">The two passwords do not match.</div>}
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.92rem' }}>
            Real AES-256 PDF encryption (qpdf engine), applied locally in your browser.
            If you lose the password there is no recovery, so keep it somewhere safe.
          </p>
          <ProcessButton working={working} disabled={!files.length || !pw || pw !== pw2}
            onClick={() => run(async () => {
              const bytes = await readBytes(files[0]);
              const { encryptPdf } = await import('../../lib/qpdf');
              const outBytes = await encryptPdf(bytes, pw, ownerPw);
              return [{ name: `${baseName(files[0].name)}-protected.pdf`, bytes: outBytes }];
            })}>
            Protect PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}

export function UnlockPdf({ tool }) {
  const [pw, setPw] = useState('');
  return (
    <ToolShell tool={tool}>
      {({ files, run, working }) => (
        <div className="panel">
          <Field label="Current password (leave empty if the file only has an owner password)">
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" />
          </Field>
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '.92rem' }}>
            For files whose password you know. Decryption is done properly with the qpdf engine,
            so text, links and quality are preserved exactly and nothing is re-rendered.
            This tool cannot guess or crack unknown passwords.
          </p>
          <ProcessButton working={working} disabled={!files.length}
            onClick={() => run(async () => {
              const bytes = await readBytes(files[0]);
              const { decryptPdf } = await import('../../lib/qpdf');
              let outBytes;
              try {
                outBytes = await decryptPdf(bytes, pw || undefined);
              } catch {
                throw new Error('That password did not open the file. Check it and try again.');
              }
              return [{ name: `${baseName(files[0].name)}-unlocked.pdf`, bytes: outBytes }];
            })}>
            Unlock PDF
          </ProcessButton>
        </div>
      )}
    </ToolShell>
  );
}
