import './globals.css';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { getSettings, mergeTools } from '../lib/settings';

// Admin edits re-render the public pages within about a minute.
export const revalidate = 60;

export async function generateMetadata() {
  const settings = await getSettings();
  return {
    title: {
      default: `${settings.siteName} — Free Online PDF Tools`,
      template: `%s | ${settings.siteName}`,
    },
    description: settings.description,
    openGraph: {
      title: `${settings.siteName} — Free Online PDF Tools`,
      description: settings.description,
      type: 'website',
      siteName: settings.siteName,
    },
    twitter: {
      card: 'summary',
      title: `${settings.siteName} — Free Online PDF Tools`,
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
  return (
    <html lang="en">
      <body>
        <Header siteName={settings.siteName} />
        <main>{children}</main>
        <Footer siteName={settings.siteName} tagline={settings.tagline} tools={tools} />
      </body>
    </html>
  );
}
