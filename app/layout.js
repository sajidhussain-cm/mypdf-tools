import './globals.css';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { getSettings, mergeTools } from '../lib/settings';
import { SITE_URL } from '../lib/site';

// Admin edits re-render the public pages within about a minute.
export const revalidate = 60;

export async function generateMetadata() {
  const settings = await getSettings();
  return {
    metadataBase: new URL(SITE_URL),
    // Search Console verification: set GOOGLE_SITE_VERIFICATION in
    // Vercel env to the token from the property setup, redeploy, then
    // click Verify. No tag is emitted while the env var is unset.
    ...(process.env.GOOGLE_SITE_VERIFICATION
      ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
      : {}),
    title: {
      default: `${settings.siteName}: Free Online PDF Tools`,
      template: `%s | ${settings.siteName}`,
    },
    description: settings.description,
    openGraph: {
      title: `${settings.siteName}: Free Online PDF Tools`,
      description: settings.description,
      url: SITE_URL,
      type: 'website',
      siteName: settings.siteName,
      locale: 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${settings.siteName}: Free Online PDF Tools`,
      description: settings.description,
    },
    icons: {
      icon: [
        { url: '/favicon.svg', type: 'image/svg+xml' },
        { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
        { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      ],
      apple: '/apple-touch-icon.png',
    },
  };
}

export default async function RootLayout({ children }) {
  const settings = await getSettings();
  const tools = mergeTools(settings);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: settings.siteName,
        url: SITE_URL,
        logo: `${SITE_URL}/logo.svg`,
        description: settings.description,
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: settings.siteName,
        url: SITE_URL,
        description: settings.description,
        inLanguage: 'en',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
    ],
  };
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Header siteName={settings.siteName} />
        <main>{children}</main>
        <Footer siteName={settings.siteName} tagline={settings.tagline} tools={tools} />
      </body>
    </html>
  );
}
