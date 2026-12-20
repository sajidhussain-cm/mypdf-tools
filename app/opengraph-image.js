import { ImageResponse } from 'next/og';
import { SITE_NAME, SITE_TAGLINE } from '../lib/site';

export const alt = `${SITE_NAME} — Free Online PDF Tools`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: '#ad1457',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 84, fontWeight: 800, letterSpacing: -2 }}>{SITE_NAME}</div>
        <div style={{ fontSize: 40, marginTop: 24, opacity: 0.92 }}>{SITE_TAGLINE}</div>
        <div style={{ fontSize: 30, marginTop: 40, opacity: 0.85 }}>
          Merge · Split · Compress · Convert · Edit — files never leave your device
        </div>
      </div>
    ),
    size,
  );
}
